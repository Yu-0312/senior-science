#!/usr/bin/env node
/*
 * run-all.js — 一次跑完所有測試
 *
 * 用法：node tools/tests/run-all.js        （在專案根目錄執行）
 *      node tools/tests/run-all.js --fast  （略過耗時的稽核）
 *
 * 測試紀錄簿：測過的內容不重測（詳見 ledger.js）。
 *      --force  忽略紀錄簿、全部重跑
 *      --shard=2/4  分成四份，只跑第二份（CI 用四台機器各跑一份）
 *
 * 慢的兩支（meaning-audit、theme-audit）要對 226 個實驗各建置數百次，
 * 合計數分鐘。日常開發用 --fast，發佈前一定要跑完整版。
 */
"use strict";
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const fast = process.argv.indexOf("--fast") >= 0;
// CI 是乾淨環境：一律全測，也不寫紀錄簿（紀錄簿只代表本機已測過的內容）
const inCI = !!process.env.CI;
const force = inCI || process.argv.indexOf("--force") >= 0;
const ledger = require("./ledger");
const SLOW = new Set(["meaning-audit.js", "theme-audit.js"]);

const dir = path.join(__dirname);
const all = fs.readdirSync(dir)
  .filter(f => f.endsWith(".js"))
  .filter(f => !["harness.js", "_lib.js", "run-all.js", "ledger.js", "track.js"].includes(f))
  .sort();

/*
 * 分份：依紀錄簿裡的秒數由長到短，依序放進目前最輕的一份，讓每份差不多久。
 * 每台機器看到的檔案和紀錄簿都一樣，所以不必溝通也不會漏跑或重跑。
 * 寫錯格式就直接失敗，免得 CI 一支都沒跑卻顯示通過。
 */
const shardArg = process.argv.find(a => a.startsWith("--shard"));
let files = all;
if (shardArg) {
  const m = shardArg.match(/^--shard=(\d+)\/(\d+)$/), part = m && +m[1], parts = m && +m[2];
  if (!m || part < 1 || part > parts) { console.error("--shard 要寫成 第幾份/共幾份，例如 --shard=2/4"); process.exit(2); }
  const cost = ledger.seconds(), bins = Array.from({ length: parts }, () => ({ sum: 0, list: [] }));
  const weight = f => cost[f] || 5;
  all.slice().sort((a, b) => weight(b) - weight(a) || (a < b ? -1 : 1)).forEach(f => {
    const bin = bins.reduce((x, y) => y.sum < x.sum ? y : x);
    bin.sum += weight(f); bin.list.push(f);
  });
  files = bins[part - 1].list.sort();
  console.log("第 " + part + "／" + parts + " 份：" + files.length + " 支（全部 " + all.length + " 支）");
}

let pass = 0, fail = 0, skipped = 0, cached = 0;
if (!inCI) ledger.prune(all);
const failed = [];

files.forEach(f => {
  if (fast && SLOW.has(f)) { skipped += 1; console.log("－ " + f.padEnd(24) + "（--fast 略過）"); return; }
  const hit = force ? null : ledger.lookup(path.join(dir, f));
  if (hit) { cached += 1; console.log("≡ " + f.padEnd(24) + "已測過且內容未變（" + hit.date + " @" + hit.commit + "）" + (hit.summary ? " " + hit.summary : "")); return; }
  const watch = inCI ? null : ledger.watch();
  const t0 = Date.now();
  try {
    /*
     * meaning-audit 一口氣建置數千個實驗實例、而且整段同步跑完（計時器與影格佇列都沒機會清空），
     * 2026-10 時原始版本就已經用到 2.27 GB，貼著 Node 預設 2.2 GB 的堆積上限——
     * 任何一點新增都會讓它 OOM。給子行程 4 GB 的上限，讓測試量的是「滑桿有沒有作用」而不是記憶體運氣。
     */
    const out = execFileSync(process.execPath, ["--max-old-space-size=4096", path.join(dir, f)],
      { cwd: process.cwd(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 30 * 60 * 1000, env: watch ? watch.env : process.env });
    const line = (out.match(/通過 \d+ 項，失敗 \d+ 項/g) || []).pop() ||
                 (out.match(/✓[^\n]*/g) || []).slice(-1)[0] || "";
    const seconds = +((Date.now() - t0) / 1000).toFixed(1);
    console.log("✓ " + f.padEnd(24) + line + "  (" + seconds.toFixed(1) + "s)");
    pass += 1;
    const unrecorded = watch && ledger.recordPass(path.join(dir, f), { trace: watch.trace, started: t0, summary: line, seconds });
    if (unrecorded) console.log("     通過，但沒有寫進紀錄簿：" + unrecorded);
  } catch (e) {
    const out = String(e.stdout || "") + String(e.stderr || "");
    console.log("✗ " + f.padEnd(24) + "失敗");
    // Audits put affected experiments on indented lines below the check.
    const errors = out.match(/^[ \t]*✗.*(?:\r?\n[ \t]{5,}[^\r\n]+)*/gm);
    const detail = errors || String(e.stderr || e.message || out).split("\n").filter(Boolean);
    detail.slice(0, 6).forEach(l => console.log("     " + l.trim().slice(0, 350)));
    failed.push(f);
    fail += 1;
  }
});

console.log("\n通過 " + pass + " 支，失敗 " + fail + " 支" + (cached ? "，沿用紀錄 " + cached + " 支" : "") + (skipped ? "，略過 " + skipped + " 支" : ""));
if (failed.length) console.log("失敗：" + failed.join("、"));
process.exit(fail ? 1 : 0);
