/*
 * duo.js — 物理 Duo（關卡挑戰版）
 *
 * 一關＝一個實驗。題目不是預先寫死的樣板，而是在關卡開始時，
 * 由嵌入的實驗台（embed.html → window.DuoLab）回報「這個模型實際量到的關係」，
 * 再據此出題：
 *
 *   ① 情境預測   先承諾答案（不扣分），做完實驗再揭曉
 *   ② 調整實驗   在實驗台上把讀數調到目標值，即時判定
 *   ③ 數據判讀   表格數字由模型算出，判斷關係或內插
 *   ④ 比例推理／控制變因
 *   ⑤ 情境應用   把量到的關係放進一個要做決定的情境
 *   ⑥ 主站題庫   逐題撰寫的題目，以及每次數值不同的計算題
 *
 * 答錯的題目會排到最後再出一次（多鄰國的作法）：要答對才能過關，
 * 而不是錯了扣愛心、錯太多就被擋在門外——這是給課堂用的，不該讓學生卡死。
 */
(function () {
  "use strict";

  const C = window.PhysicsLabCurriculum;
  const BANK = window.PhysicsLabQuestionBank || {};
  /* 題目依模組分檔（js/questions/），開關卡時和實驗台同時下載。載不到就少這兩題，其他題目照出 */
  const asked = {};
  function loadQuestions(modId) {
    if (!asked[modId]) asked[modId] = new Promise(resolve => {
      const tag = document.createElement("script"), build = (window.PhysicsLabSite || {}).build;
      tag.src = "../js/questions/" + modId + ".js" + (build ? "?v=" + build : "");
      tag.onload = resolve;
      tag.onerror = () => { delete asked[modId]; tag.remove(); resolve(); };
      document.head.appendChild(tag);
    });
    return asked[modId];
  }
  // 在關卡裡才載入各實驗的核心問題和歸納。載不到也能作答、結算。
  let loadingSummary = false;
  function loadSummaries() {
    if (loadingSummary || window.PhysicsLab?.teacherSummaries) return;
    loadingSummary = true;
    window.PhysicsLab ||= {};
    const tag = document.createElement("script"), build = window.PhysicsLabSite?.build;
    tag.src = "../js/teacher-questions.js" + (build ? "?v=" + build : "");
    tag.onload = tag.onerror = () => { loadingSummary = false; tag.remove(); };
    document.head.appendChild(tag);
  }
  const buildNumeric = window.PhysicsLabBuildNumericQuestion || null;
  const $ = (s, root) => (root || document).querySelector(s);
  const el = (tag, cls, parent, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) { if (/_|-\.?\d/.test(text) && window.PhysicsLabFormula) n.innerHTML = window.PhysicsLabFormula.inline(text); else n.textContent = text; }      // F_c 寫成真的下標；inline 會先跳脫
    if (parent) parent.appendChild(n);
    return n;
  };
  if (!C || !C.modules) { document.body.textContent = "単元データを読み込めませんでした。ページを再読み込みしてください。"; return; }

  /* ------------------------------ 小工具 ------------------------------ */
  // 網址與 localStorage 都經過 js/safe.js（和主站共用，理由見那支檔案開頭）
  const SAFE = window.PhysicsLabSafe;
  const store = SAFE.makeStore(() => window.localStorage);
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
  function fmt(v) {
    if (v == null || !isFinite(v)) return "—";
    const a = Math.abs(v);
    if (a !== 0 && (a >= 1e5 || a < 1e-3)) return v.toExponential(2).replace(/e\+?(-?\d+)$/, (m, p) => "×10" + p.replace(/[-\d]/g, c => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]));
    return String(Number(v.toPrecision(3)));
  }
  const withUnit = (v, unit) => fmt(v) + (!unit ? "" : /^[°%]$/.test(unit) ? unit : " " + unit);
  const shade = (hex, amt) => {
    const n = parseInt(String(hex).replace("#", ""), 16);
    if (isNaN(n)) return hex;
    const f = c => Math.max(0, Math.min(255, Math.round(c * (1 + amt))));
    return "#" + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(c => c.toString(16).padStart(2, "0")).join("");
  };
  // 選項裡的公式用純文字，題目下面那一行排成真的分數和根號；和主站用同一支 js/formula.js
  const plainTex = src => window.PhysicsLabFormula.plain(src);

  /* ------------------------------ 進度 ------------------------------ */
  const KEY = "duo2-state";
  const progress = window.DuoProgress;
  const runPrefix = "duo-run-v1-" + document.documentElement.lang + "-";
  const runs = new Map();
  const FLAT = [];
  C.modules.forEach((m, mi) => m.experiments.forEach(exp => FLAT.push({ exp, mod: m, mi })));
  const byId = SAFE.dict();
  FLAT.forEach((f, i) => { f.order = i; byId[f.exp.id] = f; });
  /*
   * 讀進度時逐欄檢查形狀。以前直接 Object.assign(預設值, 存檔)：存檔裡只要有一欄不對
   * （streak 是 null、mistakes 不是陣列），renderStats 第一行就丟例外，整個關卡地圖畫不出來。
   */
  function loadState() {
    const raw = store.object(KEY);
    const num = v => (typeof v === "number" && isFinite(v) && v >= 0 ? v : 0);
    const text = v => (typeof v === "string" ? v : "");
    const done = SAFE.dict();
    if (SAFE.isPlain(raw.done)) Object.keys(raw.done).forEach(id => {
      const rec = raw.done[id];
      if (byId[id] && SAFE.isPlain(rec)) done[id] = { stars: Math.max(1, Math.min(3, Math.round(num(rec.stars)) || 1)), at: num(rec.at), token: text(rec.token) };
    });
    const streak = SAFE.isPlain(raw.streak) ? raw.streak : {};
    const mistakes = (Array.isArray(raw.mistakes) ? raw.mistakes : [])
      .filter(m => SAFE.isPlain(m) && typeof m.id === "string" && byId[m.id] && typeof m.prompt === "string")
      .map(m => ({ id: m.id, kind: text(m.kind), prompt: m.prompt, answer: text(m.answer), explain: text(m.explain),
        item: progress.question(m.item), tried: text(m.tried), lang: text(m.lang) }))
      .slice(0, 80);
    const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
    const recent = [today(), [yesterday.getFullYear(), yesterday.getMonth() + 1, yesterday.getDate()].join("-")].includes(streak.last);
    return { xp: Math.round(num(raw.xp)), done, streak: { count: recent ? Math.round(num(streak.count)) : 0, last: text(streak.last) }, mistakes };
  }
  const state = loadState();
  let temporary = false;
  function storageIssue() {
    temporary = true;
    if ($("#save-warning")) return;
    const warning = el("div", "save-warning", document.body, "この端末に保存できません。このタブを閉じたり再読み込みしたりすると進み具合が失われることがあります。");
    warning.id = "save-warning"; warning.setAttribute("role", "alert");
    const close = el("button", "", warning, "閉じる");
    close.addEventListener("click", () => warning.remove());
  }
  function save() {
    if (temporary) return false;
    if (store.set(KEY, state)) return true;
    storageIssue();
    return false;
  }
  function sync() { if (!temporary) Object.assign(state, loadState()); }
  // 只保存已量過的讀數。舊文字表格可獨立還原，圖表資訊永遠不用來判定成績。
  function readEvidence(data, answered) {
    const short = s => typeof s === "string" && s.length <= 256;
    if (!data || !Number.isSafeInteger(data.at) || data.at < 1 || data.at > answered ||
        !Array.isArray(data.head) || ![2, 3].includes(data.head.length) || !data.head.every(short) ||
        !Array.isArray(data.rows) || data.rows.length < 2 || data.rows.length > 6 ||
        !data.rows.every(r => Array.isArray(r) && r.length === data.head.length && r.every(short)) ||
        typeof data.forecast !== "string" || data.forecast.length > 1000) return null;
    const evidence = { at: data.at, head: data.head, rows: data.rows, forecast: data.forecast };
    const plot = data.plot;
    if (data.head.length === 3 && Array.isArray(plot?.points) && plot.points.length === data.rows.length &&
        plot.points.every(p => Array.isArray(p) && p.length === 2 && p.every(v => Number.isFinite(v) && Math.abs(v) <= 1e100)) &&
        Array.isArray(plot.units) && plot.units.length === 2 && plot.units.every(s => short(s) && s.length <= 48) &&
        plot.points.every(([x,y],i) => data.rows[i][1] === settingText(x,{unit:plot.units[0]}) &&
          data.rows[i][2] === withUnit(y,plot.units[1]))) evidence.plot = {points:plot.points, units:plot.units};
    return evidence;
  }
  function readRun(id) {
    if (!byId[id]) return;
    const raw = store.get(runPrefix + id, null);
    const run = progress.read(raw);
    if (!run || state.done[id]?.token === run.token) return runs.delete(id);
    run.evidence = readEvidence(raw.evidence, run.answered);
    const tips = raw.result?.tips;
    if (run.result?.mode === "bad" && Array.isArray(tips) && tips.length === 3 &&
        tips.every(s => typeof s === "string" && s.length <= 4000)) run.result.tips = tips;
    runs.set(id, run);
  }
  store.keys(runPrefix).forEach(key => readRun(key.slice(runPrefix.length)));
  // 另一個分頁可能已經答到下一題或結算過本輪。比較上次看見的實際存檔，
  // 即使同一毫秒有兩次寫入，也不會讓舊分頁把原本的題目寫回去。
  function isCurrent() {
    if (!L.f) return false;
    if (L.review || L.practiceOnly || temporary) return true;
    const id = L.f.exp.id;
    if (store.raw(runPrefix + id) === L.saved && store.object(KEY).done?.[id]?.token === L.previous) return true;
    sync(); readRun(id); renderStats(); closeLesson();
    const t = el("div", "toast", document.body, "このステージは別のタブで更新されました。最新の続きから再開してください。");
    t.setAttribute("role", "status");
    setTimeout(() => t.remove(), 6000);
    return false;
  }
  function remember() {
    if (!L.f || L.restoring || L.review || L.practiceOnly || !L.current || L.phase === "done" || (!L.answered && L.selected == null)) return;
    const id = L.f.exp.id, run = progress.snapshot(L, Date.now());
    if (!run || state.done[id]?.token === run.token || !isCurrent()) return;
    if (L.evidence) run.evidence = L.evidence;
    if (run.result && L.feedback?.tips) run.result.tips = L.feedback.tips;
    runs.set(id, run);
    if (temporary) return;
    const raw = JSON.stringify(run);
    if (store.setRaw(runPrefix + id, raw)) L.saved = raw;
    else storageIssue();
  }
  const visibleMistakes = () => state.mistakes.filter(m => !m.lang || m.lang === document.documentElement.lang);
  const nextUndone = () => FLAT.find(f => !state.done[f.exp.id]) || null;

  function renderStats() {
    $("#xp-n").textContent = state.xp;
    $("#streak-n").textContent = state.streak.count;
    $("#done-n").textContent = Object.keys(state.done).length;
    const n = visibleMistakes().length;
    const badge = $("#review-count");
    badge.hidden = !n; badge.textContent = n;
  }

  /* ------------------------------ 地圖 ------------------------------ */
  const ICONS = {
    book: '<svg viewBox="0 0 24 24"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z"/></svg>',
    flask: '<svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v6L4.5 18.5A1.6 1.6 0 0 0 5.9 21h12.2a1.6 1.6 0 0 0 1.4-2.5L14 9V3"/><path d="M7 15h10"/></svg>',
    chart: '<svg viewBox="0 0 24 24"><path d="M4 20V4M4 20h16"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>'
  };
  const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>';

  // 每關只放第一個可操作的問題。旁邊的立體實作有自己的題目及進度。
  // 第二欄是透明 WebP 留白較多的器材在 1.45:1 視窗內的放大倍率。
  const inquiries = {
    "uniform-accel": ["加速度を変えると、3 秒後の車の速度は？"],
    "freefall": ["ぴったりの時刻に着地させるには、どの高さから落とす？", 1.15],
    "projectile": ["角度を変えずに的に届く初速度は？", 1.3],
    "relative-motion": ["水に対する船の速さを変えると、対岸まで何秒かかる？"],
    "ticker-tape": ["台車を重くすると、5 打点目の速度は変わる？"],
    "measurement-error": ["目盛のゼロのずれは、8 回測って平均すれば直る？", 1.15],
    "terminal-velocity": ["物体を重くすると、最終的にどんな速さで落ちる？", 1.15],
    "motion-sensor": ["同じ時間でもっと遠くへ進むと、平均速度の差は？", 1.15],
    "reaction-time": ["速度を変えると、ブレーキを踏むまでに進む距離は？"],
    "chase-and-meet": ["甲が乙より少し速くなるには、どの初速度で出発する？"],
    "vernier-micrometer": ["副尺を動かすと、主尺のどの目盛を読む？"],
    "inertia": ["手を離してから 8 m 滑ると、速度は変わる？"],
    "newton2": ["同じ台車を目標の加速度にするには、どれだけの力が必要？"],
    "incline": ["斜面の角度を変えると、物体の加速度は？"],
    "incline-applied-force": ["斜面に沿う力を保って重くすると、垂直抗力は？"],
    "table-hanger": ["台の上におもりを足すと、両側の加速度は？", 1.15],
    "rope-over-edge": ["狙った加速度になるように、机からロープをどれだけ垂らす？", 1.3],
    "friction": ["押す力を増やすと、物体はいつ加速し始める？"],
    "wall-friction": ["壁に強く押しつけると、最大静止摩擦力の差は？", 1.3],
    "stacked-block-friction": ["上の物体を重くすると、間に働く摩擦力の上限は？"],
    "two-rope-equilibrium": ["おもりを重くすると、左の糸の張力は？"],
    "conveyor-friction": ["荷物の加速度がゼロになるベルトの速度は？"],
    "atwood": ["左のおもりを替えると、糸の張力は？", 1.3],
    "newton3": ["2 台が押し合う力を変えると、左の台車の加速度は？", 1.15],
    "torque-equilibrium": ["腕の長さが同じなら、狙ったモーメントに必要な左のおもりは？"],
    "force-table": ["向きを変えずに合力を調整するには、最初の糸をどれだけ引く？", 1.3],
    "hookes-law": ["ばねを目印まで伸ばすには、どれだけのおもりをつるす？", 1.15],
    "apparent-weight": ["乗る人を替えると、エレベーター内の体重計の値は？", 1.3],
    "spring-series-parallel": ["1 本目だけ替えると、直列につないだばねの硬さは？", 1.15],
    "rolling-motion": ["坂の傾きを変えると、転がる物体の加速度は？", 1.3],
    "lever-machine": ["支点を動かさずに荷物を重くすると、必要な力の差は？"],
    "pulley-system": ["荷物を重くすると、ロープを引く力は？"],
    "contact-pressure": ["同じ面積を強く押すと、圧力はどれだけ変わる？"],
    "truss-bridge": ["橋の支間を長くすると、上弦材の中央にかかる力は？", 1.15],
    "incline-friction-coefficient": ["木片を重くすると、滑り出す角度は変わる？", 1.3],
    "collision": ["台車 1 の質量だけ変えると、衝突前の全運動量は？", 1.3],
    "momentum-cons": ["物体 1 の質量を変えたら、2 つの物体の運動量をどう足す？"],
    "impulse": ["時間が一定なら、狙った力積を得るのに必要な力は？", 1.15],
    "collision2d": ["狙う位置や球の質量を変えると、衝突後の角度は同じ？"],
    "recoil": ["同じ砲弾を撃つと、どちらの大砲が速く後退する？"],
    "ballistic-pendulum": ["弾を重くすると、運動エネルギーの何割が位置エネルギーになる？", 1.15],
    "center-of-mass": ["右の質量を変えると、2 つの物体の重心はどこ？", 1.15],
    "force-time-profile": ["力積が同じなら、時間を延ばすと平均の力は変わる？"],
    "rocket-equation": ["排気を速くすると、ロケットの速度変化はどれだけ違う？"],
    "multistage-rocket": ["排気速度を変えると、2 段合わせた速度変化は？"],
    "water-rocket": ["水を下に噴き出すとき、狙った初加速度に必要な推力は？", 1.3],
    "crumple-zone": ["車を重くすると、衝撃吸収部にかかる平均の力は？"],
    "skateboard-push": ["押す時間を長くすると、相手が滑り出す速度の差は？"],
    "work-power": ["引く力を変えると、1 秒当たりの仕事は？"],
    "work-energy": ["引く力を 4 倍にすると、同じ距離を進んだ台車の速さは？"],
    "energy-track": ["レール上で出発点を動かすと、車の高さは？"],
    "potential": ["ばねを深く押し込むと、物体はどこまで上がる？", 1.3],
    "conservative": ["道中の摩擦力を変えると、その仕事はいくら？", 1.15],
    "work-angle": ["力の向きを変えると、1 m 進む間の仕事は？", 1.3],
    "power-lab": ["決まった時間で狙った仕事率を出すには、どれだけ仕事をする？", 1.15],
    "friction-thermal": ["同じ距離を滑るとき、面を替えると発生する熱量は？"],
    "energy-forms": ["効率が一定なら、欲しい出力を得るために必要な入力エネルギーは？"],
    "simple-machine-efficiency": ["入力仕事を変えると、機械が実際に使える仕事は？", 1.3],
    "hydroelectric-power": ["落差が同じなら、目標の発電出力に必要な流量は？"],
    "wind-turbine": ["羽根を長くすると、発電出力はどれだけ変わる？", 1.3],
    "loop-track": ["ループを走る物体を重くすると、力学的エネルギーは？"],
    "circular": ["回転数を変えずに半径を広げると、外側の速さは？"],
    "centripetal": ["ゴム栓を重くすると、円運動に必要な向心力は？", 1.3],
    "angular-momentum": ["ひもを内側に引くと、角速度は何倍になる？"],
    "rotation": ["外力のモーメントを変えると、角加速度は？", 1.3],
    "vertical-circle": ["最下点で速さを上げると、糸の張力は？", 1.15],
    "banked-curve": ["傾きが同じカーブで、半径を変えると設計速度は？"],
    "rotation-dynamics": ["回転体を狙った角加速度にするには、必要な力のモーメントは？", 1.3],
    "cavendish-balance": ["鉛球を重くすると、ねじりばかりは何度回る？", 1.3],
    "kepler-orbits": ["軌道を細長くすると、近日点での太陽までの距離は？", 1.3],
    "satellite-orbit": ["打ち出す速さを変えると、砲弾 1 kg 当たりの力学的エネルギーは？", 1.3],
    "conical-pendulum": ["回転を速くすると、糸は鉛直から何度開く？", 1.3],
    "spring": ["おもりを替えると、ばねが 1 往復する時間は？"],
    "pendulum": ["振り子が時間どおりに戻るには、どの長さにする？", 1.3],
    "shm-energy": ["振幅を変えると、振動子に蓄えられるエネルギーは？", 1.15],
    "damped-oscillation": ["初めの振幅を変えると、5 秒後にどれだけ残る？", 1.15],
    "resonance": ["減衰の強さを変えると、振幅は何倍になる？", 1.3],
    "coupled-oscillators": ["間のばねを替えると、エネルギーの受け渡しの速さは？"],
    "physical-pendulum": ["重心まわりの慣性モーメントを変えると、振り子が戻る時間は？", 1.3],
    "torsion-pendulum": ["慣性モーメントを変えると、ねじれて 1 往復する時間は？", 1.3],
    "resonance-phase-lag": ["駆動周波数を変えると、振動子の位相の遅れは何度？", 1.15],
    "pendulum-measure-g": ["支点から球の中心までの長さを変えると、測った周期は？"],
    "spring-measure-k": ["おもりを替えて静止させると、ばねは何 cm 伸びる？"],
    "buoyancy": ["物体の密度を変えると、水中に沈む体積の割合は？", 1.15],
    "spring-scale-buoyancy": ["体積を変えずに材質を替えると、空気中での重さは？", 1.15],
    "bernoulli": ["入口の流れを速めると、2 点の圧力差は？", 1.15],
    "gas": ["分子の数を増やすと、圧力計の値は？"],
    "gas-laws": ["温度を保ってどの体積まで圧縮すれば、目標の圧力になる？", 1.15],
    "heat": ["物体 1 の初めの温度を変えると、2 つが落ち着く温度は？"],
    "thermo1": ["外にする仕事を変えずに熱を受け取ると、内部エネルギーの変化は？", 1.3],
    "hydrostatic-pressure": ["圧力計をどの深さまで沈めれば、狙ったゲージ圧になる？"],
    "phase-change": ["同じ加熱出力で質量を増やすと、融け終わるまでの時間は？", 1.3],
    "heat-transfer": ["壁の断熱性を変えると、1 秒間に伝わる熱量は？"],
    "thermal-expansion": ["同じ温度差で、もとの長さが長い材料の伸びは？", 1.15],
    "viscosity-reynolds": ["細い管の中の流速を変えると、レイノルズ数は？"],
    "continuity-hydraulic": ["ピストンの面積比を変えると、どれだけの重さを持ち上げられる？", 1.15],
    "heat-engine-principle": ["加熱して栓が飛ぶ瞬間、内部エネルギーの値はどう動く？"],
    "density-lab": ["測った体積が同じなら、質量を変えたときの密度は？", 1.15],
    "atmospheric-pressure": ["半球を大きくすると、内外の圧力差による力は？", 1.15],
    "surface-tension": ["細い毛細管に替えると、液面はどこまで上がる？", 1.15],
    "calorimetry-mixing": ["同じ比率で混ぜて狙った温度にするには、湯を何度にする？", 1.3],
    "u-tube-manometer": ["両端の圧力差を変えると、U 字管の液面の高さの差は？", 1.3],
    "metal-specific-heat": ["同じ熱い金属を入れるとき、水の初めの温度は平衡温度に響く？", 1.3],
    "heat-conduction": ["棒の両端の温度差を変えると、毎秒伝わる熱量は？"],
    "newton-cooling": ["湯の初めの温度を変えると、室温との差は何度？", 1.3],
    "four-stroke-engine": ["アクセルを調整して狙った出力を得るには、毎分何回転にする？"],
    "brownian-diffusion": ["水温を変えると、浮いている粒子の拡散の速さは？", 1.3],
    "wave-types": ["波の速さが同じなら、振動数を変えたときの山の間隔は？"],
    "superposition": ["1 つ目の波の振幅だけ変えると、合成波の振幅は？", 1.15],
    "standing-wave": ["倍音の次数を替えると、弦は 1 秒に何回振動する？"],
    "doppler": ["近づく音源の速さを変えると、聞こえる振動数は？"],
    "beats": ["1 つ目の音の振動数を変えると、うなりが最も速いのはどこ？", 1.15],
    "resonance-tube": ["同じ管で倍音を替えると、共鳴する波長は？", 1.3],
    "reflection-boundary": ["ひもの端を固定端から自由端にすると、反射波は反転する？"],
    "sound-intensity": ["音源から離れると、音の強さはもとの何割になる？"],
    "air-column-resonance": ["音叉を替えると、最初に共鳴するときの気柱の長さは？", 1.3],
    "string-wave-speed": ["同じ弦で狙った速さで波を伝えるには、どれだけ強く張る？"],
    "sound-properties": ["振幅を変えると、音のレベルは何 dB 違う？", 1.15],
    "echo-ultrasound": ["反射音が戻る時間を変えると、障害物までの距離は？", 1.3],
    "seismic-waves": ["地面の揺れの周波数を変えると、建物の相対応答は？"],
    "seismic-triangulation": ["P 波と S 波の到着の差を変えると、震源までの距離は？"],
    "string-harmonic-spectrum": ["弦を押さえて短くすると、基本振動数は？", 1.15],
    "noise-barrier": ["遮音壁はそのままで、狙った音の強さになる距離は？", 1.3],
    "resonance-tube-sound-speed": ["音叉の振動数から予想すると、最初の共鳴点はどこ？", 1.15],
    "ripple-tank": ["波源の振動数を変えると、深い所の山の間隔は？"],
    "sound-interference": ["2 台のスピーカーの振動数を変えると、波長は？", 1.15],
    "sound-vacuum": ["ガラスの鐘の中の空気を抜くと、空気の密度は？", 1.15],
    "snell": ["入射角を変えると、光はどの角度に屈折する？"],
    "mirror": ["物体を動かさずに焦点距離を変えると、像と鏡の距離は？", 1.3],
    "lens": ["狙った位置に像を結ぶには、焦点距離がいくつのレンズを使う？", 1.3],
    "lens-displacement": ["物体とスクリーンを固定したら、どこにレンズを置くと鮮明になる？", 1.3],
    "double-slit": ["2 本のスリットの間隔を変えると、明るい縞の間隔は？"],
    "diffraction": ["スリットの幅を変えると、中央から最初の暗線までの距離は？", 1.3],
    "polarization": ["2 枚目の偏光板を回すと、最も明るくなる角度は？", 1.15],
    "dispersion": ["入射光の向きを変えると、緑の光は最初の面でどこへ屈折する？"],
    "grating": ["刻線の密な回折格子に替えると、すき間の間隔は？", 1.3],
    "critical-angle": ["入射側の屈折率を変えると、臨界角は何度？", 1.15],
    "refraction-slab": ["厚いガラス板に替えると、光の横ずれはどれだけ？"],
    "optical-instruments": ["対物レンズの焦点距離を変えると、角倍率は何倍？"],
    "malus-law": ["狙った光の強さにするには、偏光板を何度回す？", 1.15],
    "thin-film": ["膜の厚さを変えると、最も強く反射する光の波長は？", 1.15],
    "fizeau-light-speed": ["歯数を変えると、光が往復する間に歯車は何ピッチ回る？", 1.3],
    "shadow-pinhole": ["物体を穴に近づけると、像の倍率は？", 1.3],
    "rgb-color-mixing": ["画面の緑だけ変えると、感じる明るさの差は？", 1.15],
    "fiber-optics": ["光ファイバーを長くすると、出口に届く光の強さは？", 1.15],
    "human-eye": ["水晶体の焦点距離を変えると、像ができる位置は？"],
    "camera-exposure": ["シャッターは同じで、絞りを変えると露光量の差は？"],
    "lens-combination": ["最初の凸レンズだけ替えると、合成焦点距離は？"],
    "photometry-inverse-square": ["電球を替えずに、照度計が狙った値になる距離は？", 1.3],
    "prism-spectrometer": ["最小偏角が同じなら、頂角を変えて求めた屈折率は？"],
    "fresnel-diffraction": ["円孔の半径を変えると、フレネル数はどれだけ違う？", 1.15],
    "lens-focal-measurement": ["狙った倍率の像を得るには、物体をどこに置く？", 1.3],
    "apparent-depth": ["硬貨を深く沈めると、水面から見た深さは？", 1.3],
    "plane-mirror": ["鏡の上端を動かすと、実際に使う部分の長さは？"],
    "brewster-angle": ["入射角を調整して目標の屈折角を作るには？", 1.15],
    "coulomb": ["2 つの電荷を動かすと、狙った静電気力になる距離は？"],
    "ohms": ["抵抗を変えずに狙った電流を流すには、何 V にする？", 1.15],
    "iv-measurement": ["電源を調整すると、電流計は何 A を指す？"],
    "closed-circuit-emf": ["内部抵抗が同じなら、起電力を変えたときの電流は？", 1.15],
    "resistors": ["1 個目の抵抗だけ替えると、合成抵抗は？"],
    "capacitor": ["静電容量が同じなら、抵抗を替えると充電の時定数は変わる？"],
    "wheatstone": ["ブリッジの抵抗 1 を調整すると、検流計の振れは？", 1.15],
    "e-deflection": ["極板間の電圧を変えると、粒子はどちらへどれだけずれる？", 1.15],
    "circuit-sandbox": ["配線はそのままで、電池の起電力を変えると流れる電流は？", 1.15],
    "kirchhoff": ["電源電圧を上げると、枝に流れる電流は？"],
    "meter-loading": ["測る抵抗を替えると、並列につないだ測定の誤差は？"],
    "electrostatic-shield": ["外の電場を変えると、金属の殻の外面に誘導される電荷は？", 1.15],
    "rl-transient": ["コイルのインダクタンスを変えると、電流の時定数は？", 1.15],
    "diode-rectifier": ["入力の振幅を変えると、整流後の平均電圧は？", 1.3],
    "semiconductor-led": ["材料のバンドギャップを変えると、LED が発する光の波長は？", 1.15],
    "oscilloscope": ["信号の周波数を変えると、画面の 1 周期は何秒？", 1.15],
    "electrostatic-induction": ["棒の電荷を変えると、検電器の箔が開く角度は？"],
    "electric-heating": ["電圧を変えて加熱すると、毎秒生じる熱量は？", 1.3],
    "household-circuit": ["家電の合計消費電力を変えると、回路の負荷率は？", 1.15],
    "rlc-resonance": ["インダクタンスを変えると、回路の共振周波数は？"],
    "voltage-divider": ["入力電圧を変えると、分圧した出力は何 V？"],
    "rc-timer": ["タイマーが何秒を示すとき、コンデンサーの電圧が目標に届く？"],
    "electrolysis": ["同じ時間で銅を狙った量だけ析出させるには、電流は何 A？", 1.15],
    "bode-low-pass": ["信号の周波数を変えると、出力電圧は入力の何倍？", 1.15],
    "wire-resistivity": ["同じ導線をどの長さに切ると、抵抗が狙った値になる？", 1.15],
    "resistance-vs-temperature": ["温度を変えると、サーミスターの抵抗は何 Ω？", 1.15],
    "equipotential-mapping": ["探針を動かさずに電源電圧を変えると、その点の電位は？", 1.15],
    "electric-potential": ["1 個目の電荷を変えると、観測点の電位はどれだけ変わる？"],
    "parallel-plate-capacitor": ["極板を動かさずに電池の電圧を変えると、蓄えられる電荷は？", 1.3],
    "triboelectric": ["こする回数を変えると、最後に棒が帯びる電荷は？"],
    "current-field": ["導線を流れる電流を変えると、方位磁針の位置での磁場の強さは？", 1.15],
    "lorentz": ["粒子の速さを変えると、描く円の半径は？"],
    "induction": ["磁石を強くすると、コイル 1 巻きを貫く磁束は？", 1.15],
    "lenz": ["磁極を入れ替えてコイルに近づけると、検流計はどちらに振れる？", 1.15],
    "ac-generator": ["コイルの巻数を変えると、発電機の電圧の最大値は？", 1.15],
    "transformer": ["一次コイルの巻数だけ変えると、二次側は何 V？", 1.15],
    "mass-spec": ["選別器の電場を変えると、直進できる粒子の速さは？"],
    "ampere-force": ["導線の位置を変えずに電流を調整すると、受ける磁力は？"],
    "motional-emf": ["導体の両端に狙った起電力が生じる速さは？", 1.15],
    "rail-rods": ["2 本の棒が乗るレールの磁場を変えると、誘導起電力は？"],
    "coil-torque": ["コイルの電流を変えると、磁場による力のモーメントは？"],
    "hall-effect": ["薄い板に流す電流を変えると、両側の電位差は？"],
    "current-balance": ["天びんで狙った磁力を測るには、どれだけ電流を流す？"],
    "eddy-current": ["磁石を速く動かすと、ブレーキの力は？", 1.3],
    "em-polarization": ["偏光子を回すと、電場の振幅はどれだけ残る？", 1.3],
    "antenna-resonance": ["送信周波数を変えると、電波の波長は？", 1.15],
    "compass-field": ["外部磁場の向きを変えると、磁針は何度振れる？", 1.15],
    "electromagnet": ["コイルの巻数を変えると、鉄心の端での磁場の強さは？", 1.15],
    "dc-motor": ["電源電圧を変えると、モーターは 1 分間に何回転する？", 1.3],
    "tangent-galvanometer": ["地磁気が同じなら、狙った偏角にする電流は？", 1.3],
    "cyclotron-frequency": ["磁場を変えると、粒子は 1 秒に何周する？", 1.15],
    "mutual-induction": ["電流が変わる速さを変えると、もう一方のコイルに生じる電圧は？", 1.15],
    "biot-savart-axis": ["探針を円形コイルの軸に沿って動かすと、磁場の値は？", 1.3],
    "solenoid-field": ["探針の位置はそのままで、電流を変えると磁場の強さは？", 1.3],
    "em-spectrum": ["電波・緑色光・X 線のうち、原子を電離できる光子は？", 1.15],
    "photoelectric": ["光の振動数を上げたとき、光子のエネルギーと仕事関数の差は？"],
    "halflife": ["半減期を変えると、10 秒後に残る原子核の平均数は？"],
    "millikan": ["極板間の電圧を変えると、油滴に働く電気力は重力の何倍？"],
    "rutherford": ["原子核の電荷を変えると、粒子は何度曲がる？", 1.15],
    "blackbody": ["星の表面温度を変えると、スペクトルのピークはどこへ移る？"],
    "radiation-shielding": ["遮蔽材の厚さを変えると、計数率はもとの何割になる？", 1.3],
    "cathode-ray-em": ["加速電圧を変えると、電子線が描く円の半径は？"],
    "spectroscopy": ["2 つの準位のエネルギー差を変えると、光の波長は？", 1.15],
    "solar-cell": ["当てる光の強さを変えると、太陽電池の出力は？", 1.15],
    "geiger-statistics": ["計数時間を 10 秒から 60 秒に延ばすと、ばらつきの割合は？", 1.15],
    "atom-structure": ["電子の数を保って陽子の数を変えると、正味の電荷は？", 1.15],
    "bohr-hydrogen": ["励起する準位を変えると、光子のエネルギーは最大何種類？"],
    "matter-wave": ["加速電圧を変えると、電子の物質波の波長は？", 1.15],
    "x-ray-tube": ["管電圧を上げると、X 線の最短波長は？", 1.15],
    "mass-energy": ["エネルギーを加えて原子核を分けると、質量の差は？", 1.15],
    "nuclear-chain-reaction": ["制御棒を動かすと、次の世代の中性子数は平均で何倍になる？", 1.15]
  };
  const challenge = exp => inquiries[exp.id]?.[0] || exp.title;

  const finder = $("#find-level"), filter = $("#level-filter");
  const instruments = window.PhysicsLabVolumes, workshop = window.PhysicsWorkspace;
  // Verify the student’s separate hands-on record only when one exists.
  // Badges never change stars or XP. A free retry keeps the verified proof.
  const benchProgress = $("#bench-progress"), inSession = new Set();
  let benchLog = new Map(), worker = null, syncTimer;
  function benchLabel(a) {
    const id = a.dataset.instrument, entry = benchLog.get(id);
    if (a.classList.contains("duo-mission")) {
      const label = entry?.complete ? "✓ 実習済み" : entry ? "実習の続き" : "別の実習へ";
      a.textContent = label;
      a.setAttribute("aria-label", label + " · " + "立体実習は別に記録" + " · " + byId[id].exp.title);
      a.classList.toggle("cleared", !!entry?.complete);
      return;
    }
    const text = entry?.complete ? "✓ 実習成功" : entry ? "続ける" + " " + entry.phase + "/" + entry.count : "実践課題";
    a.querySelector(".level-invite").textContent = text;
    a.classList.toggle("cleared", !!entry?.complete);
    a.classList.toggle("building", !!entry && !entry.complete);
    a.setAttribute("aria-label", "立体実習は別に記録" + " · " + text + " · " + byId[id].exp.title + " · " + instruments.get(id));
  }
  function paintWork(results) {
    benchLog = new Map(results);
    for (const id of inSession) benchLog.set(id, {complete:true});
    for (const a of document.querySelectorAll(".level-apparatus, .duo-mission[data-instrument]")) benchLabel(a);
    const passed = [...benchLog.values()].filter(p => p.complete).length;
    benchProgress.hidden = !benchLog.size;
    benchProgress.replaceChildren();
    if (benchLog.size) {
      el("strong", "", benchProgress, "立体実習");
      for (const [key, name, n] of [["building", "挑戦中", benchLog.size - passed], ["built", "完了", passed]]) {
        const b = el("button", "", benchProgress, name + " " + n);
        b.type = "button";
        b.setAttribute("aria-pressed", String(key === filter.value));
        b.dataset.show = key;
        b.onclick = () => {
          finder.value = "";
          filter.value = filter.value === key ? "" : key;
          findLevels();
        };
      }
    }
    if (["building", "built"].includes(filter.value)) findLevels();
  }
  function restoreWork() {
    if (!workshop?.workLog) return;
    worker?.terminate(); worker = null;
    const records = new Map();
    for (const key of store.keys("probe-studio-v")) {
      const m = key.match(/^probe-studio-v([23])-(.+)$/);
      if (!m || !byId[m[2]] || records.get(m[2])?.[1] === 3) continue;
      const id = m[2];
      records.set(id,[id, Number(m[1]), store.raw(key)]);
    }
    if (!records.size) return paintWork([]);
    try {
      const job = worker = workshop.workLog("../js/missions/work-log.js?v=" + window.PhysicsLabSite.build);
      job.onmessage = e => {
        if (job !== worker) return;
        paintWork(e.data);
        job.terminate(); worker = null;
      };
      // The lab still works when the model isn't cached for the map.
      job.onerror = () => { job.terminate(); if (job === worker) worker = null; };
      job.postMessage([...records.values()]);
    } catch { /* Browser policy may disable workers. */ }
  }
  function scheduleWork() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(restoreWork, 300);
  }
  // 器材縮圖各留出邊界，按圖只進立體實作，關卡按鈕另有名稱與進度。
  function benchPicture(parent, exp, eager = false) {
    const view = el("span", "bench-view", parent);
    const art = workshop?.picture(view, exp.id, "../");
    if (!art) { view.remove(); return; }
    if (eager) art.loading = "eager";
    view.style.setProperty("--fit", String(inquiries[exp.id]?.[1] || 1));
    art.addEventListener("error", () => view.remove(), { once: true });
    return art;
  }
  function bonus(parent, exp) {
    if (!instruments?.has(exp.id) || !workshop) return;
    const a = el("a", "level-apparatus", parent);
    workshop.bind(a, exp.id, { root: "../" });
    benchPicture(a, exp);
    el("span", "level-invite", a);
    benchLabel(a);
  }
  function resumeAt(run) {
    if (run.phase === "result") return "前回の結果を見る";
    const q = run.queue[0];
    if (q?.retry) return "まちがえた問題に再挑戦";
    return KIND[q?.kind]?.[1] || "続ける";
  }

  // 寬螢幕一次看完所有單元。小螢幕只保留單元選單及前後鍵。
  // 同一套標記跟著頁面位置走，切換單元不會開新關卡或改寫存檔。
  const nav = $("#units-nav"), index = $("#unit-index");
  let activeUnit = 0, tracking, trackingFrame = 0;
  function refreshUnit() {
    trackingFrame = 0;
    if (!tracking || nav.hidden || $("#view-map").hidden || !$("#lesson").hidden) return;
    const header = $(".top").getBoundingClientRect().height;
    const limit = header + nav.getBoundingClientRect().height + 32;
    let i = 0;
    for (const [k, unit] of tracking.sections.entries()) {
      if (unit.getBoundingClientRect().top > limit) break;
      i = k;
    }
    tracking.mark(i, tracking.sections[i].getBoundingClientRect().bottom > limit &&
      tracking.sections[i].getBoundingClientRect().top > limit - 76);
  }
  function scheduleUnit() {
    if (!trackingFrame && window.requestAnimationFrame) trackingFrame = window.requestAnimationFrame(refreshUnit);
  }
  window.addEventListener("scroll", scheduleUnit, { passive: true });
  window.addEventListener("resize", scheduleUnit);
  function navigatorForMap() {
    nav.replaceChildren();
    index.replaceChildren();
    el("h2", null, index, "単元別の進み具合");
    const prev = el("button", "unit-arrow", nav, "‹");
    const jump = el("select", "unit-select", nav);
    const next = el("button", "unit-arrow", nav, "›");
    prev.type = next.type = "button";
    prev.setAttribute("aria-label", "前の単元");
    next.setAttribute("aria-label", "次の単元");
    jump.setAttribute("aria-label", "単元を選ぶ");
    const hint = el("option", "", jump, "単元を選ぶ");
    hint.value = "";
    hint.disabled = true;
    const sections = [], chips = [];
    let selected = -1;
    function mark(i, atHeader = true) {
      const choice = atHeader ? "" : String(i);
      if (jump.value !== choice && document.activeElement !== jump) jump.value = choice;
      if (i === selected) return;
      if (chips[selected]) chips[selected].removeAttribute("aria-current");
      selected = activeUnit = i;
      chips[i].setAttribute("aria-current", "location");
      prev.disabled = i === 0;
      next.disabled = i === sections.length - 1;
    }
    function visit(i) {
      const section = sections[i];
      if (!section) return;
      if (nav.hidden) {
        filter.value = finder.value = "";
        findLevels();
      }
      mark(i);
      section.scrollIntoView({ block: "start" });
      section.querySelector("h2").focus({ preventScroll: true });
      scheduleUnit();
    }
    prev.onclick = () => visit(activeUnit - 1);
    next.onclick = () => visit(activeUnit + 1);
    jump.onchange = () => visit(Number(jump.value));
    function add(m, done, section) {
      const i = sections.push(section) - 1;
      const count = done + "/" + m.experiments.length;
      const n = String(i + 1).padStart(2, "0");
      el("option", "", jump, n + " · " + m.title).value = String(i);
      const chip = el("button", "unit-chip" + (done === m.experiments.length ? " done" : ""), index);
      chips.push(chip);
      chip.type = "button";
      chip.style.setProperty("--u", m.color);
      chip.style.setProperty("--progress", 100 * done / m.experiments.length + "%");
      el("b", "", chip, n);
      el("span", "", chip, m.title);
      el("small", "", chip, count);
      chip.onclick = () => visit(i);
    }
    return { add, mark, sections };
  }
  window.addEventListener("instrument-finished",e=>{
    const id=e.detail.id;
    if (!byId[id]) return;
    if (location.protocol === "file:") { scheduleWork(); return; }
    if (!store.raw("probe-studio-v3-" + id)) inSession.add(id);
    benchLog.set(id, {complete:true});
    paintWork(benchLog);
    scheduleWork();
  });
  window.addEventListener("storage",e=>{
    if (e.key && !e.key.startsWith("probe-studio-v")) return;
    if (!e.key) inSession.clear();
    // The frame reports each stroke. Verify the result once on return.
    if (!$(".instrument-dialog")) scheduleWork();
  });
  window.addEventListener("instrument-closed",scheduleWork);
  window.addEventListener("pageshow",e=>{if (e.persisted) scheduleWork();});
  function findLevels() {
    const normalize = s => s.normalize("NFKC").toLowerCase().replace(/\s/g, "");
    const query = normalize(finder.value), mode = filter.value;
    const list = $("#matched");
    benchProgress.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.show===mode)));
    list.replaceChildren();
    list.hidden = !query && !mode;
    $("#units").hidden = $("#units-nav").hidden = !list.hidden;
    if (list.hidden) { scheduleUnit(); return; }
    const exact = f => Number(f.exp.id === query || normalize(f.exp.title) === query);
    const results = FLAT.filter(({ exp, mod }) => {
      const rec = state.done[exp.id];
      if (mode === "building" && (!benchLog.has(exp.id) || benchLog.get(exp.id).complete) ||
          mode === "built" && !benchLog.get(exp.id)?.complete) return false;
      if (mode === "active" && !runs.has(exp.id) || mode === "done" && !rec || mode === "new" && rec ||
        mode === "improve" && (!rec || rec.stars === 3)) return false;
      return normalize(mod.title + exp.title + " " + exp.id + " " + challenge(exp) + " " + (instruments?.get(exp.id)||"")).includes(query);
    }).sort((a, b) => exact(b) - exact(a));
    const info = el("div", "found-head", list);
    el("span", "", info, results.length ? results.length + " " + "ステージ" : "該当するステージはありません").setAttribute("role", "status");
    el("button", "find-reset", info, "マップに戻る").onclick = () => {
      filter.value = finder.value = ""; findLevels(); finder.focus();
    };
    results.forEach(({exp,mod}) => {
      const entry=el("div","found-row",list);
      const b = el("button", "found-level", entry);
      b.style.setProperty("--u", mod.color);
      b.id = "found-" + exp.id;
      const title = el("span", "found-copy", b);
      el("small", "", title, mod.title);
      el("strong", "", title, exp.title);
      el("span", "level-task", title, challenge(exp));
      const rec = state.done[exp.id], run = runs.get(exp.id);
      el("span", "found-state", b, run ? resumeAt(run) + " · " + run.answered + "/" + run.total : rec ? "★".repeat(rec.stars) + " · " + "もう一度" : "スタート" + " ›");
      b.onclick = () => openLesson(exp.id);
      bonus(entry,exp);
    });
  }
  finder.addEventListener("input", findLevels);
  filter.addEventListener("change", findLevels);
  finder.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.isComposing && !e.repeat) $("#matched .found-level")?.click();
  });

  function renderMap() {
    tracking = navigatorForMap();
    const units = $("#units"); units.innerHTML = "";
    const latest = [...runs].sort((a, b) => b[1].at - a[1].at)[0];
    const next = latest ? byId[latest[0]] : nextUndone();

    // 「繼續」卡：回來的人第一眼就知道下一關是什麼
    const cont = $("#continue-card"); cont.innerHTML = "";
    if (next) {
      const run = latest?.[1], totalDone = Object.keys(state.done).length;
      const ic = el("div", "continue-icon", cont);
      if (!benchPicture(ic, next.exp, true)) ic.remove();
      const t = el("div", "continue-text", cont);
      const status = run ? resumeAt(run) : totalDone ? "次のステージ" : "ここから始める";
      el("p", "continue-status", t, status + " · " + next.mod.title);
      el("h2", null, t, next.exp.title);
      if (!run || run.phase === "answer" && run.queue[0]?.kind === "predict") el("p", "continue-question", t, challenge(next.exp));
      const meta = el("div", "continue-meta", cont);
      const bar = el("div", "bar", meta);
      el("i", null, bar).style.width = (run ? run.answered / run.total : totalDone / FLAT.length) * 100 + "%";
      el("small", null, meta, run ? "完了 " + run.answered + " / " + run.total + " 問" : "クリア " + totalDone + " / " + FLAT.length + " ステージ");
      const go = el("button", "btn primary", cont, run ? "続ける" : "スタート");
      go.setAttribute("aria-label", go.textContent + " · " + next.exp.title);
      go.type = "button";
      go.addEventListener("click", () => openLesson(next.exp.id));
    } else {
      const t = el("div", "continue-text", cont);
      el("h2", null, t, "全ステージクリア！");
      const improve = FLAT.filter(f => state.done[f.exp.id].stars < 3);
      if (improve.length) el("button", "btn primary small", cont, "星3つを目指す").onclick = () => {
        $("#level-filter").value = "improve"; findLevels();
      };
    }

    C.modules.forEach((m, mi) => {
      const ud = shade(m.color, -0.22);
      const done = m.experiments.filter(e => state.done[e.id]).length;
      const unit = el("section", "unit", units);
      unit.id = "unit-" + m.id;
      tracking.add(m, done, unit);
      unit.style.setProperty("--u", m.color); unit.style.setProperty("--ud", ud);
      unit.style.setProperty("--u-ink", shade(m.color, -0.45));
      unit.style.setProperty("--uh", shade(m.color, -0.3));
      const head = el("div", "unit-head", unit);
      const body = el("div", "unit-body", head);
      el("div", "unit-kicker", body, "第 " + (mi + 1) + " 単元 · " + m.track);
      el("h2", null, body, m.title).tabIndex = -1;
      el("p", null, body, m.intro);
      const meter = el("div", "unit-meter", head);
      meter.style.setProperty("--p", Math.round(done / m.experiments.length * 100) + "%");
      el("span", null, meter, done + "/" + m.experiments.length);

      const path = el("div", "path", unit);
      m.experiments.forEach((exp, i) => {
        const wrap = el("div", "node-wrap", path);
        wrap.dataset.id = exp.id;
        const rec = state.done[exp.id];
        const isNext = next && next.exp.id === exp.id;
        const node = el("button", "node " + (rec ? "done" : isNext ? "next" : "fresh"), wrap);
        node.type = "button";
        node.setAttribute("aria-label",(rec?"":String(i+1).padStart(2,"0")+" · ")+exp.title+(rec?"（クリア済み、"+rec.stars+" つ星）":""));
        node.id="start-level-"+exp.id;
        if(rec)node.innerHTML=ICONS.check;
        else node.textContent=String(i+1).padStart(2,"0");
        node.setAttribute("aria-expanded", "false");
        node.addEventListener("click", e => { e.stopPropagation(); togglePop(wrap, exp, rec, node); });
        const info = el("label", "level-info", wrap);
        info.htmlFor = node.id;
        const run = runs.get(exp.id);
        if (isNext) wrap.classList.add("has-bubble");
        const hint = run ? resumeAt(run) + " · " + run.answered + "/" + run.total :
          rec ? "もう一度" : isNext ? (Object.keys(state.done).length ? "次のステージ" : "ここから始める") : "";
        if (hint) el("span", "level-hint", info, hint);
        el("span", "node-label", info, exp.title);
        const prompt = el("span", "level-task", info, challenge(exp));
        prompt.id = "challenge-" + exp.id;
        node.setAttribute("aria-describedby", prompt.id);
        if (rec) {
          const st = el("span", "node-stars", info);
          for (let s = 0; s < 3; s++) { st.insertAdjacentHTML("beforeend", STAR); if (s < rec.stars) st.lastChild.classList.add("on"); }
        }
        bonus(wrap,exp);
      });
    });
    tracking.mark(activeUnit);
    renderStats(); findLevels();
  }

  // 在同一列展開各條路線，讓窄螢幕與鍵盤也看得見完整選項。
  function closePop(restoreFocus = false) {
    document.querySelectorAll(".node-wrap.open").forEach(wrap => {
      const node = $(".node", wrap);
      node.setAttribute("aria-expanded", "false");
      node.removeAttribute("aria-controls");
      $(".node-pop", wrap)?.remove();
      wrap.classList.remove("open");
      if (restoreFocus) node.focus({ preventScroll: true });
    });
  }
  function togglePop(wrap, exp, rec, node) {
    const wasOpen = wrap.classList.contains("open");
    closePop();
    if (wasOpen) return;
    wrap.classList.add("open");
    const pop = el("div", "node-pop", wrap);
    pop.id = "level-choices-" + exp.id;
    pop.setAttribute("role", "region");
    pop.setAttribute("aria-label", exp.title);
    node.setAttribute("aria-expanded", "true");
    node.setAttribute("aria-controls", pop.id);
    pop.addEventListener("click", e => e.stopPropagation());
    const run = runs.get(exp.id);
    const go = el("button", "btn primary", pop, run ? "続ける" : rec ? "もう一度" : "スタート");
    go.type = "button";
    go.setAttribute("aria-label", go.textContent + " · " + exp.title);
    go.addEventListener("click", () => openLesson(exp.id));
    if (instruments?.has(exp.id) && workshop) {
      const alt = el("a", "node-branch", pop);
      workshop.bind(alt, exp.id, { root: "../" });
      el("b", "", alt, "立体実習は別に記録");
      el("span", "", alt, instruments.get(exp.id));
      workshop.inquiry?.(pop,exp.id,"../",true);
    }
    go.focus({ preventScroll: true });
    wrap.scrollIntoView({ block: "nearest" });
  }
  document.addEventListener("click", e => {
    if (!e.target.closest?.(".level-info")) closePop();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && lesson.hidden && !$(".instrument-dialog")) closePop(true);
  });

  /* 回到地圖時：剛過的關卡跳一下、星星一顆顆亮起、下一關解鎖，底部提示可直接接著玩 */
  function celebrateOnMap(info) {
    const wrap = document.querySelector('.node-wrap[data-id="' + CSS.escape(info.id) + '"]');
    if (!wrap) return;
    wrap.scrollIntoView({ block: "center", behavior: "instant" in document.documentElement.style ? "instant" : "auto" });
    const node = wrap.querySelector(".node");
    wrap.classList.add("celebrate");
    if (node) node.classList.add("celebrate");
    const nx = info.nextId && document.querySelector('.node-wrap[data-id="' + CSS.escape(info.nextId) + '"]');
    if (nx && info.firstTime) nx.classList.add("unlock");
    setTimeout(() => { wrap.classList.remove("celebrate"); if (node) node.classList.remove("celebrate"); if (nx) nx.classList.remove("unlock"); }, 2600);
    showToast(info);
  }
  let toastTimer = 0;
  function showToast(info) {
    document.querySelectorAll(".toast").forEach(t => t.remove());
    clearTimeout(toastTimer);
    const nf = info.nextId && byId[info.nextId];
    const t = el("div", "toast", document.body);
    t.setAttribute("role", "status");
    const ic = el("span", "toast-ic", t); ic.innerHTML = STAR;
    const tx = el("div", "toast-txt", t);
    el("b", null, tx, "「" + byId[info.id].exp.title + "」" + info.stars + " つ星でクリア");
    el("span", null, tx, nf ? (info.firstTime ? "次のステージが開きました：" : "次のステージ：") + nf.exp.title : "+" + info.gained + " XP");
    if (nf) {
      const b = el("button", "btn primary small", t, "次のステージ");
      b.type = "button";
      b.addEventListener("click", () => { t.remove(); openLesson(nf.exp.id); });
    }
    toastTimer = setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 320); }, 6000);
  }

  /* ------------------------------ 錯題本 ------------------------------ */
  function renderReview() {
    const list = $("#review-list"); list.innerHTML = "";
    const records = visibleMistakes();
    if (!records.length) { el("div", "review-empty", list, "まちがえた問題はまだありません。まちがえると自動でここに入ります。"); return; }
    const groups = SAFE.dict();
    records.forEach(m => { (groups[m.id] = groups[m.id] || []).push(m); });
    const set = records.filter(m => m.item).reverse().slice(0, 5);
    if (set.length > 1) {
      const b = el("button", "btn primary review-set", list, "まずは " + set.length + " 問");
      b.onclick = () => openReview(set);
    }
    Object.keys(groups).forEach(id => {
      const f = byId[id]; if (!f) return;
      const g = el("article", "review-group", list);
      const h = el("div", "review-group-head", g);
      benchPicture(h, f.exp);
      el("h2", null, h, f.exp.title);
      const redo = el("button", "btn blue small", h, runs.has(id) ? "続ける" : "このステージをやり直す");
      redo.type = "button"; redo.addEventListener("click", () => openLesson(id));
      groups[id].forEach(m => {
        const it = el("div", "review-item", g);
        el("span", "review-kind", it, m.kind);
        if (m.item?.scenario) el("p", "review-x", it, m.item.scenario);
        el("p", "review-q", it, m.prompt);
        if (m.item?.table) renderTable(m.item.table, it);
        const controls = el("div", "review-controls", it);
        if (m.item) {
          const retry = el("button", "btn small", controls, "この問題に再挑戦");
          retry.onclick = () => openReview([m]);
        }
        const details = el("details", "", controls);
        el("summary", "", details, "解答を見る");
        if (m.tried) el("p", "review-x", details, "前回の解答" + " · " + m.tried);
        el("p", "review-a", details, "正解：" + m.answer);
        if (m.explain) el("p", "review-x", details, m.explain);
        if (!m.item) {
          const old = el("button", "btn small", details, "復習を終えて一覧から削除");
          old.onclick = () => {
            sync();
            state.mistakes = state.mistakes.filter(r => r.item || r.id !== m.id || r.prompt !== m.prompt);
            save(); renderStats(); renderReview();
          };
        }
      });
    });
  }

  function showView(name) {
    document.querySelectorAll(".tab").forEach(t => {
      t.classList.toggle("active", t.dataset.view === name);
      t.setAttribute("aria-pressed", String(t.dataset.view === name));
    });
    $("#view-map").hidden = name !== "map";
    $("#view-review").hidden = name !== "review";
    if (name === "review") renderReview(); else renderMap();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => {
    const hash = t.dataset.view === "review" ? "#review" : "";
    if (hash !== location.hash) history.pushState(null, "", location.pathname + location.search + hash);
    showView(t.dataset.view);
  }));

  /* =======================================================================
     出題
     ======================================================================= */
  const KIND = {
    predict: ["predict", "場面の予想", '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>'],
    lab: ["lab", "実験の調整", ICONS.flask.replace("<svg ", '<svg ')],
    data: ["data", "データの読み取り", ICONS.chart],
    scenario: ["scenario", "場面の問題", '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H8l-4 4z"/></svg>'],
    calc: ["calc", "計算問題", '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2M16 12v4"/></svg>'],
    reason: ["concept", "推論の問題", '<svg viewBox="0 0 24 24"><path d="M4 12h6M14 12h6M7 9v6M17 9v6"/></svg>'],
    concept: ["concept", "考え方の問題", ICONS.book]
  };

  const NICE = [[1, "比例"], [2, "2 乗に比例"], [0.5, "平方根に比例"], [-1, "反比例"], [-2, "2 乗に反比例"], [-0.5, "平方根に反比例"], [3, "3 乗に比例"]];
  function niceExponent(e) {
    if (e == null || !isFinite(e)) return null;
    const hit = NICE.find(([n]) => Math.abs(e - n) < 0.06);
    return hit ? hit[0] : null;
  }
  const relWord = (n, y, x) => {
    const hit = NICE.find(([k]) => k === n);
    if (n === 1) return "「" + y + "」は「" + x + "」に比例";
    if (n === -1) return "「" + y + "」は「" + x + "」に反比例";
    if (n === 2) return "「" + y + "」は「" + x + "」の 2 乗に比例";
    if (n === -2) return "「" + y + "」は「" + x + "」の 2 乗に反比例";
    if (n === 0.5) return "「" + y + "」は「" + x + "」の平方根に比例";
    if (n === -0.5) return "「" + y + "」は「" + x + "」の平方根に反比例";
    if (n === 3) return "「" + y + "」は「" + x + "」の 3 乗に比例";
    return hit ? hit[1] : "";
  };
  // 用兩個可重現的設定，比較正向推算與反推。教師和學生看到的
  // 三位有效數字就是計算依據，另與未捨入的模型核對。
  function factorQuestion(rel, n, x, y) {
    const backwards = Math.random() < 0.5;
    const given = backwards ? y : x, asked = backwards ? x : y;
    const known = backwards ? rel.ys : rel.xs, unknown = backwards ? rel.xs : rel.ys;
    const power = backwards ? 1 / n : n;
    const points = known.map(v => readingNumber(fmt(v)));
    const pairs = [];
    const clear = v => Number.isFinite(v) && v >= 1/8 && v <= 8 && Math.max(v, 1/v) > 1.12;
    for (let i = 0; i < points.length; i++) for (let j = 0; j < points.length; j++) {
      const k = points[j] / points[i];
      if (!(points[i] > 0) || !clear(k)) continue;
      const answer = Math.pow(k, power);
      if (!clear(answer) || Math.abs(answer / (unknown[j] / unknown[i]) - 1) > 0.025) continue;
      pairs.push({ i, j, k, answer });
    }
    if (!pairs.length) return null;
    const { i, j, k, answer } = pick(pairs);
    // 干擾選項反映常見的推論錯誤。相隔太近的倍率不會同時出現。
    const plausible = shuffle([k, 1/k, 1/answer, k*k, 1/(k*k), Math.sqrt(k), 1/Math.sqrt(k), 1]);
    const choices = [answer];
    for (const v of [...plausible, .5, 2, 1.5, 1]) {
      if (v < 1/8 || v > 8 || choices.some(w => Math.max(w/v, v/w) < 1.10)) continue;
      choices.push(v);
      if (choices.length === 4) break;
    }
    const order = shuffle(choices);
    const fraction = "(" + fmt(known[j]) + " ÷ " + fmt(known[i]) + ")";
    const p = Math.abs(power);
    const operation = p === 2 ? fraction + "²" : p === 3 ? fraction + "³" :
      p === .5 ? "√" + fraction : p === 1/3 ? "∛" + fraction : fraction;
    return { kind: "reason", title: "比で考える",
      prompt: (backwards ? "「" : "「") + given.label + "」を " + withUnit(known[i], given.unit) +
        " から " + withUnit(known[j], given.unit) + (backwards ? " にするには、「" : " にすると、「") + asked.label +
        (backwards ? "」をもとのおよそ何倍にする？" : "」はもとのおよそ何倍になる？"),
      note: relWord(n, y.label, x.label) + "。他の条件は固定。縦線はもとの 1 倍を表します。",
      options: order.map(v => fmt(v) + " 倍"), correct: order.indexOf(answer),
      hint: "まず「" + given.label + "」の倍率 " + fraction + " を計算。比例関係を使って、次はどう求める？",
      explain: "「" + asked.label + "」の倍率 ≈ " + (power < 0 ? "1 ÷ " : "") + operation + " ≈ " + fmt(answer) + "。" };
  }
  const firstSentence = text => { const s = String(text || "").split(/[。；]/)[0]; return s ? s + "。" : ""; };

  function buildItems(f, S) {
    const { exp, mod } = f;
    const items = [];
    // 「模型判讀」「狀態」這類讀數是文字判定，不是可以拿來出題的物理量
    const qualitative = /判讀|狀態|判定|模式|提示|結論|是否|^ MPa（座屈するかは横方向の拘束で決まる）$|^ を比べよう。二つの値の間にあるかな？$|^1回だけの測定なら、どんな力や位相が考えられる？ 2つの窓を同時にずらしても同じ力で再現できる？$|^1秒に4回うなるなら、調整中の振動数は必ず4 Hz高いと言える？$|^2 個目のカップに軽いイオンが混じっている。左端が隣の束にかかっているのか、束自体が重なっているのかを見分けよう。$|^2 列の差は近い。軸を保ったまま開きを変え、両方とも目標に近づくか比べよう。$|^2 種類の圧力はゼロの基準が違うよ。両方で引き算をして、大気圧が同じか見よう。$|^2つの割合から固定の損失を特定できない。異なる長さで同じ急な曲がりの数になるか確認しよう。$|^2枚の矢印は逆向きだ。2つのヘッドの間で、すでに一度、右向きに中央を通っていないかな？$|^3 区間とも一致した。磁極は磁場がゼロのときとの差と、感度の符号を組み合わせて判断する。$|^300 Kでピストンだけを動かして、初めの4倍の圧力にしよう。体積も4倍になるだろうか。$|^4 人がそれぞれ「シミュレーションを見てわかったこと」を 1 文で書きました。「$|^4本のつり線が輪に集まる。上から見ると、板の上の重心を示す印は輪の真下にあるだろうか。$|^8 通りをすべて識別できます。$|^A には前回の電荷が残っている。左端で充電するとき、B の電荷も増えるだろうか？$|^A の個数が足りません。外周がすべて含まれているか確認してください。$|^A の端が切れた。負の値は足りない幅を表す。開口が十分広いか確かめよう。$|^B を先に加熱する実験で、放熱を無視できるかどう確かめますか。$|^BC を通った後の向きが合わない。B と C は同じ種類かな。$|^τ = Iα は運動方程式の回転版です。慣性モーメントが大きいほど、回転の状態を変えにくくなります。$|^いくつかのデータをとってから読み取る$|^うなりが最も遅い設定を探し、両隣では速くなるか確かめよう。$|^おもりが最下点を通るたびに右の\+1までドラッグ。2回押して速さが2 m\/sに戻るか調べよう。$|^かごと台車は1本の糸でつながっている。手を離したら、まず台車が動き出すかを見てから加速度を確かめる。$|^このまとめを消しました$|^この周期では約 @0 mm です。二つの間隔の比を使って、二つの針の間隔を確かめます。$|^しきい値との差が正か見よう。バンドギャップに対応する波長が示されても発光するとは限らないよ。$|^しきい値の間隔を固定し、上側の抵抗だけを変えよう。もう一度往復すると、2 つの印は同じ向きに動く？$|^それぞれの角度を使って張力を成分に分けよう。照明が横に動き出さないか調べるには、どの二つの値を比べるかな。$|^つまみで深さの換算に使う音速を設定します。深さが分かっている面からの反射波で換算が正しいか確かめられます。$|^つり合いの判断$|^つり合いは、力のモーメントの合計が 0 かどうかで判断する$|^どちらの g も小さすぎる。糸の端から球の中心までの長さを十分に足したかな？$|^どちらも 1 目盛り短くすると上限を超えます。中央の上弦材だけの結果で、橋全体の安全は判断できません。$|^ねじれ角が引力に比例するか各回の値でどう調べる？$|^ばね振り子がつり合いの位置を通る瞬間、エネルギーの状態はどうなっていますか？$|^ひとことでまとめると$|^まず 2 つの物体をひとまとめにして a を求め、f = m₁a で静止摩擦力が足りるか確かめます。$|^まず二つの力の水平成分の向きを確かめよう。$|^まず二枚の写真で力学的エネルギーが等しいか確かめよう。運動エネルギーの違いは撮影位置だけで説明できるかな？$|^まず系が熱を吸収するのか放出するのかを区別し、状態量を 1 つ変えて温度・圧力・体積・エネルギーを見比べます。$|^まず系と基準面を決めます。摩擦や外力、弾性力があるときに、そのまま力学的エネルギー保存則を使えるかを判断します。$|^まだ開いたままなら後の時刻、閉まり始めていれば前の時刻を選ぼう。表示の桁を全部使うと、2回の状態は同じ？$|^もう一方の枝にかかる電圧も変わったかを確かめて。$|^わからないときはヒント$|^アンテナに沿う電場の振幅が半分なら、受信電力も半分かな？ 測った割合から説明しよう。$|^エネルギーの大きさ、波長、量子数を変えて、測定値にしきい値があるか、とびとびになるか、確率的に散らばるかを見ます。$|^オフラインの状態を確認しています…$|^カム軸は吸気と排気のタイミングを決めます。ピストンが同じ高さに2回来たとき、バルブの開閉状態も同じでしょうか。$|^カメラは滑っている箱に働く力を記録する。引く力と動摩擦力を比べると、撮影時に加速しているか判断できる。$|^グラフの読み取り$|^グローブで球を受け、反対向きに返す。離れるときの速度に加え、二つの区間の境目で球が止まったかも確かめる。$|^コイルを近づけ、中央が山になるか見てみよう。$|^ゴール写真で順番を見て、斜面上の出発点を決め直す$|^スイッチは回路を開閉する。理想ダイオードに替えると、どちら向きの誘導起電力で電流が流れる？$|^スリット幅を固定してスクリーンまでの距離を変えよう。中央の明るい帯の全幅と全透過量は両方とも変わるかな？$|^センサーで測るのは温度です。同じ温度を示した2回の測定で、残っている氷の量も同じか比べてみましょう。$|^ゼロ点を補正してから拡大鏡で軸径を読む$|^データから保存や状態の変化を読み解く$|^データの読み取り$|^パラメータを 1 つ動かし、変化を見てから公式に戻って読み解きます。$|^ヒント $|^ヒント$|^ヒントがほしい$|^ヒントはここまで$|^ヒントはこれで全部です$|^ヒントをもう一つ$|^ヒントを見る$|^ヒント：$|^ピストンが2回下がる。弁と点火の状態から2つの役割をどう見分ける？$|^フル表示$|^フル表示に戻す：課題、手順、読み取りのヒントなどを表示します$|^フル表示に戻す：課題や読み取りのヒントなどを表示します$|^ベルトの速さ 3 m\/s より速い側と遅い側で測り、発熱量を比べます。$|^ペン先が3秒後の位置に来る。折れ目の前後1秒ずつの速度変化から、二つの区間の加速度が同じかどうかわかる。$|^メーターの測定範囲の状態$|^モデルの読み取り$|^モード$|^リセットキーで両方の箱に光がない状態に戻る。そのときのつり合い位置を比較の基準にできる。$|^ループに沿って車輪が軌道から離れないか調べる$|^レバーは目の屈折力の調節を再現します。同じ目盛りに固定すると、見る距離を変えても焦点が合うか確かめられます。$|^一方のボンベは物質量も体積も他方の二倍だ。圧力が等しいと判断するには、ほかに何を知る必要がある？$|^一方の電子が少なすぎます。光子のエネルギーがしきい値を超えていますか？$|^一段は 5°。透過率 T と青い光線を見比べ、屈折光が残る最後の位置を調べよう。$|^三角形の角に近いほど、その原色の割合が増える。左右の数値は同じ比率かな。$|^上の板が隠すのはレンズ。縁を円の中心に合わせて、F の 3 本の線を順に確かめよう。$|^上の棒で金色の台座分を、下で新しい合計を指定しよう。試験後は順番に確認し、矢印の方向に修正しよう。$|^上は左向きの力の大きさ、下は速度です。枠内の傾きがゼロなら、速度もゼロでしょうか。$|^上辺の接触だけを変えると、下辺 A、B の到着は早まりますか？$|^下の棒は垂れた部分の割合。第 2 シャッターまでさらに同じ時間を加えると遅すぎないだろうか。$|^下段で赤い点が残る線を探し、その光源が必要か考えよう。$|^両方に共通する位置エネルギーの増加は高さで変わります。電力計が両方とも高いか、両方とも低いかを確かめます。$|^両方の段で推力を出せます。最後の質量から、空のタンクを積んだままか判断しよう。$|^両方の脚を同じはかりに戻したとき、その値で磁力が消えたと判断できますか？$|^両方点灯したら左のランプを押そう。右も消えるだろうか。$|^両状態が条件を満たし、有効電力も一定です。$|^両状態で電流と電圧の位相を一致させます。$|^両端が重なるだけでは粒子がガラスに固定されていると言えないのはなぜ？ 途中の測定点か道のりの数値を使って説明しよう。$|^両端の矢印は速さを表します。焦点を動かしても、距離と速さの積は両端で等しいでしょうか。$|^両端を外し、水平のままか確かめよう。$|^両面で光線と法線がなす角を比べ、金色の線が青い輪の中心を通るか確認しよう。$|^中央上弦材の圧縮力は @0 N。1 度下げると超えます。この部材だけで橋全体は判断できません。$|^中央上弦材は @0 N。まだ余裕があります。1 度戻しても上限内か調べます。$|^中心の電位は合っています。各中心線で両端が等電位か確認します。$|^乗客の質量が分かっているとき、はかりの写真１枚からエレベーターが上昇中か下降中かを決められるかな。$|^二つのエネルギーの間で出入りする電荷は一定です。電流が大きいほど露光時間は短くなります。$|^二つの振動子を結ぶばねが硬いほど、同位相と逆位相の振動数の差が広がり、エネルギーの往復が速くなる。$|^二つの時間帯を入れ替えるとき、どの数値から過負荷のおそれを判断できるだろう。$|^二つの計器は同じ端子間につながる。針が一致すれば計器による誤差はないと言える？$|^二つの距離の和から装置の全長を比べよう。全長が近いとき、レンズの焦点距離も必ず近いだろうか？$|^二本の糸の鉛直成分からつり合いをどう確かめる？$|^二本の間隔が変わるかどうかを確かめ、回路の磁束を考えて。$|^二秒後にもう一枚撮ると、写真から流速が一定かどう確かめられますか。$|^今の高さの差から、二束がすでに交差したかをどう見分けますか？$|^今は四隅とも守られています。角度を変えて、右端をさらに広げられるか調べましょう。$|^仕事率は制動力と速さの積。制動力自体も速さに比例するか見よう。$|^位相差が 180° に近い方で、振幅の倍率が 1 未満か確かめよう。$|^位置は合った。速度がゼロか確かめよう。$|^低電圧で回転しているかどうかはどの値でわかる？$|^何度も振動してから自然に止まる状態$|^何度も測ると統計的なばらつきが読み取れる$|^作者が用意した最初の状態に戻します$|^使うときは名前、元のリンク、ライセンスのリンクを残し、内容を変えたかどうかも書いてください。$|^保存する$|^信号の分離を確かめるために、青の背景も残そう。$|^修理前後の温度を比べ、帯ごとの熱流から結露の危険を判断する$|^停止距離から白線までの距離を引こう。差の符号から、測定した目盛の間に境目があるといえるかな。$|^傾いたカーブでは、垂直抗力の水平成分が向心力になります。速さと傾きの角度を変えて、すべるかどうかを判断します。$|^像が倒立しているか確かめてから、符号を保って 2 つの倍率を掛けよう。$|^元の波の山と紫の複製波の谷が重なるか確かめ、加算を有効にしよう。$|^元素と電子総数を選び、指定の正味電荷を再現する。安定性は問わず、電荷だけを数える。$|^先に文字式で未知量を求め、数値を代入して単位が正しく約分できるか確かめよう。$|^先発の球が @0 s 早く着きました。滞空時間の長い方を先に出したか確認し、待ち時間を比べます。$|^光子エネルギーが低いほど波長は長くなるよ。波長が範囲に入るか調べよう。$|^光源の明るさと距離は分けて考える$|^光点が重なるとき、二束は同時にスクリーンに着きますか？$|^光点の重なりを確認$|^入力が違うのに出力電圧の値だけを比べて、負荷の影響を調べようとした。どんな比べ方に変えるといい？$|^入射角は変えずに厚さの違う板を選ぼう。板の厚さと横ずれは同じ割合で変わるだろうか？$|^入射角を保って水を抜こう。光源を動かしたら両方とも測り直す。$|^入熱は仕事と排熱に分かれる。内部エネルギーが戻っても他の状態まで戻るとは限らない。$|^全運動量は入射した球の進行方向を向きます。十字が 2 球より前方にないか確認してください。$|^全電流は同じでも並列部分の電圧が違います。直列の A にかかる電圧が元と同じか確かめます。$|^公開モードです。検索エンジンがすべての内容をインデックスできます。$|^内部エネルギーは状態量$|^再生して、エネルギーの合計が保存されるか見てください。摩擦や非弾性衝突があると合計は減ります。$|^再生中にパラメータを変えると、いまの状態から続きます。「リセット」で最初に戻ります。$|^出典を書き、このページか元のサイトへのリンクを付け、改変したかどうかを書いてください。$|^分布とグラフから量子的な現象を読み解く$|^判断の結果$|^別の振動へ$|^前の測定と同じ圧力で、水だけを 0\.1 L 減らそう。初期の合力は逆向きになるかな。$|^割合は合いましたが総出力が不足です。羽根を伸ばしたら、中心の位置も確かめます。$|^力の判断$|^力の差が大きくなるようにもう一度測り、質量を絞ります。$|^動きの判断$|^区間ごとに制動で同じ比率を掛けるモデル。いつ入れるかで中間の条件が変わる。$|^半径は近い。真右から指定の角度まで回ったかを見よう。$|^単位質量当たりの力学的エネルギーから軌道が閉じるかわかる？$|^単元データが見つかりません。js\/curriculum\.js を確認してください。$|^厚さが同じで向きが反対でもずれるなら、屈折角が同じか確認しよう。$|^可視光で原子が電離するかを記録しよう。それより波長の長い電磁波と短い電磁波でも比べてみよう。$|^台との接続を保とう。引き戻すと高さも一緒に戻るだろうか。$|^右のクリップのランプで、その点が常に静止しているか確かめます。振動数を変えても、元の位置でよいでしょうか。$|^右の赤い点は光束の中心。後ろのレンズの高さを調整し、光束を光軸に戻してから 2 本の光線が平行かを確かめよう。$|^右側の x\/h が振れ角の正接です。今回の振れ角は、紫色で示した前回の値の 2 倍になっていますか。$|^各回の電場と磁場から通過する速さを求め、軌道の直径を半径に直そう。見積もった質量はそろうかな？$|^各記録で実際の深さと見かけの深さの比を求めよう。深さが違っても同じ液体だと判断できるかな？$|^各記録の左皿の質量から右皿の質量を求めよう。張力だけを聞いて、どちらが下がるか一つに決められるかな。$|^同じ 6 N で引いても合力が残るのはどちらの記録？ 箱の状態が変わるきっかけは何だった？$|^同じセンサーで中央に戻ったときの電流とファンの動きを 2 回分比べよう。$|^同じセンサーで中央に戻ったときの電流とファンの動きを比べよう。戻り方は別々の一筆にします。$|^同じ力で押しても摩擦力は異なることがあります。押す力の記録に加え、摩擦力の向きを決めるにはどんな情報が要りますか？$|^同じ向きの不対電子が二個なら、三つ目の枠にはどのような状態があり得ますか？$|^同じ時刻の運動エネルギー、位置エネルギー、失われたエネルギーを追いかけて、合計が一定かどうかを比べます。$|^同じ材質の別の厚さも測ろう。厚さ 1 mm あたりのずれが同じか確かめよう。$|^周期が短すぎる。球の質量も振動に加わるだろうか。$|^周期をそれぞれ 2 乗し、その比が長さの比と近いか調べよう。$|^回路の状態を変えてメーターを読む$|^固有振動数は一定。減衰を強めたときに振幅の倍率がどうなるか見よう。$|^圧力と体積の積が絶対温度によってどう変わるか調べよう。どの二つの記録を比べると分かりやすいかな？$|^基本音と別の共鳴モードで、管に沿って波長を比べる$|^境界で元の軌道が @0 N 押せます。一目盛り短くしても接触を保てるか確認します。$|^壁にはたらく静止摩擦力$|^変位の比を 2 乗し、拡散係数 D の比に近いか確かめよう。$|^外力の山から変位の山までの秒数が二回とも同じだった。駆動周波数が違っても位相の遅れは等しいかな？$|^外液を替えて一定角で入射させよう。光線がガラスと液体の境界を通り抜けるか確かめよう。$|^外部磁場を反対側に回すと磁針も同じ角度だけ回る？$|^大きさは合っている。右端で本来の電流が正か負かを考え、Y が逆接続かを見よう。$|^大学の熱力学：状態方程式、エントロピー、不可逆過程$|^失われるエネルギーの量が多いほど効率は低いと言える？$|^学習の状況$|^定規の目盛が均一か確かめるには、実際のどの位置でもう一度測りますか。$|^定規は距離を測るだけで光を平行にはしない。金色の破線が緑の線と重なるか見よう。$|^実験台に戻ってその条件だけを変えよう。二つの測定値を比べると、問題の条件に合うかな？$|^家電を同時に使うとき、模型の回路の過負荷をどう判断する？$|^対応する波長のほかに発光の有無を決めるのは何？$|^封の耐えられる力には限りがある。切れた封を貼り直すと、引く力がゼロで箱が静止した状態からやり直せる。$|^小さい傘の抵抗係数が比較の基準。この傘で降ろすと、交換の前後で荷物の速さが変わるか調べられる。$|^展示品がなくても看板自体に重さがある。滑り落ちたら立て直し、何も掛けていない状態から押す力を調べ直せる。$|^巻数を増やすと、1 巻きあたりの磁束の変化による効果が大きくなります。磁石が静止した後も磁束は変わり続けますか？$|^巻数を増やせば銅損も必ず増えるという意見がある。電流の代わりに起磁力を一定に保ってもそうかな？$|^干渉の状態$|^平均、ばらつき、残差で読み解く$|^平均は合っています。赤と青の光出力から光子数が同じかどうかをどう判断しますか？$|^平行板から出た光が入射光と同じ向きに進んでいる。二つの境界で屈折しなかったと言えるだろうか？$|^床板は替えない。共振時の値を比べ、高い振動数での値も変わったか確かめよう。$|^底辺の中央で下弦材を切り替えよう。スパンを固定し、頂点を上げると圧縮力と水平力はどうなる？$|^強度の比を求め、振幅の比の 2 乗と近いか確かめよう。$|^往復の光路長をそれぞれの波長で割り、半周期のずれがあるか比べてください。$|^往復の電圧の大きさが同じなら、負荷を通る電流の向きも同じと言えるだろうか。$|^後半の0\.5秒間にかかる力を決める。投げ返す前に球が静止したかどうかで、この区間に必要な力積が変わる。$|^必要な摩擦力は荷物の重力の何割かな。一緒に動けるかを確かめてから、加速度の条件を見直そう。$|^振り子が同じ状態に戻ったと、位置と向きからどう分かる？$|^接点が重なり、状態を保つ区間がありません。離してみましょう。$|^接続された熱板はコイルを通して気体に熱を渡す。ピストンが固定されていると、温度の上昇でグラフの点はどこへ動く？$|^推力の設定を保ち、全質量だけを変えよう。合力を前の測定と比べよう。$|^摩擦係数は 0 より大きく、まだ熱は発生していません。まずスケートボードに乗った人が動くか観察します。$|^摩擦係数を 0 にします。物体は力がなくても等速のままで、もともとの運動の状態を続けます。$|^摩擦力が大きくても合力がゼロのことはあるよ。加速度はゼロから離れたかな。$|^撮り逃した油滴の帯電状態を補い、極板間隔を変えて予測撮影しよう$|^操作のヒント：$|^支点の位置を中央からの符号付きの距離に直そう。二つの位置が対称かどうか、符号と大きさでどう判断できるかな。$|^支点の力には腕の長さがない。左右のモーメントが打ち消し合えばつり合う。$|^斜めに引くときの 1 m 当たりの仕事と垂直な分力から、真っすぐ引いたときと力の大きさを比べるには？$|^断面模型で空洞の中が見える。遮蔽範囲はプローブ全体が覆いの内側にあるかで確かめる。$|^方向の変化 Δθ は幾何で決まる。入射角が今の臨界角より大きいか確認しよう。$|^既知の 2 点と室温の差が指定の比か確認してください。$|^時間も確認し、加熱しすぎたら交換しよう。$|^最下点で右向きの短い力を 2 回続けて加え、速さが 2 m\/s に戻るか調べよう。$|^最下点を 2 回通る間の時間は？ 1 往復を終えたかどうかは何から判断する？$|^最初の測定結果の読み方$|^最後の線が水平になるのはどの順番？そのとき水浴と試料の正味の熱交換はある？$|^机の上の物体に働く 2 力は逆向き。張力から摩擦力を引いてゼロになるか調べよう。$|^板の下端に重りを付けた後、元の打点が適切かどう調べますか。$|^枝の電流を全電流で割り、もう一つの枝にも同じだけ流れるか見よう。$|^横ずれを板の厚さで割り、各記録で商がそろうか確かめよう。光線間の水平距離を横ずれとすると、大きめに出るかな、小さめかな？$|^横に並んだ。矢印も同じ長さだろうか。$|^次のヒント$|^次のヒント（$|^次の波長のヒント$|^正解です。次はヒントなしで試してみてください。$|^比は合った。別の半波の組で求める大きさにできないか確かめよう。$|^比熱の判断を支える測定値はどれ？温度上昇が同じだけではなぜ判断できない？$|^気体の状態$|^水が受け取りすぎです。今つながっている板を一枚外すと、熱はどれだけ減りますか？$|^水の温度上昇から吸収した熱量を見積もり、金属の温度低下で割ろう。水量が違っても商は近くなるかな？$|^水平線を目安に、左の油と水の境目と右の水面を比べます。両側の水が同じ高さにあるかを見分けられます。$|^水槽を使ってファンのスイッチを調整し、室温での二つの状態を調べる$|^水素ランプには波長の分かっている基準線が四本ある。装置がスペクトル全体をずらしていないか調べられる。$|^水面で二つの圧力計が何を示すかに注目。$|^氷の上で縁の印を追うと、滑らずに転がっているかをどう判断できますか。$|^法線から入射角を測る。曲がりが正しいとき界面の上に光が漏れるか見よう。$|^波長は約550 nm、光子1個のエネルギーは約2\.26 eVです。非電離放射線と表示されます。$|^流速が最も小さいときのレイノルズ数と流れの状態は？$|^淡水の圧力が強い。ゼロ点のずれを含めていないか確認しよう。$|^減った位置エネルギーは並進と回転に分かれるよ。100% から回転の割合を引いて、両方の斜面で確かめよう。$|^減衰が小さい（減衰振動の）とき、振動子の振幅と周期は時間とともにどう変わりますか？$|^温度は状態を表し、熱量は温度差によって移るエネルギー$|^温度は系の状態を表す量で、熱量はエネルギーが系の境界をこえて移る形の 1 つです。$|^測定前に止まっていなかったか確かめてください。$|^測定時刻の間隔は等しいかな。二つの時間帯で冷める速さを比べるとき、温度が何度下がったかだけで足りる？$|^滑り出す直前に合力の有無をどの値から判断する？$|^演示モード$|^潜熱は状態を変えるのに使われる$|^灰色の白抜きの円は装着前の測定値です。共振点の変化に加え、高周波側もどう変わったか見よう。$|^照明がつり合いの位置を通る瞬間を撮った。揺れが収まったか判断するには前後のどんな記録が要る？$|^片方から空気が漏れたとき、余力から両者の連通をどう確かめますか。$|^物体はいまの状態を保とうとする$|^状態$|^白線を越えた方は必要なエネルギーが多い。電荷をもう一方に移し、二つのピークが上限以内になるか比べよう。$|^目標に達すると自動でクリアになります。$|^直列の計器が電流を止めていないか調べよう。$|^直前の次数が奇数なら偶数、偶数なら奇数で、1 より大きい次数を選ぼう。ゼロでない振幅が出るかな？$|^矢印の位置は合っている。小穴を通る直線を描き、先端で止めたかを確かめよう。$|^短絡後の電流は内部抵抗で決まる。その位置で短絡するのは早すぎなかったかな？$|^磁極とダイオードの向きを保ち、磁石を近づける動きから遠ざける動きに変えると、誘導電圧の符号と受ける力はそれぞれどうなる？$|^空気中の光を水中へ延ばすと、交点は硬貨より浅いかな。$|^窓の位置を固定して水を抜く。台や光源を動かしたら、水があるときとないときをもう一度比べよう。$|^箔が開くとき全電荷も変わるか観察しよう。$|^管の末端$|^管電圧を2倍か半分にして、短波長端の読みがちょうど半分か2倍になるか確かめよう。$|^粒子が後ろに散乱したかを判断するには、核に最も近づいたときの速度と、十分に遠ざかった後の向きのどちらを見る？ なぜ？$|^系の状態と範囲を決める$|^系の範囲を決めてから、状態量を 1 つだけ変え、熱量と温度を追いかけます。$|^線路には伸縮継手を設ける。すき間がなくなるとレールは圧縮され、座屈するかは横方向の拘束で決まる$|^練習モード · そろう目盛りに印をつけません$|^練習モード · 読み取りの確認$|^背景を引いて半価層の関係を調べ、背景を戻そう。基準をまたいだか判断するには、どちらの値を使う？$|^自動車のサスペンション（ショックアブソーバー）の設計で、いちばん望ましい減衰の状態はどれですか？$|^色札を Y の小さい順に並べ、3成分の合計順と同じになるか確かめよう。$|^荷台側に通じた状態で引いて、高さが戻るか見よう。$|^衝突の前と後で速度と向きを比べます。どこまでを系とするか決めてから、合計が変わるかどうかを見ます。$|^衝突後の運動エネルギーの合計を衝突前の合計で割り、百分率に直そう。全運動量も同じ割合で変わったかな。$|^記録した曲線から 2 例を選び、同じ絵は照明に近いほど必ず明るいか確かめよう。$|^試し吊りでは鉄片が台から離れるかを見られる。持ち上がる設定で消費電力の制限も守れるだろうか？$|^誘導電圧がゼロの 1 秒間は一次電流もゼロですか。左右のグラフのどこから分かりますか。$|^誤差が負なら進入速度が高すぎます。緩いカーブから確認し、赤い制動区間の長さを見直してください。$|^説明モード · そろう目盛りに印をつけています$|^課題の説明、グラフの読み方のヒント、一歩ずつのガイド付き$|^負の棒は合った。正の棒を近づけ、中央で閉じるか見よう。$|^質量が大きく違う湯を選ぼう。二回とも湯の温度の下がり幅は同じだろうか？$|^起動と停止の接点を分け、水槽から戻したときにファンの状態が保たれるか確かめる$|^距離センサーは一定時間ごとに人や台車の位置を記録します。そのまま位置－時間グラフが得られ、傾きから速度を読み取れます。$|^軌道切り替え$|^速度の矢印と2枚の通過方向を確認しよう。$|^運動の様子$|^運動エネルギーの損失を調べるため衝突前に何を記録する？$|^選択問題 · エネルギーの状態$|^選択問題 · グラフの読み取り$|^選択問題 · スペクトルの読み取り$|^選択問題 · 保存則の判断$|^選択問題 · 実験の読み取り$|^選択問題 · 比べて判断$|^選択問題 · 端での状態$|^選択問題 · 考え方の判断$|^選択問題 · 記号の読み取り$|^選択問題 · 誤差の読み取り$|^選択肢を2つ除外しました。ヒントを使って残りの選択肢を説明してみてください。$|^重心の位置の差を求めよう。距離の比が 1 をまたいで変わったかも確かめよう。$|^金箔が同じ角度まで開いた 2 回の実験で、全電荷が同じかどうかを接地の記録からどう判断できるだろう。$|^金色の球は基本周波数で電流振幅が最大になる位置を示し、給電点とそろっているかを確かめられる。$|^金色の目盛りの歯の間隔は電圧の逆数の一定の増分を表す。写真の間に抜けた一段がないか調べられる。$|^金色の破線は逆向き、緑は順方向の光です。両端で相手に光が届いたか確かめ、前回の入射角と比べてください。$|^針がゼロを指せば、左右の中点はどちらも 0 V なのかな？ 電位の棒の高さから説明しよう。$|^長さを変えてもう一度測り、g の推定値が安定するか確かめよう。$|^間隔が合えば、各線の位置も合っていますか？$|^間隔を変え、中の電荷の符号と大きさを特定する。$|^隣のすき間以外でも明るくなる。歯数と回転数の積を比べ、次のすき間を通り過ぎていないか確かめよう。$|^隣り合うゼロ交差の向きは同じとは限らない。ゼロを通るとき、カーソルの矢印は両方とも波形に沿って上を向いている？$|^電圧の磁場依存性から符号付き感度を特定する。$|^電場を作る正電荷で、反対側に移したときも同じ遮蔽効果が得られるかを調べる。$|^電子が反対側に届いたかどうかだけがわかる。二つのゼロだけでは、電子が金属を離れたかどうかは決められない。$|^電池から電荷を補ったり戻したりできるかはこのスイッチで決まる。間隔を比べる前に接点の状態に注目。$|^電池を外した後の電気量を確かめてから、静電容量を比べて。$|^電源電圧を変え、モーターが停止している場合と回転している場合の回転数を比べる$|^電球の電力の比を計算し、抵抗一定での電圧比の 2 乗と合うか調べよう。$|^音が出ません。図の下で通過時刻を確認してください。$|^頂点の速さと限界値を比べると糸が張るか判断できる？$|^２回の往復時間が等しければ、その間ずっと板は動かなかったといえるかな。いつ測り足すと確かめやすいだろう。$|^２種類以上のトルクで慣性モーメントを特定しよう。$/;
    // 只拿畫面上能操作的數值刻度出題。具名刻度（例如元素名）不能讓學生「調到 3」。
    const rels = S ? S.relations.filter(r => {
      const x = S.sliders[r.s], y = S.readouts[r.r];
      return x && y && !x.off && !x.named && !qualitative.test(y.label) && r.xs.length === r.ys.length &&
        r.xs.length >= 2 && r.xs.every(Number.isFinite) && r.ys.every(Number.isFinite);
    }) : [];
    const X = r => S.sliders[r.s], Y = r => S.readouts[r.r];
    const mono = rels.filter(r => (r.direction === "up" || r.direction === "down") && r.relative > 0.08)
      .sort((a, b) => b.relative - a.relative);
    const primary = S && S.relations[S.primary];
    // 曲線看似冪次不代表真的成比例，例如折射角與折射率並不成反比。
    // 再用每一筆原始數值檢查 y = Cxⁿ，不能只看對數回歸的斜率。
    function verifiedPower(r) {
      const n = niceExponent(r.exponent);
      if (n == null || r.xs.some(x => x < 0 || (!x && n < 0)) || new Set(r.xs).size < 3) return null;
      const i = r.xs.findIndex(x => x > 0);
      const c = r.ys[i] / Math.pow(r.xs[i], n);
      if (!(c > 0 && Number.isFinite(c))) return null;
      return r.xs.every((x, j) => Math.abs(c * Math.pow(x, n) - r.ys[j]) <= Math.abs(r.ys[j]) * 1e-5) ? n : null;
    }

    /* ① 情境預測：以探測引擎量到的主關係出題，先承諾、做完再揭曉 */
    // 只用「會變」的關係出預測題：暫停在 t=0 量到的「不變」常常只是還沒開始動（例如 v 還等於 v₀），
    // 拿來問「會怎麼變」會教錯觀念。
    const pr = mono.includes(primary) ? primary : mono[0];
    const ask = S && S.ask;
    const flat = !pr && !ask && rels.includes(primary) && primary.direction === "flat" ? primary : null;
    let prediction = null;
    if (!ask && (pr || flat)) {
      const rel = pr || flat, x = X(rel), y = Y(rel);
      const correct = rel.direction === "up" ? 0 : rel.direction === "down" ? 1 : 2;
      prediction = { rel, correct };
      items.push({
        kind: "predict", noPenalty: true,
        title: exp.title,
        prompt: "まず予想：「" + x.label + "」を " + settingText(rel.xs[0], x) + " から " + settingText(rel.xs[rel.xs.length - 1], x) + " にすると、「" + y.label + "」はどう変わりますか？",
        note: "外れても減点はありません。次に実験台で確かめます。",
        options: ["大きくなる", "小さくなる", "ほとんど変わらない"], fixedOrder: true, correct, prediction
      });
    }

    /* 量不到「一個量帶著一個量變」的實驗，問題是自己寫的（發射、記錄好幾筆、換磁極這一類） */
    if (ask) {
      prediction = { ask, correct: ask.ok };
      items.push({
        kind: "predict", noPenalty: true, title: exp.title,      // 不放 concept 的第一句：這幾個實驗那一句常常就是答案
        prompt: "まず予想：" + ask.q, note: "外れても減点はありません。次に実験台で確かめます。",
        options: ask.a, fixedOrder: true, correct: ask.ok, prediction
      });
    }

    /* ② 調整實驗題：把讀數調到目標值 */
    const target = ask && ask.run ? null : pr || rels.find(r => r.direction === "peak" && r.relative > 0.08);
    if (target) {
      const x = X(target), y = Y(target);
      // 「調到最大」題：若預設就已經在最大值（例如磁力的夾角預設 90°），改出指定值題，免得一進來就過關
      const startY = S.current ? S.current[target.r] : null;
      const range = target.max - target.min;
      const peakTol = range * 0.01;
      if (target.direction === "peak" && target.max > 0 && startY < target.max - peakTol) {
        items.push({ kind: "lab", mode: "peak", rel: target, title: "「" + y.label + "」を最大にする",
          goal: "「" + x.label + "」を調整して、「" + y.label + "」が最大になる設定を見つけます（最大およそ " + withUnit(target.max, y.unit) + "）。",
          test: v => Number.isFinite(v) && v >= target.max - peakTol, targetValue: target.max,
          targetX: target.xs[target.ys.indexOf(target.max)], tol: peakTol, prediction });
      } else {
        /*
         * 目標一定要「只動這一根就調得到」。
         *
         * 第一版取行程 30% / 70% 的內插值再四捨五入成好看的數字，自動逐關驗證後發現
         * 185 個調整題有 52 個調不到：步進器、整數滑桿（諧波 n、匝數）一格一格跳，
         * 內插出來的值剛好落在兩格之間。改成直接用探測時滑桿真的停過的取樣點——
         * 那個讀數是模型在可達的設定下實際算出來的，一定調得到。
         * 取樣點選離預設值最遠的內側點（不選端點，避免「拉到底」就過關）。
         */
        // 大跨度反比曲線不可用全量程下限當容差，否則 17 kPa 的題目會放行 49 kPa。
        const candidates = target.ys.map((v, k) => {
          const g = Number(v.toPrecision(3));
          const tol = Number(((g === 0 ? range * 0.001 : Math.min(Math.abs(g), range) * 0.025)).toPrecision(2));
          return { k, g, tol, edge: k === 0 || k === target.ys.length - 1,
            // 優先避開一整段都讀到同一數值的區間，例如還沒有光電子時的零動能。
            plateau: v === target.ys[k - 1] || v === target.ys[k + 1],
            gap: Number.isFinite(startY) ? Math.abs(g - startY) : Math.abs(x.initial - target.xs[k]) };
        }).filter(o => (S.id !== "photoelectric" || o.g > 0) &&
          target.xs[o.k] !== x.initial && Math.abs(target.ys[o.k] - o.g) <= o.tol &&
          (!Number.isFinite(startY) || o.gap > o.tol * 1.5));
        candidates.sort((a, b) => a.edge - b.edge || a.plateau - b.plateau || b.gap - a.gap);
        const chosen = candidates[0];
        if (chosen) {
          const { g: goal, tol } = chosen;
          items.push({ kind: "lab", mode: "target", rel: target, title: "「" + y.label + "」の目標：" + withUnit(goal, y.unit),
            goal: "他の条件は変えずに「" + x.label + "」を調整して、「" + y.label + "」を <b>" + withUnit(goal, y.unit) + "</b> にします（誤差 ±" + withUnit(tol, y.unit) + " 以内）。",
            test: v => Number.isFinite(v) && Math.abs(v - goal) <= tol + Number.EPSILON * Math.abs(goal),
            targetValue: goal, targetX: target.xs[chosen.k], tol, prediction });
        }
      }
    }
    if (S && !items.some(q => q.kind === "lab")) {
      const active = S.sliders.filter(s => !s.off);
      const need = Math.min(2, active.length);
      items.push({ kind: "lab", mode: "explore", title: "実験台を自由に動かす", prediction,
        ask: ask && ask.run ? ask : null, flat, need,
        goal: ask && ask.run ? ask.run : flat ? "次の設定を変えてください。「" + X(flat).label + "」。変える前と後で比べる値は「" + Y(flat).label + "」。"
          : need ? "パラメータを " + need + " 個のパラメーターを動かして、画面の変化を観察してください。" : "実験台をよく見て、何が起きているかつかんでから進みます。" });
    }

    const quiz = [];

    /* ③ 數據判讀：表格數字由模型算出 */
    const dataRel = mono.find(r => verifiedPower(r) != null && r.xs.every(v => v > 0)) || pr;
    if (dataRel && dataRel.xs.length >= 5) {
      const x = X(dataRel), y = Y(dataRel);
      const n = verifiedPower(dataRel);
      if (n != null && dataRel.xs.every(v => v > 0)) {
        const options = shuffle([n, ...shuffle(NICE.map(a => a[0]).filter(k => k !== n && k !== 3)).slice(0, 3)]);
        quiz.push({ kind: "data", title: "データから関係を見つける",
          prompt: "実験台で次のデータを記録しました（ほかの条件は固定）。「" + y.label + "」と「" + x.label + "」の関係に最も近いのはどれですか？",
          table: { head: [x.label + (x.unit ? "（" + x.unit + "）" : ""), y.label + (y.unit ? "（" + y.unit + "）" : "")], rows: dataRel.xs.map((v, i) => [fmt(v), fmt(dataRel.ys[i])]) },
          options: options.map(k => relWord(k, y.label, x.label)), correct: options.indexOf(n),
          explain: "「" + x.label + "」を何倍かにしたとき、「" + y.label + "」が何倍になるかを見ます：" + relWord(n, y.label, x.label) + "。" });
      } else {
        // 刻度仍取自模型。讓空格能出現在第 2～4 列，干擾值只落在左右界之外。
        // 兩個干擾值可以在同一側，不能只憑選項裡的中間值作答。
        const ys = dataRel.ys.slice(0, 5);
        const rounded = ys.map(v => Number(v.toPrecision(3)));
        const holes = [1, 2, 3].filter(k => (rounded[k]-rounded[k-1]) * (rounded[k]-rounded[k+1]) < 0);
        if (holes.length) {
          const k = pick(holes);
          const ask = dataRel.xs[k], ans = ys[k];
          const lower = Math.min(rounded[k-1], rounded[k+1]), upper = Math.max(rounded[k-1], rounded[k+1]);
          const discrete = ys.every(Number.isInteger);
          const wrong = new Set();
          for (let i = 1; i < ys.length; i++) {
            if (i === k || i === k + 1) continue;
            for (const w of [1/3, 2/3]) {
              const v = ys[i-1] * (1-w) + ys[i] * w;
              const value = Number((discrete ? Math.round(v) : v).toPrecision(3));
              if ((value < lower || value > upper) && !rounded.includes(value)) wrong.add(value);
            }
          }
          // 極少數離散刻度沒有中間值，就取表中其他已知的量測。
          for (const v of shuffle(rounded)) if (wrong.size < 2 && (v < lower || v > upper)) wrong.add(v);
          if (wrong.size < 2) for (const v of [lower, upper]) wrong.add(v);
          const order = shuffle([ans, ...shuffle([...wrong]).slice(0, 2)]);
          quiz.push({ kind: "data", title: "データから見積もる",
            prompt: "下の表は実験台で記録したデータです。「" + x.label + "」= " + withUnit(ask, x.unit) + " のとき、「" + y.label + "」はいくつくらいになりそうですか？",
            table: { head: [x.label + (x.unit ? "（" + x.unit + "）" : ""), y.label + (y.unit ? "（" + y.unit + "）" : "")],
              rows: [0, 1, 2, 3, 4].map(i => i === k ? [fmt(ask), "？"] : [fmt(dataRel.xs[i]), fmt(dataRel.ys[i])]), ask: k },
            options: order.map(v => withUnit(v, y.unit)), correct: order.indexOf(ans),
            explain: "データは単調なので、答えは前後の 2 つの値 " + withUnit(ys[k - 1], y.unit) + " と " + withUnit(ys[k + 1], y.unit) + " のあいだにあります。" });
        }
      }
    }

    /* ④ 比例推理（有乾淨冪次時） */
    const propRel = mono.find(r => verifiedPower(r) != null && r !== dataRel) || (dataRel && verifiedPower(dataRel) != null ? dataRel : null);
    if (propRel) {
      const reasoning = factorQuestion(propRel, verifiedPower(propRel), X(propRel), Y(propRel));
      if (reasoning) quiz.push(reasoning);
    }

    /* ⑤ 控制變因：找出「不影響」的那個參數 */
    const inv = S ? S.invariants.map(i => S.relations[i]).find(r => rels.indexOf(r) >= 0) || null : null;
    if (inv && inv.r >= 0 && inv.s >= 0) {
      const y = Y(inv), comparison = { r: inv.r };
      // 干擾項必須確實改變同一個讀數，不能把第二個不變量也列為選項。
      // 局部才有意義的讀數（例如超過音速時的接近頻率）不能拿整個量程比較。
      const changing = mono.filter(r => r.r === inv.r && r.s !== inv.s &&
        r.xs[0] === X(r).min && r.xs[r.xs.length - 1] === X(r).max).map(r => r.s);
      if (changing.length >= 2) {
        const opts = shuffle([inv.s, ...shuffle(changing).slice(0, 3)]);
        quiz.push({ kind: "scenario", title: "条件をそろえる",
          prompt: "毎回、初期設定からパラメータを一つだけ変えます。どれを変えると「" + y.label + "」の値がほとんど変わりませんか？",
          options: opts.map(i => S.sliders[i].label), correct: opts.indexOf(inv.s), canPeek: true, comparison,
          explain: "実験台で測った結果：「" + S.sliders[inv.s].label + "」を最小から最大まで動かしても、「" + y.label + "」はずっと " + withUnit(inv.first, y.unit) + " くらいのままでした。" });
      } else {
        // 同一項讀數、不同條件下實際量到的值。沒有兩個干擾軸時也能
        // 真正重測與判讀，不會每題都把「幾乎不變」固定排在第三個位置。
        const x = X(inv);
        const positions = inv.xs.map((v, i) => ({ v, i })).filter(p => p.v !== x.initial);
        const change = pick(positions);
        const reading = withUnit(inv.ys[change.i], y.unit);
        const other = new Set();
        S.relations.filter(r => r.s !== inv.s && r.r === inv.r).forEach(r => {
          for (const v of r.ys) if (Number.isFinite(v) && Math.abs(v - inv.ys[change.i]) > .03 * Math.max(Math.abs(v), Math.abs(inv.ys[change.i]))) {
            other.add(withUnit(v, y.unit));
          }
        });
        const values = shuffle([...other]).slice(0, 2);
        const options = shuffle(values.length ? [reading, ...values] : ["大きくなる", "小さくなる", "ほとんど変わらない"]);
        const start = withUnit(S.current[inv.r], y.unit);
        const setting = "「" + x.label + "」→ " + settingText(change.v, x);
        quiz.push({ kind: "scenario", title: "条件をそろえる",
          prompt: "初期条件から、次の項目だけを変えます。" + setting + "。「" + y.label + "」" + (values.length ? "はどの値に最も近い？" : "はどうなる？"),
          options, fixedOrder: true, correct: options.indexOf(values.length ? reading : "ほとんど変わらない"), canPeek: true, comparison,
          explain: setting + "、「" + y.label + "」" + start + " → " + reading + "。他の条件を固定すると、この値はほぼ変わりません。" });
      }
    }

    /* ⑥ 情境應用：把量到的關係放進一個需要做決定的情境 */
    // 用中點和兩旁確實量過、顯示得出差異的刻度。另一根滑桿在預設狀態
    // 不影響讀數，未必在這個新起點也不影響，不能直接把它當成錯誤選項。
    const scRel = mono.find(r => r.xs.length >= 3 && r.ys.every((v, i) => !i ||
      (r.xs[i] > r.xs[i - 1] && fmt(v) !== fmt(r.ys[i - 1]) &&
       (r.direction === "up" ? v > r.ys[i - 1] : v < r.ys[i - 1]))));
    if (scRel) {
      const x = X(scRel), y = Y(scRel);
      const mid = Math.floor(scRel.xs.length / 2), at = scRel.xs[mid];
      const near = [mid - 1, mid + 1];
      const task = items.find(q => q.kind === "lab");
      // 若兩題量同一個量，別把剛通關的刻度再當一次答案。
      const fresh = near.filter(k => task?.rel !== scRel || scRel.xs[k] !== task.targetX);
      const to = pick(fresh.length ? fresh : near);
      const wantUp = scRel.ys[to] > scRel.ys[mid];
      const move = i => "「" + x.label + "」→ " + settingText(scRel.xs[i], x);
      const far = scRel.xs.map((v,i) => i).filter(i => Math.abs(i-mid) > 1 &&
        !near.some(k => String(scRel.xs[i]).startsWith(String(scRel.xs[k]))));
      const third = far.length ? pick(far) : mid;
      const choices = shuffle([...near, third]);
      const desired = withUnit(scRel.ys[to], y.unit);
      quiz.push({ kind: "scenario", title: "場面の問題",
        prompt: "初めは「" + x.label + "」= " + settingText(at, x) + "。「" + y.label + "」" +
          (wantUp ? "を今より大きくし" : "を今より小さくし") + "、目標の " + desired + " に最も近づけるには、どの設定を選ぶ？",
        note: S.start ? "ほかの条件は実験台の初期設定のままです。時間を進めずに比べてください。" : "ほかの条件は実験台の初期設定のままです。",
        options: choices.map(move), correct: choices.indexOf(to), canPeek: true, comparison: { r: scRel.r, s: scRel.s, x: at },
        explain: move(to) + "、「" + y.label + "」はおよそ " + withUnit(scRel.ys[mid], y.unit) + " → " + desired +
          "。他の 2 つの設定での値は順に " + choices.filter(i => i !== to).map(i => withUnit(scRel.ys[i], y.unit)).join("、") + "。" });
    }

    /* ⑦ 主站題庫：逐題撰寫的題目（情境、實驗設計、誤差判讀）與每次數值不同的計算題 */
    (BANK[exp.id] || []).slice(0, 2).forEach(q => {
      const order = shuffle(q.options.map((_, i) => i));
      const isCalc = /計算|^12 Nの力が押すのは台のほう。上下がずれないなら、共通の加速度を求めるのにどの部分の質量が要るだろう。$|^2 つの振動数についてそれぞれ波長の 1\/4 を求め、第 1 ピークでの管長よりどれだけ長いか比べます。$|^2 回目はすでに受け取った球も含めてください。$|^3 箱を積み分けて連結後の速度を予測し、荷物を載せ替えて運動エネルギーの損失を求める$|^C から各点への横と縦の距離を二乗して足そう。C 自身は除く。$|^このおもりの重さは2 N。力のモーメントを求めるときの腕の長さは、フックから支点までの水平距離だ。$|^それぞれ電球にかかる電圧と電流を掛け、電力の比を求めよう。$|^フックが荷物と傘のひもをつなぐ。荷物が開傘位置を通った時刻を境に、前後の降下時間を分けて考えられる。$|^マイナス側につなぐのは比較の基準になる圧力です。差圧を求めるときにこちらの値を引くので、マイナスの印が付いています。$|^リップルが平均電圧に占める割合をそれぞれ求め、整数の % に丸めて比べよう。$|^三角の支点から各おもりまでの腕の長さを数えよう。反時計回りを正とする。$|^下の枠は荷箱と一緒に動く。上向きに支える力を数えるときは、ロープの端が下の枠に結んであるかも見る。$|^両方が動く。距離が14 m縮む時間を求めよう。$|^低周波は最も近い目盛りに合った。高周波を求めるときは丸める前の低周波を使い、入力の2乗からその2乗を引こう。$|^受信が遅すぎる。反射した瞬間の距離で帰りの時間を求めよう。$|^右の学校が足りない。2校は別々に達成する必要がある。$|^右へ一目盛、上へ一目盛でそれぞれ電位がいくら変わるか調べよう。$|^合成抵抗を求めるとき、電流が通る部品はどれ？$|^山の下から台までまっすぐ延びる全長5 mのレール。抵抗に逆らう仕事には、レールの長さと台の高さのどちらを使うだろうか。$|^押す力が小さいと摩擦力は上向きで、さらに強く押すと逆向きになります。両方の限界でそのときの垂直抗力を使います。$|^指標は2個のおもりの重心が回転軸からどれだけずれているかを示します。円盤の質量は無視しています。$|^放熱なら Q は負。符号に注意して、両方の測定値から Q − ΔU を求めよう。$|^旗が示すのは最下点から測ったおもりの鉛直方向の高さ。位置エネルギーの差には高低差と弧の長さのどちらを使うだろう。$|^最も長い記録は、共鳴の山に抜けがないか調べる手がかりです。間隔を求めるときは途中の空欄も数えましょう。$|^最初に40 cm³押し込む。戻すときに油を失わず、補給後に残りの高さに必要な体積を求めよう。$|^最大静止摩擦を超えたら動摩擦で合力を求めよう。$|^甲の荷物は負の運動量を持ち去る。宇宙船と残りの荷物の運動量を求めるときは、負の値を引くことになる。$|^絶対温度 T とピーク波長 λ のどの組み合わせがほぼ一定？$|^膜が同じなら光路差は変わらないが、波長から求める位相差は変わる。$|^表示は有効数字4桁まで。組み合わせの判定には丸める前の値を使う。$|^課題が変わりました。以下は旧版の条件です。進捗は別々に記録します。$|^電気料金は kWh で数えた電力量で決まる$/.test(q.type || "");
      quiz.push({ kind: isCalc ? "calc" : "scenario", title: (q.type || "").split("·").pop().trim() || "場面の問題",
        prompt: q.prompt, formula: q.formula || "",
        options: order.map(i => q.options[i]), correct: order.indexOf(q.correct), hint: q.hint, explain: q.answer });
    });
    if (buildNumeric) {
      const nq = buildNumeric(exp.id, Math.floor(Math.random() * 1e9));
      if (nq) quiz.push({ kind: "calc", numeric: true, title: "計算問題 · 毎回数値が変わる", prompt: nq.prompt, unit: nq.unit,
        answer: nq.answer, tolerance: nq.tolerance || 0.03, hint: nq.hint, explain: (nq.steps || []).join(" → ") });
    }

    /* 補位：數據不夠出題的實驗，用重點句與公式出觀念題。
       誘答一律取「其他單元」的敘述——同單元的重點常常也適用於本關（例如打點計時器的
       「點距等差增加代表等加速」放在等加速度題裡其實也對），會變成兩個正解。 */
    const far = FLAT.filter(o => o.mod.id !== mod.id);
    const usable = exp.points.filter(p => p && p.length >= 4);
    let added = 0;
    while (quiz.length < 3 && added < 2 && usable.length) {
      const right = usable.splice(Math.floor(Math.random() * usable.length), 1)[0];
      const wrong = shuffle(far).slice(0, 3).map(o => ({ p: pick(o.exp.points), t: o.exp.title }));
      const order = shuffle([{ p: right, ok: true }, ...wrong]);
      if (new Set(order.map(o => o.p)).size < 4) continue;
      quiz.push({ kind: "concept", title: "考え方の問題",
        prompt: "「" + exp.title + "」の実験の結論はどれですか？",
        options: order.map(o => o.p), correct: order.findIndex(o => o.ok),
        explain: "「" + right + "」がこのステージのポイントです。ほかの文はそれぞれ次の実験のものです：" + wrong.map(w => "「" + w.t + "」").join("、") + "。" });
      added++;
    }
    const formula = plainTex(exp.formula);
    if (quiz.length < 3 && formula && formula.length < 70) {
      const wrong = shuffle(far.filter(o => o.exp.formula)).map(o => ({ p: plainTex(o.exp.formula), t: o.exp.title }))
        .filter(o => o.p && o.p.length < 70 && o.p !== formula).slice(0, 3);
      if (wrong.length === 3) {
        const order = shuffle([{ p: formula, ok: true }, ...wrong]);
        quiz.push({ kind: "concept", title: "公式を見分ける",
          prompt: "「" + exp.title + "」で使う関係式はどれですか？",
          options: order.map(o => o.p), correct: order.findIndex(o => o.ok),
          explain: "ほかの 3 つは、それぞれ次の実験のものです：" + wrong.map(w => "「" + w.t + "」").join("、") + "。" });
      }
    }

    // 最多 6 題：先保證每種題型至少一題（計算題常排在最後，不能被截掉），再補滿
    const chosen = [];
    ["data", "reason", "scenario", "calc", "concept"].forEach(k => { const q = (k === "calc" && quiz.find(x => x.numeric)) || quiz.find(x => x.kind === k); if (q) chosen.push(q); });
    quiz.forEach(q => { if (chosen.length < 6 && chosen.indexOf(q) < 0) chosen.push(q); });
    // 題型不要連續重複：把同類題拆開
    const ordered = [];
    const pool = chosen.slice();
    while (pool.length) {
      const last = ordered[ordered.length - 1];
      const idx = pool.findIndex(q => !last || q.kind !== last.kind);
      ordered.push(pool.splice(idx < 0 ? 0 : idx, 1)[0]);
    }
    return items.concat(ordered);
  }

  /* =======================================================================
     關卡執行
     ======================================================================= */
  const L = { f: null, items: [], queue: [], index: 0, total: 0, mistakes: 0, answered: 0, lab: null, ready: false, selected: null, phase: "answer", poll: 0, current: null, predictionPick: null, retried: null, combo: 0, firstSeen: 0, firstRight: 0 };
  const lesson = $("#lesson"), main = $("#lesson-main"), labBox = $("#lesson-lab"), frame = $("#lab-frame");
  const foot = $("#lesson-foot"), feedback = $("#feedback"), btnCheck = $("#btn-check"), btnSkip = $("#btn-skip"), btnAgain = $("#btn-again");
  const comboEl = $("#lesson-combo");
  function setCombo(n) {
    L.combo = n;
    comboEl.hidden = n < 2;
    if (n >= 2) {
      $("#combo-n").textContent = "連続正解 " + n;
      comboEl.classList.remove("bump"); void comboEl.offsetWidth; comboEl.classList.add("bump");
    }
  }

  function labMessage(data) {
    if (!data || !L.f || L.review) return;
    if (data.type === "lab-height") frame.style.height = Math.max(380, Math.min(1400, data.height)) + "px";
    if (data.id !== L.f.exp.id) return;
    if (data.type === "lab-ready") labReady();
    if (data.type === "lab-error") labReady(true);
  }
  window.addEventListener("message", e => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
    labMessage(e.data);
  });

  // A browser may isolate two separate file URLs. Only the downloadable
  // archive carries the local copy of embed.html. A srcdoc view inherits
  // the map's document origin and can use the same measured DuoLab API.
  function setFrame(url) {
    const packed = location.protocol === "file:" && document.getElementById("local-bench");
    if (packed) {
      if (url === "about:blank") {
        delete frame.dataset.lessonQuery;
        delete frame.receiveBench;
        frame.removeAttribute("srcdoc");
        return;
      }
      frame.dataset.lessonQuery = new URL(url, location.href).search;
      frame.receiveBench = (source, data) => {
        if (source === frame.contentDocument) labMessage(data);
      };
      frame.srcdoc = JSON.parse(packed.textContent);
      return;
    }
    // Replacing the document keeps the Back button on the lesson history.
    try { frame.contentWindow.location.replace(url); } catch (e) { frame.src = url; }
  }

  function start(id) {
    const f = byId[id]; if (!f) return;
    if (lesson.hidden) {
      L.returnTo = document.activeElement;
      const row = L.returnTo?.closest?.(".node-wrap, .found-row");
      L.returnId = row?.querySelector(".node, .found-level")?.id;
    }
    sync();
    L.turn = (L.turn || 0) + 1;
    L.review = false; L.practiceOnly = false; L.onLabChange = null; L.evidence = L.labReport = L.attempt = null;
    L.token = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
    clearTimeout(L.timeout);
    Object.assign(L, { f, items: [], queue: [], index: 0, total: 0, mistakes: 0, answered: 0, lab: null, ready: false, selected: null, phase: "answer", current: null, predictionPick: null, retried: null, firstSeen: 0, firstRight: 0, finishInfo: null });
    clearInterval(L.poll);
    closePop();
    document.querySelectorAll(".toast, .confetti").forEach(n => n.remove());
    lesson.classList.remove("finished", "answered-good");
    btnAgain.hidden = btnSkip.hidden = btnCheck.hidden = true;
    btnCheck.disabled = true;
    setCombo(0);
    document.body.classList.add("in-lesson");
    lesson.hidden = false;
    $("#app").inert = $(".top").inert = true;
    $("#lesson-close").focus({ preventScroll: true });
    lesson.style.setProperty("--u", f.mod.color);
    main.innerHTML = '<div class="lab-loading"><div><div class="spinner"></div>「' + f.exp.title + '」の実験台を準備しています…</div></div>';
    labBox.hidden = true;
    $(".lab-dock, .peek-panel", labBox)?.remove();
    $("#lesson-body").classList.remove("with-lab");
    setFoot("idle");
    $("#lesson-step").textContent = "準備中";
    $("#lesson-bar").style.width = "4%";
    $("#lesson-body").scrollTop = 0;
  }

  function openReview(records) {
    start(records[0].id);
    L.review = true;
    L.items = records.map(m => ({ ...reshuffle(m.item), reviewId: m.id, retry: false, canPeek: false }));
    L.queue = L.items.slice();
    L.total = L.queue.length;
    if (location.hash !== "#review") history.pushState(null, "", "#review");
    next();
  }

  function openLesson(id) {
    const f = byId[id]; if (!f) return;
    start(id);
    L.saved = store.raw(runPrefix + id);
    L.previous = store.object(KEY).done?.[id]?.token;
    if (!temporary) readRun(id);
    frame.style.height = "520px";
    // 畫布高度上限：視窗高扣掉關卡頂欄與實驗台的播放列，整個實驗台一眼看得完
    const maxh = Math.max(240, Math.min(620, window.innerHeight - (window.innerWidth < 960 ? 330 : 240)));
    setFrame("embed.html?id=" + encodeURIComponent(id) + "&theme=light&duoGuide=1&maxh=" + maxh);
    L.questions = loadQuestions(f.mod.id);
    loadSummaries();
    clearTimeout(L.timeout);
    L.timeout = setTimeout(() => labReady(true), 12000);
    if (SAFE.hashId(location.hash) !== id) history.pushState(null, "", "#" + encodeURIComponent(id));
  }

  function labReady(failed, practiceOnly = false) {
    if (L.ready || !L.f || L.review) return;
    L.ready = true; clearTimeout(L.timeout);
    let S = null;
    try { L.lab = failed ? null : frame.contentWindow.DuoLab || null; S = L.lab ? L.lab.summary : null; } catch (e) { L.lab = null; }
    const run = runs.get(L.f.exp.id);
    const needsLab = !run || run.queue.some(q => q.kind === "lab");
    if (!S && needsLab && !practiceOnly) {
      main.replaceChildren();
      el("h2", "q-title", main, "実験台を開けません").id = "lesson-title";
      el("p", "q-prompt", main, "接続してから再試行するか、先に基礎問題を解きましょう。準備練習では星やXPは増えません。それまでの進み具合は保持されます。");
      const retry = el("button", "btn primary", main, "実験を再試行");
      retry.onclick = () => openLesson(L.f.exp.id);
      const practice = el("button", "btn", main, "先に基礎問題を解く");
      practice.onclick = () => { L.ready = false; labReady(true, true); };
      $("#lesson-step").textContent = "";
      retry.focus(); return;
    }
    L.practiceOnly = practiceOnly;
    // 拖動途中更新讀數，放手後才用最後的位置判定。
    if (L.lab) { try { L.lab.onChange(() => { if (typeof L.onLabChange === "function") L.onLabChange(); }); } catch (e) {} }
    // 題目檔很小，通常比實驗台早到；網路慢時最多多等 2 秒
    const f = L.f, turn = L.turn;
    Promise.race([L.questions, new Promise(r => setTimeout(r, 2000))]).then(() => {
      if (!L.f || L.turn !== turn) return;                 // 等的時候已經離開這一關
      L.items = buildItems(f, S);
      if (run && !practiceOnly && restore(run)) return;
      L.queue = L.items.slice();
      L.total = L.items.length;
      next();
    });
  }

  function restore(run) {
    // 實驗台用本次模型產生的可驗算目標，其他題保留原題目、數值及選項順序。
    const queue = run.queue.map(item => item.kind === "lab" ? L.items.find(q => q.kind === "lab") : item);
    if (queue.includes(undefined)) return false;
    Object.assign(L, { ...run, queue });
    setCombo(run.combo);
    if (run.phase === "result") {
      main.replaceChildren();
      const card = el("div", "resume-context", main);
      benchPicture(card, L.f.exp, true);
      const text = el("div", "", card);
      el("small", "", text, "前回の解答結果");
      el("h2", "q-title", text, L.f.exp.title).id = "lesson-title";
      el("p", "q-prompt", main, run.result.prompt);
      const missed = run.queue.find(q => q.retry && q.prompt === run.result.prompt);
      if (missed?.table) renderTable(missed.table);
      const hasBench = run.queue.some(q => q.canPeek && q.prompt === run.result.prompt);
      if (run.evidence?.at === run.answered || (run.result.tips && !hasBench)) renderEvidence(main, run.evidence?.at === run.answered);
      $("#lesson-step").textContent = run.answered + " / " + run.total;
      $("#lesson-bar").style.width = Math.round(run.answered / run.total * 100) + "%";
      setFoot(run.result.mode, run.result.title, run.result.text, run.result.tips);
      btnCheck.hidden = btnCheck.disabled = false;
      btnCheck.textContent = nextAction(); btnCheck.focus();
    } else {
      L.restoring = true;
      try { next(run.selected); } finally { L.restoring = false; }
    }
    return true;
  }

  function closeLesson(fromHistory = false) {
    if (L.dismiss) L.dismiss();
    clearInterval(L.poll); clearTimeout(L.timeout);
    L.onLabChange = null;
    lesson.hidden = true; document.body.classList.remove("in-lesson");
    $("#app").inert = $(".top").inert = false;
    setFrame("about:blank");
    const info = L.finishInfo;
    L.f = null; L.finishInfo = null;
    lesson.classList.remove("finished", "answered-good");
    document.querySelectorAll(".confetti").forEach(n => n.remove());
    const reviewing = !$("#view-review").hidden;
    if (!fromHistory) history.replaceState(null, "", location.pathname + location.search + (reviewing ? "#review" : ""));
    if (reviewing) renderReview(); else renderMap();
    if (info && !reviewing) requestAnimationFrame(() => celebrateOnMap(info));
    else (L.returnId && document.getElementById(L.returnId) || (L.returnTo?.isConnected && L.returnTo !== document.body ? L.returnTo :
      reviewing ? $('.tab[data-view="review"]') : $("#continue-card button") || finder)).focus({ preventScroll: true });
  }
  /* 離開確認：用自己的底部面板取代瀏覽器的 confirm（confirm 會凍結畫面，在手機上也很突兀） */
  function confirmLeave() {
    if (document.querySelector(".sheet-backdrop")) return;
    const back = el("div", "sheet-backdrop", document.body);
    const sh = el("div", "sheet", back);
    sh.setAttribute("role", "alertdialog"); sh.setAttribute("aria-modal", "true"); sh.setAttribute("aria-labelledby", "sheet-title");
    el("h3", null, sh, "ひと休みしますか？").id = "sheet-title";
    el("p", null, sh, temporary ? "進み具合はこのタブでのみ保持されます。" : "この端末に保存しました。次回はここから再開できます。");
    const stay = el("button", "btn primary", sh, "続ける"); stay.type = "button";
    const leave = el("button", "btn ghost", sh, "このステージを出る"); leave.type = "button";
    lesson.inert = true;
    const done = L.dismiss = () => { back.remove(); L.dismiss = null; lesson.inert = false; $("#lesson-close").focus(); document.removeEventListener("keydown", onKey, true); };
    const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); done(); } };
    document.addEventListener("keydown", onKey, true);
    stay.addEventListener("click", done);
    back.addEventListener("click", e => { if (e.target === back) done(); });
    leave.addEventListener("click", () => { done(); closeLesson(); });
    setTimeout(() => stay.focus(), 30);
  }
  $("#lesson-close").addEventListener("click", () => {
    if (L.review || L.practiceOnly || L.phase === "done" || L.answered === 0) closeLesson(); else confirmLeave();
  });

  function nextAction() {
    const q = L.queue[0];
    if (!q) return "結果を見る";
    if (q.kind === "lab") return "実験で確かめる";
    if (q.retry) return "まちがえた問題に再挑戦";
    if (L.review) return "次の問題";
    return ({ data: "データを読む", reason: "考えてみる", calc: "計算してみる", scenario: "応用問題へ", concept: "理解度を確認" })[q.kind] || "続ける";
  }

  function setFoot(mode, title, text, tips) {
    if (L.phase === "result" && L.current && mode !== "idle") {
      L.feedback = { mode, title: title || "", text: text || "", prompt: L.current.prompt || L.current.title, tips };
      // 答錯時必須等補題排進佇列後再存。
      queueMicrotask(remember);
    }
    foot.hidden = false;
    foot.className = "lesson-foot" + (mode === "good" ? " good" : mode === "bad" ? " bad" : mode === "info" ? " info" : "");
    feedback.innerHTML = "";
    feedback.scrollTop = 0;
    if (title) {
      const h = el("h4", null, feedback);
      h.innerHTML = mode === "good" ? '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>' : mode === "bad" ? '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M12 8v5M12 16.5v.5"/></svg>';
      h.appendChild(document.createTextNode(title));
    }
    if (text) el("p", null, feedback, text);
    if (tips) {
      const [hint, answer, explain] = tips;
      const nextTip = el("button", "feedback-hint", feedback, "ヒントをもう一つ");
      nextTip.type = "button";
      nextTip.onclick = () => {
        $("p", feedback).textContent = hint;
        nextTip.textContent = "解答を見る";
        nextTip.onclick = () => {
          $(".choices", main)?.children[L.current?.correct]?.classList.add("right");
          setFoot("bad", answer, explain);
          btnCheck.focus({ preventScroll: true });
        };
      };
    }
  }
  function updateProgress() {
    const doneCount = L.total - L.queue.length;
    $("#lesson-bar").style.width = Math.max(4, Math.round(doneCount / Math.max(1, L.total) * 100)) + "%";
    $("#lesson-step").textContent = Math.min(L.total, doneCount + 1) + " / " + L.total;
  }

  // 舊進度只存題幹。須跟本次出題完全相同才能配圖，圖上也只帶入
  // 學生已知的控制量。不把探測到的讀數、圖線或答案交給繪圖程式。
  function predictionSettings(item, items, S) {
    if (item.kind !== "predict" || !S) return null;
    const prediction = items.find(q => q.kind === "predict" && q.prompt === item.prompt)?.prediction;
    // 這兩題問的是整段過程。核對手寫題中的固定值與起訖值，只畫三個
    // 可操作的設定。尤其拍頻題的中間點應是 f₂，不是範圍的算術平均。
    if (prediction?.ask) {
      const beats = S.id === "beats";
      if (!beats && S.id !== "polarization") return null;
      const [x, other] = S.sliders;
      if (!x || x.off || x.named || x.unit !== (beats ? "Hz" : "°")) return null;
      if (beats && (other?.unit !== "Hz" || !x.label.includes("f₁") || !other.label.includes("f₂"))) return null;
      const mid = beats ? other.initial : (x.min+x.max)/2;
      const step = (mid-x.from0)/x.step;
      if (!(x.min < mid && mid < x.max && Math.abs(step-Math.round(step)) < 1e-6)) return null;
      const known = beats ? [mid,x.min,x.max] : [x.min,x.max];
      const terms = prediction.ask.q.match(/\d+(?:\.\d+)?\s*(?:Hz|°)/g) || [];
      if (known.length !== terms.length || known.some((v,i)=>settingText(v,x) !== terms[i])) return null;
      const values = [x.min,mid,x.max];
      const text = values.map(v=>(beats ? "f₁ = " : "") + settingText(v,x));
      return {label:beats ? "f₂ = " + settingText(mid,other) + "\n" + "f₁ の波形（0.5 s）" : x.label,
        kind:S.id, values, text};
    }
    const rel = prediction?.rel;
    const x = rel && S.sliders[rel.s];
    if (!x || x.named || x.off || !rel.xs.length) return null;
    const values = [rel.xs[0], rel.xs[rel.xs.length - 1]];
    const text = values.map(v => Number.isFinite(v) ? settingText(v, x) : "");
    if (text[0] === text[1] || text.some(v => !v || !item.prompt.includes(v))) return null;
    const pair = { label: x.label, values, text, kind: "scale" };
    if ((S.id === "pendulum" || S.id === "pendulum-measure-g") && rel.s === 0 && x.unit === "m" &&
        rel.r === 0 && S.readouts[0].unit === "s" && values[0] > 0 && values[1] >= 8*values[0]) {
      // 測 g 的小角度固定為 8°。單擺則沿用模型的初始角。
      const angle = S.id === "pendulum" ? S.sliders[2]?.initial : 8;
      if (Number.isFinite(angle) && angle > 0 && angle <= 18) return { ...pair, kind: "pendulum", angle };
    }
    if (S.id === "reflection-boundary" && !x.unit && values[0] === 0 && values[1] === 1) pair.kind = "boundary";
    if (x.unit === "°") {
      if (["snell", "dispersion", "brewster-angle"].includes(S.id)) pair.kind = "incidence";
      if (["incline", "rolling-motion", "work-angle"].includes(S.id)) pair.kind = "angle";
    }
    return pair;
  }

  function predictionShape(parent, tag, attrs, label) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    if (label != null) node.textContent = label;
    parent.append(node);
    return node;
  }

  // 兩次釋放疊在同一張圖。先由懸點到球心按同比例畫出，再圈出短擺放大。
  // 窄螢幕改用橫式構圖，保留球心距、懸點和字級，不拉伸 SVG。
  function drawPendulum(parent, pair, tall) {
    const view = tall ? "portrait" : "landscape";
    const svg = predictionShape(parent, "svg", { class: "pendulum-" + view, "aria-hidden": true,
      viewBox: tall ? "0 0 380 350" : "0 0 328 152" });
    const draw = (tag, attrs, label) => predictionShape(svg, tag, attrs, label);
    const line = (x1,y1,x2,y2,stroke,w=1,dash="none") =>
      draw("line", { x1,y1,x2,y2,stroke,"stroke-width":w,"stroke-dasharray":dash });
    const dot = (cx,cy,r,fill,stroke="none",cls="") => draw("circle", { cx,cy,r,fill,stroke,class:cls });
    const text = (x,y,fill,size,label) => draw("text", { x,y,fill,"font-size":size,"text-anchor":"middle" }, label);
    const defs = draw("defs", {});
    function material(name, stops, metal = false) {
      const id = "duo-" + name + "-" + view;
      const paint = predictionShape(defs, metal ? "linearGradient" : "radialGradient",
        metal ? { id } : { id, cx: ".32", cy: ".25", r: ".75" });
      stops.forEach((color,i) => predictionShape(paint,"stop",{offset:i/(stops.length-1),"stop-color":color}));
      return "url(#" + id + ")";
    }
    const steel = material("steel",["#8da9c2","#ecfbff","#82a1bb","#415b78"],true);
    const copper = material("copper",["#fffef1","#ffd374","#e89932","#96500e"]);
    const jade = material("jade",["#fff","#92ffef","#2eddb8","#058677"]);
    const mint = "#94ffeb", gold = "#ffdc8f", pale = "#bfd4e6";
    const [px,py,len,stand,base] = tall ? [150,43,235,39,320] : [132,19,102,25,141];
    const angle = pair.angle*Math.PI/180, short = len*pair.values[0]/pair.values[1];
    const point = (x,y,d) => [x+d*Math.sin(angle), y+d*Math.cos(angle)];
    const [ax,ay] = point(px,py,short), [bx,by] = point(px,py,len);
    const pole = tall ? 10 : 6;
    draw("rect",{x:stand-pole/2,y:py-pole*2,width:pole,height:base-py+pole*2,rx:2,fill:steel});
    line(stand,py-pole,px+pole,py-pole,"#728faa",pole);
    line(stand,py-pole*1.25,px+pole,py-pole*1.25,"#ddf6ff",pole*.26);
    dot(stand,py-pole,pole,"#445b74",pale);
    dot(stand,py-pole,pole*.44,steel);
    draw("rect",{x:stand-2*pole,y:base-pole,width:px-stand+8*pole,height:pole,rx:3,fill:"#597690"});
    line(stand-pole*1.8,base-pole,px+5.8*pole,base-pole,pale,1.5);
    line(px,py,px,by+len*.03,"#9ab7cc",1,"3 4");
    line(px,py,bx,by,gold,tall?3:2,"6 4");
    line(px,py,ax,ay,mint,tall?4:2.6);
    line(px,py-pole,px,py,pale,pole*.65);
    dot(px,py,pole*.45,"#051b32",pale,"suspension");
    dot(ax,ay,pole*1.38/4,jade,mint,"short-bob");
    dot(bx,by,pole*1.38,copper,gold,"long-bob");
    const arc = len*.54, [hx,hy] = point(px,py,arc);
    draw("path",{d:"M"+px+" "+(py+arc)+"A"+arc+" "+arc+" 0 0 0 "+[hx,hy],fill:"none",stroke:pale,"stroke-width":1.6});
    text(hx+pole*3,hy+5,pale,tall?19:13,pair.angle+"°");
    const tx = (px+stand)/2;
    line(tx+pole*3,by,bx-pole*1.5,by,gold,1.5,"4 3");
    text(tx,by+pole,gold,tall?24:16,pair.text[1]);

    const [left,top,width,height] = tall ? [215,27,150,191] : [193,9,125,92];
    const [sx,sy] = [left+width*.19, top+(tall?43:25)];
    const [mx,my] = point(sx,sy,short*4);
    const cy = py+short*.5, radius = short*.88+pole*.65;
    dot(px,cy,radius,"none","#90e7d6");
    line(px+radius,cy,left,sy,mint);
    draw("rect",{x:left,y:top,width,height,rx:14,fill:"#092336",stroke:"#90e7d6"});
    line(sx-pole*1.5,sy-2,sx+pole*1.5,sy-2,pale,4);
    line(sx,sy,mx,my,mint,2.6);
    dot(sx,sy,pole*.54,"#061426",pale,"detail-pivot");
    dot(mx,my,pole*1.38,jade,mint,"detail-bob");
    const lx = left + width*.69;
    text(lx,sy+2,pale,tall?16:13,"拡大 ×4");
    text(lx,my+5,mint,tall?21:16,pair.text[0]);
    const watch = py+len*.48;
    dot(tx,watch,pole*2.85,"#122d43",pale);
    line(tx-pole*.66,watch-pole*3.32,tx+pole*.66,watch-pole*3.32,pale,pole*.49);
    text(tx,watch+pole*.8,"#fff",tall?21:14,"T ?");
  }

  // 角度從參考線量起。固定端和自由端是兩種構造，不把代號當成量值。
  function drawSettingIcon(parent, pair, v) {
    const svg = predictionShape(parent,"svg",{viewBox:"0 0 56 38",fill:"none",stroke:"currentColor",
      "stroke-width":2.5,"stroke-linecap":"round"});
    const path = (d, stroke) => predictionShape(svg,"path",{d,stroke});
    if (pair.kind === "beats") {
      // 相同的半秒內只畫第一個音源，絕不合成或畫包絡線。
      const points = Array.from({length:121},(_,i)=>[2+i*52/120,19-11*Math.sin(Math.PI*v*i/120)]);
      path("M2 19H54","#688ca1");
      path("M"+points.join("L"),"currentColor");
    } else if (pair.kind === "polarization") {
      // 跟實驗台的旋鈕一樣沿右半圈走，刻線代表透光軸，不表示亮度。
      predictionShape(svg,"circle",{cx:28,cy:19,r:13,stroke:"#bfd6e5"});
      const dial = predictionShape(svg,"g",{transform:"rotate("+v+" 28 19)"});
      predictionShape(dial,"path",{d:"M28 9V29M23 11V27M33 11V27",stroke:"#dbefff","stroke-width":1.7});
      predictionShape(dial,"circle",{cx:28,cy:4,r:3,stroke:"none",fill:"currentColor"});
    } else if (pair.kind === "boundary") {
      path("M38 3V35","#afd0e6");
      if (v === 0) path("M38 10l8-7M38 18l8-7M38 26l8-7M38 34l8-7","#afd0e6");
      path("M6 19H33","currentColor");
      predictionShape(svg,"rect",{x:33,y:13,width:10,height:12,rx:v?5:0,fill:v?"#122d43":"currentColor"});
      if (v) path("M38 13V25","#afd0e6");
    } else {
      const incident = pair.kind === "incidence", angle = (incident ? v+90 : v)*Math.PI/180;
      const wide = pair.values.some(x => x > 90);
      const px = incident ? 46 : wide ? 28 : 10, r = wide ? 24 : 29;
      const point = d => [px+d*Math.cos(angle),33-d*Math.sin(angle)];
      path(incident?"M3 33H53M46 33V3":"M3 33H53","#a9c5d8");
      if (v) path("M"+(incident?[px,21]:[px+12,33])+"A12 12 0 0 0 "+point(12),"currentColor");
      path("M"+px+" 33L"+point(r),"currentColor");
      if (incident || wide) {
        const [x,y] = point(incident ? 8 : r);
        predictionShape(svg,"path",{d:"M0 0l-6 -3v6z",fill:"currentColor",stroke:"none",
          transform:"translate("+x+","+y+") rotate("+(incident ? 90-v : -v)+")"});
      }
      predictionShape(svg,"circle",{cx:px,cy:33,r:2,fill:"currentColor"});
    }
  }

  function renderPredictionModel(item) {
    const { id, title } = L.f.exp;
    if (!instruments?.has(id) || !workshop) return;
    // The instrument is a link. The numbers and scales explain the question
    // and belong in its description, outside the voice-control target.
    const image = el("div","prediction-model",main);
    image.dataset.instrument=id;
    workshop.picture(image,id,"../");
    const open = el("a","model-open",image,"装置を知る");
    workshop.bind(open,id,{parts:true,root:"../"});
    open.title = open.textContent + " · " + title;
    open.setAttribute("aria-label",open.title);
    const pair = predictionSettings(item,L.items,L.lab?.summary);
    if (!pair) return;
    const desc = el("span",null,image,pair.label + " " + pair.text.join(" → "));
    desc.id = "prediction-settings";
    desc.hidden = true;
    open.setAttribute("aria-describedby",desc.id);
    if (pair.kind === "pendulum") {
      image.classList.add("pendulum-model");
      const art = $(".workspace-art",image);
      if (art) open.prepend(art);
      desc.textContent += "。どちらも支点は同じで、振り子を放すときの角度は " + pair.angle + "° です。小さな図は短い振り子の拡大図です。";
      drawPendulum(image,pair,true);
      drawPendulum(image,pair,false);
      return;
    }
    image.classList.add("settings-model");
    const boundary = pair.kind === "boundary";
    el("span","settings-label",image,boundary ? "反射端" : pair.label).setAttribute("aria-hidden",true);
    const row = el("span","settings-pair",image);
    if (pair.values.length === 3) row.classList.add("sweep");
    row.setAttribute("aria-hidden",true);
    const min = Math.min(0,...pair.values), max = Math.max(0,...pair.values);
    const pos = v => (v-min)/(max-min)*100 + "%";
    pair.values.forEach((v,i) => {
      const entry = el("span","setting-value",row);
      if (pair.kind === "scale") {
        // 同一零點和比例尺。負數往零的左邊畫，0 只留定位點。
        const scale = el("span","setting-scale",entry);
        scale.style.setProperty("--zero",pos(0));
        scale.style.setProperty("--value",pos(v));
      } else drawSettingIcon(entry,pair,v);
      el("strong","",entry,pair.text[i]+(boundary ? " "+(v ? "自由端" : "固定端") : ""));
    });
  }

  function next(selected = null) {
    clearInterval(L.poll);
    L.onLabChange = null;
    if (!L.restoring) L.attempt = null;
    if ($(".peek-panel", labBox)) {
      L.lab?.endReview();
      $(".peek-panel", labBox).remove();
    }
    updateProgress();
    const item = L.queue.shift();
    if (!item) return finish();
    L.current = item; L.selected = null; L.phase = "answer";
    if (L.review) L.f = byId[item.reviewId];
    $("#lesson-body").scrollTop = 0;
    remember();
    main.innerHTML = "";
    setFoot("idle");
    btnSkip.hidden = true;
    btnAgain.hidden = true;
    btnCheck.hidden = false;
    btnCheck.textContent = item.numeric ? "数値を確認" : "答えを一つ選ぼう";
    btnCheck.disabled = true;
    lesson.classList.remove("answered-good");
    const [cls, label, icon] = KIND[item.kind] || KIND.concept;
    const kind = el("span", "q-kind " + cls, main);
    kind.innerHTML = icon; kind.appendChild(document.createTextNode((L.review ? L.f.exp.title + " · " : L.practiceOnly ? "準備練習" + " · " : "") + (item.retry ? label + " · もう一度" : label)));
    el("h2", "q-title", main, item.kind === "lab" || item.title === label ? L.f.exp.title : item.title);
    main.querySelector(".q-title").id = "lesson-title";
    main.querySelector(".q-title").tabIndex = -1;
    main.querySelector(".q-title").focus({ preventScroll: true });

    L.previewSelection = null;
    const withLab = item.kind === "lab";
    if (!withLab && L.lab?.aimAt) L.lab.aimAt(null);
    $(".lab-dock", labBox)?.remove();
    labBox.hidden = !withLab;
    $("#lesson-body").classList.toggle("with-lab", withLab);
    if (withLab) return renderLab(item);

    // 舊存檔的預測題可能帶有直接說出結論的概念句。
    if (item.kind === "predict") {
      renderPredictionModel(item);
      const route = el("ol", "trial-path", main);
      ["予測", "比べて観察", "目標達成", "まとめ"].forEach(label => el("li", null, route, label));
    } else if (item.scenario) {
      const sc = el("div", "q-scenario", main);
      el("span", "q-scenario-mark", sc, String(L.f.mi + 1));
      el("div", null, sc, item.scenario);
    }
    el("p", "q-prompt", main, item.prompt);
    if (item.formula) el("div", "q-formula", main).innerHTML = window.PhysicsLabFormula.rich(item.formula);
    if (item.note) el("p", "q-note", main, item.note);
    if (item.table) L.previewSelection = renderTable(item.table, main, item);

    if (item.numeric) {
      const row = el("div", "num-row", main);
      const input = el("input", "num-input", row);
      input.type = "text"; input.inputMode = "decimal"; input.autocomplete = "off"; input.placeholder = "数値を入力";
      input.setAttribute("aria-label", "あなたの答え");
      el("span", "num-unit", row, item.unit || "");
      input.maxLength = 80;
      const read = () => {
        L.selected = input.value.trim(); btnCheck.disabled = !L.selected;
        if (input.hasAttribute("aria-invalid")) { input.removeAttribute("aria-invalid"); setFoot("idle"); }
        remember();
      };
      input.addEventListener("input", read);
      if (typeof selected === "string") { input.value = selected; read(); }
      if (!matchMedia("(pointer: coarse)").matches) input.focus({ preventScroll: true });
    } else {
      const box = el("div", "choices", main);
      box.setAttribute("role", "radiogroup");
      box.setAttribute("aria-label", item.prompt);
      // 舊版以分數或文字表示的選項沿用原排版。
      const factors = item.kind === "reason" && item.options.map(readingNumber);
      const ruler = factors && factors.every((v,i) => v > 0 && v <= 8 && item.options[i] === fmt(v) + " 倍");
      const span = ruler && Math.max(1.2, ...factors);
      item.options.forEach((opt, i) => {
        const b = el("button", "choice", box);
        b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false");
        el("span", "choice-key", b, String(i + 1));
        el("span", "choice-text", b, opt);
        if (ruler) {
          b.classList.add("factor-choice");
          const mark = el("span", "factor-line", b);
          mark.setAttribute("aria-hidden", "true");
          mark.style.setProperty("--one", 100 / span + "%");
          mark.style.setProperty("--amount", 100 * factors[i] / span + "%");
        }
        b.addEventListener("click", () => selectChoice(i));
        b.addEventListener("keydown", e => {
          const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!dir || L.phase !== "answer") return;
          e.preventDefault();
          const k = (i + dir + item.options.length) % item.options.length;
          selectChoice(k); box.children[k].focus();
        });
      });
      if (Number.isInteger(selected)) selectChoice(selected);
    }
    if (item.canPeek && L.lab?.beginReview) renderPeek(item);
  }

  // 讀舊存檔或補題時，保留原來的文字、答案及順序。只使用現行模型能
  // 重建、並且符合原題的起始條件。不要信任存檔提供的控制索引或讀數。
  function comparisonPlan(item, items, S) {
    const plan = items.find(q => q.comparison && q.title === item.title)?.comparison;
    if (!plan || !item.prompt.includes("「" + S.readouts[plan.r].label + "」")) return null;
    if (plan.s != null) {
      const x = S.sliders[plan.s];
      if (!item.prompt.includes("「" + x.label + "」= " + settingText(plan.x, x) + "。")) return null;
    }
    return plan;
  }
  function renderPeek(item) {
    const lab = L.lab, S = lab.summary, plan = comparisonPlan(item, L.items, S);
    if (!plan) return;
    const y = S.readouts[plan.r];
    // 帶回這一題最後一次有效讀數，不把前一關或不同控制條件的量測混在一起。
    const last = el("div", "peek-readback", main);
    last.hidden = true;
    const field = el("b", "", last), pair = el("span", "", last);
    const peek = el("button", "btn small peek", main, "実験台を見る");
    peek.type = "button";
    peek.setAttribute("aria-controls", labBox.id);
    peek.setAttribute("aria-expanded", "false");
    const panel = el("section", "peek-panel");
    labBox.prepend(panel);
    const info = el("div", "peek-values", panel);
    const x = S.sliders[plan.s];
    const task = el("strong", "", info, (x ? "初期設定" + " " + x.label + " = " + settingText(plan.x, x) + " · " : "") + y.label);
    const readings = el("div", "", info);
    readings.setAttribute("role", "status");
    const note = el("div", "peek-alert", info);
    // 比對既有題幹與這一版模型的實測刻度，舊紀錄和未驗證的
    // 選項文字皆不能直接改動實驗台。讀數只從本題的實際操作取得。
    const scan = x && S.relations.find(r => r.s === plan.s && r.r === plan.r && r.xs.includes(plan.x));
    const ticks = scan && item.options.map(option => scan.xs.find(v => option === "「" + x.label + "」→ " + settingText(v, x)));
    const canTry = ticks && ticks.every(Number.isFinite) && new Set(ticks).size === ticks.length;
    // 手機展開實驗台後，原題會移出畫面。只重述原題已有的目標，
    // 用實際刻度及題幹互相核對，不把任何一格標成答案。
    const goal = canTry && ticks.map(v => withUnit(scan.ys[scan.xs.indexOf(v)], y.unit))
      .find(value => item.prompt.includes("、目標の " + value + " に最も近づけるには、どの設定を選ぶ？"));
    if (goal) task.textContent = y.label + " · " + "目標" + " " + goal;
    let aim = plan.s ?? null;
    if (aim == null && item.fixedOrder) {
      for (const r of S.relations) {
        if (r.r !== plan.r || !S.sliders[r.s]) continue;
        const control = S.sliders[r.s];
        const trial = r.xs.map(v => "「" + control.label + "」→ " + settingText(v, control))
          .find(text => item.prompt.includes(text + "。"));
        if (!trial) continue;
        aim = r.s;
        task.textContent = trial + " · " + y.label;
        break;
      }
    }
    const tests = canTry ? el("div", "peek-tests", panel) : null;
    let adopt;
    const samples = [];
    const reset = el("button", "peek-reset", panel, "この問題の初期設定に戻す");
    const back = el("button", "peek-back", panel, "問題に戻る");
    reset.type = back.type = "button";
    if (canTry) {
      panel.classList.add("with-options");
      tests.setAttribute("role", "group");
      tests.setAttribute("aria-label", "各選択肢の設定を試す");
      ticks.forEach((v, i) => {
        const button = el("button", "peek-sample", tests);
        button.type = "button";
        el("span", "", button, (i+1) + " · " + settingText(v, x));
        const reading = el("strong", "", button, "—");
        samples.push({ button, reading });
        button.onclick = () => {
          if (L.current !== item || lab.pending() || lab.adjusting() || note.textContent) return;
          lab.set(plan.s, v);
        };
      });
      adopt = el("button", "peek-adopt", panel, "これを選ぶ");
      adopt.type = "button";
      adopt.disabled = true;
      adopt.onclick = () => {
        const i = trialChoice();
        if (i < 0 || L.phase !== "answer" || L.current !== item) return;
        selectChoice(i);
        toggle();
      };
    }
    let origin, baseline;
    function trialChoice() {
      if (!canTry || lab.pending() || lab.adjusting() || lab.advanced() || !lab.unchanged(plan.s) ||
          !Number.isFinite(lab.read(plan.r))) return -1;
      return ticks.indexOf(lab.slider(plan.s));
    }
    const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
    function update() {
      if (!origin || labBox.hidden || L.current !== item || L.lab !== lab) return;
      const now = lab.settings();
      const advanced = lab.advanced();
      const changed = now.filter((v, i) => v !== origin[i]).length;
      const value = advanced ? "—" : lab.reviewReading(plan.r);
      const line = "始点" + " " + baseline + " → " + "いま" + " " + value;
      if (readings.textContent !== line) readings.textContent = line;
      note.textContent = advanced ? "時間が進みました。この問題の初期設定に戻して比べてください。" :
        changed > 1 ? "複数の設定が変わっています。一度に変えるのは一つだけです。" :
        x && !lab.fixed(plan.s) ? "ほかの条件が変わっています。初期設定に戻してから試してください。" : "";
      if (canTry) {
        const i = trialChoice();
        samples.forEach(({button, reading}, j) => {
          button.disabled = !!note.textContent;
          button.setAttribute("aria-pressed", String(i === j));
          if (i === j) reading.textContent = window.PhysicsLabFormula.minus(withUnit(lab.read(plan.r), y.unit));
        });
        adopt.disabled = L.phase !== "answer" || i < 0;
      }
      if (L.phase !== "answer" || lab.adjusting() || same(now, L.attempt || origin)) return;
      L.attempt = same(now, origin) ? null : now;
      remember();
    }
    function begin(resume) {
      samples.forEach(sample => { sample.reading.textContent = "—"; });
      lab.beginReview(plan);
      origin = lab.settings();
      baseline = lab.reviewReading(plan.r);
      if (resume && L.attempt && !lab.resumeReview(L.attempt)) lab.beginReview(plan);
      update();
    }
    function bringBack() {
      last.hidden = true;
      if (lab.pending() || lab.adjusting() || lab.advanced() || note.textContent || !Number.isFinite(lab.read(plan.r))) return;
      const settings = lab.settings();
      if (settings.filter((value, i) => value !== origin[i]).length !== 1) return;
      const s = plan.s ?? S.sliders.findIndex((v,i) => !v.off && !v.named && lab.slider(i) !== v.initial);
      const control = S.sliders[s];
      if (!control || !lab.unchanged(s) || !Number.isFinite(lab.slider(s))) return;
      field.textContent = "今回の測定値" + " · " + control.label + " = " + settingText(lab.slider(s), control);
      pair.textContent = y.label + "　" + baseline + " → " + lab.reviewReading(plan.r);
      last.hidden = false;
    }
    function toggle() {
      const on = labBox.hidden;
      if (!on) { lab.pause(); update(); }
      labBox.hidden = !on;
      $("#lesson-body").classList.toggle("with-lab", on);
      peek.setAttribute("aria-expanded", String(on));
      peek.textContent = on ? "実験台をしまう" : canTry ? "実験台で選択肢を試す" : "実験台を見る";
      if (on) {
        last.hidden = true;
        lab.aimAt(aim);
        if (!origin) begin(true);
        else update();
        L.onLabChange = update;
        labBox.scrollIntoView({ block: "start" });
        reset.focus({ preventScroll: true });
      } else {
        bringBack();
        L.onLabChange = null;
        const choice = $(".choice[aria-checked=true]", main) || $(".choice", main);
        (L.phase === "answer" ? choice : peek).focus({ preventScroll: true });
        $("#lesson-body").scrollTop = 0;
      }
    }
    if (canTry) peek.textContent = "実験台で選択肢を試す";
    peek.onclick = back.onclick = toggle;
    reset.onclick = () => begin(false);
  }

  // 三位有效數字與科學記號都從學生看得見的表格讀回，舊表格也能直接使用。
  function readingNumber(text) {
    const match = /^([−+\-]?(?:\d+(?:\.\d*)?|\.\d+))(?:×10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?(?:$|\s|°|%)/.exec(text.trim());
    if (!match) return NaN;
    const exponent = (match[2] || "").replace(/./g, c => "-0123456789"["⁻⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)]);
    return Number(match[1].replace("−", "-") + (exponent ? "e" + exponent : ""));
  }

  function renderTable(t, parent = main, item = null) {
    const numbers = t.rows.map(row => row.map(readingNumber));
    const compare = t.ask == null || t.ask < 0;
    const interactive = item?.kind === "data" && t.head.length === 2 && t.rows.length >= 2 &&
      numbers.every((row, i) => row.every((v, j) => compare ? v > 0 && Number.isFinite(v) :
        i === t.ask && j === 1 ? t.rows[i][j] === "？" : Number.isFinite(v)));
    const lab = interactive ? el("div", "reading-lab", parent) : parent;
    const table = el("table", "data", lab);
    const tr = el("tr", null, el("thead", null, table));
    t.head.forEach(h => { el("th", null, tr, h).scope = "col"; });
    const tb = el("tbody", null, table);
    const cells = t.rows.map((r, i) => {
      const row = el("tr", null, tb);
      return r.map(c => el("td", i === t.ask && c === "？" ? "ask" : null, row, c));
    });
    if (!interactive) return;
    const note = el("p", "reading-note", lab, compare ? "基準の行を選んで、各列で何倍になるか比べよう。" : "空欄に入る値を選び、前後の行と比べよう。");
    note.setAttribute("role", "status");
    // 各欄分別以零起算。負數往左延伸，兩欄的大小只能在同欄比較。
    function bars(j) {
      const values = numbers.map(row => row[j]).filter(Number.isFinite);
      const min = Math.min(0, ...values), max = Math.max(0, ...values);
      const pos = v => (v - min) / (max - min || 1) * 100 + "%";
      cells.forEach((line, i) => {
        const cell = line[j], value = numbers[i][j];
        cell.classList.toggle("plotted", Number.isFinite(value));
        cell.style.setProperty("--zero", pos(0));
        if (Number.isFinite(value)) cell.style.setProperty("--value", pos(value));
      });
    }
    bars(0); bars(1);
    if (!compare) {
      if (!cells[t.ask] || !item.options?.every(option => Number.isFinite(readingNumber(option)))) return;
      const trial = cells[t.ask][1];
      trial.parentNode.classList.add("testing");
      return choice => {
        const v = readingNumber(item.options[choice]);
        numbers[t.ask][1] = v;
        trial.textContent = window.PhysicsLabFormula.minus(fmt(v));
        note.textContent = "仮の値は " + item.options[choice] + "。前後の値とつながる？";
        bars(1);
      };
    }

    let base = -1;
    const ratios = [], buttons = [];
    function pin(k) {
      base = base === k ? -1 : k;
      buttons.forEach((button, i) => {
        const picked = i === base;
        button.setAttribute("aria-pressed", String(picked));
        cells[i][0].parentNode.classList.toggle("baseline", picked);
        ratios[i].forEach((label, j) => {
          label.hidden = base < 0;
          if (base >= 0) label.textContent = picked ? "×1" : "×" + fmt(numbers[i][j] / numbers[base][j]);
        });
      });
      note.textContent = base < 0 ? "基準の行を選んで、各列で何倍になるか比べよう。" :
        "第 " + (base + 1) + " 行を基準に、表の値から倍率を求めました。";
    }
    cells.forEach((line, i) => {
      const cell = line[0], row = cell.parentNode;
      row.classList.add("pick-reading");
      cell.replaceChildren();
      const button = el("button", "reading-base", cell, t.rows[i][0]);
      button.type = "button";
      button.setAttribute("aria-label", "比較の基準" + " · " + t.rows[i].join("、"));
      button.setAttribute("aria-pressed", "false");
      buttons.push(button);
      ratios.push(line.map(entry => {
        const label = el("small", "reading-factor", entry);
        label.hidden = true;
        return label;
      }));
      row.addEventListener("click", () => pin(i));
    });
  }

  function selectChoice(i) {
    if (L.phase !== "answer") return;
    L.selected = i;
    L.previewSelection?.(i);
    remember();
    main.querySelectorAll(".choice").forEach((b, k) => { b.classList.toggle("selected", k === i); b.setAttribute("aria-checked", String(k === i)); });
    btnCheck.textContent = L.current.kind === "predict" ? "予想を記録" :
      L.current.canPeek ? "選択肢の確認 · " + (i + 1) : "答え合わせ";
    btnCheck.disabled = false;
  }

  /* ---------------- 調整實驗題 ---------------- */
  // 這些關卡要發射、等待或記錄。提示引導學生挑選可比較的兩筆，
  // 完成條件仍交由各實驗判定，不能按提示就算完成。
  const observe = {
    "measurement-error": "ゼロ点を合わせる前に、平均値と真の値の差を記録しよう。ゼロ点を合わせて同じ回数だけ測ると、どちらが真の値に近い？",
    "inertia": "手を離した後の速度を記録しよう。しばらくたっても速度は同じ？ 摩擦のある床でも試してみよう。",
    "collision2d": "質量の等しい球が衝突した後の角度を記録しよう。狙う位置だけを変えると、二つの球が進む向きと、その間の角度はどう変わる？",
    "recoil": "一度発射して砲身の反動の速さを記録しよう。砲弾の質量と速さを変えずに、重い砲に替えるとどうなる？",
    "ballistic-pendulum": "一体になってから上がった高さを記録しよう。弾の質量だけを変えてもう一度発射すると、どちらが高く上がる？",
    "work-energy": "どちらも台車を最後まで走らせてから速度を比べよう。同じにしておく二つの条件は何だろう？",
    "heat-engine-principle": "栓が飛び出す直前の内部エネルギーを記録しよう。水が冷たかった最初の値ではなく、栓が飛ぶ直前と直後の値を比べよう。",
    "lens-displacement": "最初に像が鮮明になったら、拡大か縮小かを記録しよう。さらにレンズを動かすと、他の位置でも鮮明な像ができる？",
    "lenz": "N 極を近づけたときの様子を記録しよう。同じ極を今度は遠ざけると、検流計の針はどちらに振れる？",
    "em-spectrum": "可視光で原子が電離するかを記録しよう。それより波長の長い電磁波と短い電磁波でも比べてみよう。",
    "geiger-statistics": "測定時間が短いときの相対標準偏差を記録しよう。測定回数をそろえて、ばらつきの割合を比べよう。",
    "incline-friction-coefficient": "初めの臨界角を確認しよう。木片の質量だけを変えると、滑り出すときの角度は変わる？",
    "reflection-boundary": "波の山が反射した後の向きに注目しよう。ひもの端の条件を変えて、反射波の位相を比べよう。"
  };

  // 只試模型實測過、且不在達標範圍內的刻度。非單調關係要多看轉折處。
  function trialValues(item, S) {
    const rel = item.rel;
    if (!rel) return [];
    const safe = rel.xs.map((x, i) => ({ x, y: rel.ys[i] })).filter(p => {
      if (item.test(p.y)) return false;
      // 全身鏡上下緣至少相距 40 cm，越過界線會連帶改動另一個條件。
      if (S.id === "plane-mirror" && rel.s === 2) return p.x >= S.sliders[3].initial + 40;
      if (S.id === "plane-mirror" && rel.s === 3) return p.x <= S.sliders[2].initial - 40;
      return true;
    });
    if (safe.length < 2 || safe.every(p => p.y === safe[0].y)) return [];
    const lo = safe[0], hi = safe[safe.length - 1];
    if (item.mode === "peak") {
      const low = safe.reduce((a, b) => a.y < b.y ? a : b);
      return [...new Set([lo.x, low.x, hi.x])];
    }
    return [lo.x, hi.x];
  }

  // 只比較控制變因下量過的點。夾住目標的區間依滑桿排序，下降關係也適用。
  function trialCoach(item, x, start) {
    const peak = item.rel.direction === "peak";
    const delta = v => Math.abs(v - item.targetValue);
    let last, below, above, best, change;
    function record(pos, v, manual) {
      if (!Number.isFinite(v) || !Number.isFinite(pos) || last?.pos === pos) return;
      const point = { pos, v };
      if (last) {
        const crossed = (v - item.targetValue) * (last.v - item.targetValue) < 0;
        change = crossed ? "目標を通過" : v === last.v ? "測定値は変わらず" :
          delta(v) < delta(last.v) ? "目標に近づいた" : "目標から遠ざかった";
      }
      if (manual && pos !== x.initial && (!best || delta(v) < delta(best.v))) best = point;
      if (v < item.targetValue && (!below || v >= below.v)) below = point;
      if (v > item.targetValue && (!above || v <= above.v)) above = point;
      last = point;
    }
    function reset() {
      last = below = above = best = null;
      change = "";
      record(x.initial, start, false);
    }
    function hint(level) {
      if (level === 1) return "この問題で動かすのは「" + x.label + "」だけです。ほかのパラメータはさわりません（条件をそろえる）。";
      if (peak) return level === 2 ? "両端と中央で試し、どこで測定値が最も大きくなるか比べましょう。"
        : "反対側も試そう。測定値が大きい側で、一目盛りずつ動かすと、どこで値の増加が止まるかな？";
      if (below && above && below.pos !== above.pos) {
        const pair = [below.pos, above.pos].sort((a, b) => a - b);
        return "目標を上回る値と下回る値が出たね。「" + x.label + "」を " + settingText(pair[0], x) + " ～ " + settingText(pair[1], x) +
          (level === 2 ? " の間で動かして、もう一度測ろう。" : " の中間の目盛りに合わせ、新しい測定値から範囲を絞ろう。");
      }
      if (!last) return "最初の値を記録しよう。一度に一つだけ条件を変えて、前後の値を比べよう。";
      const up = (last.v < item.targetValue) === (item.rel.direction === "up");
      return "「" + x.label + (up ? "」を大きくしてみよう" : "」を小さくしてみよう") +
        (level === 2 ? "。目標との差は縮まるかな？" : "。まず大きく動かして目標の両側を見つけてから、一目盛りずつ戻してみよう。");
    }
    reset();
    return { record, reset, hint, get best() { return best; }, get change() { return change; } };
  }

  // Two real readings, including non-monotone and constant relations. No
  // inferred curve or unobserved model samples are drawn between points.
  function evidencePlot(card, data, body) {
    const {points, units} = data.plot;
    const open = el("button", "chart-open", card, "グラフで2点を比較");
    open.type = "button";
    const area = el("section", "evidence-plot", card);
    area.hidden = true;
    open.setAttribute("aria-expanded","false");
    const pair = el("div", "plot-pair", area);
    function chooser(name, index) {
      const label = el("label", "", pair);
      el("strong", "", label, name);
      const select = el("select", "", label);
      data.rows.forEach((r,i)=>{ el("option","",select,r[0]).value=String(i); });
      select.value = String(index);
      select.onchange = draw;
      return select;
    }
    const a = chooser("①", 0), b = chooser("②", points.length-1);
    const heading = el("small", "plot-axis", area, "↑ " + data.head[2] + (units[1] ? " (" + units[1] + ")" : ""));
    const shape = (parent,tag,attrs,label) => {
      const svg = document.createElementNS("http://www.w3.org/2000/svg",tag);
      for(const [k,v] of Object.entries(attrs)) svg.setAttribute(k,v);
      if(label!=null) svg.textContent=label;
      parent.append(svg);
      return svg;
    };
    const plot = shape(area,"svg",{viewBox:"0 0 288 152",role:"img"});
    const axisX = el("small","plot-axis",area,data.head[1]+(units[0] ? " ("+units[0]+")" : "")+" →");
    const result = el("p","plot-result",area);
    result.setAttribute("role","status");
    el("small","plot-caption",area,"グラフをタップすると②の値を選べます。差は元の測定値から計算した後で丸めています。");
    const limits = i => {
      const values=points.map(p=>p[i]);
      const lo=Math.min(...values), hi=Math.max(...values);
      return {lo,hi,f:v=>lo===hi ? 0.5 : (v-lo)/(hi-lo)};
    };
    const x=limits(0),y=limits(1);
    function draw() {
      const i=Number(a.value), j=Number(b.value), p=points[i], q=points[j];
      [...body.children].forEach((row,k)=>{
        row.classList.toggle("reading-a",!area.hidden&&k===i);
        row.classList.toggle("reading-b",!area.hidden&&k===j);
      });
      plot.replaceChildren();
      if(area.hidden)return;
      const line=(x1,y1,x2,y2,dash)=>shape(plot,"line",{x1,y1,x2,y2,stroke:dash?"#648096":"#ccdae6","stroke-dasharray":dash?"4 3":"none"});
      const tag=(x,y,t,anchor)=>{
        const s=shape(plot,"text",{x,y,"text-anchor":anchor,fill:"#344a60","font-size":12},t);
        if(t.length>8){s.setAttribute("textLength",54);s.setAttribute("lengthAdjust","spacingAndGlyphs");}
      };
      for(let k=0;k<=4;k++) {
        line(68+k*48,14,68+k*48,124);
        line(68,14+k*27.5,260,14+k*27.5);
      }
      function ends(v) {
        if (v.lo===v.hi) return [fmt(v.lo)];
        const values = [v.lo,v.hi].map(fmt);
        return values[0]===values[1] ? [v.lo,v.hi].map(n=>String(Number(n.toPrecision(12)))) : values;
      }
      ends(x).forEach((s,k,l)=>tag(l.length===1?164:k?260:68,145,s,"middle"));
      ends(y).forEach((s,k,l)=>tag(58,l.length===1?73:k?18:128,s,"end"));
      const pts=points.map(([u,v])=>[68+x.f(u)*192,124-y.f(v)*110]);
      for(const index of [i,j]) {
        const [cx,cy]=pts[index];
        line(68,cy,cx,cy,true);line(cx,cy,cx,124,true);
      }
      for(const [cx,cy] of pts) shape(plot,"circle",{cx,cy,r:3.75,fill:"#647889"});
      const [cx,cy]=pts[i], [u,v]=pts[j];
      shape(plot,"circle",{cx,cy,r:8.5,fill:"#fff",stroke:"#087962","stroke-width":3});
      shape(plot,"rect",{x:u-5,y:v-5,width:10,height:10,transform:"rotate(45 "+u+" "+v+")",fill:"#1563c1"});
      const signed=(n,unit)=>(n>0?"+":"")+window.PhysicsLabFormula.minus(withUnit(n,unit));
      result.textContent=i===j?"異なる 2 つの記録を選んでください。":p[0]===q[0]&&p[1]===q[1]?"設定も測定値も同じです。":
        "① → ②　"+data.head[1]+" "+signed(q[0]-p[0],units[0])+"　"+data.head[2]+" "+signed(q[1]-p[1],units[1]);
      plot.setAttribute("aria-label",axisX.textContent+" · "+heading.textContent+"　① "+data.rows[i].join(" ")+"　② "+data.rows[j].join(" "));
    }
    open.onclick=()=>{
      area.hidden=!area.hidden;
      open.setAttribute("aria-expanded",String(!area.hidden));
      draw();
      if(!area.hidden)area.scrollIntoView({block:"nearest"});
    };
    // Let a learner pick any measured dot directly after choosing a baseline.
    plot.addEventListener("click",event=>{
      const matrix=plot.getScreenCTM();
      if(!matrix)return;
      const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
      let best=23;
      points.forEach(([u,v],i)=>{
        const d=Math.hypot(p.x-68-x.f(u)*192,p.y-124+y.f(v)*110);
        if(d<best){best=d;b.value=String(i);}
      });
      draw();
    });
  }

  function renderEvidence(parent, open) {
    const data = L.evidence;
    if (!data) return;
    const card = el("details", "trial-evidence", parent);
    card.open = open;
    el("summary", null, card, "自分の実験記録");
    const table = el("table", "task-live", card);
    table.setAttribute("aria-label", "実験の記録");
    const names = el("tr", null, el("thead", null, table));
    data.head.forEach(label => { el("th", null, names, label).scope = "col"; });
    const body = el("tbody", null, table);
    for (const [label, ...values] of data.rows) {
      const row = el("tr", label === "目標達成" ? "achieved" : null, body);
      el("th", null, row, label).scope = "row";
      values.forEach(v => el("td", null, row, v));
    }
    if (data.plot) evidencePlot(card,data,body);
    if (data.forecast) el("p", "trial-forecast", card, data.forecast);
  }

  function hasReading(value) {
    return !!value && !/^[\s—−?？…-]+$/.test(value);
  }
  // 發射、記錄類實驗達成條件後仍可繼續操作。固定第一次達標的讀數，
  // 不把之後換設定、再發射或等待動畫結束後的值當成達標證據。
  function observationLog(see) {
    let initial, earned, held, after, samples;
    function pin(value) { held = value; after = !!earned; }
    function record(now, got, trial) {
      // 多次發射或多個波段的紀錄要保留當時的條件，不能只看最後一格儀表。
      // 首次取齊後固定這一組，後續自由操作與手記都不會混入比較資料。
      if (!samples && got && trial?.rows?.length >= 2 && trial.rows.every(row => hasReading(row[1]))) {
        const rows = trial.rows;
        samples = (rows.length > 6 ? [rows[0], ...rows.slice(-5)] : rows).map(row => row.slice());
      }
      if (samples) return { observations: true, head: ["条件・段階", "観察結果"], rows: samples,
        memo: held ? "記録した値" + " · " + see + " " + held : "" };
      if (!initial) initial = now;
      if (!earned && got) earned = now;
      if (!earned) return null;
      const rows = [["始点", initial]];
      if (held && !after) rows.push(["記録した値", held]);
      rows.push(["目標達成", earned]);
      if (held && after) rows.push(["記録した値", held]);
      if (hasReading(now) && now !== rows[rows.length - 1][1]) rows.push(["完了時", now]);
      return { head: ["段階", see], rows };
    }
    return { record, pin, get held() { return held || ""; } };
  }

  function trialGuide(item, task, tools, active) {
    const lab = L.lab, S = lab.summary, rel = item.rel || item.flat;
    const x = rel && S.sliders[rel.s], y = rel && S.readouts[rel.r];
    const values = trialValues(item, S);
    let log = item.ask && observationLog(item.ask.see);
    const coach = item.rel ? trialCoach(item, x, S.current[rel.r]) : null;
    const toggle = el("button", "btn small trial-toggle", tools, values.length ? "試しに測る" : item.ask ? "観察メモ" : "予想と比較");
    const mission = el("a", "btn small duo-mission", tools, "探究ミッション ↗");
    mission.href = "../missions.html#" + L.f.exp.id + "/studio"; mission.target = "_blank"; mission.rel = "noopener";
    window.PhysicsWorkspace?.bind(mission,L.f.exp.id,{root:"../"});
    if (mission.dataset.instrument) benchLabel(mission);
    const panel = el("div", "trial-panel", task);
    panel.id = "trial-panel";
    toggle.type = "button";
    toggle.setAttribute("aria-controls", panel.id);
    const open = on => {
      panel.hidden = !on;
      toggle.setAttribute("aria-expanded", String(on));
    };
    open(false);
    toggle.onclick = () => {
      if (!active()) return;
      open(panel.hidden);
      if (!panel.hidden) panel.scrollIntoView({ block: "nearest" });
    };
    const opts = item.prediction?.ask?.a || ["大きくなる", "小さくなる", "ほとんど変わらない"];
    if (item.prediction && opts[L.predictionPick]) {
      const scope = item.prediction.rel ? x.label + " ↑ · " + y.label + " " : "";
      el("p", "trial-guess", panel, "予想「" + scope + opts[L.predictionPick] + "」");
    }
    const prompt = observe[S.id] || (values.length
      ? "下の目盛りを順に試して、値の変化を見よう。その後、自分で目標に合わせよう。"
      : "最初の値を記録しよう。一度に一つだけ条件を変えて、前後の値を比べよう。");
    const instruction = el("p", "trial-prompt", panel, prompt);
    const actions = el("div", "trial-actions", panel);
    const status = el("p", "trial-status", panel);
    status.setAttribute("role", "status");
    // 手機捲到控制區時，保留一行目標與讀數，避免整張任務卡擋住畫布。
    const dock = el("div", "lab-dock");
    labBox.prepend(dock);
    const reading = el("span", null, dock);
    const back = el("button", null, dock, item.rel ? "↑" : "↑ 課題へ");
    back.type = "button";
    back.setAttribute("aria-label", "↑ 課題へ");
    let goalCell, nowCell, gapCell;
    if (item.rel) {
      dock.classList.add("calibration");
      function valueCell(label) {
        const cell = el("span", "dock-cell", reading);
        el("small", "", cell, label);
        return el("strong", "", cell);
      }
      goalCell = valueCell("目標");
      goalCell.textContent = withUnit(item.targetValue, y.unit);
      nowCell = valueCell("いま");
      gapCell = valueCell("差");
    }
    back.onclick = () => { $("#lesson-body").scrollTop = 0; $("#lesson-title").focus({ preventScroll: true }); };
    let demo = null, pending = null, pin, pinMobile;
    const samples = values.map((v, i) => {
      const b = el("button", "trial-sample", actions);
      b.type = "button";
      el("span", null, b, String.fromCharCode(65 + i) + " · " + settingText(v, x));
      const out = el("strong", null, b, "？");
      b.onclick = () => {
        if (!active() || lab.pending() || !lab.fixed(rel.s)) return;
        // 走實驗台的實際控制項；等模型的重繪完成才填入讀數。
        pending = b;
        lab.set(rel.s, v);
        demo = lab.slider(rel.s);
      };
      return { b, out, v };
    });
    if (rel) {
      const find = el("button", "trial-find", panel, "自分で調整「" + x.label + "」");
      find.type = "button";
      find.onclick = () => { if (active()) { open(false); lab.focus(rel.s); } };
    } else if (item.ask) {
      pin = el("button", "btn small", actions, "値を記録");
      pinMobile = el("button", null, dock, "値を記録");
      dock.insertBefore(pinMobile, back);
      pin.type = pinMobile.type = "button";
      pin.onclick = pinMobile.onclick = () => {
        if (!active() || lab.pending()) return;
        log.pin(lab.observation());
        status.textContent = "記録した値 " + log.held;
        L.onLabChange?.();
      };
    }
    function report(v, got, trial) {
      if (rel) {
        const points = [];
        const row = (label, pos, value) => {
          points.push([pos,value]);
          return [label, settingText(pos, x), withUnit(value, y.unit)];
        };
        const rows = [row("始点", x.initial, S.current[rel.r])];
        samples.forEach((s, i) => {
          if (Number.isFinite(s.reading)) rows.push(row("試行 " + String.fromCharCode(65 + i), s.v, s.reading));
        });
        const best = coach?.best;
        if (best && !samples.some(s => s.v === best.pos && Number.isFinite(s.reading))) {
          rows.push(row("最も近い試行", best.pos, best.v));
        }
        rows.push(row("目標達成", lab.slider(rel.s), v));
        return { head: ["段階", x.label, y.label], rows, plot:{points,units:[x.unit,y.unit]} };
      }
      return log.record(v, got, trial);
    }
    function display(v, fixed = true, detail = "") {
      const now = rel ? withUnit(v, y.unit) : item.ask ? lab.observation() : "";
      const held = log?.held;
      if (pin) {
        pin.disabled = pinMobile.disabled = !hasReading(now);
        const label = held ? "記録を更新" : "値を記録";
        if (pin.textContent !== label) pin.textContent = pinMobile.textContent = label;
      }
      if (item.rel) {
        const value = now || "—";
        if (nowCell.textContent !== value) nowCell.textContent = value;
        const delta = v - item.targetValue;
        const distance = !fixed ? "他の条件をリセットしよう" : !Number.isFinite(v) ? "—" :
          item.test(v) ? (lab.adjusting?.() ? "指を離して確定" : "目標達成") :
          (delta < 0 ? "−" : "+") + withUnit(Math.abs(delta), y.unit);
        if (gapCell.textContent !== distance) gapCell.textContent = distance;
        dock.classList.toggle("in-range", fixed && item.test(v));
        return held;
      }
      const goal = item.ask?.see || y?.label || "";
      const display = !fixed ? "他の条件をリセットしよう" : goal + "　" + (held ? held + " → " : "") + (now || "—") + detail;
      if (reading.textContent !== display) reading.textContent = display;
      return held;
    }
    function update(value, fixed) {
      const current = lab.slider(rel.s);
      if (current !== demo) demo = null;
      for (const s of samples) {
        s.b.disabled = !fixed;
        if (pending === s.b && fixed && current === demo && Number.isFinite(value)) {
          // 若使用者在重繪前搶先拖到別的刻度，不把那個讀數誤標為示範值。
          if (Math.abs(s.v - current) <= Math.abs(x.step) * 1e-5) {
            s.reading = value;
            s.out.textContent = withUnit(value, y.unit);
            s.b.classList.add("measured");
          }
        }
      }
      if (pending) {
        instruction.hidden = true;
        if (samples.every(s => Number.isFinite(s.reading))) {
          const changes = samples.slice(1).map((s, i) => {
            const diff = s.reading - samples[i].reading;
            return (diff > 0 ? "+" : "") + withUnit(diff, y.unit);
          });
          status.textContent = "値の変化 " + changes.join(" → ") + "。次はどちらに動かす？";
        } else status.textContent = "もう一つの目盛りを試して、値を比べよう。";
        pending = null;
      }
      const manual = demo == null;
      if (coach && fixed && !lab.adjusting?.() && !item.test(value)) coach.record(current, value, manual);
      const detail = coach && fixed && Number.isFinite(value) ? " · " + difference(value) : "";
      display(value, fixed, detail);
      return manual;
    }
    function difference(v) {
      const gap = (v > item.targetValue ? "目標より高い分 " : "目標より低い分 ") + withUnit(Math.abs(v - item.targetValue), y.unit);
      if (lab.adjusting?.()) return item.test(v) ? "指を離して確定" : gap;
      return item.test(v) ? "自分で目標に合わせよう" : (coach.change ? coach.change + " · " : "") + gap;
    }
    return { display, update, report, difference, coach, reset() {
      coach?.reset();
      if (item.ask) log = observationLog(item.ask.see);
      pending = demo = null; status.textContent = "";
      instruction.hidden = false;
      for (const s of samples) { s.reading = null; s.out.textContent = "？"; s.b.classList.remove("measured"); }
    } };
  }

  function renderLab(item) {
    const lab = L.lab, S = lab.summary;
    // 留到最後的實驗從預設狀態重來，不能沿用情境題試過的刻度或舊取樣。
    const deferred = L.answered > 1;
    if (deferred) lab.reset();
    const assigned = item.rel || item.flat;
    lab.aimAt?.(assigned ? assigned.s : null);
    const task = el("div", "task", main);
    if (item.rel) task.classList.add("calibrate");
    el("h3", null, task, item.mode === "explore" ? "やること" : "目標").insertAdjacentHTML("afterbegin", item.mode === "explore" ? ICONS.flask : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/></svg>');
    const goal = el(item.ask ? "ol" : "p", "task-goal", task);
    if (item.ask) {
      // 操作題保留原實驗指定的順序與按鈕名稱。
      item.ask.run.split("。").filter(Boolean).forEach(s => el("li", null, goal, s + "。"));
    } else goal.innerHTML = item.goal;
    const hints = el("div", "task-hints");
    const tools = el("div", "task-tools");
    const resetBtn = el("button", "btn small ghost", null, item.rel ? "リセット" : "実験台をリセット");
    resetBtn.title = "実験台をリセット";
    resetBtn.setAttribute("aria-label","実験台をリセット");
    resetBtn.type = "button";
    const active = () => L.current === item && L.lab === lab && L.phase === "answer";
    const guide = trialGuide(item, task, tools, active);
    const panel = $(".trial-panel", task);
    const place = () => task.append(hints, tools, panel);
    const warning = el("p", "task-hint", hints, "他の条件も変わりました。リセットして指定された値だけを調整してください。");
    warning.setAttribute("role", "status");
    warning.hidden = true;
    const advice = el("p", "task-hint", hints);
    advice.setAttribute("role", "status");
    advice.hidden = true;
    const exploring = item.mode === "explore";
    const hintName = exploring ? "うまくいかないとき" : "ヒント";
    const hintBtn = el("button", "btn small task-help", tools, hintName);
    hintBtn.type = "button";
    let level = 0;
    function showHint() {
      if (!level) return;
      advice.hidden = !warning.hidden;
      if (advice.hidden) return;
      const message = exploring ? observe[S.id] || "最初の値を記録しよう。一度に一つだけ条件を変えて、前後の値を比べよう。" : guide.coach.hint(level);
      if (advice.textContent !== message) advice.textContent = message;
    }
    hintBtn.onclick = () => {
      if (!active()) return;
      level++;
      showHint();
      if (level === (exploring ? 2 : 3)) {
        hintBtn.disabled = true;
        if (!deferred && L.queue.length) {
          setFoot("info", "結果がまだ見えませんか？", "リセットして再挑戦できます。先に他の問題を解くと、ミス 1 回として記録されます。");
          btnSkip.hidden = false;
        } else {
          // 仍可自己嘗試。打開對照工具，不代設答案。
          const trial = $(".trial-toggle", tools);
          if (trial.getAttribute("aria-expanded") !== "true") trial.click();
          trial.focus({ preventScroll: true });
        }
      } else hintBtn.textContent = "次のヒント";
    };
    tools.appendChild(resetBtn);
    L.labReport = null;
    let observed = false, startCount = lab.interactions();
    btnCheck.disabled = true;
    function clearTrial() {
      observed = false;
      L.labReport = null;
      guide.reset();
      level = 0;
      advice.hidden = btnSkip.hidden = true;
      hintBtn.disabled = false;
      hintBtn.textContent = hintName;
      setFoot("idle");
      foot.hidden = !exploring;
      btnCheck.disabled = true;
      warning.hidden = true;
      startCount = lab.interactions();
    }
    let resets = lab.resets?.();
    resetBtn.addEventListener("click", () => {
      if (!active()) return;
      lab.reset();
      resets = lab.resets?.();
      clearTrial();
    });
    // 點選控制項時立即讀數。播放中模型會自行前進，仍要定期檢查。
    function watch(read) {
      const tick = () => {
        if (!active() || lab.pending()) return;
        // 實驗台內的「全部重設」也要清掉這一輪保存的觀察值和手記。
        if (resets !== lab.resets?.()) { resets = lab.resets(); clearTrial(); }
        read();
      };
      L.onLabChange = tick;
      L.poll = setInterval(tick, 200);
      tick();
    }

    if (exploring) {
      const rel = item.flat;
      const list = el("ul", "task-checklist", task);
      list.setAttribute("aria-live", "polite");
      const step = el("li", null, list, item.ask ? "指定された実験結果を観察する" : rel ? "指定されたパラメーターを調整する" : item.need ? "ちがうパラメータを " + item.need + " 個調整する" : "実験台を観察する");
      const waiting = step.textContent;
      const see = item.ask ? item.ask.see : rel ? S.readouts[rel.r].label : "";
      const value = see ? el("p", "q-note", task) : null;
      const samples = item.ask && el("table", "task-live trial-observations", task);
      if (samples) samples.setAttribute("aria-label", "観察結果");
      let shown;
      place();
      btnCheck.textContent = "完了";
      watch(() => {
        if (item.ask) {
          // 曾經觀察到即可，例如塞子噴出後又會掉回來。單純等待不能代替操作。
          const got = lab.got(), trial = lab.trial?.();
          const rows = trial?.rows || [];
          const measured = rows.filter(row => hasReading(row[1])).length;
          const detail = measured < rows.length ? " · " + measured + " / " + rows.length : "";
          const held = guide.display(null,true,detail), now = lab.observation() || "—";
          L.labReport = guide.report(now,got,trial);
          observed = !!L.labReport;
          const snapshot = L.labReport?.observations ? L.labReport.rows : rows;
          const key = JSON.stringify(snapshot);
          if (key !== shown) {
            shown = key;
            samples.hidden = !snapshot.length;
            samples.replaceChildren();
            const body = el("tbody", "", samples);
            for (const [name, reading] of snapshot.slice(0, 6)) {
              const row = el("tr", "", body);
              el("th", "", row, name).scope = "row";
              el("td", "", row, reading);
            }
          }
          const text = (!observed && trial?.note) || trial?.live?.join(" · ") || see + " · " + (held ? held + " → " : "") + now;
          if (value && value.textContent !== text) value.textContent = text;
        } else if (rel) {
          const x = S.sliders[rel.s], y = S.readouts[rel.r], v = lab.read(rel.r);
          warning.hidden = lab.fixed(rel.s);
          guide.update(v, warning.hidden);
          value.textContent = see + " · " + withUnit(S.current[rel.r], y.unit) + " → " + withUnit(v, y.unit);
          observed = warning.hidden && !lab.adjusting?.() && lab.slider(rel.s) !== x.initial && Number.isFinite(v) &&
            Math.abs(v - S.current[rel.r]) <= Math.max(1e-9, Math.abs(S.current[rel.r]) * 0.01);
          L.labReport = observed ? guide.report(v) : null;
        } else {
          const moved = S.sliders.filter((s, i) => !s.off && lab.slider(i) !== s.initial).length;
          guide.display();
          observed = item.need ? moved >= item.need : lab.interactions() > startCount;
        }
        showHint();
        step.classList.toggle("ok", observed);
        const stepText = observed ? "目標達成。「完了」を押せます" : waiting;
        if (step.textContent !== stepText) step.textContent = stepText;
        if (observed && !btnSkip.hidden) {
          btnSkip.hidden = true;
          setFoot("idle");
          hintBtn.disabled = false; level = 1;
        }
        btnCheck.disabled = !observed;
      });
      return;
    }

    const rel = item.rel;
    const y = S.readouts[rel.r], x = S.sliders[rel.s];
    const live = el("table", "task-live", task);
    const names = el("tr", null, el("thead", null, live));
    for (const label of ["", x.label, y.label]) el("th", null, names, label).scope = "col";
    const grid = el("tbody", null, live);
    const base = el("tr", null, grid);
    el("th", null, base, "始点").scope = "row";
    el("td", null, base, settingText(x.initial, x));
    el("td", null, base, withUnit(S.current[rel.r], y.unit));
    const liveRow = el("tr", null, grid);
    el("th", null, liveRow, "いま").scope = "row";
    const setting = el("td", null, liveRow), now = el("strong", null, el("td", null, liveRow));
    const meter = el("div", "task-meter", task), fill = el("i", null, meter);
    meter.setAttribute("role", "meter");
    meter.setAttribute("aria-label", "目標への近さ");
    meter.setAttribute("aria-valuemin", "0");
    meter.setAttribute("aria-valuemax", "100");
    const distance = el("p", "trial-distance", task);
    distance.setAttribute("role", "status");
    const gap = Math.abs(S.current[rel.r] - item.targetValue) || Math.abs(rel.max - rel.min) || 1;
    place();
    btnCheck.hidden = true;
    foot.hidden = true;
    el("p", "q-note task-auto", task, "スライダーを離すと値が確定します。＋と−で微調整もできます。");
    watch(() => {
      const v = lab.read(rel.r), currentX = lab.slider(rel.s);
      now.textContent = window.PhysicsLabFormula.minus(withUnit(v, y.unit));
      setting.textContent = window.PhysicsLabFormula.minus(settingText(currentX, x));
      warning.hidden = lab.fixed(rel.s);
      const manual = guide.update(v, warning.hidden);
      const ok = warning.hidden && !lab.adjusting?.() && manual && currentX !== x.initial && item.test(v);
      distance.hidden = meter.hidden = !warning.hidden || !Number.isFinite(v);
      const message = distance.hidden ? "" : ok ? "目標達成" : guide.difference(v);
      if (distance.textContent !== message) distance.textContent = message;
      const ratio = warning.hidden && Number.isFinite(v) ? Math.max(0, 1 - Math.abs(v - item.targetValue) / gap) : 0;
      const percent = ok ? 100 : Math.min(99, Math.round(ratio * 100));
      fill.style.width = percent + "%";
      meter.setAttribute("aria-valuenow", String(percent));
      meter.setAttribute("aria-valuetext", message);
      task.classList.toggle("hit", ok);
      if (ok) {
        L.labReport = guide.report(v);
        resolve(true);
      } else showHint();
    });
  }
  function settingText(value, slider) {
    // 讀數顯示三位有效數字，指定刻度則要能區分例如 1500 和 1503。
    const v = Number(value.toPrecision(12));
    return String(v) + (!slider.unit ? "" : /^[°%]$/.test(slider.unit) ? slider.unit : " " + slider.unit);
  }

  /* ---------------- 判定 ---------------- */
  function check() {
    if (!isCurrent()) return;
    if (L.phase === "result") { next(); return; }
    if (L.phase === "done" || !L.current) return;
    const item = L.current;
    if (item.kind === "lab") {
      if (item.mode === "explore" && !btnCheck.disabled && !L.lab.pending()) return resolve(true);
      return;   // 調整題由即時判定處理
    }
    if (L.selected == null) return;
    let ok;
    if (item.numeric) {
      const v = progress.parse(L.selected);
      if (v === null) {
        const input = $(".num-input", main);
        input.setAttribute("aria-invalid", "true"); input.focus();
        setFoot("info", "数値の書き方を確認してください", "単位は横に表示されています。数値だけを入力してください。小数や指数表記も使えます（例 0.25、2.5e-1）。");
        return;
      }
      ok = progress.within(v, item.answer, item.tolerance);
    } else {
      ok = L.selected === item.correct;
    }
    resolve(ok);
  }

  // 第一次回饋找出錯在哪個環節，下一層提供檢核方式。解答由學生自己展開。
  function quizHints(item, selected) {
    if (item.numeric) {
      const value = progress.parse(selected), answer = item.answer;
      const boundary = value > answer ? "計算結果が大きすぎるよ。" : "計算結果が小さすぎるよ。";
      const factor = Math.abs(value / answer);
      if (value && answer && Math.sign(value) !== Math.sign(answer)) {
        return ["符号が違うよ。求めるのは大きさかな、それとも向きのある量かな？", "正の向きを決めて、代入した各量の符号を確認しよう。"];
      }
      if (value && answer && (factor >= 9 || factor <= 1 / 9)) {
        return [boundary + "桁が一つ以上ずれているようだね。まずは単位を確認しよう。", "各数を指数表記にし、係数と指数を別々に確認してから、指定された単位に直そう。"];
      }
      if (answer && Math.abs(value - answer) <= Math.abs(answer) * item.tolerance * 2) {
        return [boundary + "あと少しだよ。", "途中で小数を丸めずに、最後に四捨五入してみよう。"];
      }
      return [boundary + "まずは妥当な範囲を見積もろう。", item.hint || "先に文字式で未知量を求め、数値を代入して単位が正しく約分できるか確かめよう。"];
    }
    if (item.table) {
      const { rows, ask, head } = item.table;
      if (rows[ask - 1] && rows[ask + 1]) return [
        "仮に値を入れた行の前後を見よう。2 列目の値はどちらに変化する？",
        "選んだ値と " + rows[ask - 1][1] + "、" + rows[ask + 1][1] + " を比べよう。二つの値の間にあるかな？"
      ];
      if (rows.length > 1) return [
        "まず変化の向きを見よう。一列目の値が増えると二列目の値も増えるかな？",
        "最初の二行を比べよう。「" + head[0] + "」" + rows[0][0] + " → " + rows[1][0] + " と「" + head[1] + "」" +
          rows[0][1] + " → " + rows[1][1] + "。それぞれ元の何倍になったかな？"
      ];
    }
    if (item.kind === "reason") return ["まず増えるか減るかを考えてから、倍率を比べよう。", item.hint || "変化後の式を変化前の式で割り、変わらない量を消そう。倍率の二乗、平方根、逆数を使う必要はあるかな？"];
    if (item.canPeek && item.fixedOrder) return ["実験台で指定の目盛に合わせ、最初の値と比べよう。", "この問題の条件をリセットして指定された項目だけを変えよう。値の末尾は変わった？"];
    if (item.canPeek && item.options?.every(s => s.includes("→"))) return [
      "実験台で " + item.options[selected] + " を試そう。目標との差はどれくらい？",
      "同じ初期条件から別の目盛も試そう。目標に近づく向きの中で、どの値が一番近い？"
    ];
    if (item.canPeek) return ["選んだ方法ではどの条件が変わるかな？", "実験台に戻ってその条件だけを変えよう。二つの測定値を比べると、問題の条件に合うかな？"];
    if (item.kind === "concept") return ["このステージで実際に変えた量と測った量を探そう。", "選択肢の物理量を一つずつ見よう。どれが別の実験のものかな？"];
    return [item.kind === "calc" ? "まず既知の量と未知の量を確認し、単位をそろえよう。" : "選んだ答えを問題文に当てはめると、どの条件に合わないかな？",
      item.hint || "推論に必要な条件が、問題文にすべて示されているか確かめよう。"];
  }

  function resolve(ok) {
    if (L.phase !== "answer" || !isCurrent()) return;
    const item = L.current;
    clearInterval(L.poll);
    L.phase = "result";
    L.answered++;
    const adopt = $(".peek-adopt", labBox);
    if (adopt) adopt.disabled = true;
    const numeric = $(".num-input", main);
    if (numeric) numeric.readOnly = true;
    btnSkip.hidden = true;
    main.querySelectorAll(".choice").forEach((b, k) => {
      b.disabled = true;
      if (ok && item.kind !== "predict" && k === item.correct) b.classList.add("right");
      if (k === L.selected && !ok && item.kind !== "predict") b.classList.add("wrong");
    });
    btnCheck.hidden = false;
    btnCheck.disabled = false;
    btnCheck.textContent = nextAction();

    if (item.kind === "predict") {
      L.predictionPick = L.selected;
      setFoot("info", "記録しました：「" + item.options[L.selected] + "」", "次は実験台で確かめます。");
      return;
    }
    if (item.kind === "lab") {
      L.onLabChange = null;
      $(".lab-dock", labBox)?.remove();
      let forecast = "";
      if (item.prediction && L.predictionPick != null) {
        const p = item.prediction, S = L.lab.summary;
        if (p.ask) forecast = " さっきの予想：あなたは「" + p.ask.a[L.predictionPick] + "」。" + (L.predictionPick === p.correct ? "予想どおりです。" : "答えは「" + p.ask.a[p.correct] + "」。") + p.ask.why;
        else {
          // 學生可能把滑桿往小調才達標。回到預測的兩個端點，才不會把這次操作的方向當成答案。
          const r = p.rel, x = S.sliders[r.s], y = S.readouts[r.r];
          const choices = ["大きくなる", "小さくなる", "ほとんど変わらない"];
          forecast = " さっきの予想：あなたは「" + choices[L.predictionPick] + "」。" +
            "「" + x.label + "」" + settingText(r.xs[0], x) + " → " + settingText(r.xs[r.xs.length - 1], x) +
            "、「" + y.label + "」が" + choices[p.correct] + "（" + withUnit(r.first, y.unit) + " → " + withUnit(r.last, y.unit) + "）" +
            (L.predictionPick === p.correct ? "、予想どおりだね。" : "。この二つの値を比べると、予想をどう見直せる？");
        }
      }
      if (L.labReport?.memo) forecast += " " + L.labReport.memo;
      L.evidence = readEvidence({ ...L.labReport, at: L.answered, forecast: forecast.trim() }, L.answered);
      let text = forecast;
      if (L.evidence) {
        const { rows, head } = L.evidence;
        const col = head.length - 1, start = rows[1][0] === "記録した値" ? rows[1] : rows[0];
        text = L.labReport.observations ? rows.map(row => row.join(" ")).join(" → ") :
          head[col] + " · " + start[col] + " → " + rows[rows.length - 1][col];
        $(".task", main).remove();
        renderEvidence(main, true);
        main.scrollTop = $("#lesson-body").scrollTop = 0;
      } else main.querySelectorAll(".task button").forEach(b => { b.disabled = true; });
      setFoot("good", item.mode === "explore" ? "よくできました" : "目標達成", text);
      btnCheck.focus({ preventScroll: true });
      return;
    }
    if (!item.retry) { L.firstSeen++; if (ok) L.firstRight++; }
    if (ok) {
      setCombo(L.combo + 1);
      lesson.classList.add("answered-good");
      setFoot("good", L.combo >= 3 ? "連続正解 " + L.combo + " 問" : pick(["正解", "その調子", "正解です"]), item.explain || "");
    } else {
      setCombo(0);
      L.mistakes++;
      const answerText = item.numeric ? withUnit(item.answer, item.unit) : item.options[item.correct];
      const [first, second] = quizHints(item, L.selected);
      setFoot("bad", "あとでもう一度挑戦", first, [second, "正しい答え：" + answerText, item.explain || item.hint || ""]);
      // 有獨立起點的情境題由回看實驗台驗證，避免拿前一題不同條件的數字來解釋。
      if (!item.canPeek) renderEvidence(main, false);
      if (!L.practiceOnly) recordMistake(item, answerText);
      // 答錯的題目排到最後再出一次，直到答對為止（選項順序每次重排，避免背位置）
      {
        const again = { ...reshuffle(item), retry: true };
        const tail = L.queue.length;
        if (L.queue[tail - 1]?.kind === "lab") L.queue.splice(tail - 1, 0, again);
        else L.queue.push(again);
        L.total++;
        btnCheck.textContent = nextAction();
      }
    }
    if (ok && L.review && !item.retry) clearMistake(item);
  }

  function reshuffle(item) {
    if (item.numeric || (item.fixedOrder && item.kind !== "scenario")) return { ...item };
    const order = shuffle(item.options.map((_, i) => i));
    return { ...item, options: order.map(i => item.options[i]), correct: order.indexOf(item.correct) };
  }

  function deferLab() {
    // 沿用原有補題佇列。存檔只記實驗的位置，由這一關的模型重建判定。
    const item = L.current;
    if (!item || item.kind !== "lab" || L.phase !== "answer" || btnSkip.hidden ||
        !L.queue.length || L.answered > 1 || !isCurrent()) return;
    $(".lab-dock", labBox)?.remove();
    clearInterval(L.poll);
    L.onLabChange = null;
    L.lab.pause?.();
    main.querySelectorAll(".task button").forEach(b => { b.disabled = true; });
    L.labReport = null;
    L.queue.push(item);
    L.total++;
    L.phase = "result"; L.answered++; L.mistakes++;
    setCombo(0);
    btnSkip.hidden = true;
    setFoot("info", "実験は最後にもう一度", "先に他の問題を解いてから、実際に測った値で予想を確かめよう。");
    btnCheck.hidden = false; btnCheck.disabled = false; btnCheck.textContent = nextAction();
    btnCheck.focus({ preventScroll: true });
  }

  function recordMistake(item, answerText) {
    sync();
    const id = L.f.exp.id;
    removeMatching(id, item);
    state.mistakes.unshift({ id, kind: (KIND[item.kind] || KIND.concept)[1], prompt: item.prompt || item.title,
      answer: answerText, explain: item.explain || "", lang: document.documentElement.lang,
      tried: item.numeric ? String(L.selected) : item.options[L.selected], item: progress.question(item) });
    state.mistakes = state.mistakes.slice(0, 80);
    save(); renderStats();
  }
  function removeMatching(id, item) {
    const key = progress.identity(id, item);
    state.mistakes = state.mistakes.filter(m => m.id !== id || (m.lang && m.lang !== document.documentElement.lang) ||
      (m.item ? progress.identity(id, m.item) !== key : m.prompt !== item.prompt));
  }
  function clearMistake(item) {
    sync();
    removeMatching(L.f.exp.id, item);
    save(); renderStats();
  }

  function finish() {
    if (L.phase === "done" || !isCurrent()) return;
    L.phase = "done";
    $("#lesson-bar").style.width = "100%";
    $("#lesson-step").textContent = "完了";
    $("#lesson-body").scrollTop = 0;
    comboEl.hidden = true;
    labBox.hidden = true; $("#lesson-body").classList.remove("with-lab");
    lesson.classList.remove("answered-good");
    lesson.classList.add("finished");
    sync();
    if (L.review || L.practiceOnly) {
      main.replaceChildren();
      const result = el("div", "result", main);
      el("h2", "", result, L.review ? "まちがえた問題の練習が終わりました" : "準備練習が終わりました").id = "lesson-title";
      el("p", "result-sub", result, "初回正解 " + L.firstRight + " / " + L.firstSeen + " 問");
      if (L.review) {
        el("p", "result-take", result, L.firstRight === L.firstSeen ? "自分で正解できた問題を一覧から外しました。" : "解き直しが必要だった問題は残しておきます。別の日にもう一度挑戦できます。");
      } else {
        takeaway(result);
        el("button", "btn primary", result, "実験を再試行").onclick = () => openLesson(L.f.exp.id);
      }
      btnCheck.disabled = btnCheck.hidden = false; btnCheck.textContent = L.review ? "まちがえた問題に戻る" : "マップに戻る";
      setFoot("idle"); btnCheck.focus(); return;
    }
    if (state.done[L.f.exp.id]?.token === L.token) {
      renderStats(); closeLesson(); return;
    }
    const stars = L.mistakes === 0 ? 3 : L.mistakes <= 2 ? 2 : 1;
    const gained = 10 + stars * 5;
    const prev = state.done[L.f.exp.id];
    state.done[L.f.exp.id] = { stars: Math.max(stars, prev ? prev.stars : 0), at: Date.now(), token: L.token };
    state.xp += gained;
    const t = today();
    if (state.streak.last !== t) {
      const y = new Date(); y.setDate(y.getDate() - 1);
      const yt = y.getFullYear() + "-" + (y.getMonth() + 1) + "-" + y.getDate();
      state.streak.count = state.streak.last === yt ? state.streak.count + 1 : 1;
      state.streak.last = t;
    }
    const persisted = save(); renderStats();

    runs.delete(L.f.exp.id);
    if (persisted && store.object(runPrefix + L.f.exp.id).token === L.token) store.remove(runPrefix + L.f.exp.id);
    // 答對率只算「第一次作答」：重出的題目答對不會把比例灌水
    const acc = L.firstSeen ? Math.round(L.firstRight / L.firstSeen * 100) : 100;
    const nx = FLAT.slice(L.f.order + 1).find(f => !state.done[f.exp.id]) || nextUndone();
    L.finishInfo = { id: L.f.exp.id, stars, gained, firstTime: !prev, nextId: nx ? nx.exp.id : null };

    main.innerHTML = "";
    const r = el("div", "result result-stage", main);
    const score = el("div", "result-score", r);
    const head = el("div", "result-head", score);
    benchPicture(head, L.f.exp, true);
    const caption = el("div", "result-caption", head);
    const st = el("div", "result-stars", caption);
    st.setAttribute("aria-label", stars + " つ星");
    for (let i = 0; i < 3; i++) { st.insertAdjacentHTML("beforeend", STAR); if (i < stars) st.lastChild.classList.add("on"); }
    el("h2", "", caption, stars === 3 ? "パーフェクト" : stars === 2 ? "クリア" : "クリア").id = "lesson-title";
    el("strong", "", caption, L.f.exp.title);
    const grid = el("div", "result-grid", score);
    const cells = [
      ["xp", "獲得 XP", gained, '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>', ""],
      ["acc", "初回正答率", acc, '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.2 14.2-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4z"/></svg>', "%"],
      ["streak", "連続日数", state.streak.count, '<svg viewBox="0 0 24 24"><path d="M12 2c1 3.5 5 5.6 5 10.4A5 5 0 0 1 12 22a5 5 0 0 1-5-5c0-2.6 1.5-4.1 2.6-5.3.3 1.6 1 2.6 2 3.1C11 12 10.4 7 12 2z"/></svg>', ""]
    ];
    cells.forEach(([cls, label, v, icon, suffix]) => {
      const c = el("div", "result-cell " + cls, grid);
      el("span", null, c, label);
      const b = el("b", null, c); b.innerHTML = icon;
      const num = el("em", null, b, "0" + suffix); num.style.fontStyle = "normal";
      countUp(num, v, suffix, 700);
    });
    const { evidence } = L;
    if (evidence?.head.length === 3) {
      // 先讓學生看見這一輪的兩個量。完整紀錄仍由原本的圖表顯示。
      const recap = el("div", "result-record", score);
      const start = evidence.rows[0];
      const goal = evidence.rows[evidence.rows.length - 1];
      el("small", "", recap, "最初と達成時の測定値");
      for (const j of [1, 2]) {
        const row = el("div", "", recap);
        el("span", "", row, evidence.head[j]);
        el("b", "", row, start[j] + " → " + goal[j]);
      }
    }
    const links = el("div", "result-links", score);
    if (visibleMistakes().some(m => m.id === L.f.exp.id && m.item)) {
      const review = el("button", "result-link", links, "まちがえた問題に戻る");
      review.onclick = () => { L.finishInfo = null; closeLesson(); $('.tab[data-view="review"]').click(); };
    }
    if (nx) {
      const go = el("button", "result-link", links, "次のステージ" + " · " + nx.exp.title + " ›");
      go.type = "button";
      go.addEventListener("click", () => openLesson(nx.exp.id));
    }
    const link = el("a", "result-link", links, "原理と公式を振り返る");
    link.href = "../#" + L.f.exp.id + "?step=why";
    const reflect = el("div", "result-reflect", r);
    takeaway(reflect);
    workshop?.offer?.(reflect, L.f.exp.id, "../");
    confetti(stars);

    setFoot("idle");
    btnAgain.hidden = false;
    btnCheck.hidden = false;
    btnCheck.disabled = false;
    btnCheck.textContent = "マップに戻る";
    setTimeout(() => btnCheck.focus({ preventScroll: true }), 60);
  }

  function takeaway(parent) {
    const exp = L.f.exp, take = el("div", "result-take", parent);
    const core = window.PhysicsLab?.teacherQuestions?.[exp.id]?.[0];
    el("small", null, take, "このステージのまとめ");
    if (core) el("strong", null, take, core);
    take.appendChild(document.createTextNode(window.PhysicsLab?.teacherSummaries?.[exp.id] || firstSentence(exp.concept) || exp.points[0]));
    renderEvidence(parent, false);
  }

  function countUp(node, to, suffix, ms) {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) { node.textContent = to + suffix; return; }
    const t0 = performance.now() + 250;
    const tick = now => {
      const k = Math.max(0, Math.min(1, (now - t0) / ms));
      node.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + suffix;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function confetti(stars) {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = el("div", "confetti", document.body);
    box.setAttribute("aria-hidden", "true");
    const colors = ["#0b6e40", "#1cb0f6", "#ffc800", "#ff4b4b", "#ce82ff", "#ff9600"];
    const n = 30 + stars * 15;
    for (let i = 0; i < n; i++) {
      const c = el("i", null, box);
      c.style.setProperty("--x", (Math.random() * 100) + "vw");
      c.style.setProperty("--w", (6 + Math.random() * 6) + "px");
      c.style.setProperty("--c", colors[i % colors.length]);
      c.style.setProperty("--d", (1.8 + Math.random() * 1.6) + "s");
      c.style.setProperty("--delay", (Math.random() * 0.5) + "s");
      c.style.setProperty("--dx", (Math.random() * 160 - 80) + "px");
      c.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
    }
    setTimeout(() => box.remove(), 4200);
  }

  btnCheck.addEventListener("click", () => {
    // 過關後回地圖看成果與解鎖動畫，不直接把學生丟進下一關
    if (L.phase === "done") { closeLesson(); return; }
    check();
  });
  btnSkip.addEventListener("click", deferLab);
  btnAgain.addEventListener("click", () => { if (L.f) openLesson(L.f.exp.id); });

  document.addEventListener("keydown", e => {
    if (lesson.hidden || document.querySelector(".sheet-backdrop")) return;
    if (e.isComposing || e.repeat || e.target.tagName === "SELECT" ||
        (e.target.tagName === "INPUT" && e.key !== "Enter" && e.key !== "Escape")) return;
    if (e.key === "Escape") { $("#lesson-close").click(); return; }
    // 焦點在按鈕上時 Enter 會由瀏覽器觸發那顆按鈕；再補一次 click 會把「檢查」和「繼續」連按兩下，
    // 學生就看不到對錯回饋。只有焦點不在按鈕上時才代按主按鈕。
    if (e.key === "Enter") {
      if (e.target && e.target.closest && e.target.closest("button, a, summary")) return;
      if (!btnCheck.disabled && !btnCheck.hidden) { e.preventDefault(); btnCheck.click(); }
      return;
    }
    // Ctrl／⌘＋數字是瀏覽器切分頁的快速鍵，不能被當成選第幾個選項
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 6 && L.phase === "answer" && L.current && L.current.options && n <= L.current.options.length) selectChoice(n - 1);
  });

  /* ------------------------------ 啟動 ------------------------------ */
  renderMap();
  const hash = SAFE.hashId(location.hash);
  if (hash && byId[hash]) openLesson(hash);
  else if (hash === "review") showView("review");
  /*
   * 瀏覽器「上一頁」：開關卡時網址會帶 #實驗 id。以前按上一頁網址變了但關卡畫面還開著，
   * 再按一次關卡的 ✕ 又會把網址改回去，兩邊對不上。這裡讓網址成為唯一的依據。
   */
  // pushState 建立的歷史紀錄來回切換只會觸發 popstate，手動改網址才會觸發 hashchange——兩個都要聽
  function syncFromUrl() {
    const id = SAFE.hashId(location.hash);
    if (id && byId[id]) { if (!L.f || L.f.exp.id !== id || L.review) openLesson(id); }
    else {
      if (L.f) closeLesson(true);
      if ((id === "review") !== !$("#view-review").hidden) showView(id === "review" ? "review" : "map");
    }
  }
  window.addEventListener("hashchange", syncFromUrl);
  window.addEventListener("popstate", syncFromUrl);
  restoreWork();
  window.addEventListener("storage", e => {
    if (temporary || (e.key && e.key !== KEY && !e.key.startsWith(runPrefix))) return;
    sync(); renderStats();
    if (!e.key) runs.clear();
    else if (e.key.startsWith(runPrefix)) readRun(e.key.slice(runPrefix.length));
    if (lesson.hidden) {
      if ($("#view-review").hidden) renderMap(); else renderReview();
    }
  });

  // 給自動測試用：不經過畫面直接檢查出題結果
  window.DuoDebug = { buildItems: (id, S) => buildItems(byId[id], S), predictionSettings, comparisonPlan, state, get current() { return L.current; }, get phase() { return L.phase; } };
})();
