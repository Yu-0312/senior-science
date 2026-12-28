/*
 * offline-test.js — 中文、日文兩個 Service Worker 在同一個網域運作。
 * 跑真正的 install、activate、message、fetch，只有網路和 Cache Storage 換成替身。
 */
"use strict";
const fs = require("fs");
const vm = require("vm");
const R = require("./_lib.js").reporter();
const origin = "https://lab.example";
const stores = new Map();
const requests = [];
let broken, noSpace, onlineHtml;

function worker(dir) {
  const scope = origin + "/" + dir;
  const handlers = {};
  const self = {
    registration: { scope }, clients: { claim() {} },
    addEventListener(type, handler) { handlers[type] = handler; },
    skipWaiting() { self.skipped = true; }
  };
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async name => stores.delete(name),
    match: async (key, { cacheName }) => stores.get(cacheName)?.get(key.url || key),
    async open(name) {
      if (noSpace) throw new Error("Cache unavailable");
      if (!stores.has(name)) stores.set(name, new Map());
      const files = stores.get(name);
      return {
        keys: async () => [...files.keys()].map(url => ({ url })),
        match: async key => files.get(key),
        put: async (key, response) => files.set(key, await response.text()),
        delete: async key => files.delete(key),
        async addAll(paths) {
          const urls = paths.map(asset => new URL(asset, scope));
          for (const url of urls) {
            requests.push(url.pathname);
            const file = url.pathname.replace(/\/$/, "/index.html").slice(1);
            if (url.pathname === broken || !fs.existsSync(file)) throw new Error("Missing " + file);
          }
          urls.forEach(url => files.set(url.href, url.pathname));
        },
        async add(path) { await this.addAll([path]); }
      };
    }
  };
  const fetch = async () => {
    if (!onlineHtml) throw new Error("Offline");
    return Object.defineProperty(new Response(onlineHtml), "type", { value: "basic" });
  };
  vm.runInNewContext(fs.readFileSync(dir + "sw.js", "utf8"), { self, URL, Response, location: { origin }, caches, fetch });
  async function emit(name, event = {}) {
    const tasks = [];
    let result;
    handlers[name]({ ...event, waitUntil: p => tasks.push(p), respondWith: p => { result = p; } });
    await Promise.all(tasks);
    return result;
  }
  async function message(type, build, urls) {
    const replies = [];
    await emit("message", { data: { type, build, urls }, source: { postMessage: m => replies.push(m) } });
    return replies.at(-1);
  }
  const visit = path => emit("fetch", { request: { url: scope + path, mode: "navigate", method: "GET" } });
  return { self, emit, visit, message };
}

// 讓 app 的版本核對邏輯與真正的 worker 訊息處理器互傳訊息。
async function handoff(worker, pageBuild) {
  const app = fs.readFileSync("js/app.js", "utf8");
  const source = /  function syncWorker\(\) \{[\s\S]*?\n  \}/.exec(app)[0];
  let notified = false, saved;
  const controller = {
    scriptURL: origin + "/sw.js",
    postMessage(data, ports) { saved = worker.emit("message", { data, ports, source: {} }); }
  };
  const page = {
    navigator: { serviceWorker: { controller } }, SITE: { build: pageBuild },
    document: { querySelectorAll: () => [{ src: origin + "/js/sim-core.js?v=" + pageBuild }], querySelector: () => null },
    location: { href: origin + "/#pendulum" }, MessageChannel, URL, setTimeout, clearTimeout,
    showUpdateNotice() { notified = true; }, checkingWorker: null, updatePending: false
  };
  await vm.runInNewContext(source + "\nsyncWorker(); checkingWorker;", page);
  await saved;
  return { notified, reload: page.updatePending };
}

(async () => {
  const zh = worker(""), ja = worker("ja/");
  const download = "cache-all-experiments";
  const other = "another-app";
  for (const name of [other, "physics-lab-20260101", "physics-lab-ja-20260101"]) stores.set(name, new Map());

  R.section("不完整的新版不能接管，換語言也不會清掉另一邊的快取");
  broken = "/js/app.js";
  const failed = await zh.emit("install").then(() => false, () => true);
  R.ok(failed && !zh.self.skipped && stores.has("physics-lab-20260101"), "核心下載中斷，原版本仍在");
  broken = null;
  await zh.emit("install");
  await zh.emit("activate");
  R.ok(!stores.has("physics-lab-20260101") && stores.has("physics-lab-ja-20260101") && stores.has(other),
    "中文只清掉中文舊版");
  R.ok(!requests.some(p => /\/js\/(?:sim-|experiments\/|questions\/)|\/css\/bench\.css/.test(p)), "只開首頁不會下載實驗引擎、實驗和題庫");
  R.ok(await zh.visit("index.html?from=class") === "/index.html", "離線書籤忽略追蹤參數");

  R.section("同一個 worker 網址，分頁版本不一定相同");
  const { build } = await zh.message("cache-status");
  requests.length = 0;
  const old = await handoff(zh, "old");
  R.ok(old.notified && old.reload && !requests.length, "舊版分頁只提示更新，不補存過期的腳本");
  const fresh = await handoff(zh, build);
  R.ok(!fresh.notified && !fresh.reload && requests.join() === "/js/sim-core.js", "新版分頁保留剛開過的引擎，不提示或觸發重整");
  onlineHtml = '<link href="css/style.css?v=next">';
  R.ok((await zh.visit("index.html")).status === 200, "連線時仍可讀到最新頁面");
  await zh.visit("lab.html");
  onlineHtml = null;
  R.ok(await zh.visit("index.html") === "/index.html" && (await zh.visit("lab.html")).status === 503,
    "另一版本的 HTML 不能覆蓋舊版入口或混進這一版的快取");
  const current = '<link href="css/lab.css?v=' + build + '">';
  onlineHtml = current;
  await zh.visit("lab.html");
  onlineHtml = null;
  R.ok(await zh.visit("lab.html") === current, "相同版本的 HTML 仍可補存並離線重開");

  R.section("補存範圍與中斷重試");
  const urls = ["js/sim-core.js", "css/bench.css", "js/experiments/optics.js", "js/questions/optics.js",
    "js/app.js", "ja/js/sim-core.js", "other.js"].map(path => origin + "/" + path + "?v=" + build);
  urls.push(origin + "/js/sim-path.js?v=old", "https://other.example/js/sim-path.js?v=" + build);
  requests.length = 0;
  await zh.message("cache-visited", "old", urls);
  R.ok(!requests.length, "舊分頁不會下載新版檔案");
  broken = "/js/questions/optics.js";
  await zh.message("cache-visited", build, urls);
  R.ok(requests.slice().sort().join() === urls.slice(1, 4).map(u => new URL(u).pathname).sort().join(),
    "已存、非當前版本、其他語言、跨網域或清單外的網址全部略過");
  requests.length = 0;
  broken = null;
  await zh.message("cache-visited", build, urls);
  R.ok(requests.join() === "/js/questions/optics.js", "補存的題庫失敗不影響其他資源，下次只抓缺少的檔案");

  R.section("失敗、重試與同時下載");
  broken = "/js/experiments/shm.js";
  requests.length = 0;
  const [a, b] = await Promise.all([zh.message(download, build), zh.message(download, build)]);
  R.ok([a, b].every(m => m.type === "cache-error" && m.done === m.total - 1), "漏一個檔案，兩個分頁都收到確實的進度與失敗訊息");
  R.ok(requests.filter(p => p === broken).length === 1, "同時按下載只抓一次");
  requests.length = 0;
  broken = null;
  const retry = await zh.message(download, build);
  R.ok(retry.type === "cache-complete" && requests.join() === "/js/experiments/shm.js", "重試只補缺少的實驗");
  R.ok(await zh.visit("duo/index.html") === "/duo/", "關卡入口的 index.html 和目錄網址相通");
  R.ok(await zh.visit("lessons.html") === "/lessons.html", "完整離線下載包含教師示範課");
  R.ok(await zh.visit("missions.html") === "/missions.html" && await zh.emit("fetch", { request: { url: origin + "/js/missions/engine.js?v=" + build, mode: "no-cors", method: "GET" } }) === "/js/missions/engine.js", "專題任務館與判定程式可離線讀取");
  for(const name of ["studio","studio-view","mech-studio","wave-studio","em-studio"]){
    const path = "/js/missions/" + name + ".js";
    R.ok(await zh.emit("fetch", {request:{url:origin+path+"?v="+build,mode:"no-cors",method:"GET"}}) === path,"實作工作台可離線讀取 " + name);
  }
  R.ok(await zh.visit("duo/embed.html?id=pendulum&maxh=500") === "/duo/embed.html", "關卡實驗台不受參數影響");
  noSpace = true;
  R.ok((await zh.message(download, build)).type === "cache-error", "無法開啟儲存空間也會結束下載並回報失敗");
  noSpace = false;

  R.section("兩種語言可以各自下載、同時離線使用");
  await ja.emit("install");
  await ja.emit("activate");
  R.ok(!stores.has("physics-lab-ja-20260101") && stores.has(other) && await zh.visit("lab.html") === current,
    "日文只清掉日文舊版，中文實驗室仍可離線使用");
  const before = await ja.message("cache-status");
  R.ok(before.done < before.total, "日文版不會誤報下載完成");
  requests.length = 0;
  await ja.message(download, "outdated");
  R.ok(!requests.length, "舊頁面不會啟動新版下載");
  const result = await ja.message(download, build);
  R.ok(result.type === "cache-complete" && await ja.visit("lab.html") === "/ja/lab.html" &&
    requests.includes("/js/vendor/three-lab.min.js"), "日文版清單含正確的共用 3D 程式與子站");
  const page = await ja.visit("p/pendulum.html");
  R.ok(page.status === 503 && (await page.text()).includes('href="' + origin + '/ja/"'), "未存過的日文說明頁導回日文首頁");
  const cache = stores.get("physics-lab-" + retry.build);
  cache.delete(origin + "/index.html");
  const status = await zh.message("cache-status");
  R.ok(cache.has(origin + "/offline-ready?v=" + build) && status.done === status.total - 1 &&
    (await ja.message("cache-status")).done === result.total, "即使還有完成記號，刪掉一個核心檔案就能偵測缺檔，日文版不受影響");
  requests.length = 0;
  const repaired = await zh.message(download, build);
  R.ok(repaired.done === repaired.total && requests.join() === "/index.html", "修復時只需補回缺少的核心檔案");
  R.done();
})().catch(e => { console.error(e); process.exit(1); });
