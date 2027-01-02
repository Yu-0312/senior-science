/*
 * ledger.js — 測試紀錄簿：測過的內容不再重測，除非它被改過
 *
 * 每支測試通過時，把「它實際用到的檔案」和這些檔案的 SHA-256 存進 docs/test-ledger.json。
 * 下次執行時，這些檔案一個字都沒變就略過，並印出上次的日期與提交。
 *   - 用到哪些檔案由 track.js 自動記錄，不用在測試裡手寫清單。多讀了一個檔，下次就會多看一個檔。
 *   - 只記錄通過。失敗永遠不會被快取，修好之後一定重跑。
 *   - 測試進行中檔案被別人改掉，那一次就不記錄，因為分不出測到的是舊內容還是新內容。
 *   - 提交後面有「+」表示當時工作樹還有沒提交的修改，測的不是那個提交本身。
 *   - CI 不看也不寫這本紀錄，每次全測。強制全測：node tools/tests/run-all.js --force
 */
"use strict";
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = fs.realpathSync(process.cwd());
const SELF = "docs/test-ledger.json";
const FILE = path.join(ROOT, SELF);
const NODE = process.versions.node.split(".")[0];
const IGNORE = new Set([".git", "node_modules", ".DS_Store"]);
const NOTE = "由 tools/tests/ledger.js 維護。只記錄通過；用到的檔案有任何變動就會重測。";

const sha = data => crypto.createHash("sha256").update(data).digest("hex");
const abs = rel => path.join(ROOT, rel);
const stat = rel => { try { return fs.statSync(abs(rel)); } catch (e) { return null; } };
const ignored = rel => rel === SELF || rel.split("/").some(part => IGNORE.has(part));
const join = (dir, name) => dir === "." ? name : dir + "/" + name;
function entries(dir) {
  try { return fs.readdirSync(abs(dir), { withFileTypes: true }).filter(e => !ignored(join(dir, e.name))); } catch (e) { return []; }
}

const known = new Map();
function fingerprint(rel) {
  const st = stat(rel);
  if (!st) return "沒有這個檔";
  if (!st.isFile()) return "資料夾";
  const key = st.mtimeMs + ":" + st.size, hit = known.get(rel);
  if (hit && hit.key === key) return hit.hash;
  const hash = sha(fs.readFileSync(abs(rel)));
  known.set(rel, { key, hash });
  return hash;
}
/** 「js/missions/*」＝這個資料夾直接放的所有東西：名單和內容都算 */
function expand(deps) {
  const files = new Set(), names = [];
  deps.forEach(dep => {
    if (!dep.endsWith("/*")) { files.add(dep); return; }
    const dir = dep.slice(0, -2), list = entries(dir);
    names.push(dep + " " + list.map(e => e.name + (e.isDirectory() ? "/" : "")).sort().join(" "));
    list.forEach(e => { if (!e.isDirectory()) files.add(join(dir, e.name)); });
  });
  return { files: [...files].sort(), names: names.sort() };
}
function fingerprintAll(deps) {
  const { files, names } = expand(deps);
  return sha(names.concat(files.map(f => f + " " + fingerprint(f)), "node " + NODE).join("\n"));
}
/** 把逐行紀錄收成短清單：列過的資料夾、或整個資料夾都讀過，就記成「資料夾/*」 */
function condense(trace) {
  const used = new Set(), listed = new Set();
  trace.split("\n").forEach(line => {
    const kind = line[0], rel = line.slice(2);
    if (!rel || ignored(rel)) return;
    const st = stat(rel);
    if (kind === "l" && st && st.isDirectory()) listed.add(rel);
    else if (!st || st.isFile()) used.add(rel);
  });
  const byDir = new Map();
  used.forEach(f => { const d = path.posix.dirname(f); byDir.set(d, (byDir.get(d) || []).concat(f)); });
  byDir.forEach((files, dir) => {
    const all = entries(dir).filter(e => !e.isDirectory());
    if (all.length > 1 && all.every(e => used.has(join(dir, e.name)))) listed.add(dir);
  });
  const deps = [...listed].map(d => d + "/*");
  used.forEach(f => { if (!listed.has(path.posix.dirname(f)) || !stat(f)) deps.push(f); });
  return deps.sort();
}

const load = () => { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { return { tests: {} }; } };
function store(tests) {
  const sorted = {};
  Object.keys(tests).sort().forEach(k => { sorted[k] = tests[k]; });
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify({ note: NOTE, tests: sorted }, null, 1) + "\n");
}
const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 26 }).trim();
let label = "";
function commit() {
  if (!label) try { label = git("rev-parse", "--short=9", "HEAD") + (git("status", "--porcelain", "--", ".", ":(exclude)" + SELF) ? "+" : ""); }
  catch (e) { label = "unknown"; }
  return label;
}

module.exports = {
  /** 執行一支測試用的環境變數，以及跑完後要交給 recordPass 的紀錄檔 */
  watch() {
    const trace = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "ledger-")), "trace");
    const option = "--require " + JSON.stringify(path.join(__dirname, "track.js"));
    return { trace, env: Object.assign({}, process.env, {
      LEDGER_ROOT: ROOT, LEDGER_TRACE: trace, NODE_OPTIONS: [process.env.NODE_OPTIONS, option].filter(Boolean).join(" ") }) };
  },
  /** 每支測試上次花的秒數，只用來把測試平均分份 */
  seconds() {
    const out = {};
    Object.entries(load().tests).forEach(([name, rec]) => { if (rec && rec.seconds > 0) out[name] = rec.seconds; });
    return out;
  },
  /** 回傳上次通過的紀錄，用到的檔案都沒變才有值 */
  lookup(testFile) {
    const rec = load().tests[path.basename(testFile)];
    return rec && rec.result === "pass" && Array.isArray(rec.deps) && rec.deps.length && rec.hash === fingerprintAll(rec.deps) ? rec : null;
  },
  /** 只在通過時呼叫。沒有記錄時回傳原因 */
  recordPass(testFile, { trace, started, summary, seconds }) {
    let text = "";
    try { text = fs.readFileSync(trace, "utf8"); } catch (e) { /* 下面會回報 */ }
    fs.rmSync(path.dirname(trace), { recursive: true, force: true });
    const deps = condense(text);
    if (!deps.length) return "沒有取得讀檔紀錄";
    const changed = expand(deps).files.find(f => { const st = stat(f); return st && st.mtimeMs >= started; });
    if (changed) return "測試進行中 " + changed + " 被改過";
    const { tests } = load();
    tests[path.basename(testFile)] = { result: "pass", hash: fingerprintAll(deps), date: new Date().toISOString().slice(0, 10),
      commit: commit(), summary: summary || "", seconds, deps };
    store(tests);
    return "";
  },
  /** 讓一支已被刪除的測試不留殘紀錄 */
  prune(existing) {
    const { tests } = load(), gone = Object.keys(tests).filter(k => !existing.includes(k));
    gone.forEach(k => { delete tests[k]; });
    if (gone.length) store(tests);
  }
};
