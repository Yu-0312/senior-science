/*
 * ledger-test.js — 測試紀錄簿（ledger.js、track.js、run-all.js）該略過的才略過
 *
 * 紀錄簿出錯時不會有紅字：它只會少跑幾支，然後亮綠燈。所以這裡搭一個小專案，
 * 實際跑 run-all.js，逐一確認「改了什麼、哪幾支要重跑」。
 */
"use strict";
const fs = require("fs"), os = require("os"), path = require("path");
const { spawnSync, execFileSync } = require("child_process");
const { reporter } = require("./_lib.js");
const R = reporter();

/* 路徑含空白與中文，和使用者的資料夾一樣難纏 */
const base = fs.mkdtempSync(path.join(os.tmpdir(), "ledger-test-")), home = path.join(base, "小 專案");
const at = (...p) => path.join(home, ...p);
const put = (rel, text) => { fs.mkdirSync(path.dirname(at(rel)), { recursive: true }); fs.writeFileSync(at(rel), text); };
const env = Object.assign({}, process.env);
["CI", "NODE_OPTIONS", "LEDGER_ROOT", "LEDGER_TRACE"].forEach(k => delete env[k]);
const book = () => JSON.parse(fs.readFileSync(at("docs/test-ledger.json"), "utf8")).tests;
function runAll(extra, args) {
  const r = spawnSync(process.execPath, [at("tools/tests/run-all.js"), ...(args || [])], { cwd: home, encoding: "utf8", env: Object.assign({}, env, extra) });
  const pick = mark => r.stdout.split("\n").filter(l => l.startsWith(mark + " ")).map(l => l.split(/\s+/)[1].replace(/-test\.js.*/, "")).join(" ");
  return { ran: pick("✓"), kept: pick("≡"), failed: pick("✗"), status: r.status, out: r.stdout + r.stderr };
}
const expectRun = (name, r, ran, kept) => R.ok(r.ran === ran && r.kept === kept, name, r.ran === ran && r.kept === kept ? "" : "重跑 [" + r.ran + "] 沿用 [" + r.kept + "]\n" + r.out);

["run-all.js", "ledger.js", "track.js"].forEach(f => put("tools/tests/" + f, fs.readFileSync(path.join(__dirname, f), "utf8")));
put("js/one.js", "1"); put("js/two.js", "2"); put("p/a.html", "a"); put("sw.js", "sw"); put("README.md", "說明");
put("tools/build.js", 'process.stdout.write(require("fs").readFileSync("sw.js","utf8"))');
put("tools/tests/one-test.js", 'require("fs").readFileSync("js/one.js")');
put("tools/tests/pages-test.js", 'const fs=require("fs");for(const f of fs.readdirSync("p"))fs.readFileSync("p/"+f)');
put("tools/tests/child-test.js", 'require("child_process").execFileSync(process.execPath,["tools/build.js"])');
put("tools/tests/maybe-test.js", 'require("fs").existsSync("js/later.js")');
const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@localhost", "-c", "commit.gpgsign=false", ...a], { cwd: home, env, stdio: "ignore" });
git("init", "-q"); git("add", "-A"); git("commit", "-qm", "start");

R.section("沒改過就略過");
let r = runAll();
expectRun("第一次全跑", r, "child maybe one pages", "");
R.ok(Object.values(book()).every(t => /^[0-9a-f]{9}$/.test(t.commit)), "工作樹乾淨時只記提交代號", JSON.stringify(Object.values(book()).map(t => t.commit)));
expectRun("第二次全部沿用", runAll(), "", "child maybe one pages");
expectRun("--force 全部重跑", runAll({}, ["--force"]), "child maybe one pages", "");

R.section("改了什麼，只重跑用到它的那幾支");
put("js/one.js", "1 改");
expectRun("改 js/one.js", runAll(), "one", "child maybe pages");
R.ok(book()["one-test.js"].commit.endsWith("+"), "有未提交的修改時，提交代號後面帶 +", book()["one-test.js"].commit);
put("sw.js", "sw 改");
expectRun("改 sw.js：由子程序讀到，也要重跑", runAll(), "child", "maybe one pages");
put("p/b.html", "b");
expectRun("資料夾多一個檔：列過那個資料夾的測試要重跑", runAll(), "pages", "child maybe one");
put("js/later.js", "3");
expectRun("原本不存在的檔出現了", runAll(), "maybe", "child one pages");
put("js/two.js", "2 改"); put("README.md", "說明改");
expectRun("改沒有測試用到的檔：全部沿用", runAll(), "", "child maybe one pages");
put("tools/tests/one-test.js", 'require("fs").readFileSync("js/two.js")');
expectRun("改測試本身", runAll(), "one", "child maybe pages");

R.section("不該記的不記");
put("tools/tests/one-test.js", 'require("fs").readFileSync("js/two.js");process.exit(1)');
r = runAll();
R.ok(r.failed === "one" && r.status === 1, "失敗時結束代碼是 1");
R.ok(runAll().failed === "one", "失敗不會被快取，下次照樣重跑");
put("tools/tests/one-test.js", 'const fs=require("fs");fs.readFileSync("js/two.js");fs.writeFileSync("js/two.js","途中被改")');
r = runAll();
R.ok(r.ran === "one" && /沒有寫進紀錄簿.*js\/two\.js/.test(r.out), "測試進行中檔案被改，通過也不記錄", r.out.split("\n").find(l => /紀錄簿/.test(l)));
R.ok(runAll().ran === "one", "下一次還會再測");
put("tools/tests/one-test.js", 'require("fs").readFileSync("js/one.js")'); runAll();

R.section("CI 一律全測");
const before = fs.readFileSync(at("docs/test-ledger.json"), "utf8");
r = runAll({ CI: "true" });
expectRun("紀錄簿全部有效，CI 仍然每支都跑", r, "child maybe one pages", "");
R.ok(fs.readFileSync(at("docs/test-ledger.json"), "utf8") === before, "CI 不改紀錄簿，不會卡在「建置產物與版控一致」那一步");

R.section("分份跑：合起來剛好每支一次");
for (const parts of [1, 3, 6]) {
  const ran = [];
  for (let i = 1; i <= parts; i++) { const one = runAll({ CI: "true" }, ["--shard=" + i + "/" + parts]); ran.push(...one.ran.split(" ").filter(Boolean)); R.ok(one.status === 0, "第 " + i + "／" + parts + " 份結束代碼是 0"); }
  R.ok(ran.sort().join(" ") === "child maybe one pages", "分成 " + parts + " 份，不漏也不重複", ran.join(" "));
}
for (const bad of ["--shard", "--shard=0/4", "--shard=5/4", "--shard=a/b"]) {
  const one = runAll({ CI: "true" }, [bad]);
  R.ok(one.status === 2 && !one.ran, "寫錯的 " + bad + " 直接失敗，不會一支都沒跑卻顯示通過");
}

fs.rmSync(base, { recursive: true, force: true });
R.done();
