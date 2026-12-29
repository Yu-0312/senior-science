/*
 * sw-test.js — 離線快取（sw.js、ja/sw.js）換版與換語言時，存好的東西不可以不見
 *
 * 由來（2026-12-27）：中文版和日文版各有一個 Service Worker，快取放在同一個網域底下。
 * 兩邊啟用時都是「不是我這一版的就刪」，所以：
 *   · 在中文版按過「下載全部實驗」，打開日文版一次，102 個檔案整包不見，斷網就打不開
 *   · 網站每更新一次，存過的實驗也一起不見，要再按一次；畫面上沒有任何提示
 *   · 下載到一半斷線，漏了幾個檔案，畫面照樣寫「完成」
 *
 * 這支把 sw.js 放進沙箱，換上假的 caches 與網路，直接觸發 install／activate／message。
 * 真的瀏覽器裡的完整流程（下載、換語言、換版、斷網）在 tools/shell-check.js。
 */
"use strict";
const fs = require("fs");
const vm = require("vm");
const { reporter } = require("./_lib.js");
const R = reporter();
const ORIGIN = "https://example.test";

/* 開一個假的瀏覽器環境。stores：快取名 → Map（網址 → 內容）；down：哪些網址連不上 */
function boot(file, stores, down) {
  const base = ORIGIN + "/" + file, sent = [], on = {};
  const source = fs.readFileSync(file, "utf8");
  const ids = JSON.parse(/const BENCH_IDS = (\[[^\n]*\]);/.exec(source)[1]).sort();
  const lang = file.startsWith("ja/") ? "ja" : "zh-Hant";
  const href = req => new URL(typeof req === "string" ? req : req.url, base).href;
  const open = async name => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return {
      match: async (req, opt) => {
        const want = href(req), bare = u => u.split("?")[0];
        const hit = [...m.keys()].find(u => u === want || (opt && opt.ignoreSearch && bare(u) === bare(want)));
        return hit ? m.get(hit) : undefined;
      },
      put: async (req, res) => { m.set(href(req), res); },
      add: async req => { const u = href(req); if (down && down(u)) throw new TypeError("連不上 " + u); m.set(u, "檔案"); },
      async addAll(reqs) { await Promise.all(reqs.map(req => this.add(req))); },
      keys: async () => [...m.keys()].map(url => ({ url })),
      delete: async req => m.delete(href(req))
    };
  };
  const self = {
    addEventListener: (type, fn) => { on[type] = fn; },
    skipWaiting: async () => {},
    registration: { scope: new URL("./", base).href },
    clients: { claim: async () => {}, matchAll: async () => [{ postMessage: m => sent.push(m) }] }
  };
  // 此處只測換版和下載狀態，真正的中日文頁面由 offline-test.js 核對。
  async function fetch(req) {
    const url = new URL(href(req));
    const match = /\/p\/reading-(\d+)\.json$/.exec(url.pathname);
    if (!match || url.searchParams.get("v") !== BUILD || down?.(url.href)) throw new Error("Unavailable " + url.href);
    const start = Number(match[1]) * 16, pages = {};
    for (const id of ids.slice(start, start + 16)) {
      for (const name of [id + ".html", "worksheet-" + id + ".html"]) {
        pages[name] = '<!doctype html><html lang="' + lang + '"><link rel="canonical" href="/p/' + name +
          '"><link href="../css/style.css?v=' + BUILD + '"><script src="../js/sheet.js?v=' + BUILD + '"></script></html>';
      }
    }
    return new Response(JSON.stringify(pages));
  }
  const sandbox = {
    self, URL, console: { warn() {}, log() {} }, location: { origin: ORIGIN },
    caches: { open, keys: async () => [...stores.keys()], delete: async k => stores.delete(k), match: async () => undefined },
    Response, fetch
  };
  vm.runInNewContext(source, sandbox, { filename: file });
  const fire = async (type, extra) => {
    const jobs = [];
    on[type](Object.assign({ source: { postMessage: m => sent.push(m) }, waitUntil: p => jobs.push(p) }, extra));
    await Promise.all(jobs);
  };
  const status = async () => {
    await fire("message", { data: { type: "cache-status" } });
    return sent.at(-1);
  };
  return { fire, sent, stores, status };
}
const BUILD = /BUILD\s*=\s*"([^"]+)"/.exec(fs.readFileSync("sw.js", "utf8"))[1];
const ZH = "physics-lab-" + BUILD, JA = "physics-lab-ja-" + BUILD, CDN = "physics-lab-cdn-v1";
const fill = (...names) => new Map(names.map(n => [n, new Map([[ORIGIN + "/x", "檔案"]])]));
const MARK = /\/offline-ready\?v=/;
const marked = store => !!store && [...store.keys()].some(u => MARK.test(u));

(async () => {
  R.section("啟用新版時，只清自己這個語言的舊快取");
  {
    const s = fill("physics-lab-v2", "physics-lab-20250101-1", ZH, "physics-lab-ja-20250101-1", JA, CDN, "別的網站");
    await boot("sw.js", s).fire("activate");
    R.ok(!s.has("physics-lab-v2") && !s.has("physics-lab-20250101-1"), "中文版：自己的舊版清掉");
    R.ok(s.has(JA) && s.has("physics-lab-ja-20250101-1"), "中文版：日文版存的東西留著");
    R.ok(s.has(ZH) && s.has(CDN) && s.has("別的網站"), "中文版：現在這一版、字型、同網域的其他網站都不碰");
  }
  {
    const s = fill("physics-lab-20250101-1", ZH, "physics-lab-ja-20250101-1", JA, CDN, "別的網站");
    await boot("ja/sw.js", s).fire("activate");
    R.ok(!s.has("physics-lab-ja-20250101-1"), "日文版：自己的舊版清掉");
    R.ok(s.has(ZH) && s.has("physics-lab-20250101-1"), "日文版：中文版存的東西留著");
    R.ok(s.has(JA) && s.has(CDN) && s.has("別的網站"), "日文版：現在這一版、字型、同網域的其他網站都不碰");
  }

  R.section("下載全部實驗");
  for (const [file, name] of [["sw.js", ZH], ["ja/sw.js", JA]]) {
    const w = boot(file, new Map());
    await w.fire("message", { data: { type: "cache-all-experiments" } });
    const last = w.sent[w.sent.length - 1];
    R.ok(marked(w.stores.get(name)) && last.type === "cache-complete" && last.failed === 0, file + "：全部存到，留下記號並回報完成", last.total + " 個檔案");
    // The two workers have separate caches. Test the actual URLs in each
    // cache, not just whether the worker downloaded its own stated total.
    R.ok(w.stores.get(name).has(ORIGIN + "/icons/photoelectric-09.webp?v=" + BUILD),
      file + " 快取專題館封面的半電壓讀數");
    for (const gallery of ["field", "benches"]) {
      const expected = fs.readdirSync("icons/" + gallery).filter(f => f.endsWith(".webp"))
        .map(f => ORIGIN + "/icons/" + gallery + "/" + f + "?v=" + BUILD).sort();
      const stored = [...w.stores.get(name).keys()].filter(u => u.includes("/icons/" + gallery + "/")).sort();
      R.ok(expected.length > 0 && JSON.stringify(stored) === JSON.stringify(expected),
        file + " 快取共用 " + gallery + " 圖片", stored.length + " / " + expected.length);
    }
  }
  {
    const w = boot("sw.js", new Map(), u => /\/experiments\/waves\.js|\/lab\.html/.test(u));
    await w.fire("message", { data: { type: "cache-all-experiments" } });
    const last = w.sent[w.sent.length - 1];
    R.ok(!marked(w.stores.get(ZH)) && last.type === "cache-complete" && last.failed === 2, "舊分頁中途有 2 個連不上：不留記號，照實回報漏了幾個", "failed = " + last.failed);
  }

  R.section("網站更新時，存過整套的人一起換新");
  const pages = ["/duo/", "/duo/embed.html", "/lab.html", "/experiments.html"];
  const oldCache = (prefix, urls) => new Map(urls.map(u => [ORIGIN + prefix + u, "舊的"]));
  for (const [file, key, prefix] of [["sw.js", ZH, ""], ["ja/sw.js", JA, "/ja"]]) {
    const previous = (urls, lang = prefix) => new Map([
      ["physics-lab-" + (lang ? "ja-" : "") + "20250101-1", oldCache(lang, urls)]
    ]);
    const marker = "/offline-ready?v=20250101-1";
    const cases = [
      ["上一版有記號", previous([marker]), true],
      ["更早存的，沒有記號，但四個子頁面都在", previous(pages), true],
      ["只是逛過其中三頁", previous(pages.slice(1)), false],
      ["三個舊子頁面加專題仍非整套", previous(pages.slice(1).concat("/missions.html")), false],
      ["存的是另一個語言", previous(pages.concat(marker), prefix ? "" : "/ja"), false],
      ["第一次來", new Map(), false]
    ];
    for (const [name, stores, want] of cases) {
      const w = boot(file, stores);
      await w.fire("install");
      const saved = stores.get(key), status = await w.status();
      const has = path => saved.has(ORIGIN + prefix + path);
      const reading = has("/js/sheet.js?v=" + BUILD) &&
        Array.from({ length: 15 }, (_, i) => has("/p/reading-" + i + ".json?v=" + BUILD)).every(Boolean);
      const actual = has("/js/experiments/shm.js?v=" + BUILD) && pages.every(has) &&
        has("/missions.html") && has("/js/missions/engine.js?v=" + BUILD);
      R.ok(marked(saved) === want && actual === want && reading === want && (status.done === status.total) === want,
        file + " " + name + (want ? "：安裝時整套重新存好" : "：不替他下載"), status.done + " / " + status.total);
    }
  }
  {
    const stores = new Map([["physics-lab-20250101-1", oldCache("", pages)]]);
    const w = boot("sw.js", stores, u => /\/js\/experiments\//.test(u));
    let installed = true;
    await w.fire("install").catch(() => { installed = false; });
    const status = await w.status();
    R.ok(installed && !marked(stores.get(ZH)) && status.done < status.total, "換到一半斷線：新版照樣裝得起來，只是不說「全部存好了」");
  }

  R.section("記號只供換版與舊分頁辨認，畫面以實際檔案為準");
  {
    const app = fs.readFileSync("js/app.js", "utf8");
    const w = boot("sw.js", new Map());
    await w.fire("message", { data: { type: "cache-all-experiments", build: BUILD } });
    const cache = w.stores.get(ZH);
    const removed = cache.delete(ORIGIN + "/offline-ready?v=" + BUILD);
    const status = await w.status();
    R.ok(removed && /type: "cache-status"/.test(app) && status.type === "cache-status" && status.done === status.total,
      "只移除舊分頁用的記號，檔案仍然完整");
    R.ok(!/pl-offline-cached/.test(app), "不再用 localStorage 記（快取被清掉它不知道，中日文版還共用）");
  }
  R.done();
})().catch(e => { console.error(e); process.exit(1); });
