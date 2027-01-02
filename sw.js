/* sw.js — Service Worker（離線快取）
 *
 * 發佈流程：只要改 BUILD 一個字串即可。
 * 之前的寫法把版本號分別寫死在 index.html 與這份清單裡，兩邊很容易對不起來；
 * 一旦不同步，預先快取的就是永遠不會被請求到的網址，等於白做一次下載。
 */
const BUILD = "20270103-0228";
const PAGE_LANG = "zh-Hant";
const PREFIX = PAGE_LANG === "ja" ? "physics-lab-ja-" : "physics-lab-";
const CACHE = PREFIX + BUILD;
const READY = new URL("offline-ready?v=" + BUILD, self.registration.scope).href;
/* Google Fonts 另放一個不隨 BUILD 清掉的快取：字型檔名含雜湊，不會過期，每次發版都清掉只是讓學生白白再下載一次 */
const CDN_CACHE = "physics-lab-cdn-v1";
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
  "css/homework.css", "css/learning-file.css",
  "css/sheet.css",
  "js/site-config.js",
  "js/missions/instruments.js",
  "js/home-bench.js",
  "js/workspace.js", "js/work-log-reader.js",
  "css/workspace.css",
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
  "js/homework.js",
  "js/search.js",
  "js/app.js",
  "js/learning-file.js",
];
const EXPERIMENTS = [
  // 首頁與搜尋用不到模擬引擎。使用時才存，或由「下載全部實驗」一次存好。
  "css/bench.css",
  "css/teaching.css",
  "css/formula.css",
  "js/question-bank.js",
  "js/duo-progress.js",
  "js/practice.js",
  "js/sim-core.js",
  "js/sim-bench.js",
  "js/sim-tools.js",
  "js/sim-insight.js",
  "js/sim-quiz.js",
  "js/sim-a11y.js",
  "js/sim-record.js",
  "js/sim-3d.js",
  "js/sim-board.js",
  "js/sim-tour.js",
  "js/sim-explore.js",
  "js/explore-checks.js",
  "js/teacher-moments.js",
  "js/teacher-presets.js",
  "js/teacher-lesson.js",
  "css/threshold.css",
  "js/threshold/model.js",
  "js/threshold/optics.js",
  "js/threshold/dark.js",
  "js/threshold/extensions.js",
  "js/threshold/room.js",
  "js/threshold/rig.js",
  "js/teacher-guide.js",
  "js/teacher-stage.js",
  "js/teacher-questions.js",
  "js/teacher-index.js",
  "css/lesson.css",
  "css/explore.css",
  "js/qr.js",
  "js/sim-share.js",
  "js/sim-path.js",
  "js/sim-observe.js",
  "js/teaching-cards.js",
  "js/teaching-notes.js",
  "js/sim-apparatus.js",      // 器材繪製層：和實驗程式一樣延遲載入
  "js/experiments/kinematics.js",
  "js/experiments/newton.js",
  "js/experiments/force-systems.js",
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
  "js/experiments/extended-fields.js",
  "js/experiments/advanced.js",
  "js/experiments/advanced-fields.js",
  "js/experiments/comprehensive.js",
  "js/experiments/fluid-statics.js",
  "js/experiments/comprehensive-2.js",
  "js/experiments/comprehensive-3.js",
  "js/experiments/open-labs.js",
  "js/experiments/geiger.js",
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
  "js/lab3d/light-classroom.js",
  "js/lab3d/light-workbench.js",
  "js/lab3d/light-threshold.js",
  "js/lab3d/parts.js",
  "js/lab3d/board-mech.js", "js/lab3d/board-wave.js",
  "js/lab3d/board-em.js", "js/lab3d/board-focus.js",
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
  "js/lab/lab-geometry.js",
  "js/lab/lab-space.js",
  "js/lab/lab-app.js"
];

const ICONS = ["icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"];

/*
 * 安裝時只預先快取「每次都會用到」的核心；實驗程式不在其中。
 *
 * 學生一次只打開一個實驗。若在安裝時全部抓下來，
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
const SUBAPP_PAGES = ["missions.html", "duo/", "duo/embed.html", "lab.html", "experiments.html"];
const SUBAPP_VERSIONED = [
  "css/volume.css", "css/catalog.css", "js/catalog-filter.js", "js/sheet.js", "js/missions/work-log.js",
  "js/missions/studio-index.js", "js/missions/inspector.js", "js/missions/part-notes.js", "js/missions/bench-pins.js",
  "js/missions/mech-solids.js", "js/missions/wave-solids.js", "js/missions/em-solids.js",
  "js/missions/spatial.js", "js/missions/volume.js", "js/missions/hardware.js", "js/missions/focus-solids.js",
  "js/missions/studio.js", "js/missions/mech-studio.js", "js/missions/wave-studio.js", "js/missions/em-studio.js", "js/missions/studio-view.js",
  "css/measure.css", "js/missions/measure.js", "js/missions/measure-questions.js", "js/missions/measure-space.js",
  "css/inquiry.css", "js/missions/inquiry.js", "js/missions/inquiry-index.js", "js/missions/inquiry-view.js", "js/missions/inquiry-journal.js",
  "js/missions/pair-mech.js", "js/missions/pair-wave.js", "js/missions/pair-em.js",
  "js/missions/anchor-mech.js", "js/missions/anchor-wave.js", "js/missions/anchor-em.js",
  "js/missions/projection-mech.js", "js/missions/projection-wave.js", "js/missions/projection-em.js",
  "js/missions/consequence.js", "js/missions/consequence-mech.js", "js/missions/consequence-wave.js", "js/missions/consequence-em.js",
  "js/missions/inquiry-paths.js", "js/missions/inquiry-ideas.js",
  "js/missions/inquiry-mech-kit.js", "js/missions/inquiry-mech-1.js", "js/missions/inquiry-mech-2.js", "js/missions/inquiry-mech-3.js",
  "js/missions/inquiry-wave-kit.js", "js/missions/inquiry-wave-1.js", "js/missions/inquiry-wave-2.js", "js/missions/inquiry-wave-3.js",
  "js/missions/inquiry-em-kit.js", "js/missions/inquiry-em-1.js", "js/missions/inquiry-em-2.js", "js/missions/inquiry-em-3.js",
  "js/missions/measure-mech-kit.js", "js/missions/measure-mech-1.js", "js/missions/measure-mech-2.js", "js/missions/measure-mech-3.js",
  "js/missions/measure-wave-kit.js", "js/missions/measure-wave-1.js", "js/missions/measure-wave-2.js", "js/missions/measure-wave-3.js",
  "js/missions/measure-em-kit.js", "js/missions/measure-em-1.js", "js/missions/measure-em-2.js", "js/missions/measure-em-3.js",
  "js/missions/scene.js", "js/missions/mech-scene.js", "js/missions/wave-scene.js", "js/missions/em-scene.js",
  "css/missions.css", "js/missions/engine.js", "js/missions/catalog.js",
  "css/field.css", "js/missions/field.js", "js/missions/field-view.js", "js/missions/field-shelf.js",
  "js/missions/field-space.js", "js/missions/field-index.js", "js/missions/field-prior.js",
  "js/missions/field-forecast-guide.js",
  "js/missions/field-mech-signal-guide.js", "js/missions/field-mech-limit-guide.js", "js/missions/field-mech-control-guide.js",
  "js/missions/field-wave-signal-guide.js", "js/missions/field-wave-limit-guide.js", "js/missions/field-wave-control-guide.js",
  "js/missions/field-em-signal-guide.js", "js/missions/field-em-limit-guide.js", "js/missions/field-em-control-guide.js",
  "js/missions/field-forecast-solids.js",
  "js/missions/field-mech-signal-solids.js", "js/missions/field-mech-limit-solids.js", "js/missions/field-mech-control-solids.js",
  "js/missions/field-wave-signal-solids.js", "js/missions/field-wave-limit-solids.js", "js/missions/field-wave-control-solids.js",
  "js/missions/field-em-signal-solids.js", "js/missions/field-em-limit-solids.js", "js/missions/field-em-control-solids.js",
  "js/missions/field-forecast.js",
  "js/missions/field-mech-signal.js", "js/missions/field-mech-limit.js", "js/missions/field-mech-control.js",
  "js/missions/field-wave-signal.js", "js/missions/field-wave-limit.js", "js/missions/field-wave-control.js",
  "js/missions/field-em-signal.js", "js/missions/field-em-limit.js", "js/missions/field-em-control.js",
  "js/missions/mech.js", "js/missions/wave.js", "js/missions/em.js", "js/missions/plot.js", "js/missions/ui.js",
  "duo/duo.css", "duo/duo.js"];
// Generated from instruments.js by tools/build-static.js. Both locales use
// the same unlabelled pictures. They are fetched only when seen or requested.
const BENCH_IDS = ["ac-generator","air-column-resonance","ampere-force","angular-momentum","antenna-resonance","apparent-depth","apparent-weight","atmospheric-pressure","atom-structure","atwood","ballistic-pendulum","banked-curve","beats","bernoulli","biot-savart-axis","blackbody","bode-low-pass","bohr-hydrogen","brewster-angle","brownian-diffusion","buoyancy","calorimetry-mixing","camera-exposure","capacitor","cathode-ray-em","cavendish-balance","center-of-mass","centripetal","chase-and-meet","circuit-sandbox","circular","closed-circuit-emf","coil-torque","collision","collision2d","compass-field","conical-pendulum","conservative","contact-pressure","continuity-hydraulic","conveyor-friction","coulomb","coupled-oscillators","critical-angle","crumple-zone","current-balance","current-field","cyclotron-frequency","damped-oscillation","dc-motor","density-lab","diffraction","diode-rectifier","dispersion","doppler","double-slit","e-deflection","echo-ultrasound","eddy-current","electric-heating","electric-potential","electrolysis","electromagnet","electrostatic-induction","electrostatic-shield","em-polarization","em-spectrum","energy-forms","energy-track","equipotential-mapping","fiber-optics","fizeau-light-speed","force-table","force-time-profile","four-stroke-engine","freefall","fresnel-diffraction","friction","friction-thermal","gas","gas-laws","geiger-statistics","grating","halflife","hall-effect","heat","heat-conduction","heat-engine-principle","heat-transfer","hookes-law","household-circuit","human-eye","hydroelectric-power","hydrostatic-pressure","impulse","incline","incline-applied-force","incline-friction-coefficient","induction","inertia","iv-measurement","kepler-orbits","kirchhoff","lens","lens-combination","lens-displacement","lens-focal-measurement","lenz","lever-machine","loop-track","lorentz","malus-law","mass-energy","mass-spec","matter-wave","measurement-error","metal-specific-heat","meter-loading","millikan","mirror","momentum-cons","motion-sensor","motional-emf","multistage-rocket","mutual-induction","newton-cooling","newton2","newton3","noise-barrier","nuclear-chain-reaction","ohms","optical-instruments","oscilloscope","parallel-plate-capacitor","pendulum","pendulum-measure-g","phase-change","photoelectric","photometry-inverse-square","physical-pendulum","plane-mirror","polarization","potential","power-lab","prism-spectrometer","projectile","pulley-system","radiation-shielding","rail-rods","rc-timer","reaction-time","recoil","reflection-boundary","refraction-slab","relative-motion","resistance-vs-temperature","resistors","resonance","resonance-phase-lag","resonance-tube","resonance-tube-sound-speed","rgb-color-mixing","ripple-tank","rl-transient","rlc-resonance","rocket-equation","rolling-motion","rope-over-edge","rotation","rotation-dynamics","rutherford","satellite-orbit","seismic-triangulation","seismic-waves","semiconductor-led","shadow-pinhole","shm-energy","simple-machine-efficiency","skateboard-push","snell","solar-cell","solenoid-field","sound-intensity","sound-interference","sound-properties","sound-vacuum","spectroscopy","spring","spring-measure-k","spring-scale-buoyancy","spring-series-parallel","stacked-block-friction","standing-wave","string-harmonic-spectrum","string-wave-speed","superposition","surface-tension","table-hanger","tangent-galvanometer","terminal-velocity","thermal-expansion","thermo1","thin-film","ticker-tape","torque-equilibrium","torsion-pendulum","transformer","triboelectric","truss-bridge","two-rope-equilibrium","u-tube-manometer","uniform-accel","vernier-micrometer","vertical-circle","viscosity-reynolds","voltage-divider","wall-friction","water-rocket","wave-types","wheatstone","wind-turbine","wire-resistivity","work-angle","work-energy","work-power","x-ray-tube"];
// 靜態介紹與互動學習單依實驗 id 分包。排序及每包數量與 tools/build-static.js 一致。
// 安裝首頁時不下載，離線只需讀取當前頁面所在的一包。
const FIELD_PLANES = [];
const READING_SIZE = 16;
const READING_IDS = BENCH_IDS.slice().sort();
const READING_ROOT = new URL("p/", self.registration.scope).href;
const READING_ASSETS = Array.from({ length: Math.ceil(READING_IDS.length / READING_SIZE) },
  (_, i) => READING_ROOT + "reading-" + i + ".json?v=" + BUILD);
const OFFLINE_ASSETS = ASSETS.concat(EXPERIMENT_ASSETS)
  .concat(SUBAPP_VERSIONED.map(path => path + "?v=" + BUILD))
  .concat(SUBAPP_PAGES)
  .concat(READING_ASSETS)
  .concat([(PAGE_LANG === "ja" ? "../" : "") + "icons/photoelectric-09.webp?v=" + BUILD])
  .concat(BENCH_IDS.map(id => (PAGE_LANG === "ja" ? "../" : "") + "icons/benches/" + id + ".webp?v=" + BUILD))
  .concat(Array.from({length: Math.ceil(BENCH_IDS.length / 20)}, (_, i) =>
    (PAGE_LANG === "ja" ? "../" : "") + "icons/inquiry/set-" + i + ".webp?v=" + BUILD))
  .concat(Array.from({length: Math.ceil(226 / 20)}, (_, i) =>
    (PAGE_LANG === "ja" ? "../" : "") + "icons/applications/set-" + i + ".webp?v=" + BUILD))
  .concat(BENCH_IDS.filter(id => !FIELD_PLANES.includes(id)).map(id =>
    (PAGE_LANG === "ja" ? "../" : "") + "icons/field/" + id + ".webp?v=" + BUILD))
  .concat(PAGE_LANG === "ja" ? [] : ["lessons.html"])
  .map(path => new URL(path, self.registration.scope).href);

// 同一網域的不同 scope 共用 Cache Storage。中文版的前綴還包含日文與 CDN，要排除。
const obsolete = name => name !== CACHE && name.startsWith(PREFIX) &&
  !name.startsWith("physics-lab-cdn-") && (PAGE_LANG === "ja" || !name.startsWith("physics-lab-ja-"));

// 舊版的完成記號只用來判斷換版時要不要整套下載。更早的版本沒有記號，改看四個子頁面。
async function hadEverything() {
  const marker = new URL("offline-ready?v=", self.registration.scope).href;
  // 固定比對當時可下載的四頁。新增的專題等頁面不可能出現在早期快取中。
  const pages = ["duo/", "duo/embed.html", "lab.html", "experiments.html"]
    .map(path => new URL(path, self.registration.scope).href);
  for (const name of (await caches.keys()).filter(obsolete)) {
    const old = await caches.open(name);
    const keys = new Set((await old.keys()).map(req => req.url));
    if (pages.every(page => keys.has(page)) || [...keys].some(url => url.startsWith(marker))) return true;
  }
  return false;
}

// A Response body is already decoded. Keep its policy and content type,
// without carrying over the compressed wire size or compression headers.
function copyHtml(cached) {
  const html = new Response(cached.body, cached);
  html.headers.delete("Content-Encoding");
  html.headers.delete("Content-Length");
  return html;
}

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(async cache => {
    // 核心下載中斷不能取代舊版；其餘資源若有缺漏，仍可進站只補缺少的部分。
    // Both entry URLs serve this scope's index. Avoid downloading the
    // shell twice. A redirect could point to a different page, so in that
    // case keep the server's separate response for the directory.
    await cache.addAll(ASSETS.filter(path => path !== "./"));
    const scope = self.registration.scope;
    const index = new URL("index.html", scope).href;
    const page = await cache.match(index);
    if (page?.url === index && !page.redirected) {
      await cache.put(scope, copyHtml(page));
    } else {
      await cache.add("./");
    }
    try { if (await hadEverything()) await downloadAll(); } catch (e) {}
    await self.skipWaiting();
  }));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(obsolete).map(k => caches.delete(k))))
      // 公式改由 js/formula.js 排之後用不到 MathJax：把以前存在學生裝置上的 2 MB 清掉
      .then(() => caches.open(CDN_CACHE)).then(cdn => cdn.keys().then(keys => Promise.all(keys.filter(k => /mathjax/i.test(k.url)).map(k => cdn.delete(k))))).catch(() => {})
      .then(() => self.clients.claim())
  );
});

/*
 * 以這個語言、版本實際存好的網址為準，連核心也要查。只列鍵，不把檔案內容讀進記憶體。
 * 手機中途斷線、儲存空間不足或使用者清過快取，重試只會補缺少的檔案。
 */
async function missingAssets(cache) {
  const saved = new Set((await cache.keys()).map(req => req.url));
  return OFFLINE_ASSETS.filter(url => !saved.has(url));
}

// 伺服器可能以 HTTP 200 回傳舊版檔案、錯誤頁或不完整的包。
// 先核對裡面每一頁，再寫入快取，避免讓下載進度誤報完成。
function validReading(html, name) {
  return typeof html === "string" && /^<!doctype html>/i.test(html) &&
    html.includes('<html lang="' + PAGE_LANG + '"') && html.includes('/p/' + name + '"') &&
    html.includes('../css/style.css?v=' + BUILD + '"') &&
    (!name.startsWith("worksheet-") || html.includes('../js/sheet.js?v=' + BUILD + '"'));
}
async function readBundle(response, index) {
  if (response.status !== 200) throw new Error("Reading download failed");
  const data = await response.json();
  const ids = READING_IDS.slice(index * READING_SIZE, (index + 1) * READING_SIZE);
  if (!data || Object.keys(data).length !== ids.length * 2 ||
      !ids.every(id => [id + ".html", "worksheet-" + id + ".html"].every(name => validReading(data[name], name)))) {
    throw new Error("Invalid reading bundle");
  }
  return data;
}
async function addAsset(cache, url) {
  const index = READING_ASSETS.indexOf(url);
  if (index < 0) return cache.add(url);
  const response = await fetch(url, { cache: "no-cache" });
  await readBundle(response.clone(), index);
  await cache.put(url, response);
}

const total = OFFLINE_ASSETS.length;
const downloads = new Set();
let pending;
async function downloadAll() {
  const cache = await caches.open(CACHE);
  const missing = await missingAssets(cache);
  let done = total - missing.length;
  async function next() {
    while (missing.length) {
      const url = missing.pop();
      try { await addAsset(cache, url); } catch (e) { continue; }
      done++;
      downloads.forEach(client => client.postMessage({ type: "cache-progress", build: BUILD, done, total }));
    }
  }
  await Promise.all(Array.from({ length: 4 }, next));
  const saved = total - (await missingAssets(cache)).length;
  // 記號供舊分頁與後續版本辨認。新版介面始終核對實際檔案，記號本身不算一筆。
  if (saved === total) await cache.put(READY, new Response(BUILD)).catch(() => {});
  else await cache.delete(READY).catch(() => {});
  return saved;
}
self.addEventListener("message", event => {
  const data = event.data || {};
  const client = event.source;
  if (client && data.type === "cache-visited") {
    // 接管的當下先回覆版本。分頁可能已拿到新版 HTML，也可能還在舊引擎上操作。
    if (event.ports && event.ports[0]) event.ports[0].postMessage(BUILD);
    if (data.build !== BUILD || !Array.isArray(data.urls)) return;
    // 只接受此語言和版本原來就允許離線的網址。沿用瀏覽器的 HTTP 快取，單檔失敗不影響其餘檔案。
    const used = new Set(data.urls);
    event.waitUntil(caches.open(CACHE).then(async cache => {
      const missing = await missingAssets(cache);
      await Promise.allSettled(missing.filter(url => used.has(url)).map(url => addAsset(cache, url)));
    }).catch(() => {}));
    return;
  }
  if (!client || (data.type !== "cache-status" && data.type !== "cache-all-experiments")) return;
  const reply = (type, done) => client.postMessage({ type, build: BUILD, done, total, failed: total - done });
  if (data.type === "cache-status" || (data.build && data.build !== BUILD)) {
    event.waitUntil(caches.open(CACHE).then(missingAssets).then(
      missing => reply("cache-status", total - missing.length), () => reply("cache-error", 0)));
    return;
  }
  // 同時按下載的分頁共用一份工作；只有按過的分頁才會收到進度。
  downloads.add(client);
  if (!pending) pending = downloadAll().finally(() => { pending = null; downloads.clear(); });
  // 舊分頁沒有帶 build，仍用 cache-complete 的 failed 欄位來解鎖重試。
  const finish = done => reply(done === total || !data.build ? "cache-complete" : "cache-error", done);
  event.waitUntil(pending.then(finish, () => finish(0)));
});

// 不跨版本或跨語言拿檔案。瀏覽器拒絕讀取快取時，仍可走網路。
const lookup = (key, cacheName = CACHE) => caches.match(key, { cacheName }).catch(() => undefined);

// 先使用同語系、同版號的完整包。未下載或檔案損壞時仍可開啟單獨存過的頁面。
async function cachedPage(key) {
  if (key.startsWith(READING_ROOT)) {
    const name = key.slice(READING_ROOT.length);
    const match = /^(?:worksheet-)?([a-z0-9-]+)\.html$/.exec(name);
    const i = match ? READING_IDS.indexOf(match[1]) : -1;
    if (i >= 0) {
      const index = Math.floor(i / READING_SIZE), url = READING_ASSETS[index];
      const bundle = await lookup(url);
      if (bundle) {
        try {
          const pages = await readBundle(bundle, index);
          return new Response(pages[name], { headers: {
            "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin"
          } });
        } catch (e) {
          // 下次下載只補這一包，不能把壞檔繼續算在已下載裡。
          await caches.open(CACHE).then(cache => cache.delete(url)).catch(() => {});
        }
      }
    }
  }
  const cached = await lookup(key);
  const scope = self.registration.scope;
  if (cached?.headers && (key === scope || key === scope + "index.html")) {
    // A browser can report online when only the local network is up.
    // Tell the app that the network-first navigation actually fell back.
    const page = copyHtml(cached);
    page.headers.append("Server-Timing", "pl-offline");
    return page;
  }
  return cached;
}

// 網路回來的 HTML 可能已換版，但新版安裝若中斷，舊版的離線入口仍要能開。
// 同一版本的頁面只存一次，首次補存才讀正文核對各頁都有的樣式表版本。
async function storePage(cache, key, response) {
  if (await cache.match(key)) return;
  const html = await response.clone().text();
  if (html.includes('.css?v=' + BUILD + '"')) await cache.put(key, response);
}

// 網路一回應就交給頁面，背景寫入則由 waitUntil 保護，避免使用者換頁時被中斷。
function fetchAndStore(event, key, name = CACHE, accept) {
  let save;
  const network = fetch(event.request).then(res => {
    if (accept && !accept(res)) throw new TypeError("Unexpected response");
    const cdn = name === CDN_CACHE;
    if (res.status === 200 && (cdn ? res.type !== "opaque" : res.type === "basic")) {
      const copy = res.clone();
      // 導覽用去掉參數的網址作鍵，其他資源則直接用 Request。
      save = caches.open(name).then(cache => typeof key === "string" ? storePage(cache, key, copy) : cache.put(key, copy));
      if (cdn) save = save.then(trimCdnCache);
    }
    return res;
  });
  event.waitUntil(network.then(() => save).catch(() => {}));
  return network;
}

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
    e.respondWith(lookup(req, CDN_CACHE).then(cached => {
      if (cached && immutable) return cached;
      // A captive portal may return its login page with HTTP 200.
      const style = res => res.ok && /^text\/css(?:\s*;|$)/i.test(res.headers.get("Content-Type") || "");
      if (revalidate && cached && !style(cached)) cached = null;
      // Old documents may still request a font sheet without a connection.
      // Use a valid, non-cacheable empty style sheet if the font host fails.
      const fallback = () => cached || (revalidate ? new Response("", {
        headers: { "Content-Type": "text/css; charset=utf-8", "Cache-Control": "no-store" }
      }) : Response.error());
      if (self.navigator?.onLine === false) return fallback();
      const network = fetchAndStore(e, req, CDN_CACHE, revalidate && style).catch(fallback);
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
      fetchAndStore(e, key).then(res => res.status >= 500 ? cachedPage(key).then(cached => cached || res) : res)
        .catch(() => cachedPage(key).then(cached => cached || offlineFallback(url)))
    );
    return;
  }

  // 直接索取 JSON 時不可跳過 addAsset 的核對而寫入完整包。
  if (READING_ASSETS.includes(req.url)) {
    e.respondWith(lookup(req).then(cached => cached || fetch(req)));
    return;
  }

  // 同網域靜態資源：快取優先。帶 ?v=<版本> 的網址內容不會變，有快取就不必再問一次網路；
  // 其餘（圖示、manifest）先給快取、背景更新（stale-while-revalidate）
  e.respondWith(
    lookup(req).then(cached => {
      if (cached && url.searchParams.get("v") === BUILD) return cached;
      const network = fetchAndStore(e, req).catch(() => cached || Response.error());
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
function offlineFallback(url) {
  const scope = new URL(self.registration.scope);
  // 關卡入口的 /duo/ 與 /duo/index.html 是同一頁，離線時也接受書籤裡的寫法。
  for (const dir of ["", "duo/"]) {
    const base = new URL(dir, scope);
    if (url.pathname === base.pathname || url.pathname === base.pathname + "index.html") {
      const alias = url.pathname === base.pathname ? base.href + "index.html" : base.href;
      return lookup(alias).then(page => page || offlinePage(scope.href));
    }
  }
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
