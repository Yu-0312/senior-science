/* sw.js — Service Worker（離線快取）
 *
 * 發佈流程：只要改 BUILD 一個字串即可。
 * 之前的寫法把版本號分別寫死在 index.html 與這份清單裡，兩邊很容易對不起來；
 * 一旦不同步，預先快取的就是永遠不會被請求到的網址，等於白做一次下載。
 */
const BUILD = "20261227-1658";
const CACHE = "physics-lab-" + BUILD;
/* Google Fonts 另放一個不隨 BUILD 清掉的快取：字型檔名含雜湊，不會過期，每次發版都清掉只是讓學生白白再下載一次 */
const CDN_CACHE = "physics-lab-cdn-v1";
/*
 * 同一個網域底下有兩個 Service Worker：中文版管 /，日文版管 /ja/，但快取放在同一個地方。
 * 以前啟用時是「不是我這一版的就刪」，所以在中文版按過「下載全部實驗」的人，
 * 只要打開日文版一次，存好的東西就整包不見：離線打不開，畫面上還寫著「已下載完成」。
 * 現在只清自己這個語言的舊版本，別人的（包括同網域的其他網站）都不碰。
 */
const isJa = name => name.startsWith("physics-lab-ja-");
const isMyOldCache = name => name.startsWith("physics-lab-") && name !== CACHE && name !== CDN_CACHE && isJa(name) === isJa(CACHE);
/* 「全部存好了」的記號，和檔案放在同一個快取裡：檔案被清掉，記號也跟著不見，頁面不會說錯 */
const READY = "offline-ready?v=" + BUILD;
/* 第三方快取的上限：中文字型切成上百個 unicode-range 檔，逛久了會一直累積，超過就從最舊的刪 */
const CDN_MAX_ENTRIES = 160;
async function trimCdnCache() {
  const cache = await caches.open(CDN_CACHE);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - CDN_MAX_ENTRIES)).map(k => cache.delete(k)));
}

const CORE = ["./", "index.html", "licensing.html", "manifest.json"];
const VERSIONED = [
  "css/style.css",
  "css/bench.css",
  "css/formula.css",
  "css/homework.css",
  "css/sheet.css",
  "js/site-config.js",
  "js/safe.js",
  "js/formula.js",
  "js/experiment-manifest.js",
  "js/curriculum.js",
  "js/advanced-curriculum.js",
  "js/comprehensive-curriculum.js",
  "js/extension-registry.js",
  "js/open-curriculum.js",
  "js/school-curriculum.js",
  "js/exam-curriculum.js",
  "js/question-bank.js",
  "js/practice.js",
  "js/homework.js",
  "js/search.js",
  "js/sim-core.js",
  "js/sim-bench.js",
  "js/sim-tools.js",
  "js/sim-insight.js",
  "js/sim-quiz.js",
  "js/sim-a11y.js",
  "js/sim-record.js",
  "js/sim-3d.js",
  "js/sim-tour.js",
  "js/qr.js",
  "js/sim-share.js",
  "js/sim-path.js",
  "js/sim-observe.js",
  "js/teaching-notes.js",
  "js/app.js",
];
const EXPERIMENTS = [
  "js/sim-apparatus.js",      // 器材繪製層：和實驗程式一樣延遲載入
  "js/experiments/kinematics.js",
  "js/experiments/newton.js",
  "js/experiments/momentum.js",
  "js/experiments/energy.js",
  "js/experiments/gravity.js",
  "js/experiments/shm.js",
  "js/experiments/thermal.js",
  "js/experiments/waves.js",
  "js/experiments/optics.js",
  "js/experiments/electric.js",
  "js/experiments/magnetism.js",
  "js/experiments/modern.js",
  "js/experiments/extended.js",
  "js/experiments/advanced.js",
  "js/experiments/comprehensive.js",
  "js/experiments/comprehensive-2.js",
  "js/experiments/open-labs.js",
  "js/experiments/circuit-sandbox.js",
  "js/experiments/school-labs.js",
  "js/experiments/metrology.js",
  "js/experiments/chase.js",
  "js/experiments/loop-track.js",
  "js/experiments/exam-gravity-waves.js",
  "js/experiments/exam-optics-thermal.js",
  "js/experiments/exam-electric.js",
  "js/experiments/exam-modern.js",
  // 練習題：打開那個模組的實驗才下載
  "js/questions/electric.js",
  "js/questions/energy.js",
  "js/questions/gravity.js",
  "js/questions/kinematics.js",
  "js/questions/magnetism.js",
  "js/questions/modern.js",
  "js/questions/momentum.js",
  "js/questions/newton.js",
  "js/questions/optics.js",
  "js/questions/shm.js",
  "js/questions/thermal.js",
  "js/questions/waves.js",
  // 立體器材：第一次打開有立體畫面的實驗才下載
  "js/vendor/three-lab.min.js",
  "js/lab3d/stage.js",
  "js/lab3d/parts.js",
  "js/lab3d/scenes-mech.js",
  "js/lab3d/scenes-wave.js",
  "js/lab3d/scenes-em.js",
  // 考題站起來：按下按鈕才下載
  "js/exam-cards.js",
  "js/sim-exam.js",
  // 自訂實驗室（lab.html）：只有打開那一頁才用得到，跟實驗程式一樣不在安裝時預載
  "css/lab.css",
  "js/lab/lab-engine.js",
  "js/lab/lab-circuit.js",
  "js/lab/lab-optics.js",
  "js/lab/lab-items.js",
  "js/lab/lab-app.js"
];

const ICONS = ["icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"];

/*
 * 安裝時只預先快取「每次都會用到」的核心；實驗程式不在其中。
 *
 * 原因：實驗檔共 485 KB，但學生一次只打開一個。若在安裝時全部抓下來，
 * 等於把剛剛靠延遲載入省下的流量又在背景花掉一次——對用行動網路的學生
 * 尤其不友善。實驗檔改由 fetch 處理器在真正被開啟時才快取；
 * 想要完整離線的使用者，可以在網站上主動按「下載全部實驗」。
 *
 * ICONS 也要帶版本號快取：圖示檔本身沒有 hash，
 * 網址若永遠是 icons/icon.svg，瀏覽器與 SW 會一直端出舊的燒瓶圖。
 */
const ASSETS = CORE
  .concat(VERSIONED.map(path => path + "?v=" + BUILD))
  .concat(ICONS.map(path => path + "?v=" + BUILD));
const EXPERIMENT_ASSETS = EXPERIMENTS.map(path => path + "?v=" + BUILD);
/*
 * 「下載全部實驗」時一起存的子站台：關卡挑戰版、自訂實驗室、全部實驗索引。
 * 以前只存實驗程式，按完之後離線打開關卡版，拿到的是套了錯誤路徑的首頁（見下方 fetch 的說明）。
 * 頁面本身不帶版本號（HTML 一律網路優先），它們引用的 css／js 要帶。
 */
const SUBAPP_PAGES = ["duo/", "duo/embed.html", "lab.html", "experiments.html"];
const SUBAPP_VERSIONED = ["duo/duo.css", "duo/duo.js"];
const OFFLINE_ASSETS = EXPERIMENT_ASSETS
  .concat(SUBAPP_VERSIONED.map(path => path + "?v=" + BUILD))
  .concat(SUBAPP_PAGES);

/*
 * 上一版是不是整套存過了？存過的人換版時要一起換，不然網站一更新，
 * 他存好的實驗就默默不見，等到沒有網路的教室才發現。
 * 記號是 2026-12 才有的；更早存的人沒有記號，看四個子頁面是不是都在。
 */
async function hadEverything() {
  for (const name of (await caches.keys()).filter(isMyOldCache)) {
    const old = await caches.open(name);
    if (await old.match("offline-ready", { ignoreSearch: true })) return true;
    const pages = await Promise.all(SUBAPP_PAGES.map(page => old.match(page)));
    if (pages.every(Boolean)) return true;
  }
  return false;
}

/* 把全部實驗存起來。回傳沒存到的檔案數；一個都沒漏才留下「全部存好了」的記號 */
async function saveEverything(cache, tell) {
  let done = 0, failed = 0;
  for (const asset of OFFLINE_ASSETS) {
    try { await cache.add(asset); } catch (e) { failed += 1; }   // 單一檔案失敗不中斷整體
    done += 1;
    if (tell) await tell({ type: "cache-progress", done, total: OFFLINE_ASSETS.length });
  }
  if (!failed) await cache.put(READY, new Response(BUILD));
  return failed;
}

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(async cache => {
      // 單一資源失敗（例如新增的檔案還沒上傳）不該讓整個 Service Worker 安裝失敗。
      await Promise.all(ASSETS.map(asset => cache.add(asset).catch(err => console.warn("預先快取略過", asset, err))));
      // 這一段是額外的好意：空間不夠之類的狀況，不能害新版裝不起來
      try { if (await hadEverything()) await saveEverything(cache); } catch (e) {}
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(isMyOldCache).map(k => caches.delete(k))))
      // 公式改由 js/formula.js 排之後用不到 MathJax：把以前存在學生裝置上的 2 MB 清掉
      .then(() => caches.open(CDN_CACHE)).then(cdn => cdn.keys().then(keys => Promise.all(keys.filter(k => /mathjax/i.test(k.url)).map(k => cdn.delete(k))))).catch(() => {})
      .then(() => self.clients.claim())
  );
});

/*
 * 使用者主動要求把全部實驗存起來離線用。
 * 由網頁透過 postMessage 觸發，完成後回報進度，避免使用者以為當掉了。
 */
self.addEventListener("message", event => {
  const data = event.data || {};
  if (data.type !== "cache-all-experiments") return;
  const tell = async message => (await self.clients.matchAll()).forEach(c => c.postMessage(message));
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => saveEverything(cache, tell))
      .then(failed => tell({ type: "cache-complete", total: OFFLINE_ASSETS.length, failed }))
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;

  let url;
  try { url = new URL(req.url); } catch (err) { return; }

  /*
   * 跨網域資源
   *
   * 以前是「網路優先、失敗看快取」，但從來沒有任何地方把它們寫進快取，
   * 所以離線時必定失敗：標題字型消失——主打離線可用的 PWA 一離線就變樣。
   *
   * 現在分兩種：
   *   - 內容不會變的（gstatic 字型檔）：快取優先，第一次抓到就存起來。
   *   - 字型 CSS（fonts.googleapis.com，同一個網址內容會依瀏覽器調整）：先給快取、背景更新。
   * 只存「成功且非不透明」的回應：不透明回應看不到狀態碼，可能把錯誤頁存起來，
   * 而且瀏覽器會把它當成好幾 MB 計入配額。
   */
  if (url.origin !== location.origin) {
    const immutable = url.hostname === "fonts.gstatic.com";
    const revalidate = url.hostname === "fonts.googleapis.com";
    if (!immutable && !revalidate) return;   // 其他第三方一律交給瀏覽器，不攔截
    const store = res => {
      if (res && res.ok && res.type !== "opaque") {
        const copy = res.clone();
        caches.open(CDN_CACHE).then(c => c.put(req, copy)).then(trimCdnCache).catch(() => {});
      }
      return res;
    };
    e.respondWith(caches.match(req).then(cached => {
      if (cached && immutable) return cached;
      const network = fetch(req).then(store).catch(() => cached);
      return cached || network;
    }));
    return;
  }

  /*
   * HTML：網路優先，離線才看快取。
   *
   * 快取的鍵不含查詢字串：這個站的頁面內容和 ?… 無關（路由走 #，關卡版的實驗台
   * embed.html?id=…&maxh=… 是同一份 HTML、參數由頁面自己讀）。以前連查詢字串一起當鍵，
   * 每個「實驗 × 視窗高度」各存一份 embed.html，快取只增不減；
   * 離線時網址只要有一個參數和當初不同就找不到，等於沒存。
   */
  if (req.mode === "navigate" || req.destination === "document") {
    const key = url.origin + url.pathname;
    e.respondWith(
      fetch(req).then(res => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(key).then(cached => cached || offlineFallback(url)))
    );
    return;
  }

  // 同網域靜態資源：快取優先。帶 ?v=<版本> 的網址內容不會變，有快取就不必再問一次網路；
  // 其餘（圖示、manifest）先給快取、背景更新（stale-while-revalidate）
  e.respondWith(
    caches.match(req).then(cached => {
      if (cached && url.searchParams.get("v") === BUILD) return cached;
      const network = fetch(req).then(res => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached || Response.error());
      return cached || network;
    })
  );
});

/*
 * 離線而且這一頁沒存過。
 *
 * 以前一律回首頁的 HTML。但瀏覽器的網址還是原本那一頁（例如 /p/pendulum.html、/duo/），
 * 首頁裡的相對路徑（css/style.css、js/app.js）就從那個目錄去找，全部落空：
 * 畫面是一頁沒有樣式、沒有內容的首頁，看起來像網站壞掉。
 * 只有「本來就是首頁」的網址才回首頁；其他頁面回一張說明，並給回首頁的連結。
 */
const PAGE_LANG = "zh-Hant";
function offlineFallback(url) {
  const scope = new URL(self.registration.scope);
  const isHome = url.pathname === scope.pathname || url.pathname === scope.pathname + "index.html";
  if (isHome) return caches.match(scope.href).then(home => home || offlinePage(scope.href));
  return offlinePage(scope.href);
}
function offlinePage(home) {
  const title = "目前沒有網路";
  const text = "這一頁還沒有存到這台裝置上，連上網路後再打開一次就可以了。已經開過的實驗在首頁仍然可以用。";
  const link = "回首頁";
  const html = '<!doctype html><html lang="' + PAGE_LANG + '"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><title>' + title + '</title>' +
    '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;box-sizing:border-box;' +
    'background:#eef2f8;color:#16202e;font-family:system-ui,-apple-system,sans-serif;line-height:1.8}' +
    'main{max-width:30em}h1{margin:0 0 8px;font-size:24px}p{margin:0 0 20px;color:#3d4b60}' +
    'a{display:inline-block;padding:10px 20px;border-radius:999px;background:#16202e;color:#fff;text-decoration:none;font-weight:700}' +
    '@media (prefers-color-scheme:dark){body{background:#13171c;color:#eaece8}p{color:#a6afa7}a{background:#eaece8;color:#13171c}}</style></head>' +
    '<body><main><h1>' + title + '</h1><p>' + text + '</p><a href="' + home + '">' + link + '</a></main></body></html>';
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
