/*
 * ledger.js — 測試紀錄簿：測過的內容不再重測，除非它被改過
 *
 * 每支測試通過時，把「測試檔本身 + 它讀取的來源檔」的 SHA-256 存進 docs/test-ledger.json。
 * 下次執行時，輸入雜湊沒變且上次通過，就略過並印出上次的日期與提交。
 *   - 只記錄通過。失敗永遠不會被快取，修好之後一定重跑。
 *   - 預設依賴是全站來源（js/ css/ i18n/ 根目錄 html、apparatus-notes.json、測試共用檔），
 *     所以任何來源一改，全部測試重跑。要縮小範圍，在測試檔前 40 行寫：
 *       // ledger-deps: js/missions/wave-*.js, i18n/ja.json
 *     此時只有這些檔（加上測試檔與共用檔）變動才會重跑。寫錯太窄會漏測，寧可寬。
 *   - 強制重跑：node tools/tests/run-all.js --force
 */
"use strict";
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = process.cwd();
const FILE = path.join(ROOT, "docs", "test-ledger.json");
const DEFAULT_DEPS = ["js/", "css/", "i18n/ja.json", "tools/apparatus-notes.json", "*.html"];
const SHARED = ["tools/tests/harness.js", "tools/tests/_lib.js"];
const SKIP_DIRS = new Set(["node_modules", ".git", "vendor", "ja"]);

function walk(rel, out) {
  const abs = path.join(ROOT, rel);
  let st; try { st = fs.statSync(abs); } catch (e) { return; }
  if (st.isFile()) { out.push(rel); return; }
  fs.readdirSync(abs).sort().forEach(n => {
    if (SKIP_DIRS.has(n) && rel !== "") return;
    walk(rel ? rel + "/" + n : n, out);
  });
}
const scanned = new Map();
/** 只掃依賴宣告提到的第一層目錄（加上根目錄檔案），不去碰 p/、icons/、native/ 這些大目錄 */
function listFiles(specs) {
  const out = [];
  fs.readdirSync(ROOT).forEach(n => { try { if (fs.statSync(path.join(ROOT, n)).isFile()) out.push(n); } catch (e) {} });
  specs.forEach(sp => {
    const top = sp.split("/")[0];
    if (sp.includes("/") && !top.includes("*")) {
      if (!scanned.has(top)) { const l = []; walk(top, l); scanned.set(top, l); }
      out.push(...scanned.get(top));
    }
  });
  return out;
}

function matcher(spec) {
  if (spec.endsWith("/")) return f => f.startsWith(spec);
  const re = new RegExp("^" + spec.split("*").map(s => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(spec.includes("**") ? ".*" : "[^/]*") + "$");
  return f => re.test(f);
}
function depsOf(testFile) {
  const head = fs.readFileSync(testFile, "utf8").split("\n").slice(0, 40).join("\n");
  const m = head.match(/ledger-deps:\s*(.+)/);
  return m ? m[1].split(",").map(s => s.trim()).filter(Boolean) : DEFAULT_DEPS;
}
function inputHash(testFile) {
  const rel = path.relative(ROOT, testFile).split(path.sep).join("/");
  const specs = depsOf(testFile);
  const tests = specs.map(matcher);
  const files = new Set([rel, ...SHARED]);
  listFiles(specs).forEach(f => { if (!f.startsWith("tools/tests/") && tests.some(t => t(f))) files.add(f); });
  const h = crypto.createHash("sha256");
  [...files].sort().forEach(f => {
    let buf; try { buf = fs.readFileSync(path.join(ROOT, f)); } catch (e) { return; }
    h.update(f + "\0").update(crypto.createHash("sha256").update(buf).digest());
  });
  return h.digest("hex");
}
function load() { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { return { tests: {} }; } }
function head() { try { return execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim(); } catch (e) { return "unknown"; } }

module.exports = {
  /** 回傳上次通過的紀錄，輸入沒變才有值 */
  lookup(testFile) {
    const rec = load().tests[path.basename(testFile)];
    return rec && rec.hash === inputHash(testFile) && rec.result === "pass" ? rec : null;
  },
  /** 只在通過時呼叫 */
  recordPass(testFile, summary, seconds) {
    const data = load();
    data.tests[path.basename(testFile)] = {
      result: "pass", hash: inputHash(testFile), date: new Date().toISOString().slice(0, 10),
      commit: head(), summary: summary || "", seconds: seconds
    };
    const sorted = {}; Object.keys(data.tests).sort().forEach(k => { sorted[k] = data.tests[k]; });
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify({ note: "由 tools/tests/ledger.js 維護。只記錄通過；輸入雜湊變了就會重測。", tests: sorted }, null, 1) + "\n");
  },
  /** 讓一支已被刪除的測試不留殘紀錄 */
  prune(existing) {
    const data = load(); let n = 0;
    Object.keys(data.tests).forEach(k => { if (!existing.includes(k)) { delete data.tests[k]; n++; } });
    if (n) fs.writeFileSync(FILE, JSON.stringify(data, null, 1) + "\n");
  }
};
