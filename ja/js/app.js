/*
 * app.js — 應用外殼
 * 建立側邊目錄、首頁模組卡片、實驗頁面（模擬 + 教材）、搜尋、
 * 學習進度、深／淺色主題、上一個／下一個與鍵盤導覽，並註冊 PWA。
 */
(function () {
  "use strict";
  const C = window.PhysicsLabCurriculum;
  const SAFE = window.PhysicsLabSafe;
  const $ = (s, r) => (r || document).querySelector(s);
  /*
   * 模擬引擎（sim-core.js）改成第一次開實驗前才載入（見 ensureEngine），
   * 所以這裡不能在啟動時就抓 window.PhysicsLab：首頁根本沒有它。
   * 外殼自己只需要一個建立元素的小工具，引擎的其他功能都在開實驗之後才用得到。
   */
  const engine = () => window.PhysicsLab || null;
  const el = (tag, cls, parent) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  };
  const fmtNumber = (n, d) => {
    const PL = engine();
    if (PL && PL.fmt) return PL.fmt(n, d);
    return isFinite(n) ? String(Number(Number(n).toFixed(d == null ? 2 : d))) : "—";
  };

  // 建立扁平的實驗索引（含所屬模組），供導覽與搜尋使用
  const FLAT = [];
  C.modules.forEach(m => m.experiments.forEach((e, i) => FLAT.push({ exp: e, mod: m, indexInMod: i })));
  // 所有器材皆可轉動，另有一組附上多鏡位導覽。表由 tools/build-manifest.js 產生
  const SCENES = window.PhysicsLabScenes || {};
  const has3d = id => Object.prototype.hasOwnProperty.call(SCENES, id);
  function tag3d(parent) {
    const tag = el("span", "tag-3d", parent);
    tag.textContent = "視点ガイド"; tag.title = "視点別ガイド";
    return tag;
  }
  /*
   * 以 id 查實驗用「沒有原型的物件」：網址 #constructor、#toString 這類字串在一般物件上
   * 會查到 Object.prototype 的東西，被當成實驗打開就整頁壞掉（tools/tests/safe-test.js）。
   */
  const byId = SAFE.dict();
  FLAT.forEach((f, i) => { f.order = i; byId[f.exp.id] = f; });
  const LEARNING_PATHS = Array.isArray(C.learningPaths) ? C.learningPaths : [];

  let activeLearningPath = LEARNING_PATHS[0] ? LEARNING_PATHS[0].id : "";
  const TEXTBOOK_BRIDGES = {
    kinematics: { junior: "中学理科：速さ、平均の速さ、運動の記録", senior: "高校物理：直線運動、ベクトル、運動のグラフ", next: "大学の物理：微分と積分で運動を表す", observe: "ほかの条件は変えずに、はじめの量を 1 つだけ変えて、位置・速度・加速度とグラフを見比べます。", exam: "問題文を読んだら、まず正の向きを決めます。それからグラフの傾きや面積を使って、文章の内容を物理量に置きかえます。" },
    newton: { junior: "中学理科：力、摩擦力、身のまわりの運動", senior: "高校物理：運動の法則、力の図示、力のつり合い", next: "大学の力学：自由度の多い系とラグランジュの方法", observe: "まず力の向きを 1 つずつ確認し、外力・質量・摩擦力を変えて、加速度やつり合いがどう変わるかを見ます。", exam: "まず力を図に描き、座標軸を決めてから運動方程式を立てます。摩擦力の向きは、すべろうとする向きから判断します。" },
    momentum: { junior: "中学理科：衝突、作用・反作用、衝撃をやわらげるしくみ", senior: "高校物理：運動量、力積、衝突と保存則", next: "大学の力学：重心系と 2 次元以上の衝突", observe: "衝突の前と後で速度と向きを比べます。どこまでを系とするか決めてから、合計が変わるかどうかを見ます。", exam: "衝突の間、外力の力積を無視できるかをまず判断します。保存されるのは系全体の運動量で、物体 1 つ 1 つの運動量とは限りません。" },
    energy: { junior: "中学理科：エネルギーの変換、仕事、道具のしくみ", senior: "高校物理：仕事とエネルギーの関係、位置エネルギー、力学的エネルギー保存則", next: "大学の力学：保存力、ポテンシャル、エネルギーの一般化", observe: "同じ時刻の運動エネルギー、位置エネルギー、失われたエネルギーを追いかけて、合計が一定かどうかを比べます。", exam: "まず系と基準面を決めます。摩擦や外力、弾性力があるときに、そのまま力学的エネルギー保存則を使えるかを判断します。" },
    gravity: { junior: "中学理科：重力、重さ、天体の観察", senior: "高校物理：円運動、万有引力、人工衛星", next: "大学の力学：軌道、角運動量、二体問題", observe: "速度の向き、加速度の向き、向心力のもとを分けて見ます。それから半径や速さを変えて関係を比べます。", exam: "向心力を新しい種類の力と考えないこと。中心向きの合力になっているのが、どの力なのかを先に見つけます。" },
    shm: { junior: "中学理科：周期的な運動、振り子、ばね", senior: "高校物理：単振動、周期、位相、共振", next: "大学の物理：微分方程式、位相空間、強制振動", observe: "振幅、質量、ばね定数を変えたあと、位置・速度・エネルギーと時間のグラフの位相の関係を同時に見ます。", exam: "まずつり合いの位置と復元力の向きを確認し、周期・振幅・位相から問題で聞かれている量を読み取ります。" },
    thermal: { junior: "中学理科：温度、熱の伝わり方、状態変化", senior: "高校物理：熱力学、気体、流体、熱機関", next: "大学の熱力学：状態方程式、エントロピー、不可逆過程", observe: "まず系が熱を吸収するのか放出するのかを区別し、状態量を 1 つ変えて温度・圧力・体積・エネルギーを見比べます。", exam: "まず系の範囲とエネルギーの流れを書きます。熱、温度、内部エネルギーは別の量で、単位も保存の条件も違います。" },
    waves: { junior: "中学理科：波、音、振動", senior: "高校物理：波の速さ、重ね合わせ、干渉、定常波、ドップラー効果", next: "大学の物理：フーリエ解析、波動方程式、スペクトル", observe: "媒質の条件を固定してから振動数・振幅・位相を変え、波長、節、合成波の変化を見ます。", exam: "まず v = fλ を書き、どの量が波源で決まり、どの量が媒質で決まるかを問題から判断します。" },
    optics: { junior: "中学理科：光の直進、反射、屈折、光の色", senior: "高校物理：幾何光学、干渉、回折、偏光", next: "大学の光学：波面、近距離での回折、スペクトル", observe: "光源、器具の位置、波長を変えて、光の道すじ、像の位置、しま模様、光の強さの分布を見比べます。", exam: "まず光線の図や幾何の図を描き、わかっている距離と角度を書き込みます。そのうえで、像の公式、屈折の法則、波の関係のどれを使うか決めます。" },
    electric: { junior: "中学理科：電流、電圧、抵抗、身のまわりの回路", senior: "高校物理：電場、直流回路、コンデンサー、交流回路", next: "大学の電磁気学：微分方程式、周波数応答、信号処理", observe: "部品か電源の値を 1 つだけ変え、電圧・電流・グラフを同時に読んで、原因と結果の関係を見つけます。", exam: "まず電流の向き、分岐点、測る位置を書き込みます。直列・並列、キルヒホッフの法則、エネルギーの考え方は、回路の形に合わせて使い分けます。" },
    magnetism: { junior: "中学理科：磁石、磁界、電流がつくる磁界", senior: "高校物理：電流が磁場から受ける力、電磁誘導、モーター、発電機", next: "大学の電磁気学：場の重ね合わせ、ビオ・サバールの法則、誘導の式", observe: "電流、磁場、動く向きを切り替えて、ベクトル、針、誘導起電力の向きを先に予想してから確かめます。", exam: "向きを問う問題はまず右ねじの法則やフレミングの左手の法則、レンツの法則を使い、大きさの問題では角度と磁場の中にある長さを代入します。" },
    modern: { junior: "中学理科：原子、放射線、スペクトル、宇宙の観察", senior: "高校物理：光電効果、原子模型、原子核、相対性理論", next: "大学の現代物理：量子状態、エネルギー準位、確率による解釈", observe: "エネルギーの大きさ、波長、量子数を変えて、測定値にしきい値があるか、とびとびになるか、確率的に散らばるかを見ます。", exam: "まず、保存則、量子化、相対論、統計のどの問題なのかを見分けます。ミクロな現象がばらつくのは、公式が成り立たないからではありません。" }
  };
  function auditCurriculum() {
    const ids = FLAT.map(f => f.exp.id);
    const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
    /*
     * 實驗程式改成延遲載入後，啟動當下註冊表是空的，不能再用它稽核。
     * 改成比對「對應表」——它由建置腳本實際執行每個實驗檔產生，
     * 能確保每個課程項目都真的有程式可以載入。
     */
    const mapped = Object.keys(EXPERIMENT_FILES);
    const PL = engine();
    const available = new Set(mapped.concat(PL && PL.ids ? PL.ids() : []));
    const expected = new Set(ids);
    const missingSimulations = ids.filter(id => !available.has(id));
    const extraSimulations = mapped.filter(id => !expected.has(id));
    const registeredIds = mapped;
    const audit = {
      modules: C.totalModules,
      experiments: ids.length,
      registeredSimulations: registeredIds.length,
      duplicateIds,
      missingSimulations,
      extraSimulations
    };
    window.PhysicsLabAudit = audit;
    if (duplicateIds.length || missingSimulations.length || extraSimulations.length) {
      console.error("物理実験室：単元データのチェックに失敗", audit);
    }
    return audit;
  }

  /*
   * localStorage 一律經過 safe.js：讀出來的形狀不對就退回預設值。
   * 以前這裡直接 new Set(JSON.parse(…))，存檔只要被寫成一個數字，網站每次開都停在空白頁。
   */
  const store = SAFE.makeStore(() => window.localStorage);
  /*
   * 考試範圍：學測、分科，還是課綱沒有的延伸（表在 js/exam-curriculum.js）。
   * 選了範圍，目錄、「下一個」、每日計劃和實驗頁的前後都只走這個範圍；存在 pl-scope，空白是全部。
   */
  const TW = Object.keys(window.PhysicsLabExams || {}).length > 0;      // 日文版沒有考題，也不標台灣的考試範圍
  const SCOPE_KEY = "pl-scope", SCOPE_KINDS = { gsat: "台湾の共通テストの範囲", ast: "台湾の科目別試験の範囲", junior: "中学の範囲" };
  const knownScope = kind => (TW && Object.prototype.hasOwnProperty.call(SCOPE_KINDS, kind) ? kind : "");
  let scopeKind = knownScope(store.get(SCOPE_KEY, ""));
  const scopeOf = id => (TW && C.scopeOf(id)) || { kind: "", label: "", books: [], fits: () => true };
  const inScope = f => scopeOf(f.exp.id).fits(scopeKind);
  /*
   * 老師出的作業（js/homework.js）：這裡只記要做哪幾個實驗。
   * 還沒全部做完之前，在作業裡的實驗按「下一個」走的是作業的順序，最後一個接回作業清單。
   */
  function homework(id) {
    const h = store.object("pl-hw");
    if (!Array.isArray(h.ids)) return null;
    const ids = [...new Set(h.ids.filter(x => typeof x === "string" && byId[x]))].slice(0, 30);
    const paths = store.object("pl-path"), left = ids.filter(x => !paths[x] || !paths[x].d.includes("use")).length;
    return ids.length && (!id || (left && ids.includes(id))) ? { ids, name: String(h.name || ""), left, at: ids.indexOf(id) } : null;
  }
  /* 前一個或後一個實驗：在作業裡就照作業，選了範圍就跳過範圍外的 */
  function near(f, step) {
    const hw = !stageFlag() && homework(f.exp.id);
    if (hw) return byId[hw.ids[hw.at + step]] || null;
    for (let i = f.order + step; FLAT[i]; i += step) if (inScope(FLAT[i])) return FLAT[i];
    return null;
  }
  function setScope(kind) {
    scopeKind = knownScope(kind);
    if (scopeKind) store.set(SCOPE_KEY, scopeKind); else store.remove(SCOPE_KEY);
    document.querySelectorAll(".scope-select").forEach(n => { n.value = scopeKind; });
    setCatalogView($("#catalog").dataset.view);
    refreshHomeProgress(); renderStudyCenter(true);
  }
  const STUDY_PLAN_KEY = "pl-study-plan";
  const readPlan = () => SAFE.cleanPlan(store.get(STUDY_PLAN_KEY, null), id => !!byId[id]);

  const readViewed = () => new Set(store.strings("pl-progress").filter(id => byId[id]));
  let viewed = readViewed();
  let currentSim = null;
  let currentId = null;
  let openToken = 0;      // 延遲載入時用來辨識「這次開啟是否仍然有效」
  let initialized = false;

  function todayKey(date) {
    const d = date ? new Date(date) : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function dayDiff(start, end) {
    // 比的是日曆上的天數，夏令時間開始的那天只有 23 小時。
    return (Date.parse(end || todayKey()) - Date.parse(start)) / 86400000;
  }
  /* 站台設定（js/site-config.js） */
  const SITE = window.PhysicsLabSite || {};

  /* ---------------------------------------------------------------------
     實驗程式的延遲載入

     原本 16 個實驗檔（共 485 KB）在首頁就全部同步載入，但學生一次只會打開
     一個實驗，其餘 244 個的程式碼完全用不到。在中階手機上，這些解析與執行
     全部發生在畫面出現之前，是直接感受得到的卡頓。

     改成開啟實驗時才載入對應的檔案。對應表由 tools/build-manifest.js 產生，
     它是「真的把每個檔案跑一次」得到的，不受註冊寫法影響。
     --------------------------------------------------------------------- */
  // 複製到沒有原型的物件：EXPERIMENT_FILES["constructor"] 必須是 undefined
  const EXPERIMENT_FILES = Object.assign(SAFE.dict(), window.PhysicsLabExperimentFiles || {});
  const loadedFiles = new Map();
  /*
   * 新版上線、但這個分頁還沒重新整理（見 startApp 的 controllerchange）。
   * sw.js 用 skipWaiting＋clients.claim，新版一裝好就接管已開著的分頁；記憶體裡還是舊的引擎，
   * 之後延遲載入的實驗檔卻會從網路拿到新版（靜態主機不看 ?v=）——舊引擎配新實驗檔可能直接壞掉。
   * 這時要載任何新檔案，就改成整頁重新整理（網址的 #實驗 會保留，等於直接開新版的那個實驗）。
   */
  let updatePending = false, checkingWorker = null;

  /* 先下載、不執行。同一個網址只提示一次；已經載過（或正在載）的不必再提示 */
  const preloaded = new Set();
  function preloadScript(src) {
    if (preloaded.has(src) || loadedFiles.has(src) || updatePending || checkingWorker) return;
    preloaded.add(src);
    const link = document.createElement("link");
    link.rel = "preload"; link.as = "script"; link.href = src;
    // 抓不到就把提示拿掉，之後真的要載入時由 loadScript 重新抓、並處理失敗
    link.onerror = () => { preloaded.delete(src); link.remove(); };
    document.head.appendChild(link);
  }
  function loadScript(src) {
    if (loadedFiles.has(src)) return loadedFiles.get(src);
    if (checkingWorker) return checkingWorker.then(() => loadScript(src));
    if (updatePending) { location.reload(); return new Promise(() => {}); }
    const promise = new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = src;
      tag.async = false;              // 保持執行順序，避免相依性問題
      tag.onload = () => resolve(src);
      tag.onerror = () => {
        /*
         * 載入失敗不能留在快取裡。以前失敗的 Promise 一直放在 loadedFiles，
         * 網路斷一下（或捷運過隧道）之後，同一個實驗在重新整理之前永遠開不起來，
         * 畫面還寫著「尚在開發中」。失敗就把紀錄和 <script> 都拿掉，下一次開啟會重新抓。
         */
        loadedFiles.delete(src);
        tag.remove();
        reject(new Error("読み込みに失敗：" + src));
      };
      document.head.appendChild(tag);
    });
    loadedFiles.set(src, promise);
    return promise;
  }
  const versioned = path => {
    const build = (window.PhysicsLabSite && window.PhysicsLabSite.build) || "";
    return path + (build ? "?v=" + build : "");
  };

  /*
   * 引擎與外掛
   *
   * sim-core.js（引擎）、量測工具、洞察、教師提示、無障礙、記錄表、器材繪製層、觀察點，
   * 都只在「建置實驗」時才有事做，首頁用不到。全部延到第一次開實驗前才載：
   * 首次載入少約 45 KB gzip（引擎）＋ 42 KB（外掛）。
   *
   * 先平行預載，等核心就緒才執行外掛。只靠 async = false 的話，核心一旦下載失敗，
   * 外掛照樣執行，提早 return 卻被記成載入成功，重試後就再也沒有量測台或自學步驟。
   *
   * 引擎和器材層是必要的，載不到就回報失敗；其餘外掛少一支只是少一個輔助功能，不擋實驗。
   * 失敗後下一次開實驗會整組重試（loadScript 不快取失敗）。
   */
  const ENGINE_ADDONS = ["js/sim-tools.js", "js/sim-insight.js", "js/sim-quiz.js", "js/teaching-notes.js", "js/sim-a11y.js", "js/sim-record.js", "js/sim-3d.js", "js/sim-board.js", "js/sim-tour.js", "js/qr.js", "js/sim-share.js"];
  /* 失敗時移除連結，下次開實驗可以重抓。逾時先用基本版面，遲到的樣式仍可用。 */
  const lateCss = {};
  function ensureCss(file) {
    const prev = lateCss[file];
    if (prev && !prev.timedOut) return prev.ready;
    if (prev) prev.link.remove();
    const link = document.createElement("link");
    const entry = lateCss[file] = { link };
    entry.ready = new Promise(resolve => {
      link.rel = "stylesheet"; link.href = versioned(file);
      const timeout = setTimeout(() => { entry.timedOut = true; resolve(false); }, 4000);
      link.onload = () => { clearTimeout(timeout); entry.timedOut = false; entry.ready = Promise.resolve(true); resolve(true); };
      link.onerror = () => {
        clearTimeout(timeout);
        if (lateCss[file] === entry) delete lateCss[file];
        link.remove(); resolve(false);
      };
      if(file==="css/teaching.css")document.head.insertBefore(link,document.querySelector('link[href*="css/style.css"]'));
      else document.head.appendChild(link);
    });
    return entry.ready;
  }
  let enginePromise = null;
  function ensureEngine() {
    if (enginePromise) return enginePromise;
    const core = loadScript(versioned("js/sim-core.js")), css = Promise.all([ensureCss("css/teaching.css"),ensureCss("css/volume.css"),ensureCss("css/bench.css")]).then(styles => styles.every(Boolean));
    const files = ["js/sim-bench.js", ...ENGINE_ADDONS, "js/sim-apparatus.js", "js/sim-observe.js"];
    files.concat("js/sim-path.js").forEach(f => preloadScript(versioned(f)));
    let partial = false;
    enginePromise = core.then(async () => {
      const PL = engine();
      if (!PL) return false;
      const results = await Promise.all(files.map(f => loadScript(versioned(f)).catch(err => { console.warn(err); return false; })));
      if (!PL.bench || !PL.apparatus) return false;
      // 最後才掛自學步驟，確保前面的規律與觀察點已經註冊。缺件時仍能操作完整實驗台。
      const styled = await css;
      partial = results.includes(false) || !styled;
      if (styled && loadedFiles.has(versioned("js/sim-insight.js"))) {
        await loadScript(versioned("js/sim-path.js")).catch(err => { console.warn(err); partial = true; });
      }
      return true;
    }).catch(err => { console.error(err); return false; })
      .then(ok => { if (!ok || partial) enginePromise = null; return ok; });
    return enginePromise;
  }

  /*
   * 題庫也走延遲載入：共用的部分（question-bank.js、practice.js）加上這個模組的題目（js/questions/<模組>.js）。
   *
   * 只有「題目練習」用得到，留在首屏等於讓每個只看模擬的學生都先付這筆流量。
   * 模組檔要等 question-bank.js 執行完才能登記，所以先用 preload 抓下來，輪到它再執行。
   * 任何一支載不到都不擋：題目會少，但下次打開實驗會重抓（loadScript 不快取失敗）。
   */
  function ensureQuestions(modId) {
    const file = versioned("js/questions/" + modId + ".js"), fail = err => { console.error(err); };
    if (!loadedFiles.has(file)) preloadScript(file);
    return Promise.all(["js/question-bank.js", "js/practice.js"].map(src => loadScript(versioned(src)))).then(() => loadScript(file)).catch(fail);
  }
  /* 老師出作業（js/homework.js）：平常用不到，要用才下載 */
  let homeworkTool = null;
  function ensureHomework() {
    return Promise.all([loadScript(versioned("js/homework.js")), ensureCss("css/homework.css")]).then(() => homeworkTool || (homeworkTool = window.PhysicsLabHomework({
      $, el, byId, store, setCatalogView, base: () => location.origin + location.pathname, needQr: () => loadScript(versioned("js/qr.js")).catch(() => {}),
      minutes: n => Math.max(10, Math.round(n * LAB_MINUTES / 5) * 5) }))).catch(err => { console.error(err); return null; });
  }

  /* 題目練習與章節檢核（js/practice.js）：和題庫一起下載，第一次用到才建起來。還沒下載就回傳 null */
  let practice = null;
  function quiz() {
    if (!practice && window.PhysicsLabPractice) practice = window.PhysicsLabPractice({ $, el, C, byId, store, engine, fmtNumber, todayKey, typeset, updateFinish, openExp });
    return practice;
  }

  /*
   * 確保某個實驗的程式碼已經就緒。回傳三種結果，畫面上的說法不一樣：
   *   "ready"    可以建置
   *   "missing"  課程目錄有這個實驗、但沒有對應的程式（真的還沒做）
   *   "failed"   有程式但載不到（離線、網路不穩）：要能重試，不能說成「尚在開發中」
   */
  function ensureExperiment(id) {
    const file = EXPERIMENT_FILES[id];
    const has = () => !!(engine() && engine().has(id));
    if (!has() && !file) return Promise.resolve("missing");
    /*
     * 實驗檔和引擎一起下載。實驗檔要等引擎執行完才能執行（它呼叫 PhysicsLab.register），
     * 以前因此等引擎八支檔案全部到齊才開始抓，白白多等一趟來回（慢速 4G 上約 0.2–0.3 秒）。
     * 用 preload 先把檔案抓下來但不執行；等一下 loadScript 用同一個網址，直接拿到這份。
     */
    if (!has() && file && !(engine() && engine().apparatus)) preloadScript(versioned("js/experiments/" + file));
    return ensureEngine().then(ok => {
      if (!ok) return "failed";
      if (has()) return "ready";
      return loadScript(versioned("js/experiments/" + file)).then(() => (has() ? "ready" : "missing"));
    }).catch(err => { console.error(err); return "failed"; });
  }

  /*
   * 預先載入相鄰實驗
   * 使用者按「下一個實驗」的機率很高，在瀏覽器閒置時先把相鄰的檔案抓下來，
   * 切換時就不會有等待。用 requestIdleCallback 確保不跟當前的操作搶資源。
   */
  function prefetchNeighbours(f) {
    // 使用者開了省流量模式，或處於 2G／慢速連線時，不要偷偷多抓檔案
    const net = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (net && (net.saveData || /2g/.test(net.effectiveType || ""))) return;
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 1200));
    idle(() => {
      if (updatePending || checkingWorker || currentId !== f.exp.id) return;   // 已換頁就不再抓舊頁的相鄰實驗
      const PL = engine();
      [near(f, -1), near(f, 1)].forEach(item => {
        if (!item || (PL && PL.has(item.exp.id))) return;
        const file = EXPERIMENT_FILES[item.exp.id];
        // 一定要帶版本號：js/ 是一年 immutable 快取，不帶版本的網址部署後會拿到舊程式，
        // 而且和 ensureExperiment() 的網址不同，兩邊都載就會把同一支檔案執行兩次。
        if (file) loadScript(versioned("js/experiments/" + file)).catch(() => {});
      });
    });
  }

  /* ------------------------------- 主題 ------------------------------- */
  // 第一次造訪預設亮色：實驗室場景是為明亮的實驗檯設計的，深色改成手動選項。
  function preferredTheme() {
    const saved = store.get("pl-theme", null);
    if (saved === "light" || saved === "dark") return saved;
    return "light";
  }

  /*
   * 收合／展開左側課程目錄。
   *
   * canvas 的像素尺寸是用容器寬度算出來的，而引擎在畫布容器上掛了 ResizeObserver，
   * 所以收合造成的寬度變化正常情況下會自己被接住。
   * 這裡仍補一次重繪當作保險：如果哪天漏掉，症狀會是畫布維持收合前的寬度、
   * 右邊留一條空白——而那看起來很像「這個實驗本來就畫不滿」，
   * 不會有人想到是尺寸沒更新。這種靜默的失敗值得多花一次重繪。
   *
   * 用 requestAnimationFrame 等一格，是要先讓瀏覽器完成重新排版，
   * 這時量到的容器寬度才是收合後的值。
   */
  function applySidebarCollapsed(collapsed, byUser) {
    const app = document.querySelector(".app");
    if (!app) return;
    if (collapsed) app.setAttribute("data-sidebar", "collapsed");
    else app.removeAttribute("data-sidebar");
    if (byUser) store.set("pl-sidebar", !!collapsed);            // 只記自己按的：以前每次開頁都寫，改預設值也不會生效

    const btn = $("#sidebar-toggle");
    if (btn) {
      // 箭頭方向由 CSS 依 data-sidebar 反轉，這裡只更新無障礙標籤。
      btn.setAttribute("aria-expanded", String(!collapsed));
      btn.setAttribute("aria-label", collapsed ? "単元一覧を開く" : "単元一覧をたたむ");
      btn.title = collapsed ? "単元一覧を開く" : "単元一覧をたたんで実験台を広げる";
    }
    requestAnimationFrame(() => {
      if (currentSim && currentSim.rerender) {
        try { currentSim.rerender(); } catch (e) { console.warn("サイドバーをたたんだあとの再描画に失敗", e); }
      }
    });
  }

  function applyTheme(t) {
    const theme = t === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", theme);
    store.set("pl-theme", theme);
    const stageTheme = $("#stage-theme");
    if (stageTheme) {
      stageTheme.innerHTML = (theme === "light" ? moonIcon : sunIcon) + "<span>" + (theme === "light" ? "ダーク" : "ライト") + "</span>";
      stageTheme.title = theme === "light" ? "ダークテーマに切り替え" : "ライトテーマに切り替え";
      stageTheme.removeAttribute("aria-label");
    }
    const btn = $("#theme-toggle");
    if (btn) {
      btn.innerHTML = theme === "light" ? moonIcon + "<span>ダーク</span>" : sunIcon + "<span>ライト</span>";
      btn.title = theme === "light" ? "ダークテーマに切り替え" : "ライトテーマに切り替え";
      // Visible label and accessible name stay identical in both languages.
      btn.removeAttribute("aria-label");
      btn.removeAttribute("aria-pressed");
    }
    // 行動裝置的網址列顏色也要跟著換，否則淺色頁面上方會頂著一條深色。
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.remove());
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = theme === "light" ? "#eef2f8" : "#13171c";
    document.head.appendChild(meta);
    // 主題切換後重繪目前模擬
    if (currentSim && currentSim.rerender) {
      try { currentSim.rerender(); } catch (e) { console.warn("テーマ切り替え後の再描画に失敗", e); }
    }
  }
  const sunIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const moonIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>';

  /* ------------------------------- 側邊目錄 ------------------------------- */
  /*
   * 模組標題是 <button>、實驗是 <a href="#id">（2026-11）。
   * 以前兩者都是掛了 click 的 <div>：Tab 鍵走不到、報讀器不知道它能按，
   * 等於整份課程目錄只能用滑鼠操作（WCAG 2.1.1）。換成原生元件之後，
   * 鍵盤、中鍵開新分頁、長按複製連結都是瀏覽器本來就會的事，不必自己處理。
   */
  function buildSidebar() {
    const wrap = $("#module-list");
    wrap.innerHTML = "";
    C.modules.forEach((m, moduleIndex) => {
      const mod = el("div", "module", wrap);
      mod.style.setProperty("--m-color", m.color);
      mod.dataset.mod = m.id;
      const listId = "side-list-" + m.id;
      const head = el("button", "module-head", mod);
      head.type = "button";
      head.setAttribute("aria-expanded", "false");
      head.setAttribute("aria-controls", listId);
      const no = el("span", "module-no", head); no.textContent = String(moduleIndex + 1).padStart(2, "0");
      const t = el("span", "module-title", head); t.textContent = m.title;
      const track = el("span", "track", t); track.textContent = m.track;
      const car = el("span", "module-caret", head); car.textContent = "▶"; car.setAttribute("aria-hidden", "true");
      head.addEventListener("click", () => setModuleOpen(mod, !mod.classList.contains("open")));

      const list = el("div", "exp-list", mod);
      list.id = listId;
      // 展開那個模組才排它的實驗：側欄平常收著，一開頁就排 226 列是白做
      sideFill[m.id] = () => {
        delete sideFill[m.id];
        m.experiments.forEach((e, i) => {
          const item = el("a", "exp-item", list);
          item.href = "#" + e.id;
          item.dataset.id = e.id;
          const idx = el("span", "idx", item); idx.textContent = i + 1; idx.setAttribute("aria-hidden", "true");
          const name = el("span", "exp-name", item); name.textContent = e.title;
          if (has3d(e.id)) tag3d(item);
          const chk = el("span", "check", item); chk.textContent = "✓"; chk.setAttribute("aria-hidden", "true");
          const done = el("span", "sr-only check-text", item); done.textContent = "（完了）";
        });
        markSidebar();
      };
    });
    markSidebar();
  }
  const sideFill = {};
  function setModuleOpen(mod, open) {
    if (open && sideFill[mod.dataset.mod]) sideFill[mod.dataset.mod]();
    mod.classList.toggle("open", open);
    const head = mod.querySelector(".module-head");
    if (head) head.setAttribute("aria-expanded", String(open));
  }

  /* ------------------------------- 首頁 ------------------------------- */
  function getPathContext(id) {
    for (const path of LEARNING_PATHS) {
      const sequence = [];
      path.stages.forEach((stage, stageIndex) => {
        stage.ids.forEach((expId, indexInStage) => {
          sequence.push({ id: expId, stage, stageIndex, indexInStage });
        });
      });
      const index = sequence.findIndex(step => step.id === id);
      if (index !== -1) return { path, sequence, index, current: sequence[index] };
    }
    return null;
  }

  function makePathLab(parent, id) {
    const target = byId[id];
    if (!target) return;
    const button = el("button", "path-lab", parent);
    button.type = "button";
    button.textContent = target.exp.title;
    button.setAttribute("aria-label", "実験を開く：" + target.exp.title);
    button.addEventListener("click", () => location.hash = "#" + target.exp.id);
  }

  // 模組與銜接主題共用：方向鍵循環選取，Home／End 到頭尾。
  function bindCatalogTabKeys(tabs) {
    tabs.addEventListener("keydown", e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
      const list = Array.from(tabs.querySelectorAll('[role="tab"]:not([hidden])'));
      const at = list.indexOf(document.activeElement);
      if (at < 0) return;
      let to;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") to = (at + 1) % list.length;
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") to = (at - 1 + list.length) % list.length;
      else if (e.key === "Home") to = 0;
      else if (e.key === "End") to = list.length - 1;
      else return;
      e.preventDefault();
      list[to].click();
      list[to].focus();
    });
  }

  function renderLearningLadder() {
    const ladder = $("#learning-ladder");
    const tabs = $("#path-tabs");
    const timeline = $("#path-timeline");
    if (!ladder || !tabs || !timeline) return;
    if (!LEARNING_PATHS.length) { ladder.hidden = true; return; }

    const active = LEARNING_PATHS.find(path => path.id === activeLearningPath) || LEARNING_PATHS[0];
    activeLearningPath = active.id;
    ladder.hidden = false;
    // 切換時只重畫課程內容。重建分頁按鈕會讓鍵盤焦點掉回整份文件。
    if (!tabs.firstElementChild) {
      timeline.setAttribute("role", "tabpanel");
      LEARNING_PATHS.forEach(path => {
        const tab = el("button", "path-tab", tabs);
        tab.type = "button";
        tab.id = "path-tab-" + path.id;
        tab.textContent = path.title;
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-controls", timeline.id);
        tab.addEventListener("click", () => {
          activeLearningPath = path.id;
          renderLearningLadder();
        });
      });
      bindCatalogTabKeys(tabs);
    }
    timeline.setAttribute("aria-labelledby", "path-tab-" + active.id);
    tabs.querySelectorAll(".path-tab").forEach(tab => {
      const selected = tab.id === "path-tab-" + active.id;
      tab.setAttribute("aria-selected", String(selected));
      tab.classList.toggle("active", selected);
      tab.tabIndex = selected ? 0 : -1;
    });
    timeline.innerHTML = "";
    active.stages.forEach((stage, index) => {
      const stageEl = el("article", "path-stage path-" + stage.kind, timeline);
      const stageTop = el("div", "path-stage-top", stageEl);
      const number = el("span", "path-stage-number", stageTop); number.textContent = String(index + 1).padStart(2, "0");
      const level = el("span", "path-stage-level", stageTop); level.textContent = stage.level;
      const note = el("p", "path-stage-note", stageEl); note.textContent = stage.note;
      const labs = el("div", "path-labs", stageEl);
      stage.ids.forEach(id => makePathLab(labs, id));
    });
  }

  function makeExperimentPathStep(parent, label, target, current) {
    const step = el(current ? "div" : "button", "exp-path-step" + (current ? " current" : ""), parent);
    if (!current) step.type = "button";
    const labelEl = el("span", "exp-path-label", step); labelEl.textContent = label;
    const titleEl = el("strong", "exp-path-title", step); titleEl.textContent = target.exp.title;
    if (!current) {
      step.addEventListener("click", () => location.hash = "#" + target.exp.id);
    }
  }

  function renderExperimentLearningPath(id) {
    const root = $("#exp-learning-path");
    if (!root) return;
    const context = getPathContext(id);
    root.innerHTML = "";
    root.hidden = !context;
    if (!context) return;

    const heading = el("div", "exp-path-heading", root);
    const eyebrow = el("span", "exp-path-eyebrow", heading); eyebrow.textContent = "つながり · " + context.path.title;
    const summary = el("span", "exp-path-summary", heading);
    summary.textContent = context.current.stage.level + " · 第 " + (context.current.indexInStage + 1) + " 段階";

    const steps = el("div", "exp-path-steps", root);
    const previous = context.sequence[context.index - 1];
    const next = context.sequence[context.index + 1];
    if (previous && byId[previous.id]) makeExperimentPathStep(steps, "前の段階", byId[previous.id], false);
    makeExperimentPathStep(steps, "いま", byId[id], true);
    if (next && byId[next.id]) makeExperimentPathStep(steps, "次へ", byId[next.id], false);
  }

  function renderLearningOutput(f) {
    const root = $("#learning-output");
    if (!root) return;
    const { exp, mod } = f;
    const bridge = TEXTBOOK_BRIDGES[mod.id] || {
      junior: "中学理科：身のまわりの現象から感覚をつかむ", senior: "高校物理：モデル、グラフ、測定で関係を見つける", next: "大学の入門：もっと一般的な数学のモデルへ広げる", observe: "条件を 1 つずつ変えて、測定値、グラフ、現象を見比べます。", exam: "問題の場面をまず物理量と式に置きかえてから、合うモデルを選びます。"
    };
    root.innerHTML = "";

    const heading = el("div", "learning-output-heading", root);
    const eyebrow = el("span", "learning-output-eyebrow", heading); eyebrow.textContent = "ふり返り · 今回の実験";
    const title = el("h3", "learning-output-title", heading); title.textContent = "動かしてみて、何がわかりましたか？";
    const intro = el("p", "learning-output-intro", heading); intro.textContent = "いま操作したこと、教科書の考え方、問題の解き方をつなげます。";

    /*
     * 學習閉環只留「其他地方沒有」的內容（2026-10 整理）：
     * 原本的「01 操作時先看」和實驗台上方的任務導讀重複；
     * 「03 玩完能帶走」直接取 exp.points 前三條，和右欄的「學習重點」一字不差。
     * 留下課本銜接、解題轉換與一句話結論。
     */
    const grid = el("div", "learning-output-grid", root);
    const textbook = el("article", "learning-output-step textbook", grid);
    const textbookNo = el("span", "learning-output-no", textbook); textbookNo.textContent = "教科書のどこにつながるか";
    const textbookList = el("dl", "textbook-bridge", textbook);
    [["中学理科の基礎", bridge.junior], ["高校の教科書", bridge.senior], ["大学への発展", bridge.next]].forEach(([label, text]) => {
      const row = el("div", "textbook-bridge-row", textbookList);
      const term = el("dt", null, row); term.textContent = label;
      const desc = el("dd", null, row); desc.textContent = text;
    });

    const transfer = el("div", "learning-transfer", root);
    const transferLabel = el("span", "learning-transfer-label", transfer); transferLabel.textContent = "問題を解くときの考え方";
    const transferCopy = el("p", "learning-transfer-copy", transfer); transferCopy.textContent = bridge.exam;

    const reflection = el("div", "learning-reflection", root);
    const reflectionHead = el("div", "learning-reflection-head", reflection);
    const label = el("label", "learning-reflection-label", reflectionHead); label.htmlFor = "learning-reflection-input"; label.textContent = "ひとことでまとめると";
    const prompt = el("p", "learning-reflection-prompt", reflectionHead);
    prompt.textContent = "パラメータを 1 つ変えたあと、「" + (exp.points[0] || exp.title) + "」を使って、測定値やグラフが変わった理由を説明してください。";
    const input = el("textarea", "learning-reflection-input", reflection); input.id = "learning-reflection-input"; input.maxLength = 240;
    input.placeholder = "気づいたことと、その理由を書いてください…";
    input.value = store.get("pl-reflection-" + exp.id, "");
    const actions = el("div", "learning-reflection-actions", reflection);
    const saved = el("span", "learning-reflection-saved", actions); saved.setAttribute("role", "status");
    saved.textContent = input.value ? "この端末に保存しました" : "";
    const save = el("button", "learning-reflection-save", actions); save.type = "button"; save.textContent = "保存する";
    save.addEventListener("click", () => {
      const value = input.value.trim();
      saved.textContent = store.set("pl-reflection-" + exp.id, value)
        ? (value ? "この端末に保存しました" : "このまとめを消しました") : "ブラウザーに変更を保存できません。";
    });
  }

  /*
   * 首頁的課程目錄（2026-11 改版）
   *
   * 左邊 12 個模組是分頁（role="tab"，方向鍵切換），右邊是選到的模組：
   * 簡介、個人進度、「從這裡開始」的按鈕，以及這個模組的每一個實驗（連結）。
   * 以前的模組卡點下去直接跳進第一個沒做過的實驗，首頁上沒有地方能看一個模組的內容；
   * 要挑實驗只能靠左邊那條和模組卡重複的側欄。現在首頁不放側欄，目錄只有這一份。
   */
  const ARROW_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  let catalogModule = "";
  function pickCatalogModule() {
    if (catalogModule && C.modules.some(m => m.id === catalogModule)) return catalogModule;
    const last = byId[store.get("pl-last-viewed", "")];
    return (last ? last.mod : C.modules[0]).id;
  }
  function buildCatalog() {
    const tabs = $("#catalog-modules"), panel = $("#catalog-panel");
    if (!tabs || !panel) return;
    catalogModule = pickCatalogModule();
    tabs.innerHTML = "";
    C.modules.forEach((m, index) => {
      const tab = el("button", "catalog-tab", tabs);
      tab.type = "button";
      tab.id = "catalog-tab-" + m.id;
      tab.dataset.mod = m.id;
      tab.style.setProperty("--m-color", m.color);
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", "catalog-panel");
      const no = el("span", "catalog-tab-no", tab); no.textContent = String(index + 1).padStart(2, "0"); no.setAttribute("aria-hidden", "true");
      const name = el("span", "catalog-tab-name", tab); name.textContent = m.title;
      const count = el("span", "catalog-tab-count", tab);
      tab.addEventListener("click", () => selectCatalogModule(m.id));
    });
    bindCatalogTabKeys(tabs);
    selectCatalogModule(catalogModule);
    document.querySelectorAll("#catalog-views button").forEach(b => {
      b.hidden = b.dataset.view === "exam" && !TW;
      b.addEventListener("click", () => setCatalogView(b.dataset.view));
    });
    document.querySelectorAll(".scope-select").forEach(n => {
      n.closest("label").hidden = !TW; n.value = scopeKind;
      n.addEventListener("change", () => setScope(n.value));
    });
  }
  /* 目錄的排法：照模組、國中到大學、立體器材、考題。一次只攤開一種，切過去才產生內容 */
  function setCatalogView(view) {
    const sec = $("#catalog"), exams = window.PhysicsLabExams || {};
    if (!sec) return;
    sec.dataset.view = view;
    document.querySelectorAll("#catalog-views button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
    if (view === "path") renderLearningLadder();
    if (view === "3d") {
      const meta=versioned("js/missions/instruments.js");
      renderEquipment();
      if(!loadedFiles.has(meta))loadScript(meta).then(()=>{
        if(sec.dataset.view==="3d")renderEquipment(true);
      }).catch(err=>console.warn(err));
      renderCatalogRow("#catalog-3d", has3d, "?step=try&model=3d");
    }
    if (view === "exam") renderCatalogRow("#catalog-exam", id => exams[id], "?x=1", id => exams[id]);
  }
  function renderEquipment(hydrate){
    const gallery=$("#catalog-instruments"), tray=$("#gallery-tray"), select=$("#gallery-filter");
    if(!gallery)return;
    const available=window.PhysicsLabVolumes, helper=window.PhysicsWorkspace;
    const use=m=>labsIn(m).filter(x=>available?.has(x.id));
    const groups=C.modules.filter(m=>use(m).length);
    gallery.hidden=!helper||!groups.length;
    if(gallery.hidden)return;
    if(hydrate&&tray.children.length&&select.onchange){
      for(const a of tray.querySelectorAll(".gallery-launch")){
        const summary=available.get(a.dataset.instrument);
        a.querySelector("span").textContent=summary;a.title=summary;
      }
      return;
    }
    const previous=select.value||catalogModule;
    select.replaceChildren();
    for(const m of groups){
      const option=el("option",null,select);
      option.value=m.id;option.textContent=m.no+" · "+m.title;
      if(m.id===previous)option.selected=true;
    }
    select.onchange=()=>{
      const m=groups.find(m=>m.id===select.value)||groups[0];
      tray.replaceChildren();
      for(const exp of use(m)){
        const pair=el("div","gallery-pair",tray);
        const a=el("a","gallery-launch",pair);
        helper.bind(a,exp.id,{preview:true});
        el("strong",null,a).textContent=exp.title;
        const method=window.PhysicsLabVolumes.get(exp.id);
        el("span",null,a).textContent=method===exp.title?"実践課題":method;
        const view=el("a","gallery-study",pair);
        view.href="#"+exp.id+"?step=try&model=3d";view.textContent="授業用モデルを開く →";
        view.setAttribute("aria-label",exp.title+" · "+"授業用モデルを開く");
      }
    };
    select.onchange();
  }
  /* 一份挑好的清單，樣子和模組裡的清單一樣。label：考題那一份寫考點，不然兩份會一模一樣 */
  function renderCatalogRow(name, pick, query, label) {
    const list = $(name + " .catalog-list");
    if (!list) return;
    list.innerHTML = "";
    const chosen = FLAT.filter(f => pick(f.exp.id) && inScope(f));
    if (!chosen.length) el("li", "catalog-none", list).textContent = "この範囲にはありません。範囲を「すべて」に戻すと表示されます。";
    chosen.forEach((f, i) => {
      const id = f.exp.id, done = viewed.has(id), a = el("a", "catalog-exp" + (done ? " is-done" : ""), el("li", null, list));
      a.href = "#" + id + query;
      const idx = el("span", "catalog-exp-idx", a); idx.textContent = done ? "✓" : String(i + 1); idx.setAttribute("aria-hidden", "true");
      const text = el("span", "catalog-exp-text", a);
      el("span", "catalog-exp-name", text).textContent = label ? label(id) : f.exp.title;
      el("span", "catalog-exp-tag", text).textContent = label ? f.exp.title : f.mod.title;
    });
  }
  /* 模組裡選定範圍的實驗；整個模組都不在範圍裡（例如學測不考簡諧運動）就不列 */
  const labsIn = m => m.experiments.filter(exp => scopeOf(exp.id).fits(scopeKind));
  function selectCatalogModule(id, reveal) {
    let m = C.modules.find(x => x.id === id) || C.modules[0];
    if (!labsIn(m).length) m = C.modules.find(x => labsIn(x).length) || m;
    catalogModule = m.id;
    const tabs = $("#catalog-modules"), panel = $("#catalog-panel");
    if (!tabs || !panel) return;
    tabs.querySelectorAll(".catalog-tab").forEach(tab => {
      const on = tab.dataset.mod === m.id;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      // 手機上模組是一排可橫向捲動的晶片：選到的那顆要捲進畫面
      if (on && reveal && tab.scrollIntoView) tab.scrollIntoView({ block: "nearest", inline: "center" });
    });
    panel.setAttribute("aria-labelledby", "catalog-tab-" + m.id);
    panel.style.setProperty("--m-color", m.color);
    panel.innerHTML = "";

    const index = C.modules.indexOf(m);
    const labs = labsIn(m), done = labs.filter(exp => viewed.has(exp.id)).length, total = labs.length;
    const head = el("div", "catalog-head", panel);
    const no = el("span", "catalog-no", head); no.textContent = String(index + 1).padStart(2, "0"); no.setAttribute("aria-hidden", "true");
    const titles = el("div", "catalog-titles", head);
    const title = el("h3", "catalog-title", titles); title.textContent = m.title;
    const track = el("span", "catalog-track", titles); track.textContent = m.track;
    const intro = el("p", "catalog-intro", panel); intro.textContent = m.intro;

    const bar = el("div", "catalog-bar", panel);
    const progress = el("div", "catalog-progress", bar);
    const meter = el("span", "catalog-meter", progress); meter.setAttribute("aria-hidden", "true");
    el("i", null, meter).style.width = (total ? done / total * 100 : 0) + "%";
    const label = el("span", "catalog-progress-label", progress);
    label.textContent = "取り組み済み " + done + " / " + total + " 実験";
    const next = labs.find(exp => !viewed.has(exp.id)) || labs[0];
    const go = el("a", "catalog-go", bar);
    go.href = "#" + next.id;
    const goText = el("span", null, go);
    goText.textContent = done === 0 ? "最初から始める" : done === total ? "もう一度最初から" : "続き：" + next.title;
    go.insertAdjacentHTML("beforeend", ARROW_SVG);

    const list = el("ol", "catalog-list", panel);
    labs.forEach((exp, i) => {
      const li = el("li", null, list);
      const a = el("a", "catalog-exp" + (viewed.has(exp.id) ? " is-done" : ""), li);
      a.href = "#" + exp.id;
      const idx = el("span", "catalog-exp-idx", a); idx.textContent = viewed.has(exp.id) ? "✓" : String(i + 1); idx.setAttribute("aria-hidden", "true");
      const text = el("span", "catalog-exp-text", a);
      const name = el("span", "catalog-exp-name", text); name.textContent = exp.title;
      if (has3d(exp.id)) { name.appendChild(document.createTextNode(" ")); tag3d(name); }
      if (viewed.has(exp.id)) { const sr = el("span", "sr-only", text); sr.textContent = "（完了）"; }
      if(window.PhysicsLabVolumes?.has(exp.id)){
        const instrument=el("a","catalog-art-link",li);
        instrument.setAttribute("aria-label","立体実習 · "+exp.title);
        window.PhysicsWorkspace?.bind(instrument,exp.id,{preview:true});
        li.prepend(instrument);
      }
    });
    refreshCatalogCounts();
  }
  function refreshCatalogCounts() {
    document.querySelectorAll("#catalog-modules .catalog-tab").forEach(tab => {
      const m = C.modules.find(x => x.id === tab.dataset.mod);
      if (!m) return;
      const labs = labsIn(m), done = labs.filter(exp => viewed.has(exp.id)).length;
      const count = tab.querySelector(".catalog-tab-count");
      if (count) count.textContent = done + "/" + labs.length;
      tab.hidden = !labs.length;
      tab.classList.toggle("is-complete", done === labs.length);
      // 不另設 aria-label：名稱直接取看得到的字（模組名稱＋進度），語音控制照著畫面念才叫得到（WCAG 2.5.3）
      tab.title = "取り組み済み " + done + " / " + labs.length + " 実験";
    });
  }
  /* 從別的地方（麵包屑、複習清單）跳到首頁目錄的某個模組 */
  function showCatalogModule(id) {
    catalogModule = id;
    const jump = () => {
      setCatalogView("module"); selectCatalogModule(id, true);
      const sec = $("#catalog");
      if (sec) sec.scrollIntoView({ block: "start" });
      const tab = document.getElementById("catalog-tab-" + id);
      if (tab) tab.focus({ preventScroll: true });
    };
    if (SAFE.hashId(location.hash) && SAFE.hashId(location.hash) !== "home") {
      window.addEventListener("hashchange", () => requestAnimationFrame(jump), { once: true });
      location.hash = "#home";
    } else jump();
  }

  function buildHome() {
    const heroExperimentCount = $("#hero-exp-count");
    if (heroExperimentCount) heroExperimentCount.textContent = C.totalExperiments;
    buildCatalog();
    refreshHomeProgress();
    // 統計數字
    $("#stat-mod").textContent = C.totalModules;
    $("#stat-exp").textContent = C.totalExperiments;
  }

  /* ------------------------------- 實驗頁 ------------------------------- */
  /*
   * 公式：課程與題庫寫的是 LaTeX，由 js/formula.js 排成 HTML（分數上下疊、根號、上下標）。
   *
   * 以前用 MathJax：第一次看到公式要先從 cdn.jsdelivr.net 抓約 660 KB，學校擋掉那個網域、或離線又沒存過時，
   * 只能退成純文字。現在排公式的程式和樣式都在自己的網站裡，打開就有，也跟著離線。
   */
  const ensureFormula = () => loadScript(versioned("js/formula.js")).catch(err => { console.warn(err); });
  const MATH_RE = /\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g;
  /* 把節點底下文字裡的 \( … \) 換成排好的公式，V_A、h_min 換成真的下標 */
  function typeset(node) {
    if (!node) return;
    const PL = engine(), text = node.textContent || "";
    if (/\\[([]/.test(text)) renderMath(node);
    if (/_|-\.?\d/.test(text) && PL && PL.subscripts) PL.subscripts(node);      // 順便把負號 -6 寫成 −6
  }
  function renderMath(node) {
    const FORMULA = window.PhysicsLabFormula;
    if (!FORMULA) return;
    ensureCss("css/formula.css");
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null), hits = [];
    for (let t; (t = walker.nextNode());) if (/\\[([]/.test(t.nodeValue)) hits.push(t);
    hits.forEach(n => {
      const out = document.createDocumentFragment(), src = n.nodeValue; let at = 0;
      src.replace(MATH_RE, (all, a, b, i) => {
        const box = document.createElement("span"); box.innerHTML = FORMULA.rich(a != null ? a : b);
        out.append(src.slice(at, i), box.firstChild); at = i + all.length;
      });
      out.append(src.slice(at)); n.replaceWith(out);
    });
  }

  /*
   * 一條式子一行。課程把一個實驗的公式寫在同一對 \( \) 裡、用 \quad 隔開，
   * 但整串排成一行在一步一步的卡片裡放不下，在手機上更會擠成好幾截。
   */
  function showFormula(box, src) {
    const FORMULA = window.PhysicsLabFormula;
    if (!FORMULA) { box.textContent = src || ""; return; }
    ensureCss("css/formula.css");
    box.innerHTML = String(src || "").replace(/^\s*\\\(|\\\)\s*$/g, "").split(/,?\s*\\q?quad\s*/)
      .filter(t => t.trim()).map(t => "<div>" + FORMULA.rich(t.trim()) + "</div>").join("");
  }

  /* ------------------------------- 實驗進度：觀察點 → 完成實驗 -------------------------------
   * 實驗中由 sim-observe.js 在兩個階段彈出觀察題（播放時、改變參數後），
   * 這裡把進度畫在教材欄的「實驗進度」清單，全部觀察完再引導到最下方的總結題。
   */
  const OBS = { id: null, stages: [], done: {}, nudged: false };
  const OBS_TEXT = {
    play: ["再生して観察", "再生すると実験が動き出します。区切りのところで止まって、何が見えたかを聞きます"],
    param: ["パラメータを 1 つ変える", "一時停止中にスライダーを少し動かして手をはなすと、どの測定値が変わったかを聞きます"]
  };
  function finishStats() {
    const root = $("#practice-list");
    const items = root ? Array.from(root.querySelectorAll(".practice-status")) : [];
    return { right: items.filter(n => n.textContent === "正解").length, total: items.length };
  }
  function updateFinish() {
    const st = finishStats();
    const c = $("#finish-count"); if (c) c.textContent = st.right + " / " + st.total;
    const card = $("#finish-card"); if (card) card.classList.toggle("is-complete", st.total > 0 && st.right === st.total);
    renderObserveTrack();
  }
  function renderObserveTrack() {
    const list = $("#observe-steps");
    if (!list) return;
    list.innerHTML = "";
    const steps = OBS.stages.map(k => ({ key: k, title: OBS_TEXT[k][0], desc: OBS_TEXT[k][1], state: OBS.done[k] || "" }));
    const st = finishStats();
    steps.push({ key: "finish", title: "まとめの問題", desc: st.total ? st.right + " / " + st.total + " 問正解" : "読み込み中…",
      state: st.total && st.right === st.total ? "right" : "" });
    steps.forEach((s, i) => {
      const li = el("li", "observe-step" + (s.state ? " is-" + s.state : ""), list);
      const n = el("span", "observe-step-n", li); n.textContent = s.state ? "✓" : String(i + 1);
      const tx = el("div", "observe-step-text", li);
      const b = el("b", null, tx); b.textContent = s.title;
      const d = el("span", null, tx); d.textContent = s.state === "seen" ? "観察ずみ（答えは解説の中）" : s.desc;
      if (s.key === "finish") {
        /*
         * 可點的是蓋在整列上的透明按鈕，而不是把 <li> 改成 role="button"：
         * <ol> 只能直接放 <li>，li 一變成按鈕，螢幕報讀器就讀不出「第 3 項，共 3 項」，
         * 原生 <button> 也省掉自己處理 Enter／空白鍵。
         */
        li.classList.add("is-link");
        const hit = el("button", "observe-step-hit", li); hit.type = "button";
        hit.setAttribute("aria-label", s.title + "：" + d.textContent + "。ページ下の「実験のまとめ」へ移動");
        hit.addEventListener("click", () => { const card = $("#finish-card"); if (card) card.scrollIntoView({ behavior: "smooth", block: "start" }); });
      }
    });
  }
  function nudgeFinish() {
    if (OBS.nudged || $("#exp-view").classList.contains("is-path")) return;
    const st = finishStats();
    if (st.total && st.right === st.total) return;
    OBS.nudged = true;
    document.querySelectorAll(".finish-nudge").forEach(n => n.remove());
    const t = el("div", "finish-nudge", document.body);
    t.setAttribute("role", "status");
    const tx = el("div", null, t);
    const b = el("b", null, tx); b.textContent = "観察できました";
    const sp = el("span", null, tx); sp.textContent = "最後に「実験のまとめ」の問題で、ちゃんと理解できたか確かめます。";
    const go = el("button", "finish-nudge-go", t); go.type = "button"; go.textContent = "まとめの問題へ";
    const x = el("button", "finish-nudge-x", t); x.type = "button"; x.setAttribute("aria-label", "閉じる"); x.textContent = "×";
    const close = () => t.remove();
    go.addEventListener("click", () => { close(); const card = $("#finish-card"); if (card) card.scrollIntoView({ behavior: "smooth", block: "start" }); });
    x.addEventListener("click", close);
    setTimeout(close, 12000);
  }
  window.addEventListener("pl-observe-ready", e => {
    const d = e.detail || {};
    if (d.id !== currentId) return;
    OBS.id = d.id; OBS.stages = d.stages || []; OBS.done = d.done || {};
    renderObserveTrack();
  });
  window.addEventListener("pl-observe", e => {
    const d = e.detail || {};
    if (d.id !== currentId) return;
    OBS.done = d.done || OBS.done;
    renderObserveTrack();
    if (OBS.stages.length && OBS.stages.every(k => OBS.done[k])) setTimeout(nudgeFinish, 900);
  });
  document.addEventListener("click", e => {
    if (e.target.closest && e.target.closest("#practice-list")) setTimeout(updateFinish, 0);
  });

  /* ------------------------------- 學習存檔與計劃 ------------------------------- */
  function showSaveStatus(message, tone) {
    const status = $("#save-status");
    if (!status) return;
    status.textContent = message;
    status.classList.remove("ok", "warn");
    if (tone) status.classList.add(tone);
  }

  function collectLearningSave() {
    const data = {};
    store.keys("pl-").forEach(key => { const value = store.raw(key); if (value != null) data[key] = value; });
    return {
      app: "senior-science",
      version: 1,
      exportedAt: new Date().toISOString(),
      totalExperiments: C.totalExperiments,
      data
    };
  }

  function exportLearningSave() {
    const save = collectLearningSave();
    const blob = new Blob([JSON.stringify(save, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "senior-science-save-" + todayKey() + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    // 有些瀏覽器的下載是非同步開始的，馬上撤銷網址會讓下載變成 0 位元組
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showSaveStatus("学習データを書き出しました", "ok");
  }

  function importLearningSave(file) {
    if (!file) return;
    // 8 MB 以上不可能是這個網站的存檔，先擋掉避免瀏覽器卡死。
    if (file.size > 8 * 1024 * 1024) { showSaveStatus("ファイルが大きすぎます。このサイトのデータか確認してください", "warn"); return; }
    const reader = new FileReader();
    reader.onerror = () => showSaveStatus("ファイルを読み込めませんでした", "warn");
    reader.onload = () => {
      let entries, skipped = 0;
      try {
        const save = JSON.parse(String(reader.result || ""));
        if (!save || save.app !== "senior-science" || !save.data || typeof save.data !== "object") {
          showSaveStatus("データの形式が正しくありません", "warn");
          return;
        }
        /*
         * 先把資料驗完、整理好，再動現有進度。
         * 逐筆檢查形狀（safe.js 的 saveEntryOk）：以前只確認「值是字串」，
         * 一份 pl-progress 寫成 5 的存檔匯入之後，這台裝置每次開站都停在空白頁，
         * 而且沒有任何畫面可以把它清掉。形狀不對的那幾筆略過，其餘照常匯入。
         */
        const all = Object.entries(save.data);
        entries = all.filter(([key, value]) => SAFE.saveEntryOk(key, value));
        skipped = all.length - entries.length;
        if (!entries.length) { showSaveStatus("データの中に使える学習記録がありません", "warn"); return; }
      } catch (e) {
        showSaveStatus("データが正しい JSON ではありません", "warn");
        return;
      }

      // 只更新通過驗證且確實存在於存檔的項目。舊版存檔不含的作品與被略過的資料都保留。
      const changes = [];
      for (const [key, value] of entries) {
        const before = store.raw(key);
        if (store.setRaw(key, value)) { changes.push([key, before]); continue; }
        // 倒序還原，先騰出剛才寫入的空間，避免配額不足讓回復本身也失敗。
        for (const [k, old] of changes.reverse()) {
          if (old == null) store.remove(k); else store.setRaw(k, old);
        }
        showSaveStatus("書き込みに失敗したので、元の進み具合に戻しました", "warn");
        return;
      }

      viewed = readViewed();
      setScope(store.get(SCOPE_KEY, ""));
      applyTheme(preferredTheme());
      // 側邊目錄的完成標記與展開狀態也要一起重畫，否則畫面與存檔不一致。
      refreshViewedMarks();
      renderStudyCenter();
      syncPlanControls(readPlan());
      route();
      showSaveStatus("" + entries.length + " 件の学習記録を読み込みました" + (skipped ? "。形式が合わない " + skipped + " 件は読み込んでいません" : ""), skipped ? "warn" : "ok");
    };
    reader.readAsText(file);
  }

  function getPlanDaysValue() {
    const select = $("#plan-days");
    const custom = $("#custom-days");
    const raw = select && select.value === "custom" ? Number(custom && custom.value) : Number(select && select.value);
    return Math.max(3, Math.min(120, Number.isFinite(raw) ? Math.round(raw) : 30));
  }

  /* 一個實驗照四步做完大約 8 分鐘；每天幾分鐘由範圍和天數算出來，不必自己填 */
  const LAB_MINUTES = 8;
  function planDraft() {
    const scoped = FLAT.filter(inScope).map(f => f.exp.id), unseen = scoped.filter(id => !viewed.has(id)), ids = unseen.length ? unseen : scoped;
    const days = Math.min(getPlanDaysValue(), ids.length), most = Math.ceil(ids.length / days), least = Math.floor(ids.length / days);
    return { ids, days, most, least, again: !unseen.length, minutes: Math.max(10, Math.min(180, Math.round(most * LAB_MINUTES / 5) * 5)) };
  }
  function planPreview() {
    const box = $("#plan-preview"); if (!box) return;
    const p = planDraft(), what = scopeKind ? SCOPE_KINDS[scopeKind] : "すべて";
    box.textContent = (p.again ? what + " " + p.ids.length + " 個とも終わっています。最初からもう一度割り当てます。" : what + "の実験のうち、まだのものが " + p.ids.length + " 個あります。") +
      "" + p.days + " 日に分けると、1 日 " + (p.least === p.most ? p.most : p.least + " から " + p.most) + " 個、およそ " + p.minutes + " 分です。" +
      (p.most > 8 ? "1 日にこの数をこなすのは大変です。日数を長くしてください。" : "");
  }

  /*
   * 把實驗切成每日任務
   * 原本用 index % days 輪流發牌，第 1 天會拿到第 1、第 1+days、第 1+2days… 個實驗，
   * 等於每天都在不同章節之間跳來跳去，完全違反課程的先後順序。
   * 改成依課程順序切成連續區塊：同一天的實驗彼此相關，也維持章節的學習脈絡。
   */
  function distributePlan(ids, days) {
    const total = ids.length;
    const schedule = Array.from({ length: days }, (_, i) => ({ day: i + 1, ids: [] }));
    if (!total) return schedule;
    const base = Math.floor(total / days);
    const extra = total % days;   // 前 extra 天各多分一個，避免最後一天暴增
    let cursor = 0;
    for (let day = 0; day < days; day += 1) {
      const size = base + (day < extra ? 1 : 0);
      schedule[day].ids = ids.slice(cursor, cursor + size);
      cursor += size;
    }
    return schedule;
  }

  function createStudyPlan() {
    const { ids, days, minutes } = planDraft();
    store.set(STUDY_PLAN_KEY, { version: 1, createdAt: new Date().toISOString(), startDate: todayKey(), days, minutes, totalTasks: ids.length, schedule: distributePlan(ids, days) });
    renderStudyCenter();
    showSaveStatus("" + days + " 日間の学習計画を作りました", "ok");
  }

  function goNextUnseen() {
    const target = FLAT.find(f => !viewed.has(f.exp.id) && inScope(f)) || FLAT.find(inScope);
    if (target) location.hash = "#" + target.exp.id;
  }

  function clearStudyPlan() {
    store.remove(STUDY_PLAN_KEY);
    renderStudyCenter();
    showSaveStatus("学習計画を消しました", "warn");
  }

  function syncPlanControls(plan) {
    const select = $("#plan-days");
    const customWrap = $("#custom-days-wrap");
    const custom = $("#custom-days");
    if (!select) return;
    const days = plan ? plan.days : getPlanDaysValue();
    const preset = ["7", "14", "30"].includes(String(days));
    select.value = preset ? String(days) : "custom";
    if (customWrap) customWrap.hidden = select.value !== "custom";
    if (custom && !preset) custom.value = days;
    $("#btn-create-plan").textContent = plan ? "計画を組み直す" : "計画を作る";
    $("#btn-clear-plan").hidden = !plan;
    planPreview();
  }
  /*
   * 使用者自己改了「計劃天數」：只切換自訂欄位，不能把選單改回現有計劃的天數。
   * 以前這裡直接呼叫 syncPlanControls(plan)，已經有 30 天計劃的人選「7 天衝刺」會立刻被彈回 30 天，
   * 除非先按「清除計劃」，否則永遠排不出別的天數。
   */
  function onPlanDaysChange() {
    const select = $("#plan-days"), customWrap = $("#custom-days-wrap");
    if (select && customWrap) customWrap.hidden = select.value !== "custom";
    planPreview();
  }

  function renderTodayTasks(plan, dayIndex) {
    const list = $("#today-task-list");
    if (!list) return;
    list.innerHTML = "";
    if (!plan || dayIndex < 0 || dayIndex >= plan.schedule.length) return;
    const today = plan.schedule[dayIndex];
    const visible = today.ids.slice(0, 7);
    visible.forEach((id, index) => {
      const f = byId[id];
      if (!f) return;
      const task = el("button", "today-task" + (viewed.has(id) ? " done" : ""), list);
      task.type = "button";
      const no = el("span", "today-task-index", task); no.textContent = String(index + 1).padStart(2, "0");
      const name = el("span", "today-task-name", task); name.textContent = f.exp.title;
      if (viewed.has(id)) { const check = el("span", "today-task-check", task); check.textContent = "完了"; }
      task.addEventListener("click", () => location.hash = "#" + id);
    });
    if (today.ids.length > visible.length) {
      const more = el("div", "today-task more", list);
      const name = el("span", "today-task-name", more); name.textContent = "このほかに " + (today.ids.length - visible.length) + " 個の実験があります。上の予定が終わったら、サイドバーの一覧から続けてください。";
    }
  }

  /*
   * 該複習的：答錯過、今天到期的題目（practice.js 記在 pl-review），加上沒有全對的章節檢核。
   * 以前列的是「還沒讀完的模組」，那是進度，不是複習；而且點下去開的是沒做過的實驗。
   */
  function renderReviewFocus() {
    const box = $("#review-focus"), root = $("#review-focus-list");
    if (!box || !root) return;
    const all = store.object("pl-review"), today = todayKey(), due = {}, oldest = {};
    Object.keys(all).forEach(key => {
      const id = key.replace(/-(?:[qmw]\d+|num)$/, "");
      if (byId[id] && all[key] && all[key].d <= today) {
        due[id] = (due[id] || 0) + 1;
        if (!oldest[id] || all[key].d < oldest[id]) oldest[id] = all[key].d;
      }
    });
    root.innerHTML = "";
    const row = (color, name, meta, href, go) => {
      const a = el(href ? "a" : "button", "review-focus-item", root);
      if (href) a.href = href; else { a.type = "button"; a.addEventListener("click", go); }
      a.style.setProperty("--m-color", color);
      el("span", "review-focus-name", a).textContent = name;
      el("span", "review-focus-meta", a).textContent = meta;
    };
    const ids = Object.keys(due).sort((a, b) => String(oldest[a]).localeCompare(String(oldest[b])) || byId[a].order - byId[b].order);
    const addDue = id => row(byId[id].mod.color, byId[id].exp.title, "復習 " + due[id] + " 問", "#" + id + "?step=use");
    ids.slice(0, 5).forEach(addDue);
    if (ids.length > 5) row("var(--accent)", "復習問題をすべて表示", "+" + (ids.length - 5), "", e => {
      const more = e.currentTarget;
      ids.slice(5).forEach(id => { addDue(id); more.before(root.lastChild); });
      root.children[5].focus();
      more.remove();
    });
    let checkpoints = 0;
    C.modules.forEach(m => {
      const c = store.get("pl-checkpoint-" + m.id, null);
      if (!c || !c.total || c.score == null || c.score >= c.total) return;
      checkpoints++;
      row(m.color, "単元" + m.no + " · " + m.title, "確認テストに再挑戦 " + c.score + " / " + c.total, "", async e => {
        const button = e.currentTarget, hash = location.hash;
        button.disabled = true;
        try {
          await loadScript(versioned("js/practice.js"));
          if (button.isConnected && location.hash === hash) quiz().checkpoint(m, null, null, () => {
            renderStudyCenter(true);
            (root.querySelector("button") || root.firstChild || $("#btn-next-unseen"))?.focus({ preventScroll: true });
          });
        } catch {
          button.lastChild.textContent = "読み込み失敗。押して再試行";
        } finally { button.disabled = false; }
      });
    });
    box.hidden = !root.children.length;
    const n = Object.values(due).reduce((a, b) => a + b, 0), hero = $("#hero-review");
    if (hero) {
      hero.hidden = box.hidden;
      hero.textContent = n ? "今日の復習は " + n + " 問" : "復習する確認テスト " + checkpoints;
      hero.onclick = () => { box.scrollIntoView({ block: "center" }); root.firstChild?.focus({ preventScroll: true }); };
    }
  }

  /* keepDays：只是換了範圍，正在選的天數不要被現有計劃蓋掉 */
  function renderStudyCenter(keepDays) {
    const title = $("#today-plan-title");
    const summary = $("#today-plan-summary");
    if (!title || !summary) return;
    const plan = readPlan();
    if (keepDays) planPreview(); else syncPlanControls(plan);
    const allPlanned = plan ? plan.schedule.flatMap(day => day.ids).filter(id => byId[id]) : [];
    const allDone = allPlanned.filter(id => viewed.has(id)).length;
    const currentIndex = plan ? dayDiff(plan.startDate) : -1;
    const today = plan && currentIndex >= 0 && currentIndex < plan.schedule.length ? plan.schedule[currentIndex] : null;
    const todayTotal = today ? today.ids.length : 0;
    const todayDone = today ? today.ids.filter(id => viewed.has(id)).length : 0;
    const pct = todayTotal ? Math.round(todayDone / todayTotal * 100) : 0;
    const fill = $("#today-progress-fill"); if (fill) fill.style.width = pct + "%";
    const progressText = $("#today-progress-text"); if (progressText) progressText.textContent = todayDone + " / " + todayTotal;
    const progressPct = $("#today-progress-percent"); if (progressPct) progressPct.textContent = pct + "%";
    renderReviewFocus();

    // 沒有計劃時不畫一條 0 / 0 的空進度條
    const progressBox = document.querySelector("#today-plan-card .today-progress");
    if (progressBox) progressBox.hidden = !today;
    if (!plan) {
      const mine = FLAT.filter(inScope), next = mine.find(f => !viewed.has(f.exp.id));
      title.textContent = next ? "次：" + next.exp.title : "全部の実験を一通り終えました";
      summary.textContent = (next ? "単元" + next.mod.no + " · " + next.mod.title + "。" : "") + (scopeKind ? SCOPE_KINDS[scopeKind] : "") + "これまでに " + mine.filter(f => viewed.has(f.exp.id)).length + " / " + mine.length + " 個の実験をしました。";
      renderTodayTasks(null, -1);
      return;
    }
    if (currentIndex >= plan.schedule.length) {
      title.textContent = "計画が終わりました";
      summary.textContent = "この " + plan.days + " 日間の計画には " + plan.totalTasks + " 個の実験があり、いま " + allDone + " 個が終わっています。次の復習の計画を作り直せます。";
      renderTodayTasks(null, -1);
      return;
    }
    title.textContent = "第 " + (currentIndex + 1) + " 日目、およそ " + plan.minutes + " 分";
    summary.textContent = "今日の予定は " + todayTotal + " 個の実験。計画全体では " + allDone + " / " + allPlanned.length + " 個が終わっています。";
    renderTodayTasks(plan, currentIndex);
  }

  /*
   * booted：初始化時的第一次 route() 跑完才設為 true。
   * 剛載入網址就直接開實驗時，頁面本來就在頁首、也不需要淡入；
   * 之後任何換頁（包括從首頁捲到一半點模組卡）都要回頁首與淡入。
   */
  let booted = false;
  function stopCurrentSim() {
    if (currentSim && currentSim.stop) { try { currentSim.stop(); } catch (e) {} }
    currentSim = null;
  }
  /*
   * 每開一個實驗就換一個全新的 #sim-root，舊的整個丟掉。
   *
   * 以前一直重用同一個節點、只把內容清空。但引擎和各個附加模組（觀察提問、記錄表、版面平衡）
   * 都把監聽器、ResizeObserver、輪詢計時器掛在 root 上，並用 root.isConnected 判斷「這個實驗還在不在」——
   * root 永遠連在頁面上，所以它們永遠不會收：
   *   · 連開 30 個實驗，每一輪多留 8,800 個節點、1,900 個監聽器，舊實驗每 300 ms 的輪詢照跑；
   *   · 開過 30 個實驗之後，暫停中拉一次滑桿要 198 ms（剛開站是 41 ms）：前面每個實驗都跟著重畫；
   *   · 晚到的計時器（記錄表最多等 2 秒才建）同樣擋不住，程式上沒有東西阻止它把舊實驗的面板塞進新實驗。
   * 引擎那邊另外有一道保險（每次建置一個 AbortController，見 sim-core.js 的 register）；
   * 這裡負責讓「舊 root 已經不在頁面上」這件事成立，舊程式抓著的參考全部落空。
   */
  function freshSimRoot() {
    const old = $("#sim-root");
    if (!old || !old.parentNode) return old;
    // 建到一半就失敗的實驗沒有 api.stop 可以呼叫，由 root 上的 signal 收尾
    if (old._plAbort) { try { old._plAbort.abort(); } catch (e) {} }
    const next = document.createElement("div");
    next.id = "sim-root";
    old.parentNode.replaceChild(next, old);
    return next;
  }
  /* 自學版的版面：一步一步（預設，js/sim-path.js）或一次看全部 */
  const exploreRequested = () => /[?&]explore=1(?:&|$)/.test(location.hash);
  const questionRequested = () => !!SAFE.questionLink(location.hash, SAFE.hashId(location.hash));
  const stepwise = () => exploreRequested() || questionRequested() || store.get("pl-layout", "path") !== "all";
  window.addEventListener("pl-layout", () => { if (currentId) openExp(currentId); });
  window.addEventListener("pl-formula", e => showFormula(e.detail.box, e.detail.src));

  function openExp(id, resume) {
    const f = byId[id];
    if (!f) { location.hash = ""; return; }
    /*
     * 回到頁首，而且放在最前面做：這時畫面還沒被動過，瀏覽器不必為了算捲動範圍重新排版。
     * 以前放在函式最後，整頁內容剛換完就設捲動位置，等於強迫同步排版一次
     * （CPU 節流 4 倍時約 100 ms，是開實驗第二貴的一步）。剛載入網址時本來就在頁首，不必動。
     */
    if (booted) { const main = $(".main"); if (main && main.scrollTop) main.scrollTop = 0; window.scrollTo({ top: 0, behavior: "instant" }); }
    cancelInteraction(); stopCurrentSim(); currentId = id;
    syncDemoMode();   // 一定在建置實驗之前：sim-core 建置時才讀模式
    const { exp, mod } = f;
    Object.assign(OBS, { id, stages: [], done: {}, nudged: false });
    document.querySelectorAll(".finish-nudge").forEach(n => n.remove());
    const plist = $("#practice-list");
    if (plist) { plist.innerHTML = ""; plist.dataset.state = "loading"; }
    updateFinish();

    showView("exp");
    const view = $("#exp-view");
    view.classList.toggle("is-path", stepwise() && !stageFlag());      // 建置之前就先收起來，畫面才不會跳一下
    view.style.setProperty("--m-color", mod.color);
    document.documentElement.style.setProperty("--m-color", mod.color); // 讓 canvas 也能取用模組色

    /*
     * 換實驗時淡入。剛載入網址直接開實驗時不淡入：動畫從透明開始，
     * 標題與說明要等淡入跑完才算「畫出來」，最大內容繪製（LCP）平白慢了 0.3–0.4 秒。
     */
    const firstOpen = !booted;
    /*
     * 重播淡入：在兩個內容相同、名字不同的動畫之間輪流換（.fade-in ↔ .fade-in-alt），動畫名稱一變就會重新播。
     * 以前是「拿掉 class → 讀 offsetWidth → 加回去」，中間那次讀取會強迫整頁同步排版。
     */
    if (!firstOpen) {
      const alt = view.classList.contains("fade-in");
      view.classList.toggle("fade-in", !alt);
      view.classList.toggle("fade-in-alt", alt);
    }

    // 頁首：麵包屑是真的連結（回首頁、回這個模組的目錄），不再只是一行字
    const crumb = $("#exp-crumb");
    crumb.innerHTML = "";
    const homeLink = el("a", "exp-crumb-link", crumb); homeLink.href = "#home"; homeLink.textContent = "トップ";
    el("span", "sep", crumb).textContent = "/";
    const modLink = el("button", "exp-crumb-link exp-crumb-mod", crumb); modLink.type = "button";
    modLink.textContent = "単元" + mod.no + " · " + mod.title;
    modLink.title = "トップページの単元一覧へ：「" + mod.title + "」";
    modLink.addEventListener("click", () => showCatalogModule(mod.id));
    el("span", "sep", crumb).textContent = "/";
    const here = el("span", "exp-crumb-here", crumb);
    here.textContent = "第 " + (f.indexInMod + 1) + " / " + mod.experiments.length + " 実験";
    here.setAttribute("aria-current", "page");
    const hw = !stageFlag() && homework(id);
    if (hw) {                                        // 在做老師的作業：回得去作業清單，也看得到做到第幾個
      const back = el("a", "exp-crumb-link exp-crumb-mod"); back.href = "#hw"; back.textContent = "課題 " + (hw.at + 1) + " / " + hw.ids.length;
      crumb.replaceChild(back, modLink); here.previousElementSibling.remove(); here.remove();
    }
    $("#exp-title").textContent = exp.title;
    $("#exp-lead").textContent = exp.concept;
    // 學測、分科，還是課綱沒有的延伸；教材區另外有一段「考題怎麼問」
    const where = scopeOf(id);
    if (where.label) {
      const b = el("span", "exp-exam-tag", crumb); b.textContent = where.label;
      b.title = where.kind === "gsat" ? "台湾の共通テストと科目別試験の両方に出ます" : where.kind === "ast" ? "台湾の科目別試験だけに出ます" : where.kind === "extra" ? "高校の課程にはない内容です。先で学ぶものと考えてかまいません" : "中学で習い、高校でもまた使います";
      if (where.books.length) el("span", "exp-exam-book", b).textContent = where.books.join("、");
    }
    const examBox = $("#guide-exam");
    if (examBox) {
      examBox.hidden = !(exp.exam && exp.exam.how);
      $("#guide-exam-how").textContent = exp.exam && exp.exam.how ? exp.exam.how : "";
    }
    renderExperimentLearningPath(id);
    renderLearningOutput(f);

    /*
     * 模擬工作區
     * 程式碼採延遲載入，因此先顯示載入狀態，等對應的檔案就緒再建置。
     * 期間使用者若已經切到別的實驗（openToken 改變），就放棄這次建置，
     * 避免慢的網路下舊實驗蓋掉新實驗。
     */
    const simRoot = freshSimRoot();
    const token = ++openToken;
    const loading = el("div", "sim-loading", simRoot);
    loading.setAttribute("role", "status");
    loading.textContent = "シミュレーションを読み込んでいます…";
    const formula = ensureFormula();
    // 節點只在老師演示時下載。先掛完探測、導覽與分享，才能讀到此實驗的實測關係。
    const teaching = stageFlag() && ensureEngine().then(async ok => {
      if (!ok) return;
      await Promise.all(["js/teacher-moments.js", "js/teacher-presets.js", "js/teacher-lesson.js", "js/teacher-questions.js", "js/teacher-guide.js"]
        .map(file => loadScript(versioned(file)).catch(err => console.warn(err))));
      const lesson = engine().teacherLesson;
      if (lesson) lesson.configure(() => Promise.all([
        loadScript(versioned("js/teacher-index.js")), ensureCss("css/lesson.css"), loadScript(versioned("js/teacher-presets.js"))
      ]), closeStageMenu);
    });
    const exploring = !stageFlag() && exploreRequested() && ensureEngine().then(async ok => {
      if (ok) await Promise.all([ensureCss("css/explore.css").catch(err => console.warn(err)), ...["js/teacher-moments.js", "js/teacher-presets.js", "js/teacher-questions.js", "js/explore-checks.js", "js/sim-explore.js"]
        .map(file => loadScript(versioned(file)).catch(err => console.warn(err)))]);
    });
    const ready = Promise.all([ensureExperiment(exp.id), formula, teaching, exploring]).then(([state]) => state);
    ready.then(state => {
      if (token !== openToken) return;
      simRoot.innerHTML = "";
      // 重試時換一個乾淨的 root，也讓量測題依照新的實驗台再出一次。
      const retry = () => openExp(id);
      if (state !== "ready") { showSimProblem(simRoot, state, retry); return; }
      try {
        if (resume) simRoot._studentSnapshot = resume.settings;
        currentSim = engine().get(exp.id).build(simRoot) || {};
        if (resume) requestAnimationFrame(() => {
          if (token !== openToken) return;
          $("#exp-present")?.focus({preventScroll:true});
          window.scrollTo({top:resume.top,behavior:"instant"});
        });
        if (!simRoot.classList.contains("is-path")) {
          view.classList.remove("is-path");
          if (stepwise() && !stageFlag() && !loadedFiles.has(versioned("js/sim-path.js"))) {
            const note = el("div", "step-fallback", simRoot);
            note.setAttribute("role", "status");
            el("span", null, note).textContent = "学習ステップがまだ読み込まれていません。先に実験を操作するか、ステップの読み込みをもう一度試してください。";
            const again = el("button", "study-btn", note);
            again.type = "button"; again.textContent = "もう一度試す";
            again.addEventListener("click", retry);
            simRoot.prepend(note);
          }
        }
        if (!stageFlag()) markVisited(id);
        arrangeStage();
        setTimeout(arrangeStage, 0);
      } catch (err) {
        console.error("シミュレーションの読み込みに失敗：" + exp.id, err);
        showSimProblem(simRoot, "crashed", retry);
        return;
      }
      scheduleExpToc();
      setTimeout(scheduleExpToc, 60);
      prefetchNeighbours(f);
    });
    // 本頁導覽那一列先把位置佔住（免得內容晚一格被往下推），內容等畫面排好再填
    const toc = $("#exp-toc");
    if (toc) toc.hidden = view.classList.contains("is-path") || document.body.classList.contains("stage-only");
    scheduleExpToc();

    // 教材：公式與重點
    $("#guide-concept").textContent = exp.concept;
    const ul = $("#guide-points"); ul.innerHTML = "";
    exp.points.forEach(p => { const li = el("li", null, ul); li.textContent = p; });
    /*
     * 題目練習要等題庫就緒；換頁競爭用與模擬同一個 token 擋掉。
     * 題庫排在模擬的程式後面抓：它在頁面下方，卻有 37 KB，以前和引擎同時下載，
     * 慢速連線上會把實驗台出現的時間往後推約 0.2 秒。
     */
    const loadPractice = async () => {
      if (token !== openToken || !plist) return;
      plist.dataset.state = "loading";
      plist.replaceChildren();
      await ensureQuestions(mod.id);
      if (token !== openToken) return;
      const count = quiz() ? quiz().render(f) : 0;
      const full = count && (window.PhysicsLabQuestionBank || {})[id];
      plist.dataset.state = full ? "ready" : "partial";
      if (!full) {
        const note = el("div", "practice-empty", plist);
        note.setAttribute("role", "status");
        el("p", null, note).textContent = "問題のダウンロードが終わっていません。ネットに接続してから「もう一度試す」を押してください。";
        const again = el("button", "study-btn", note); again.type = "button"; again.textContent = "もう一度試す";
        again.addEventListener("click", loadPractice);
      }
      typeset(ul);
    };
    ready.then(loadPractice);
    const formulaBox = $("#guide-formula");
    formulaBox.textContent = "";
    formula.then(() => { if (token === openToken) showFormula(formulaBox, exp.formula); });

    /*
     * 學習單入口
     * 競品分析的結論：老師採用一個教學網站的關鍵不是功能多寡，
     * 而是「能不能直接印一張紙帶進教室」。PhET 有 3,600 份教師活動，
     * 這裡至少要讓每個實驗都能一鍵取得對應的學習單。
     */
    const outputs = $("#learning-output");
    if (outputs) {
      const existing = outputs.querySelector(".worksheet-link-row");
      if (existing) existing.remove();
      const oldKeys = outputs.querySelector(".sim-shortcuts");
      if (oldKeys) oldKeys.remove();
      const row = el("div", "worksheet-link-row", outputs);
      const link = el("a", "worksheet-link", row);
      link.href = "p/worksheet-" + encodeURIComponent(exp.id) + ".html";
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = "実験ワークシートを開く";
      const note = el("span", "worksheet-link-note", row);
      note.textContent = "測定から記録、作図まで。A4 両面印刷にも対応";

      /* 鍵盤捷徑：自學與上台都用得到，寫在實驗頁而不是藏進說明書 */
      const keys = el("p", "sim-shortcuts", outputs);
      keys.textContent = "キーボード：スペース 再生／一時停止 · S コマ送り · R すべてリセット · ← → 実験を切り替え · / 検索";
    }

    // 上一個 / 下一個
    const prev = near(f, -1), next = near(f, 1);
    setNav($("#nav-prev"), prev, "前の実験");
    setNav($("#nav-next"), next || (hw && { back: true }), "次の実験");

    // 進度與側邊高亮
    highlightSidebar(id, mod.id);
    updateStageBar(id);
    document.title = exp.title + "｜物理実験室";
  }

  /*
   * 模擬開不起來時說清楚是哪一種狀況，並且給一顆重試。
   * 以前不管是「離線所以檔案抓不到」還是「真的還沒做」，畫面都寫「此實驗的互動模擬尚在開發中」，
   * 學生在捷運上斷線一下就以為這個實驗不存在。
   */
  function showSimProblem(root, state, retry) {
    $("#exp-view").classList.remove("is-path");      // 模擬開不起來就沒有步驟可走：把概念、公式、題目攤開來，至少還能讀
    const box = el("div", "empty sim-problem", root);
    box.setAttribute("role", "alert");
    const msg = el("p", "sim-problem-text", box);
    if (state === "missing") { msg.textContent = "この実験のシミュレーションは準備中です。考え方・公式・問題は下で先に読めます。"; return; }
    msg.textContent = state === "crashed"
      ? "シミュレーションの起動で問題が起きました。"
      : (navigator.onLine === false ? "いまはネットにつながっていません。この実験のプログラムはまだこの端末に保存されていません。" : "実験のプログラムを読み込めませんでした。通信が不安定なのかもしれません。");
    const hint = el("p", "sim-problem-hint", box);
    hint.textContent = state === "crashed"
      ? "もう一度試してください。それでも動かないときはページを再読み込みしてください。"
      : "ネットにつないでから「もう一度試す」を押してください。ネットのない場所でよく使うなら、トップページの学習センターで先に「全実験をダウンロード」を押しておくと安心です。";
    const again = el("button", "study-btn primary", box); again.type = "button"; again.textContent = "もう一度試す";
    again.addEventListener("click", retry);
  }

  /* 上一個／下一個是連結：沒有的那一邊拿掉 href（連結沒有 disabled），報讀器也讀得出「不可用」 */
  function setNav(link, target, dir) {
    link.querySelector(".nav-dir").textContent = dir;
    const back = !!(target && target.back);
    link.classList.toggle("is-back", back);
    link.querySelector(".nav-title").textContent = back ? "課題の一覧にもどる" : target ? target.exp.title : "—";
    if (target) { link.href = back ? "#hw" : "#" + target.exp.id; link.removeAttribute("aria-disabled"); }
    else { link.removeAttribute("href"); link.setAttribute("aria-disabled", "true"); }
  }

  /* ------------------------------- 本頁導覽 -------------------------------
   * 實驗頁很長（1366 寬時約 4,300 px）：實驗台、預測、記錄、量到的關係、挑戰、概念、總結題、課本銜接。
   * 這一列貼在頂欄下面，只列出「這個實驗真的有、而且現在看得到」的區塊，
   * 捲到哪一段就把那一段標起來。區塊由各外掛在建置後才插入，所以建置完再掃一次。
   */
  const TOC_SECTIONS = [
    ["stage", "実験台", "#sim-root .sim-visual-panel"],   // .sim-stage 是 display: contents，量不到位置
    ["predict", "まず予想", "#sim-root .sim-predict"],
    ["relations", "測った関係", "#sim-root .sim-causality, #sim-root .sim-relations"],
    ["challenge", "チャレンジ", "#sim-root .sim-challenge"],
    ["record", "記録表", "#sim-root .sim-record"],
    ["guide", "考え方と公式", "#guide-card"],
    ["finish", "確認問題", "#finish-card"],
    ["output", "教科書とのつながり", "#learning-output"]
  ];
  let tocObserver = null, tocTargets = [];
  /* 回首頁時把目錄的觀察器收掉：它觀察的區塊都在舊實驗裡，留著只會抓住整棵舊畫面不放 */
  function clearExpToc() {
    if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
    tocTargets = [];
    cancelAnimationFrame(tocRaf); clearTimeout(tocTimer); tocRaf = tocTimer = 0;
    const nav = $("#exp-toc"); if (nav) nav.innerHTML = "";
  }
  /*
   * 目錄要量每個區塊在畫面上的位置。換實驗的同一個工作裡整頁內容剛被改過，
   * 這時去量會強迫瀏覽器當場排版，而且開一次實驗量了三次（CPU 節流 4 倍時合計約 190 ms）。
   * 改成等瀏覽器自己把這一格畫完再量：那時版面是現成的，量測幾乎不花時間；同一格內的多次要求併成一次。
   */
  let tocRaf = 0, tocTimer = 0;
  function scheduleExpToc() {
    if (tocRaf || tocTimer) return;
    tocRaf = requestAnimationFrame(() => {
      tocRaf = 0;
      tocTimer = setTimeout(() => { tocTimer = 0; buildExpToc(); }, 0);
    });
  }
  function buildExpToc() {
    const nav = $("#exp-toc");
    if (!nav) return;
    // 教師演示版是一頁式實驗台，沒有往下的內容
    if (document.body.classList.contains("stage-only") || $("#exp-view").matches('.is-path, [style*="display: none"]')) {
      if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
      nav.innerHTML = ""; tocTargets = []; nav.hidden = true;
      return;
    }
    /*
     * 依「畫面上由上到下」排，不是依上面清單的順序：實驗台用 grid 排版，
     * 各區塊在畫面上的先後和 DOM 順序不同，寬螢幕與手機也不一樣。
     */
    const found = [];
    TOC_SECTIONS.forEach(([key, label, selector]) => {
      const node = Array.from(document.querySelectorAll(selector)).find(n => n.getClientRects().length > 0);
      if (node) found.push({ key, label, node, top: node.getBoundingClientRect().top });
    });
    found.sort((a, b) => a.top - b.top);
    // 和現在這一列完全一樣（同樣的區塊、同樣的節點）就不重建，目前標示的那一格也不會閃一下
    if (!nav.hidden && found.length === tocTargets.length && nav.children.length === found.length + 1 &&
        found.every((x, i) => tocTargets[i].key === x.key && tocTargets[i].node === x.node)) return;
    if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
    nav.innerHTML = "";
    tocTargets = [];
    found.forEach(({ key, label, node }) => {
      const btn = el("button", "exp-toc-link", nav);
      btn.type = "button"; btn.dataset.key = key; btn.textContent = label;
      btn.addEventListener("click", () => {
        node.scrollIntoView({ behavior: "smooth", block: "start" });
        setTocActive(key);
      });
      node.dataset.tocKey = key;
      node.classList.add("toc-anchor");
      tocTargets.push({ key, node });
    });
    // 「一次看全部」的版面從這裡換回一步一步
    const back = el("button", "exp-toc-link exp-toc-path", nav); back.type = "button"; back.textContent = "1 ステップずつ";
    back.addEventListener("click", () => { store.set("pl-layout", "path"); openExp(currentId); });
    nav.hidden = tocTargets.length < 3;
    if (nav.hidden || typeof IntersectionObserver !== "function") return;
    // 以視窗上方三分之一那條線為準：穿過那條線的區塊就是「目前在看」的
    tocObserver = new IntersectionObserver(() => {
      const line = window.innerHeight * 0.33;
      let best = tocTargets[0], bestTop = -Infinity;
      tocTargets.forEach(t => {
        const top = t.node.getBoundingClientRect().top;
        if (top <= line && top > bestTop) { best = t; bestTop = top; }
      });
      if (best) setTocActive(best.key);
    }, { rootMargin: "-20% 0px -60% 0px", threshold: [0, 1] });
    tocTargets.forEach(t => tocObserver.observe(t.node));
    setTocActive(tocTargets[0].key);
  }
  function setTocActive(key) {
    document.querySelectorAll("#exp-toc .exp-toc-link").forEach(b => {
      const on = b.dataset.key === key;
      b.classList.toggle("is-active", on);
      if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
  }

  function highlightSidebar(id, modId) {
    document.querySelectorAll(".exp-item.active").forEach(x => { x.classList.remove("active"); x.removeAttribute("aria-current"); });
    if (sideFill[modId]) sideFill[modId]();
    const item = document.querySelector('.exp-item[data-id="' + CSS.escape(id) + '"]');
    if (item) {
      item.classList.add("active");
      item.setAttribute("aria-current", "page");
      const mod = item.closest(".module");
      if (mod && !mod.classList.contains("open")) setModuleOpen(mod, true);
      /*
       * 側欄捲到目前的實驗。以前直接 scrollIntoView：開實驗的同一個工作裡整頁新內容還沒排版，
       * 它會強制同步排版一次（CPU 節流 4 倍時約 160 ms，是開實驗最貴的一步），
       * 側欄收起時還可能把主頁面捲走。改成畫面先畫出來再捲，而且只捲側欄自己。
       */
      const side = $("#sidebar");
      requestAnimationFrame(() => setTimeout(() => {
        if (!item.isConnected || !side || getComputedStyle(side).display === "none") return;
        const box = side.getBoundingClientRect(), r = item.getBoundingClientRect();
        if (r.top < box.top + 60) side.scrollTop -= box.top + 60 - r.top;
        else if (r.bottom > box.bottom - 8) side.scrollTop += r.bottom - box.bottom + 8;
      }, 0));
    }
    closeSidebarMobile();
  }

  /* ------------------------------- 進度 ------------------------------- */
  // Keep “last opened” separate from hands-on progress. Opening a guide,
  // pausing to read, swiping a touch screen and making a guess are navigation.
  let cancelInteraction = () => {};
  function watchInteraction(id) {
    cancelInteraction();
    const root = $("#sim-root");
    if (!root || viewed.has(id)) return;
    const target = [
      ".sim-controls :is(button,input,select,textarea)", ".sim-transport button",
      ".sim-presets button", ".sim-handle", "canvas", ".sim-tool-btn",
      ".sim-goal-reset", ".ctrl-stepper button", ".path-end",
      ".explore-actions .explore-pick", ".explore-peak", ".explore-record"
    ].join(",");
    function record(e) {
      if (e.isTrusted && currentId === id && e.target.closest?.(target)) completeExperiment(id);
    }
    // A click is cancelled when the browser takes over a pan gesture.
    // Sliders emit input while dragging, and buttons are also keyboard-operable.
    const events = ["click", "input", "change"];
    events.forEach(type => root.addEventListener(type, record, true));
    cancelInteraction = () => {
      events.forEach(type => root.removeEventListener(type, record, true));
      cancelInteraction = () => {};
    };
  }

  function completeExperiment(id) {
    cancelInteraction();
    if (viewed.has(id)) return;
    // 另一個分頁可能剛完成不同的實驗，寫回前先讀最新的清單。
    if (store.raw("pl-progress") != null) viewed = readViewed();
    viewed.add(id);
    store.set("pl-progress", [...viewed]);
    refreshViewedMarks();
  }

  function markVisited(id) {
    store.set("pl-last-viewed", id);
    refreshViewedMarks();
    watchInteraction(id);
  }
  function markSidebar() {
    document.querySelectorAll(".exp-item").forEach(it => {
      it.classList.toggle("viewed", viewed.has(it.dataset.id));
    });
    const pct = Math.round(viewed.size / C.totalExperiments * 100);
    const fill = $("#progress-fill"); if (fill) fill.style.width = pct + "%";
    const lab = $("#progress-count"); if (lab) lab.textContent = viewed.size + " / " + C.totalExperiments;
  }
  function refreshViewedMarks() { markSidebar(); paintHome(); }
  /* 首頁看不到的時候（直接開實驗、正在做實驗）先不排，回到首頁那一刻再排 */
  let homeState = "none";                                // none 還沒排過、stale 進度變了還沒重排、fresh
  function paintHome(now) {
    if (!now && currentId != null) { if (homeState === "fresh") homeState = "stale"; return; }
    if (homeState === "none") buildHome(); else refreshHomeProgress();
    renderStudyCenter();
    homeState = "fresh";
  }
  /* 首頁：目錄的個人進度＋英雄區的「繼續上次」。第一次來的人看到的是「從第一個實驗開始」。 */
  function refreshHomeProgress() {
    const done = $("#stat-done"); if (done) done.textContent = viewed.size;
    if ($("#catalog-panel") && $("#catalog-modules .catalog-tab")) {
      // 首頁開著時才重畫目錄面板；在實驗頁時下一次回首頁（route）會重畫
      if (currentId == null) selectCatalogModule(pickCatalogModule()); else refreshCatalogCounts();
    }
    const resume = $("#hero-resume"), start = $("#hero-start"), hw = homework(), hwLink = $("#hero-hw");
    if (hwLink) { hwLink.hidden = !(hw && hw.left); hwLink.textContent = "先生の課題があと " + (hw ? hw.left : 0) + " 実験"; }
    if (resume) {
      const target = byId[store.get("pl-last-viewed", "")];
      resume.hidden = !target;
      // 兩顆主按鈕不同時出現：做過實驗的人看到「繼續上次」，第一次來的人看到「從第一個實驗開始」
      if (start) {
        const first = FLAT.find(inScope).exp;
        start.hidden = !!target;
        start.href = "#" + first.id;
        start.querySelector("span").textContent = "自習 · " + first.title;
      }
      if (target) {
        resume.href = "#" + target.exp.id;
        const at = store.object("pl-path")[target.exp.id] || {}, step = !(at.d || []).includes("use") && { try: "操作", why: "理解", use: "練習" }[at.s];
        const name = target.exp.title + (step ? "、" + step : "");
        const title = $("#hero-resume-title"); if (title) title.textContent = name;
        resume.setAttribute("aria-label", "前回の実験の続き：" + name);
      }
    }
  }

  /*
   * 確認對話框：取代 window.confirm。
   * confirm 會凍結整個分頁，在手機與已安裝的 PWA 裡跳出的是系統視窗（標題還寫著網址），
   * 也沒辦法把「會刪掉什麼」寫清楚。回傳 Promise<boolean>；Esc 或點背景等於取消。
   */
  let confirmState = null;
  function confirmDialog(opts) {
    const root = $("#confirm");
    if (!root) return Promise.resolve(typeof window.confirm === "function" ? window.confirm(opts.title + "\n" + opts.text) : true);
    if (confirmState) confirmState.finish(false);
    return new Promise(resolve => {
      const ok = $("#confirm-ok"), cancel = $("#confirm-cancel");
      const before = document.activeElement;
      $("#confirm-title").textContent = opts.title;
      $("#confirm-text").textContent = opts.text;
      ok.textContent = opts.confirmLabel || "OK";
      ok.classList.toggle("danger-solid", !!opts.danger);
      root.hidden = false;
      const finish = value => {
        if (!confirmState) return;
        confirmState = null;
        root.hidden = true;
        ok.removeEventListener("click", onOk); cancel.removeEventListener("click", onCancel);
        root.querySelector(".confirm-backdrop").removeEventListener("click", onCancel);
        if (before && before.focus) before.focus();
        resolve(value);
      };
      const onOk = () => finish(true), onCancel = () => finish(false);
      confirmState = { finish };
      ok.addEventListener("click", onOk); cancel.addEventListener("click", onCancel);
      root.querySelector(".confirm-backdrop").addEventListener("click", onCancel);
      // 預設焦點放在「取消」：不能復原的動作不該按一下 Enter 就發生
      setTimeout(() => cancel.focus(), 0);
    });
  }

  /*
   * 重設進度
   * 以前只清掉「看過的實驗」和「上次看到哪」，但確認視窗寫的是「清除全部學習進度」：
   * 練習題、章節檢核、預測與挑戰紀錄、記錄表、一句話結論、學習計劃全都還在，
   * 重設完打開實驗，題目照樣顯示「答對」。現在把這些一起清掉；
   * 主題、側欄收合、離線下載與自訂實驗室的作品不是學習進度，留著。
   */
  const PROGRESS_KEYS = ["pl-progress", "pl-last-viewed", "pl-practice-done", "pl-practice-answers", "pl-study-plan", "pl-seed", "pl-observe-done", "pl-review", "pl-hw", "pl-hw-who"];
  const PROGRESS_PREFIXES = ["pl-checkpoint-", "pl-reflection-", "pl-predict-", "pl-guess-", "pl-path", "pl-puzzle-", "pl-challenge-", "pl-record-", "pl-numeric-"];
  function resetProgress() {
    confirmDialog({
      title: "学習の進み具合をすべて消しますか？",
      text: "この端末の学習の進み具合、解答、実験記録、まとめ、学習計画、課題の一覧、出席番号と氏名を消去します。元に戻せません。残しておきたい場合は先に書き出してください。",
      confirmLabel: "すべて消す",
      danger: true
    }).then(yes => {
      if (!yes) return;
      store.keys("pl-").forEach(key => {
        if (PROGRESS_KEYS.includes(key) || PROGRESS_PREFIXES.some(prefix => key.indexOf(prefix) === 0)) store.remove(key);
      });
      viewed = new Set();
      cancelInteraction(); refreshViewedMarks();
      showSaveStatus("学習の進み具合をすべて消しました", "warn");
    });
  }

  /* ------------------------------- 搜尋 -------------------------------
   * 搜尋面板（/ 或 Ctrl+K）蓋在目前畫面上，結果是連結，關掉就回到原本的地方。
   *
   * 以前搜尋結果是第三個「畫面」，網址卻沒有跟著變：在實驗頁搜尋之後把字清掉，
   * 畫面停在舊的結果上，點側欄的同一個實驗也回不去（hash 沒變，不會觸發 hashchange）。
   *
   * 怎麼比對在 js/search.js（打開面板才下載）：e=mc2、平拋、多普勒、單擺的週期都找得到。
   * 那一支載不到時（離線又沒存過）退回最簡單的：標題裡有沒有這幾個字。
   */
  let finder = null;
  function ensureSearch() {
    return Promise.all([loadScript(versioned("js/search.js")), ensureFormula()]).then(() => {
      if (finder || !window.PhysicsLabSearch) return;
      const FORMULA = window.PhysicsLabFormula || { plain: s => s };
      const S = window.PhysicsLabSearch, index = S.build(FLAT.map(f => ({ f, id: f.exp.id, title: f.exp.title,
        mod: f.mod.title + " 単元" + f.mod.no + (has3d(f.exp.id)||window.PhysicsLabVolumes?.has(f.exp.id) ? " 立体装置 立体 3d" : ""),
        body: f.exp.concept + " " + (f.exp.points || []).join(" ") + " " + FORMULA.plain(f.exp.formula) })));
      finder = { find: (q, limit) => S.search(index, q, limit), marks: S.marks };
    }).catch(err => { console.warn(err); });
  }
  function searchExperiments(query, limit) {
    if (finder) return finder.find(query, limit);
    const q = (query || "").trim().toLowerCase();
    return { hits: q ? FLAT.filter(f => f.exp.title.toLowerCase().includes(q)) : [], terms: [], shown: null };
  }
  /* 把命中的字標起來（用 DOM 節點，不經過 innerHTML：查詢字串是使用者輸入） */
  function appendHighlighted(parent, text, terms) {
    let at = 0;
    (finder ? finder.marks(text, terms) : []).forEach(([from, to]) => {
      if (from > at) parent.appendChild(document.createTextNode(text.slice(at, from)));
      const mark = el("mark", null, parent); mark.textContent = text.slice(from, to);
      at = to;
    });
    if (at < text.length) parent.appendChild(document.createTextNode(text.slice(at)));
  }
  const PALETTE_LIMIT = 40;
  let paletteActive = -1, paletteReturnFocus = null;
  function paletteOptions() { return Array.from(document.querySelectorAll("#palette-list .palette-item")); }
  function setPaletteActive(index, scroll) {
    const items = paletteOptions();
    paletteActive = items.length ? Math.max(0, Math.min(items.length - 1, index)) : -1;
    items.forEach((node, i) => {
      const on = i === paletteActive;
      node.classList.toggle("is-active", on);
      node.setAttribute("aria-selected", String(on));
      if (on && scroll) node.scrollIntoView({ block: "nearest" });
    });
    const input = $("#search-input");
    if (input) {
      if (paletteActive >= 0) input.setAttribute("aria-activedescendant", items[paletteActive].id);
      else input.removeAttribute("aria-activedescendant");
    }
  }
  function addPaletteItem(list, f, terms, model=false) {
    const a = el("a", "palette-item", list);
    a.href = "#" + f.exp.id + (model?"?step=try&model=3d":"");
    a.id = "palette-opt-" + list.childElementCount;
    a.setAttribute("role", "option");
    a.style.setProperty("--m-color", f.mod.color);
    if(model && window.PhysicsWorkspace?.picture(a, f.exp.id))a.classList.add("with-model");
    const mod = el("span", "palette-mod", a); mod.textContent = "単元" + f.mod.no + " · " + f.mod.title;
    const title = el("span", "palette-title", a);
    if (terms && terms.length) appendHighlighted(title, f.exp.title, terms); else title.textContent = f.exp.title;
    if (has3d(f.exp.id)) { title.appendChild(document.createTextNode(" ")); tag3d(title); }
    if (viewed.has(f.exp.id)) { const done = el("span", "palette-done", a); done.textContent = "済み"; }
    const desc = el("span", "palette-desc", a); desc.textContent = f.exp.concept;
    a.addEventListener("click", () => {
      // 連結本身會改 hash；點的是「目前這個實驗」時 hash 不變，只要把面板關掉
      closePalette(false);
    });
    a.addEventListener("pointermove", () => { const i = paletteOptions().indexOf(a); if (i !== paletteActive) setPaletteActive(i, false); });
    return a;
  }
  function renderPalette(query) {
    const list = $("#palette-list"), count = $("#palette-count");
    if (!list) return;
    list.innerHTML = "";
    const q = (query || "").trim();
    if (!q) {
      // 還沒打字：給「接著做」的捷徑，面板一打開就有東西可以按
      const picks = [];
      const last = byId[store.get("pl-last-viewed", "")];
      if (last) picks.push(["前回の続き", last]);
      const next = FLAT.find(f => !viewed.has(f.exp.id) && inScope(f) && f !== last);
      if (next) picks.push(["まだの実験", next]);
      if (currentId && byId[currentId]) {
        const after = near(byId[currentId], 1);
        if (after && !picks.some(x => x[1] === after)) picks.push(["次の実験", after]);
      }
      picks.forEach(([label, f]) => {
        const group = el("p", "palette-group", list); group.textContent = label;
        addPaletteItem(list, f, null);
      });
      const tip = el("p", "palette-tip", list);
      tip.textContent = "実験の名前（単振り子、レンズ）、身のまわりのもの（電気代、虹）、式（F=ma、E=mc2）で探せます。";
      if (count) count.textContent = "全 " + FLAT.length + " 実験";
      setPaletteActive(picks.length ? 0 : -1, false);
      return;
    }
    // Translate these search terms separately. A regex expanded against
    // the whole parts dictionary would also match individual part names.
    const modelQuery=q.normalize("NFKC").replace(/3d\s*/i,"3D");
    const modelMatch=["立体装置","立体模型","3D装置","3D模型","立体","3D"].find(s=>modelQuery.includes(s));
    const topic=modelMatch ? modelQuery.replace(modelMatch," ").trim() : q;
    const { hits, terms, shown } = topic ? searchExperiments(topic) :
      {hits:FLAT.filter(f=>window.PhysicsLabVolumes?.has(f.exp.id)||has3d(f.exp.id)),terms:[]};
    if (!hits.length) {
      const empty = el("p", "palette-empty", list);
      empty.textContent = "「" + q + "」に合う実験は見つかりませんでした。別の言い方で試すか、「すべての実験」から探してください。";
      if (count) count.textContent = "見つかりません";
      setPaletteActive(-1, false);
      return;
    }
    if (shown) { const as = el("p", "palette-tip", list); as.textContent = "「" + shown + "」の結果を表示しています"; }      // 打楞次、找到的是冷次：說一聲這裡用哪一個寫法
    const limit=modelMatch ? hits.length : PALETTE_LIMIT;
    hits.slice(0, limit).forEach(f => addPaletteItem(list, f, terms, !!modelMatch));
    if (hits.length > limit) {
      const more = el("p", "palette-tip", list);
      more.textContent = "の実験のうち、まだのものが " + (hits.length - PALETTE_LIMIT) + " 件あります。もう少し文字を足すと絞り込めます。";
    }
    if (count) count.textContent = "" + hits.length + " 実験";
    setPaletteActive(0, false);
  }
  function openPalette(initial) {
    const root = $("#palette"), input = $("#search-input");
    if (!root || !input) return;
    if (root.hidden) paletteReturnFocus = document.activeElement;
    root.hidden = false;
    document.body.classList.add("palette-open");
    const trigger = $("#search-open"); if (trigger) trigger.setAttribute("aria-expanded", "true");
    if (typeof initial === "string") input.value = initial;
    renderPalette(input.value);
    if (!finder) ensureSearch().then(() => { if (!root.hidden && input.value.trim()) renderPalette(input.value); });
    input.focus(); input.select();
  }
  function closePalette(restoreFocus) {
    const root = $("#palette");
    if (!root || root.hidden) return;
    root.hidden = true;
    document.body.classList.remove("palette-open");
    const trigger = $("#search-open"); if (trigger) trigger.setAttribute("aria-expanded", "false");
    const back = paletteReturnFocus; paletteReturnFocus = null;
    if (restoreFocus !== false && back && back.isConnected && back.focus) back.focus();
  }

  /* ------------------------------- 視圖切換 ------------------------------- */
  function showView(name) {
    document.documentElement.removeAttribute("data-boot");
    // 轉到另一個語言時還在同一個實驗，保留老師分享的參數、指定步驟和作業清單。
    const language = $(".lang-link");
    if (language) language.hash = name === "home" ? "" : location.hash;
    $("#home-view").style.display = name === "home" ? "" : "none";
    $("#exp-view").style.display = name === "exp" ? "" : "none";
    $("#hw-view").style.display = name === "hw" ? "" : "none";
    // 版面依畫面切換：首頁沒有側欄與目錄鈕（首頁自己就有目錄），實驗頁才有
    const app = document.querySelector(".app");
    if (app) app.setAttribute("data-view", name);
    if (name !== "exp") closeSidebarMobile();
    syncStageMode(name);
  }

  /*
   * 教師演示的「純實驗台」：只在實驗頁、且是從「教師演示版」進來時生效。
   * 旗標放 sessionStorage——同一個分頁重新整理還在（上台時不會被打回原形），
   * 但新開分頁或回首頁就會清掉，不會讓別人點進來看到一個沒有導覽的頁面。
   */
  const STAGE_KEY = "pl-teacher-stage";
  let stageInMemory = false;
  function stageFlag() { try { return stageInMemory || sessionStorage.getItem(STAGE_KEY) === "1"; } catch (e) { return stageInMemory; } }
  function setStageFlag(on) {
    if (!on) studentOrigin = null;
    stageInMemory = on;
    try { if (on) sessionStorage.setItem(STAGE_KEY, "1"); else sessionStorage.removeItem(STAGE_KEY); } catch (e) {}
  }
  function syncStageMode(view) {
    const showing = view || ($("#exp-view").style.display !== "none" ? "exp" : "home");
    const on = showing === "exp" && stageFlag();
    const was = document.body.classList.contains("stage-only");
    document.body.classList.toggle("stage-only", on);
    if (!on) { closeStageMenu(); toggleStageChart(false); engine()?.teacherLesson?.exit(); }
    else arrangeStage();
    if (on !== was) buildExpToc();
    // 畫布高度依「是否一頁式」計算；切換時讓 sim-core 重新量一次
    if (on !== was) requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
  }
  /*
   * 精簡版（demo-mode）跟著「這個分頁是不是教師演示」走，只有這一個來源。
   *
   * 以前模式另外記在 localStorage 而且永遠不會自己復原：只要有人按過一次「教師演示版」，
   * 之後即使離開演示，從目錄、搜尋或「繼續上次」打開的每一個實驗都是沒有預測、挑戰、
   * 麵包屑的精簡版，要回首頁按「自學完整版」才救得回來（而那顆按鈕會跳到第一個實驗）。
   * pl-demo-mode 這個鍵留著，只是用來轉告 sim-core（它在建置實驗時讀）。
   */
  function syncDemoMode() {
    const demo = stageFlag();
    document.body.classList.toggle("demo-mode", demo);
    store.setRaw("pl-demo-mode", demo ? "1" : "0");
  }
  let studentOrigin = null;
  function exitStageMode() {
    const resume = studentOrigin;
    setStageFlag(false);
    syncDemoMode();
    closeStageMenu();
    syncStageMode("home");
    if (resume) {
      history.replaceState(resume.state, "", resume.hash);
      openExp(resume.id, resume);
    } else location.hash = "";
  }
  /* 從實驗頁直接進教師演示（頁首的「教師演示」鈕）：留在同一個實驗，重建成一頁式實驗台 */
  function presentCurrent() {
    if (!currentId || !byId[currentId]) return;
    studentOrigin = {id: currentId, hash: location.hash, state: history.state,
      settings: engine()?.share?.snapshot?.(), top: scrollY};
    setStageFlag(true);
    openExp(currentId);
  }

  /*
   * 一頁式實驗台：整頁與右欄都不捲動。讀數橫排在畫布下方；右欄依序嘗試
   * 全部攤開 → 縮小圖表 → 兩個分頁 → 三個分頁（各再試緊湊排版），取第一個放得下的。
   */
  const STAGE_PANES = [
    { key: "params", label: "パラメータ", nodes: root => [
      ...Array.from(root.querySelectorAll(".sim-insight-block")).filter(n => n.querySelector(".sim-presets")),
      root.querySelector(".sim-control-deck")
    ] },
    { key: "charts", label: "グラフ", nodes: root => [root.querySelector(".sim-charts")] },
    { key: "ask", label: "発問", nodes: root => [root.querySelector(".sim-demo-tip"), root.querySelector(".sim-predict")] }
  ];
  let stageTab = "params";   // 換實驗時沿用上一次的分頁
  let stageFitRaf = 0, stageFitBusy = false, stageFitCount = 0, stageFitWindow = 0, stageFitLater = 0;

  function arrangeStage() {
    if (!document.body.classList.contains("stage-only")) return;
    const root = $("#sim-root");
    if (!root || !root.querySelector(".sim-stage")) return;
    let side = root.querySelector(":scope > .stage-side");
    if (!side) {
      side = el("aside", "stage-side", root); side.setAttribute("aria-label", "実験の操作");
      const tabs = el("div", "stage-tabs", side); tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "右側のタブ");
      STAGE_PANES.forEach((p, i) => {
        const pane = el("div", "stage-pane", side); pane.dataset.pane = p.key;
        pane.id = "stage-pane-" + p.key; pane.setAttribute("role", "tabpanel");
        const tab = el("button", "stage-tab", tabs); tab.type = "button"; tab.dataset.pane = p.key;
        tab.setAttribute("role", "tab"); tab.setAttribute("aria-controls", pane.id);
        tab.title = p.label + "（" + (i + 1) + "）";
        tab.addEventListener("click", () => selectStageTab(p.key, true));
      });
      const dock = el("div", "stage-dock", root); dock.setAttribute("aria-label", "測定値");
      // 內容長高（例如課堂提問揭曉答案）就重排
      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => {
          if (stageFitBusy) return;
          const s = root.querySelector(":scope > .stage-side");
          const v = root.querySelector(".sim-visual-panel");
          if ((s && s.scrollHeight > s.clientHeight + 1) || (v && v.scrollHeight > v.clientHeight + 1)) scheduleStageFit(true);
        });
        side.querySelectorAll(".stage-pane").forEach(p => ro.observe(p));
        ro.observe(dock);
        side._stageRo = ro;
      }
    }
    const transport = root.querySelector(".sim-transport");
    if (transport && transport.parentNode !== side) {
      side.insertBefore(transport, side.firstChild);
      // 播放鍵「播放／暫停」換字、提示換行都會改變傳輸列高度，也要觸發重排
      if (side._stageRo) side._stageRo.observe(transport);
    }
    // 換實驗時 #sim-root 被清空重建，放大圖表的旗標要跟著歸零
    if (root.classList.contains("stage-chart-big") && !root.querySelector(".stage-chart-overlay")) root.classList.remove("stage-chart-big");
    const big = root.classList.contains("stage-chart-big");
    STAGE_PANES.forEach(p => {
      if (big && p.key === "charts") return;
      const pane = side.querySelector('.stage-pane[data-pane="' + p.key + '"]');
      p.nodes(root).forEach(node => { if (node && node.parentNode !== pane) pane.appendChild(node); });
    });
    updateStageChartBtn();
    const dock = root.querySelector(":scope > .stage-dock");
    const readouts = root.querySelector(".sim-readout-panel");
    if (dock && readouts && readouts.parentNode !== dock) dock.appendChild(readouts);
    scheduleStageFit();
  }

  function scheduleStageFit(fromObserver) {
    if (fromObserver) {
      const now = Date.now();
      if (now - stageFitWindow > 1000) { stageFitWindow = now; stageFitCount = 0; }
      if (++stageFitCount > 10) {
        // 太頻繁就等一秒再補排一次，不要就此放著溢出
        if (!stageFitLater) stageFitLater = setTimeout(() => { stageFitLater = 0; scheduleStageFit(true); }, 1000);
        return;
      }
    }
    cancelAnimationFrame(stageFitRaf);
    stageFitRaf = requestAnimationFrame(fitStage);
  }

  function selectStageTab(key, user) {
    const side = document.querySelector("#sim-root > .stage-side");
    if (!side) return;
    const groups = side._stageGroups || [];
    if (!groups.length) return;
    const group = groups.find(g => g.includes(key)) || groups[0];
    const tabs = Array.from(side.querySelectorAll(".stage-tab")).filter(t => !t.hidden);
    const target = tabs.find(t => t.dataset.pane === group[0]);
    if (user) stageTab = key;
    tabs.forEach(t => {
      const on = t === target;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    side.querySelectorAll(".stage-pane").forEach(p => { p.hidden = !p._stageHasContent || !group.includes(p.dataset.pane); });
    // 隱藏時量不到寬度、不會重算；顯示出來後依當下的上限補算一次
    if (group.includes("charts")) side.querySelectorAll(".stage-pane[data-pane='charts'] .sim-chart > canvas.sim-canvas").forEach(refitCanvas);
  }

  /*
   * 圖表放大到主畫面（G）
   * 右欄的圖表只有三百多像素寬，投影到教室後排看不清楚刻度。按一下把整組圖表搬到畫布的位置、
   * 撐滿實驗台；右欄的滑桿照樣能拉，曲線即時更新。再按一次（或 Esc）搬回右欄。
   * 搬的是同一個 DOM 節點，圖表的繪圖程式不需要知道自己被搬過。
   */
  const tour = () => { const PL = engine(); return PL && PL.tour; };
  function updateStageChartBtn() {
    const btn = $("#stage-chart"), root = $("#sim-root");
    if (!btn || !root) return;
    const has = !!root.querySelector(".sim-charts .sim-chart");
    const on = root.classList.contains("stage-chart-big");
    btn.hidden = !has;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    const label = btn.querySelector("span");
    if (label) label.textContent = on ? "実験に戻る" : "グラフを拡大";
  }
  function toggleStageChart(force) {
    const root = $("#sim-root");
    if (!root) return;
    const stage = root.querySelector(":scope > .sim-stage");
    const charts = root.querySelector(".sim-charts");
    const was = root.classList.contains("stage-chart-big");
    /*
     * 只有教師版才需要量欄數。getComputedStyle(...).gridTemplateColumns 會強制整頁排版，
     * 以前每次換頁（showView → 關掉放大圖）都量一次，開實驗時白白多一次同步排版。
     */
    const want = !!(force == null ? !was : force) && !!stage && !!charts && document.body.classList.contains("stage-only");
    const on = want && getComputedStyle(root).gridTemplateColumns.split(" ").length >= 2;
    let ov = stage && stage.querySelector(":scope > .stage-chart-overlay");
    if (on) {
      if (!ov) {
        ov = el("div", "stage-chart-overlay", stage);
        ov.setAttribute("role", "region"); ov.setAttribute("aria-label", "拡大した結果のグラフ");
        const back = el("button", "stage-chart-back", ov); back.type = "button"; back.textContent = "実験の画面に戻る（G）";
        back.addEventListener("click", () => toggleStageChart(false));
      }
      ov.appendChild(charts);
      root.classList.add("stage-chart-big");
      scheduleStageFit();     // 右欄少了圖表分頁，重新分組；fitStage 最後會量放大後的圖表
    } else if (was || ov) {
      root.classList.remove("stage-chart-big");
      if (charts) {
        charts.querySelectorAll(".sim-chart").forEach(w => { w._stageMaxH = 0; w._stageMinH = 0; });
        const pane = root.querySelector('.stage-pane[data-pane="charts"]');
        if (pane && charts.parentNode !== pane) pane.appendChild(charts);
      }
      if (ov) ov.remove();
      scheduleStageFit();
    }
    updateStageChartBtn();
  }
  function fitBigCharts() {
    const root = $("#sim-root");
    const charts = root && root.classList.contains("stage-chart-big") && root.querySelector(".stage-chart-overlay > .sim-charts");
    if (!charts) return;
    const wraps = Array.from(charts.querySelectorAll(":scope > .sim-chart"));
    if (!wraps.length) return;
    const cols = Math.max(1, getComputedStyle(charts).gridTemplateColumns.split(" ").length);
    const rows = Math.ceil(wraps.length / cols);
    const gap = parseFloat(getComputedStyle(charts).rowGap) || 10;
    const per = (charts.clientHeight - gap * (rows - 1)) / rows;
    wraps.forEach(w => {
      const c = w.querySelector(":scope > canvas.sim-canvas");
      if (!c) return;
      const chrome = w.getBoundingClientRect().height - c.getBoundingClientRect().height;
      const cap = Math.max(140, Math.floor(per - chrome - 2));
      if (Math.abs((w._stageMaxH || 0) - cap) > 1) { w._stageMaxH = cap; w._stageMinH = 140; refitCanvas(c); }
    });
  }

  function refitCanvas(canvas) {
    const cv = canvas && canvas._labCv;
    if (!cv || typeof cv.refit !== "function" || !canvas.parentNode.getBoundingClientRect().width) return;
    try { cv.refit(); } catch (e) {
      console.warn("Stage canvas resize", canvas.closest?.("[data-sim-id]")?.dataset.simId, e);
    }
  }

  function fitStage() {
    if (!document.body.classList.contains("stage-only")) return;
    const root = $("#sim-root");
    const side = root && root.querySelector(":scope > .stage-side");
    if (!side) return;
    // 直式／窄螢幕上下排列、可捲動
    const stacked = getComputedStyle(root).gridTemplateColumns.split(" ").length < 2;
    stageFitBusy = true;
    try {
      const dock = root.querySelector(":scope > .stage-dock");
      if (dock) {
        const r = dock.querySelector(".sim-readout-panel");
        dock.hidden = !r || r.hidden || getComputedStyle(r).display === "none" || !r.querySelector(".readout");
      }
      const panes = Array.from(side.querySelectorAll(".stage-pane"));
      panes.forEach(p => {
        p._stageHasContent = Array.from(p.children).some(n => getComputedStyle(n).display !== "none");
      });
      const present = panes.filter(p => p._stageHasContent).map(p => p.dataset.pane);
      const chartWraps = Array.from(side.querySelectorAll(".stage-pane[data-pane='charts'] .sim-chart"));
      const chartCanvas = w => w.querySelector(":scope > canvas.sim-canvas");
      const setChartCap = (cap, min) => chartWraps.forEach(w => {
        const c = chartCanvas(w); if (!c) return;
        w._stageMaxH = cap; w._stageMinH = min;
        refitCanvas(c);
      });

      if (stacked) {
        // 直式／窄螢幕上下排列時沒有「主畫面」可放大，收回右欄
        if (root.classList.contains("stage-chart-big")) toggleStageChart(false);
        side.classList.remove("is-compact", "is-dense", "is-wide", "is-tight", "is-overflowing", "has-tabs");
        root.classList.remove("stage-wide");
        side._stageGroups = [present];
        side.querySelector(".stage-tabs").hidden = true;
        panes.forEach(p => { p.hidden = !p._stageHasContent; });
        setChartCap(0, 0);
        return;
      }

      // 主畫布：扣掉讀數列與畫布卡其他內容後的高度
      const fitMain = () => {
        const stage = root.querySelector(":scope > .sim-stage");
        const visual = stage && stage.querySelector(".sim-visual-panel");
        const main = visual && visual.querySelector(".sim-canvas-wrap > canvas.sim-canvas");
        if (!main) return;
        const wrap = main.parentNode;
        let chrome = 0;
        Array.from(visual.children).forEach(n => {
          if (getComputedStyle(n).display === "none" || getComputedStyle(n).position === "absolute") return;
          if (n === wrap) {
            const cs = getComputedStyle(n);
            chrome += (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
            Array.from(n.children).forEach(k => {
              if (k === main) return;
              const ks = getComputedStyle(k);
              if (ks.display === "none" || ks.position === "absolute" || ks.position === "fixed") return;
              chrome += k.getBoundingClientRect().height;
            });
          } else {
            const ns = getComputedStyle(n);
            chrome += n.getBoundingClientRect().height + (parseFloat(ns.marginTop) || 0) + (parseFloat(ns.marginBottom) || 0);
          }
        });
        const vs = getComputedStyle(visual);
        chrome += (parseFloat(vs.borderTopWidth) || 0) + (parseFloat(vs.borderBottomWidth) || 0) + (parseFloat(vs.paddingTop) || 0) + (parseFloat(vs.paddingBottom) || 0);
        const cap = Math.floor(stage.clientHeight - chrome - 2);
        // 右欄改為寬版時高度可能不變，仍須依最後的欄寬重排畫布。
        const width = wrap.clientWidth;
        if (cap > 0 && (Math.abs((wrap._stageMaxH || 0) - cap) > 1 || wrap._stageWidth !== width)) {
          wrap._stageWidth = width; wrap._stageMaxH = cap; wrap._stageMinH = 160; refitCanvas(main);
        }
      };

      const tabsBar = side.querySelector(".stage-tabs");
      const has = k => present.includes(k);
      const plans = [];
      const all = [present];
      plans.push({ groups: all, shrink: false });
      if (has("charts")) plans.push({ groups: all, shrink: true, min: 130 });
      if (has("charts") && present.length > 1) {
        const rest = present.filter(k => k !== "charts");
        plans.push({ groups: [rest, ["charts"]], shrink: true, min: 110 });
      }
      if (present.length > 2 || (present.length === 2 && !has("charts"))) plans.push({ groups: present.map(k => [k]), shrink: true, min: 100 });

      const overflow = () => side.scrollHeight - side.clientHeight;
      const applyGroups = groups => {
        side._stageGroups = groups;
        const tabbed = groups.length > 1;
        side.classList.toggle("has-tabs", tabbed);
        tabsBar.hidden = !tabbed;
        side.querySelectorAll(".stage-tab").forEach(t => {
          const g = groups.find(x => x[0] === t.dataset.pane);
          t.hidden = !g;
          if (g) {
            const label = g.map(k => STAGE_PANES.find(p => p.key === k).label).join("・");
            const n = g.includes("charts") ? chartWraps.length : 0;
            t.textContent = label + (n > 1 ? " " + n : "");
          }
        });
      };
      const groupFits = (group, plan) => {
        side.querySelectorAll(".stage-pane").forEach(p => { p.hidden = !p._stageHasContent || !group.includes(p.dataset.pane); });
        if (group.includes("charts") && chartWraps.length) {
          setChartCap(0, 0);
          let over = overflow();
          if (over > 1 && plan.shrink) {
            const heights = chartWraps.map(w => { const c = chartCanvas(w); return c ? c.getBoundingClientRect().height : 0; });
            const cap = Math.floor(Math.max(...heights) - over / chartWraps.length) - 2;
            if (cap < plan.min) return false;
            setChartCap(cap, plan.min);
            over = overflow();
          }
          return over <= 1;
        }
        return overflow() <= 1;
      };
      const DENSITY = [[], ["is-compact"], ["is-compact", "is-dense"]];
      const setDensity = (d, wide, tight) => {
        side.classList.remove("is-compact", "is-dense", "is-wide", "is-tight", "is-overflowing");
        root.classList.toggle("stage-wide", !!wide);
        DENSITY[d].forEach(c => side.classList.add(c));
        if (wide) side.classList.add("is-wide");
        if (tight) side.classList.add("is-tight");
      };

      setDensity(0, false);
      let chosen = null;
      const tryPlan = (plan, d, wide, tight) => {
        setDensity(d, wide, tight);
        applyGroups(plan.groups);
        const caps = [];
        for (const g of plan.groups) {
          if (!groupFits(g, plan)) return false;
          caps.push(g.includes("charts") ? (chartWraps[0] && chartWraps[0]._stageMaxH) || 0 : null);
        }
        chosen = { plan, d, wide, tight, caps };
        return true;
      };
      outer:
      for (const plan of plans) {
        for (let d = 0; d < DENSITY.length; d++) {
          if (d === 2 && plan.groups.length === 1 && plans.length > 1) continue;
          if (tryPlan(plan, d, false)) break outer;
        }
      }
      if (!chosen) {
        const last = plans[plans.length - 1];
        // 分步講解時固定翻頁鍵的位置。加寬側欄可能讓讀數多佔一排，
        // 低矮螢幕會在兩種版面之間來回切換，改讓放不下的參數分頁自己捲動。
        const wide = !root.querySelector(".moments.is-guided:not([hidden])");
        if (!(wide && tryPlan(last, 2, wide)) && !tryPlan(last, 2, wide, true)) {
          chosen = { plan: last, d: 2, wide, caps: [], scroll: true };
          setDensity(2, wide, true); applyGroups(last.groups);
        }
      }
      side.classList.toggle("is-overflowing", !!chosen.scroll);
      const chartsGroupIndex = chosen.plan.groups.findIndex(g => g.includes("charts"));
      if (chartsGroupIndex >= 0) {
        const cap = chosen.caps[chartsGroupIndex];
        const g = chosen.plan.groups[chartsGroupIndex];
        panes.forEach(p => { p.hidden = !p._stageHasContent || !g.includes(p.dataset.pane); });
        setChartCap(cap || 0, chosen.plan.min || 0);
      }
      fitMain();
      selectStageTab(stageTab, false);
      fitBigCharts();
    } finally {
      requestAnimationFrame(() => {
        stageFitBusy = false;
        // 排版期間內容又變了（例如播放中按鈕文字改變）就再排一次
        if (side.isConnected && side.scrollHeight > side.clientHeight + 1) scheduleStageFit(true);
      });
    }
  }

  /* ---------------------------- 教師演示列 ---------------------------- */
  function updateStageBar(id) {
    const f = byId[id];
    if (!f) return;
    const bar = $("#stage-bar");
    if (bar) bar.style.setProperty("--m-color", f.mod.color);
    const mod = $("#stage-picker-mod"); if (mod) mod.textContent = "単元" + f.mod.no;
    const title = $("#stage-picker-title"); if (title) title.textContent = f.exp.title;
    const count = $("#stage-picker-count");
    if (count) count.textContent = (f.mod.experiments.indexOf(f.exp) + 1) + " / " + f.mod.experiments.length;
    const prev = $("#stage-prev"), next = $("#stage-next");
    if (prev) prev.disabled = !near(f, -1);
    if (next) next.disabled = !near(f, 1);
  }
  function renderStageMenu(query) {
    const list = $("#stage-menu-list");
    if (!list) return;
    list.innerHTML = "";
    const q = (query || "").trim();
    const add = (group, exp, color) => {
      const item = el("button", "stage-menu-item" + (exp.id === currentId ? " current" : ""), group);
      item.type = "button"; item.textContent = exp.title;
      if (color) item.style.setProperty("--m-color", color);
      item.addEventListener("click", () => { closeStageMenu(); location.hash = "#" + exp.id; });
    };
    if (q) {
      // 老師在找要演示的實驗：先看標題、別的說法和模組名稱，都沒有才看內文。最像的排第一個，按 Enter 就是它
      let hits = searchExperiments(q, 40).hits;
      if (!hits.length) hits = searchExperiments(q).hits;
      if (!hits.length) { const empty = el("p", "stage-menu-empty", list); empty.textContent = "合う実験が見つかりません"; return; }
      const group = el("div", "stage-menu-mod", list);
      hits.forEach(f => add(group, f.exp, f.mod.color));
      return;
    }
    C.modules.forEach((m, i) => {
      const group = el("div", "stage-menu-mod", list);
      group.style.setProperty("--m-color", m.color);
      const head = el("p", "stage-menu-mod-title", group);
      head.innerHTML = "<span>" + String(i + 1).padStart(2, "0") + "</span>";
      head.appendChild(document.createTextNode(m.title));
      m.experiments.forEach(exp => add(group, exp));
    });
  }
  function openStageMenu() {
    const menu = $("#stage-menu"); if (!menu) return;
    const input = $("#stage-menu-input");
    if (input) input.value = "";
    renderStageMenu("");
    if (!finder) ensureSearch().then(() => { if (!menu.hidden && input && input.value) renderStageMenu(input.value); });
    menu.hidden = false;
    $("#stage-picker").setAttribute("aria-expanded", "true");
    setTimeout(() => { if (input) input.focus(); }, 0);
  }
  function closeStageMenu() {
    const menu = $("#stage-menu"); if (!menu || menu.hidden) return;
    menu.hidden = true;
    const picker = $("#stage-picker"); if (picker) picker.setAttribute("aria-expanded", "false");
  }
  function toggleStageMenu() { const menu = $("#stage-menu"); if (menu && menu.hidden) openStageMenu(); else closeStageMenu(); }
  function stepStage(delta) {
    const f = currentId && byId[currentId];
    const target = f && near(f, delta);
    if (target) location.hash = "#" + target.exp.id;
  }
  function toggleStageFullscreen() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    } catch (e) {}
  }

  const drawerWidth = window.matchMedia("(max-width: 960px)");
  function setSidebarDrawer(open) {
    const side = $("#sidebar"), scrim = $("#scrim"), btn = $("#menu-toggle");
    if (!side) return;
    const wasOpen = side.classList.contains("open");
    side.classList.toggle("open", open);
    // 收合動畫還沒播完也不能再 Tab 進去。切回桌機時解除抽屜對焦點的限制。
    side.inert = drawerWidth.matches && !open;
    $("#main-content").inert = open;
    if (scrim) scrim.classList.toggle("show", open);
    if (btn) { btn.setAttribute("aria-expanded", String(open)); btn.setAttribute("aria-label", open ? "単元一覧を閉じる" : "単元一覧を開く"); }
    if (open) {
      const active = side.querySelector(".exp-item.active");
      const target = active?.closest(".module.open") ? active : active?.closest(".module")?.querySelector(".module-head") || side.querySelector(".module-head");
      target?.focus();
    } else if (wasOpen) {
      (drawerWidth.matches ? btn : $("#sidebar-toggle"))?.focus({ preventScroll: true });
    }
  }
  function closeSidebarMobile() { setSidebarDrawer(false); }
  function toggleSidebar() { setSidebarDrawer(!$("#sidebar").classList.contains("open")); }

  /*
   * 對話框的鍵盤焦點鎖定
   * 兩個 role="dialog" aria-modal="true" 的面板原本都沒有鎖住 Tab，
   * 鍵盤使用者按幾下就會跑到後面看不見、也點不到的內容上。
   */
  const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function trapFocus(container, event, toggle) {
    if (event.key !== "Tab" || !container) return;
    const items = Array.from(container.querySelectorAll(FOCUSABLE))
      .filter(node => node.offsetParent !== null || node === document.activeElement);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (toggle && document.activeElement === toggle) { event.preventDefault(); (event.shiftKey ? last : first).focus(); }
    else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); (toggle || last).focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); (toggle || first).focus(); }
  }

  /*
   * 章節檢核該不該跳出來
   * 原本只要跨模組就一定攔一次：用方向鍵翻過章節交界、或回頭複習舊章節，
   * 都會被同一組題目重複打斷。改成三個條件都成立才出現：
   *   1. 這個模組還沒做過檢核（做過就永遠不再打擾）
   *   2. 這個模組確實讀過一定比例，檢核才有意義
   *   3. 是往前推進，不是回頭複習
   */
  const CHECKPOINT_MIN_RATIO = 0.5;

  function checkpointDone(modId) {
    return !!store.get("pl-checkpoint-" + modId, null);
  }

  function shouldShowCheckpoint(currentMod, targetMod) {
    if (!currentMod || !targetMod || currentMod.id === targetMod.id) return false;
    if (stageFlag()) return false;   // 老師上台切實驗時不能跳出學生用的章節小考
    if (checkpointDone(currentMod.id)) return false;
    if (!quiz() || !(quiz().checkpoints[currentMod.id] || []).length) return false;      // 題目還沒下載到就不攔
    const total = currentMod.experiments.length;
    const seen = currentMod.experiments.filter(e => viewed.has(e.id)).length;
    if (!total || seen / total < CHECKPOINT_MIN_RATIO) return false;
    const currentIndex = C.modules.findIndex(m => m.id === currentMod.id);
    const targetIndex = C.modules.findIndex(m => m.id === targetMod.id);
    return targetIndex > currentIndex;
  }

  /* ------------------------------- 路由 ------------------------------- */
  function restoreCatalogPosition(anchor, y) {
    anchor.focus({preventScroll:true});
    const align = () => {
      if (currentId || !anchor.isConnected || document.activeElement !== anchor) return;
      const dy=anchor.getBoundingClientRect().top-y;
      if (Math.abs(dy)>1) window.scrollBy({top:dy,behavior:"instant"});
    };
    align();
    // On Firefox the first frame still uses the previous view's container
    // width. Re-anchor after reflow, but never fight a new user gesture.
    if (!window.ResizeObserver || !window.AbortController) return;
    const watch=new ResizeObserver(align), stop=new AbortController();
    watch.observe($("#home-view"));
    const finish=()=>{ watch.disconnect(); stop.abort(); };
    for(const event of ["wheel","pointerdown","keydown","touchstart"])
      window.addEventListener(event,finish,{signal:stop.signal,passive:true});
    setTimeout(finish,450);
  }

  function route() {
    closePalette(false);
    const id = SAFE.hashId(location.hash);
    if (id === "prepare") {
      setStageFlag(true);
      const pair = SAFE.frameLink(location.hash);
      openExp(pair && byId[pair.id] ? pair.id : "projectile");
      return;
    }
    if (id === "hw") { openHomework(location.hash); return; }
    if (!id || id === "home") {
      const wasExp = currentId != null;
      setStageFlag(false);
      syncDemoMode();
      /*
       * 作廢還在路上的實驗載入：以前慢網路下點了實驗又馬上回首頁，
       * 檔案抓到之後模擬照樣建在看不見的實驗頁裡，還把 currentSim 指到它。
       */
      openToken += 1;
      cancelInteraction();
      stopCurrentSim(); currentId = null;
      freshSimRoot();
      clearExpToc();
      showView("home"); document.title = "物理実験室｜動かして学ぶ中高の物理";
      if (homeState !== "fresh") paintHome(true);
      if (wasExp) selectCatalogModule(pickCatalogModule());
      // Back should reveal the same row even if the summary above it
      // changed height. A new Home link starts at the top.
      if (wasExp && booted) {
        const back = history.state?.catalogReturn;
        const anchor = back && Array.from(document.querySelectorAll("#home-view .catalog-panel a"))
          .find(a => a.hash === back.hash && a.offsetWidth &&
            a.closest(".catalog-panel").id === back.panel && a.classList.contains("catalog-go") === back.go);
        if (anchor && Number.isFinite(back.y)) {
          restoreCatalogPosition(anchor,back.y);
        } else window.scrollTo({top:0,behavior:"instant"});
      }
      return;
    }
    const target = byId[id];
    if (!target) { location.hash = ""; return; }
    // 老師可直接把某個節點的網址放進講義，普通的實驗連結依舊用自學版開啟。
    const teach = new URLSearchParams(location.hash.split("?")[1] || "").get("teach");
    if (/^[1-9]\d?$/.test(teach)) setStageFlag(true);
    else if (exploreRequested() || questionRequested()) setStageFlag(false);
    const current = currentId ? byId[currentId] : null;
    if (shouldShowCheckpoint(current && current.mod, target.mod)) {
      quiz().checkpoint(current.mod, target.mod, id);
      return;
    }
    openExp(id);
  }

  /* 作業頁：連結帶著清單就記下來（換成這一份），沒帶就打開記著的那一份 */
  function openHomework(hash) {
    setStageFlag(false); syncDemoMode();
    openToken += 1; cancelInteraction(); stopCurrentSim(); currentId = null; freshSimRoot(); clearExpToc();
    const token = openToken, linked = hash.indexOf("?") > 0;
    ensureHomework().then(tool => {
      if (token !== openToken) return;
      const fresh = tool && linked && tool.parse(hash); if (fresh) store.set("pl-hw", fresh);
      showView("hw"); window.scrollTo({ top: 0, behavior: "instant" });
      document.title = "課題｜物理実験室";
      if (tool) tool.view($("#hw-view"), linked ? fresh : homework(), linked);
      else { $("#hw-view").innerHTML = ""; el("p", "hw-meta", $("#hw-view")).textContent = "課題のページを読み込めませんでした。通信が不安定かもしれません。再読み込みしてください。"; }
    });
  }

  function startApp() {
    if (initialized) return;
    initialized = true;
    try { init(); } catch (err) { console.error("物理実験室の起動に失敗しました", err); showBootFailure(err); }
  }

  /*
   * 最後一道防線：初始化丟例外時，畫面不能停在空白。
   * 以前任何一個沒料到的例外（壞掉的存檔、改版後對不上的資料）都會讓首頁只剩頂欄，
   * 使用者除了自己去清瀏覽器資料之外沒有辦法。這裡給兩條路：重新整理，或清掉這個網站
   * 存在這台裝置上的資料（先提供匯出，免得進度白白沒了）。
   */
  function showBootFailure(err) {
    document.documentElement.removeAttribute("data-boot");
    const main = $("#main-content") || document.body;
    const app = document.querySelector(".app"); if (app) app.setAttribute("data-view", "error");
    main.querySelectorAll("#home-view, #exp-view, #hw-view").forEach(n => { n.style.display = "none"; });
    const box = el("section", "boot-failure", main);
    box.setAttribute("role", "alert");
    const h = el("h1", null, box); h.textContent = "サイトを起動できませんでした";
    const p1 = el("p", null, box);
    p1.textContent = "この端末に保存されている学習データが新しい版と合っていないことが多いです。まず再読み込みを試してください。変わらないときは、データを書き出してバックアップしてから、この端末のデータを消してください。";
    const detail = el("p", "boot-failure-detail", box);
    detail.textContent = "エラーの内容：" + String((err && err.message) || err).slice(0, 200);
    const actions = el("div", "study-card-actions", box);
    const reload = el("button", "study-btn primary", actions); reload.type = "button"; reload.textContent = "再読み込み";
    reload.addEventListener("click", () => location.reload());
    const save = el("button", "study-btn", actions); save.type = "button"; save.textContent = "データを書き出す";
    save.addEventListener("click", () => { try { exportLearningSave(); } catch (e) { console.error(e); } });
    const wipe = el("button", "study-btn danger", actions); wipe.type = "button"; wipe.textContent = "この端末のデータを消す";
    wipe.addEventListener("click", () => {
      store.keys("pl-").forEach(key => store.remove(key));
      location.hash = "";
      location.reload();
    });
  }

  /* ---------------------------------------------------------------------
     離線與安裝

     實驗程式改成延遲載入之後，Service Worker 也跟著改為「開到才快取」，
     否則一安裝就在背景抓 485 KB，等於把省下的流量又花掉一次。
     真正需要完整離線（例如老師要帶到沒有網路的教室）的人，
     在這裡主動按一次即可，是否要花這個流量由使用者決定。
     --------------------------------------------------------------------- */
  function initOfflineCard() {
    const status = $("#offline-status");
    const cacheBtn = $("#btn-cache-all");
    const installBtn = $("#btn-install");
    const progress = $("#offline-progress");
    const fill = $("#offline-progress-fill");
    const progressText = $("#offline-progress-text");
    if (!status || !cacheBtn) return;

    const supported = "serviceWorker" in navigator && location.protocol.startsWith("http");
    const build = window.PhysicsLabSite && window.PhysicsLabSite.build;
    const label = cacheBtn.textContent;
    let ready = false, downloading = false, complete = false, queued;
    status.setAttribute("role", "status");

    function describe() {
      if (!supported) {
        status.textContent = "このブラウザ（またはファイルとして直接開いた場合）はオフライン機能に対応していませんが、内容はすべてふつうに使えます。";
        cacheBtn.disabled = true;
        return;
      }
      status.textContent = complete ? "完了しました。すべての実験をオフラインで使えます。" : navigator.onLine
        ? "約 8 MB をダウンロードすると、オフラインでも全 " + FLAT.length + " 件の実験、立体器具、ステージ挑戦、自由実験室を利用できます。"
        : "いまネットにつながっていません。一度見た実験はそのまま開けます。";
    }
    describe();
    window.addEventListener("online", describe);
    window.addEventListener("offline", describe);

    // 連線狀態改變時，在頂欄給一個明確的提示
    function paintConnection() {
      document.body.classList.toggle("is-offline", !navigator.onLine);
    }
    paintConnection();
    window.addEventListener("online", paintConnection);
    window.addEventListener("offline", paintConnection);

    // 剛從中文版切到日文版時，可能仍是上一個 scope 的 worker 在控制這一頁。
    function controller() {
      const worker = supported && navigator.serviceWorker.controller;
      return worker && worker.scriptURL === new URL("sw.js", location.href).href ? worker : null;
    }
    function checkCache() {
      const worker = controller();
      if (worker && !downloading) worker.postMessage({ type: "cache-status", build });
    }
    function download() {
      const worker = controller();
      if (!worker || !ready) {
        // The first visit may still be installing the worker. Remember this
        // click until the versioned status reply arrives.
        cacheBtn.disabled = true;
        status.textContent = "オフライン用ファイルを準備しています。準備ができると自動的にダウンロードが始まります。";
        clearTimeout(queued);
        queued = setTimeout(() => {
          queued = null;
          cacheBtn.disabled = false;
          status.textContent = "オフライン機能の準備ができていません。ページを再読み込みしてもう一度試してください。";
        }, 30000);
        checkCache();
        return;
      }
      downloading = cacheBtn.disabled = true;
      describe();
      progress.hidden = false;
      fill.style.width = "0%";
      progressText.textContent = "ダウンロードを始めます…";
      worker.postMessage({ type: "cache-all-experiments", build });
    }
    cacheBtn.addEventListener("click", download);

    if (supported) {
      navigator.serviceWorker.addEventListener("message", event => {
        const data = event.data || {};
        if (!event.source || event.source !== controller() || data.build !== build) return;
        if (data.type === "cache-status" && downloading) return;
        if (!["cache-status", "cache-progress", "cache-complete", "cache-error"].includes(data.type)) return;
        ready = true;
        fill.style.width = Math.floor(data.done / data.total * 100) + "%";
        if (data.type === "cache-progress") {
          progressText.textContent = "" + data.done + " / " + data.total + " 個のファイルをダウンロードしました";
          return;
        }
        downloading = false;
        complete = data.done === data.total;
        cacheBtn.disabled = complete;
        cacheBtn.textContent = complete ? "ダウンロード完了" : label;
        progress.hidden = data.type !== "cache-error";
        describe();
        if (queued) {
          clearTimeout(queued);
          queued = null;
          if (!complete && data.type === "cache-status") download();
        }
        if (data.type === "cache-error") {
          status.textContent = "ダウンロードが完了していません。ネット接続と空き容量を確認してください。再試行すると、足りないファイルだけをダウンロードします。";
          progressText.textContent = "" + data.done + " / " + data.total + " 個のファイルをダウンロードしました";
          cacheBtn.textContent = "もう一度試す";
        }
      });
      // 裝置可能在上次下載後清過快取。直接查當前版本的檔案，不信任存檔帶來的完成旗標。
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        ready = downloading = complete = false;
        cacheBtn.disabled = !!queued;
        progress.hidden = true;
        cacheBtn.textContent = label;
        describe();
        checkCache();
      });
      const card = cacheBtn.closest("details");
      if (card) card.addEventListener("toggle", () => { if (card.open) checkCache(); });
      checkCache();
    }

    /*
     * 安裝到主畫面
     * 瀏覽器只在符合條件時才會觸發 beforeinstallprompt，
     * 因此按鈕預設隱藏，等瀏覽器願意才顯示——不做假的安裝引導。
     */
    let deferredPrompt = null;
    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      deferredPrompt = event;
      if (installBtn) installBtn.hidden = false;
    });
    if (installBtn) {
      installBtn.addEventListener("click", async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        try { await deferredPrompt.userChoice; } catch (e) {}
        deferredPrompt = null;
        installBtn.hidden = true;
      });
    }
    window.addEventListener("appinstalled", () => {
      if (installBtn) installBtn.hidden = true;
      status.textContent = "ホーム画面に追加しました。アプリのように開けます。";
    });
  }

  /* ------------------------------- 啟動 ------------------------------- */
  function init() {
    auditCurriculum();
    buildSidebar();
    $("#home-view").addEventListener("click", e => {
      const link = e.target.closest(".catalog-panel a[href^='#']");
      if (!link || e.button || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const catalogReturn = {hash:link.hash,y:link.getBoundingClientRect().top,
        panel:link.closest(".catalog-panel").id,go:link.classList.contains("catalog-go")};
      try { history.replaceState({...history.state,catalogReturn},""); } catch {}
    });
    window.addEventListener("storage", event => {
      if (event.key === "pl-progress" || event.key === null) {
        viewed = readViewed();
        refreshViewedMarks();
      }
    });
    // 頁內跳轉不能改寫 #實驗，否則路由會卸載正在做的實驗。
    $(".skip-link").addEventListener("click", event => {
      event.preventDefault();
      const main = $("#main-content");
      main.focus({ preventScroll: true }); main.scrollIntoView({ block: "start" });
    });
    if (!byId[SAFE.hashId(location.hash)]) paintHome(true);
    applyTheme(preferredTheme());

    $("#theme-toggle").addEventListener("click", () => {
      applyTheme(document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light");
    });
    const sideBtn = $("#sidebar-toggle");
    if (sideBtn) {
      applySidebarCollapsed(store.get("pl-sidebar", stepwise()));
      sideBtn.addEventListener("click", () => {
        applySidebarCollapsed(!document.querySelector(".app").matches('[data-sidebar="collapsed"]'), true);
      });
    }
    $("#menu-toggle").addEventListener("click", toggleSidebar);
    $("#scrim").addEventListener("click", closeSidebarMobile);
    drawerWidth.addEventListener("change", closeSidebarMobile);
    // 品牌連結（href="#home"）：已經在首頁時 hash 不變，自己捲回頁首
    $("#brand-home").addEventListener("click", () => { if (currentId == null) window.scrollTo({ top: 0, behavior: "smooth" }); });
    // 側欄的實驗是連結：點「目前這個實驗」時 hash 不變、不會換頁，手機上至少要把抽屜收起來
    $("#module-list").addEventListener("click", e => { if (e.target.closest && e.target.closest(".exp-item")) closeSidebarMobile(); });
    const stageExit = $("#stage-exit");
    if (stageExit) stageExit.addEventListener("click", exitStageMode);
    const present = $("#exp-present");
    if (present) present.addEventListener("click", presentCurrent);
    const stagePicker = $("#stage-picker");
    if (stagePicker) stagePicker.addEventListener("click", toggleStageMenu);
    const stagePrev = $("#stage-prev"); if (stagePrev) stagePrev.addEventListener("click", () => stepStage(-1));
    const stageNext = $("#stage-next"); if (stageNext) stageNext.addEventListener("click", () => stepStage(1));
    const stageFull = $("#stage-full"); if (stageFull) stageFull.addEventListener("click", toggleStageFullscreen);
    const stageChart = $("#stage-chart"); if (stageChart) stageChart.addEventListener("click", () => toggleStageChart());
    const stageShare = $("#stage-share"); if (stageShare) stageShare.addEventListener("click", () => { const PL = engine(); if (PL && PL.share) PL.share.open(); });
    const stageTour = $("#stage-tour"); if (stageTour) stageTour.addEventListener("click", () => { if (tour()) tour().toggle(); stageTour.blur(); });
    const stageThemeBtn = $("#stage-theme");
    if (stageThemeBtn) stageThemeBtn.addEventListener("click", () => {
      applyTheme(document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light");
    });
    document.addEventListener("fullscreenchange", () => {
      const label = stageFull && stageFull.querySelector("span");
      if (label) label.textContent = document.fullscreenElement ? "全画面を終わる" : "全画面";
    });
    const stageInput = $("#stage-menu-input");
    if (stageInput) {
      stageInput.addEventListener("input", () => renderStageMenu(stageInput.value));
      stageInput.addEventListener("keydown", e => {
        if (e.key === "Enter" && !e.isComposing) { const first = $("#stage-menu-list .stage-menu-item"); if (first) first.click(); }
      });
    }
    document.addEventListener("pointerdown", e => {
      const menu = $("#stage-menu");
      if (menu && !menu.hidden && !menu.contains(e.target) && !e.target.closest("#stage-picker")) closeStageMenu();
    });
    /*
     * 首頁的兩條入口：教師演示版（精簡）與自學完整版（有鷹架）。
     * 進入的是同一批實驗，差別只在 body.demo-mode——sim-core 會據此收起或顯示鷹架。
     * 先把模式寫進 localStorage 並套到 body，再導向第一個實驗；之後進任何實驗都維持這個模式。
     */
    function enterWithMode(demo) {
      setStageFlag(demo);   // 教師演示版＝純實驗台；自學完整版維持原本完整介面
      syncDemoMode();
      const last = store.get("pl-last-viewed", "");
      location.hash = "#" + (demo && last && byId[last] ? last : FLAT.find(inScope).exp.id);
      // 老師要先挑今天要演示的實驗：進場直接把選單打開
      if (demo) setTimeout(openStageMenu, 60);
    }
    const teacherBtn = $("#enter-teacher");
    for(const a of document.querySelectorAll("#hero-start, .specimen-link")) {
      a.addEventListener("click",e=>{
        if(e.ctrlKey||e.altKey||e.shiftKey||e.metaKey)return;
        setStageFlag(false);syncDemoMode();
      });
    }
    if (teacherBtn) teacherBtn.addEventListener("click", () => enterWithMode(true));
    const studentBtn = $("#enter-student");
    if (studentBtn) studentBtn.addEventListener("click", () => enterWithMode(false));
    $("#hero-browse").addEventListener("click", () => {
      const sec = $("#catalog");
      if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("#btn-reset").addEventListener("click", resetProgress);
    $("#home-export-save").addEventListener("click", exportLearningSave);
    $("#home-import-save").addEventListener("click", () => $("#import-save-file").click());
    $("#import-save-file").addEventListener("change", event => {
      importLearningSave(event.target.files && event.target.files[0]);
      event.target.value = "";
    });
    $("#plan-days").addEventListener("change", onPlanDaysChange);
    $("#custom-days").addEventListener("input", planPreview);
    $("#btn-create-plan").addEventListener("click", createStudyPlan);
    $("#btn-clear-plan").addEventListener("click", clearStudyPlan);
    $("#btn-homework").addEventListener("click", () => ensureHomework().then(tool => { if (tool) tool.pick(); }));
    $("#btn-next-unseen").addEventListener("click", goNextUnseen);

    // 搜尋面板：頂欄的搜尋列、首頁的按鈕、鍵盤（/、Ctrl+K）都開同一個
    const search = $("#search-input");
    const searchOpen = $("#search-open");
    if (searchOpen) { searchOpen.setAttribute("aria-expanded", "false"); searchOpen.addEventListener("click", () => openPalette()); }
    if (search) {
      // 226 筆、每筆只比對預先組好的小寫字串，逐鍵搜尋不到 1 ms，不需要延遲；
      // 但選字中（isComposing）先不搜，免得注音打到一半結果一直跳
      search.addEventListener("input", e => { if (!e.isComposing) renderPalette(search.value); });
      search.addEventListener("compositionend", () => renderPalette(search.value));
    }
    const paletteBackdrop = $("#palette-backdrop"); if (paletteBackdrop) paletteBackdrop.addEventListener("click", () => closePalette());
    const paletteClose = $("#palette-close"); if (paletteClose) paletteClose.addEventListener("click", () => closePalette());

    document.addEventListener("keydown", e => {
      if (e.isComposing || e.keyCode === 229) return;
      // 對話框由上而下：確認框 → 搜尋面板 → 章節檢核。開著的那一個吃掉按鍵，後面的畫面不反應。
      if (confirmState) {
        if (e.key === "Escape") { e.preventDefault(); confirmState.finish(false); }
        trapFocus($("#confirm-panel"), e);
        return;
      }
      const palette = $("#palette");
      if (palette && !palette.hidden) {
        if (e.key === "Escape") { e.preventDefault(); closePalette(); }
        else if (e.key === "ArrowDown") { e.preventDefault(); setPaletteActive(paletteActive + 1, true); }
        else if (e.key === "ArrowUp") { e.preventDefault(); setPaletteActive(paletteActive - 1, true); }
        else if (e.key === "Enter" && e.target === search) {
          // 注音／倉頡選字時的 Enter 是「確定這個字」，不是「開啟第一筆結果」
          const pick = paletteOptions()[paletteActive];
          if (pick) { e.preventDefault(); pick.click(); }
        }
        trapFocus(palette.querySelector(".palette-panel"), e);
        return;
      }
      if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey) && !e.repeat && !(practice && practice.checking) && !document.body.classList.contains("stage-only")) {
        e.preventDefault(); openPalette(); return;
      }
      if (practice && practice.checking) {
        if (e.key === "Escape") practice.leaveCheckpoint();
        trapFocus($("#checkpoint-panel"), e);
        return;
      }
      const drawer = $("#sidebar.open");
      if (drawer) {
        if (e.key === "Escape") { e.preventDefault(); closeSidebarMobile(); }
        else if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); openPalette(); }
        else trapFocus(drawer, e, $("#menu-toggle"));
        return;
      }
      if (document.body.classList.contains("stage-only")) {
        const menu = $("#stage-menu");
        if (menu && !menu.hidden) {
          if (e.key === "Escape") { closeStageMenu(); $("#stage-picker").focus(); }
          else trapFocus(menu, e, $("#stage-picker"));
          return;   // 選單開著時，方向鍵與空白鍵留給搜尋框
        }
        if (e.key === "Escape" && $("#sim-root").classList.contains("stage-chart-big")) { toggleStageChart(false); return; }
        if (e.key === "Escape" && tour() && tour().open) { tour().close(); return; }
        if (e.key === "Escape" && !document.fullscreenElement) { exitStageMode(); return; }
        // 按著 Ctrl／⌘／Alt 的是瀏覽器的組合鍵（⌘F 頁內搜尋、⌘G 找下一個、⌘1 切分頁），不能攔
        if (e.target.tagName !== "INPUT" && e.target.tagName !== "TEXTAREA" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
          if (e.key === "/") { e.preventDefault(); openStageMenu(); return; }
          if (e.key === "f" || e.key === "F") { e.preventDefault(); toggleStageFullscreen(); return; }
          if (e.key === "q" || e.key === "Q") { const s = $("#stage-share"); if (s) { e.preventDefault(); s.click(); } return; }
          if (!e.isComposing && (e.key === "k" || e.key === "K")) {
            const b = $("#stage-moments");
            if (b && !b.hidden) { e.preventDefault(); b.click(); }
            return;
          }
          if ((e.key === "g" || e.key === "G") && $("#stage-chart") && !$("#stage-chart").hidden) { e.preventDefault(); toggleStageChart(); return; }
          if (e.key === "1" || e.key === "2" || e.key === "3") {
            const tab = document.querySelector('#sim-root .stage-tab[data-pane="' + STAGE_PANES[+e.key - 1].key + '"]');
            if (tab && !tab.hidden && !tab.parentNode.hidden) { e.preventDefault(); tab.click(); return; }
          }
        }
      }
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA") return;
      /*
       * 焦點在按鈕、連結、選項晶片上時，空白鍵與方向鍵屬於那個元件：
       * 以前空白鍵一律被攔下來切換播放（preventDefault 讓按鈕按不下去），
       * 鍵盤使用者在實驗頁裡沒辦法用空白鍵按任何按鈕；在晶片上按方向鍵還會直接跳到別的實驗。
       * 元件自己已經處理掉的按鍵（例如記錄表的列按空白鍵＝套用），也不再搶。
       */
      const onWidget = e.defaultPrevented || !!(e.target.closest && e.target.closest('button, a[href], summary, tr[tabindex], [role="button"], [role="radio"], [role="tab"], [role="checkbox"], [role="switch"], [role="slider"], [role="link"], [contenteditable="true"]'));
      if (currentId && $("#exp-view").style.display !== "none") {
        const f = byId[currentId];
        // 按著修飾鍵的方向鍵是瀏覽器或系統的（Alt+← 上一頁、⌘+← 行首），不能拿來換實驗
        const plain = !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;
        const beside = plain && !onWidget && f && (e.key === "ArrowRight" ? near(f, 1) : e.key === "ArrowLeft" && near(f, -1));
        if (beside) location.hash = "#" + beside.exp.id;
        // 分步探索自行凍結取樣時刻，不能從隱藏的播放、重設或教學導覽改掉記錄。
        if ($("#sim-root.is-exploring") && /^[ nrs]$/i.test(e.key)) return;
        // 空白鍵＝播放／暫停（PhET 慣例）：雙手留在鍵盤上就能推進 demo
        const noMod = !e.ctrlKey && !e.metaKey && !e.altKey;
        if (!onWidget && e.key === " " && !e.repeat && noMod) {
          const playBtn = document.querySelector(".sim-transport-play");
          const go = playBtn && !playBtn.hidden ? playBtn : document.querySelector("#sim-root [data-trigger]");   // 沒有播放鍵的實驗：空白鍵＝發射、釋放
          if (go) { e.preventDefault(); go.click(); }
        }
        /*
         * R＝全部重設；S＝單步。自學與上台都少一次滑鼠移動。
         * 只認單獨按下的鍵：以前 Ctrl／⌘+R 也被攔下來當成「重設實驗」，
         * 在實驗頁按重新整理沒有反應（preventDefault 把瀏覽器的重新載入擋掉了）；⌘+S 另存網頁同理。
         */
        if ((e.key === "r" || e.key === "R") && !e.repeat && noMod) {
          const resetBtn = document.querySelector(".sim-transport-reset");
          if (resetBtn && !resetBtn.hidden) { e.preventDefault(); resetBtn.click(); }
        }
        // N＝帶我做一遍：第一下開始，之後「示範／下一步」；Shift+N 回上一步
        if ((e.key === "n" || e.key === "N") && !e.repeat && noMod && tour()) {
          e.preventDefault();
          if (e.shiftKey) tour().prev(); else tour().next();
        }
        if ((e.key === "s" || e.key === "S") && !e.repeat && noMod) {
          const stepBtn = document.querySelector(".sim-transport-btn");
          if (stepBtn && !stepBtn.hidden && !stepBtn.disabled) { e.preventDefault(); stepBtn.click(); }
        }
      }
      // 「/」開搜尋面板：從任何地方一鍵找實驗（Ctrl／⌘+K 在上面處理，輸入框裡也有效）
      if (e.key === "/" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); openPalette(); }
    });

    let stageResizeTimer = 0;
    window.addEventListener("resize", () => {
      if (!document.body.classList.contains("stage-only")) return;
      clearTimeout(stageResizeTimer);
      stageResizeTimer = setTimeout(scheduleStageFit, 120);
    });
    /*
     * 字型載完再排一次教師版版面。document.fonts.ready 一取用就會強制整份文件重算樣式，
     * 放在初始化裡等於讓第一個畫面多等一次（節流時約 50 ms）；延到畫面畫出來之後。
     */
    requestAnimationFrame(() => setTimeout(() => {
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => scheduleStageFit()).catch(() => {});
    }, 0));
    window.addEventListener("hashchange", route);
    route();
    booted = true;

    // PWA
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
      navigator.serviceWorker.addEventListener("controllerchange", syncWorker);
    }
    initOfflineCard();
  }

  /*
   * 更新期間，舊 worker 可能已把網路上的新版首頁交給這個分頁。接管時核對版本，
   * 同版就補存先前開過的實驗；只有頁面仍是舊版時才提示，以免換題時誤重整。
   * 等版本回覆的這一小段時間暫緩新腳本，不用等整批檔案存完才繼續操作。
   */
  function syncWorker() {
    const worker = navigator.serviceWorker.controller;
    if (worker?.scriptURL !== new URL("sw.js", location.href).href) return;
    const urls = Array.from(document.querySelectorAll('script[src],link[rel="stylesheet"]'), n => n.src || n.href);
    const channel = new MessageChannel();
    const check = new Promise(resolve => {
      // 意外中斷或退回不支援核對的舊 worker 時，避免永久卡在載入中。
      const timer = setTimeout(() => resolve(null), 3000);
      channel.port1.onmessage = event => { clearTimeout(timer); resolve(event.data); };
      worker.postMessage({ type: "cache-visited", build: SITE.build, urls }, [channel.port2]);
    }).catch(() => null).then(build => {
      channel.port1.close();
      if (checkingWorker !== check) return;
      checkingWorker = null;
      if (worker !== navigator.serviceWorker.controller) return;
      updatePending = build !== SITE.build;
      if (updatePending) showUpdateNotice();
      else document.querySelector(".update-toast")?.remove();
    });
    checkingWorker = check;
  }

  /* 新版上線提示：右下角一條，不擋操作；手機版貼底、左右留 16px */
  function showUpdateNotice() {
    if (document.querySelector(".update-toast")) return;
    const box = el("div", "update-toast", document.body);
    box.setAttribute("role", "status");
    const msg = el("span", "update-toast-msg", box);
    msg.textContent = "サイトが新しい版に更新されました。再読み込みすると反映されます（別の実験に切り替えたときにも自動で反映されます）。";
    const go = el("button", "update-toast-btn primary", box);
    go.type = "button"; go.textContent = "再読み込み";
    go.addEventListener("click", () => location.reload());
    const later = el("button", "update-toast-btn", box);
    later.type = "button"; later.textContent = "あとで";
    later.addEventListener("click", () => box.remove());
  }

  /*
   * 直接開實驗的網址（#實驗 id）：腳本一執行完就先開始下載引擎外掛與實驗檔，
   * 和初始化首頁、側欄並行。以前要等 init() 跑完、route() 呼叫 openExp() 才開始抓，
   * 慢速網路下實驗台多等將近一秒。loadScript 有去重，之後 openExp 用的是同一批下載。
   */
  (function () {
    const early = SAFE.hashId(location.hash);
    if (early && byId[early]) ensureExperiment(early).catch(() => {});
  })();

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startApp);
  else startApp();
})();
