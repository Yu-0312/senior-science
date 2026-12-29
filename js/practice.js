/*
 * practice.js — 題目練習與章節檢核
 *
 * 2026-12 從 app.js 搬出來：首頁一題都不會出，卻要先下載這 11 KB（gzip）。
 * 現在和題庫一起，等第一次開實驗、模擬都就緒之後才下載。
 * app.js 用 PhysicsLabPractice(app) 取得這幾個函式，需要的工具由 app 傳進來。
 */
window.PhysicsLabPractice = function (app) {
  "use strict";
  const { $, el, C, byId, store, engine, fmtNumber, todayKey, typeset, updateFinish, openExp } = app;

  // 離開模組時用三題收束概念；題目刻意著重判斷與模型，不要求背誦公式。
  const MODULE_CHECKPOINTS = {
    kinematics: [
      { prompt: "在速度－時間圖中，圖形的斜率代表哪一個物理量？", choices: ["位移", "加速度", "平均速率", "質量"], correct: 1, explanation: "速度改變得多快就是加速度，因此 v-t 圖的斜率是加速度；圖下方面積才對應位移。" },
      { prompt: "忽略空氣阻力時，不同質量的物體從同一高度同時自由落下，結果是？", choices: ["較重者先落地", "較輕者先落地", "同時落地", "要看物體體積"], correct: 2, explanation: "自由落體的加速度都是 g，質量會同時影響重力與慣性，所以不影響落下時間。" },
      { prompt: "平地拋體最適合拆成哪兩個彼此獨立的運動？", choices: ["水平方向等速、鉛直方向等加速度", "水平方向等加速、鉛直方向等速", "兩方向都等速", "兩方向都做圓周運動"], correct: 0, explanation: "忽略空氣阻力後，水平方向沒有合力，鉛直方向只受重力，兩方向可分開分析。" }
    ],
    newton: [
      { prompt: "物體靜止貼在粗糙牆面上時，牆面提供的靜摩擦力通常為何？", choices: ["永遠等於 μₛN", "恰好平衡物體的重力，未必達最大值", "一定為零", "方向一定向下"], correct: 1, explanation: "靜摩擦力會在最大靜摩擦力範圍內自行調整；靜止時它常向上平衡重力。" },
      { prompt: "牛頓第二定律中的 F 指的是？", choices: ["單一最大的力", "物體受的合力", "重力", "摩擦力"], correct: 1, explanation: "F = ma 中的 F 是所有外力的向量和。畫受力圖後，才能正確列出各方向的合力。" },
      { prompt: "一對作用力與反作用力的正確敘述是？", choices: ["都作用在同一物體上", "大小相等、方向相反，作用在不同物體上", "會互相抵消所以不能讓物體運動", "只有靜止物體才有"], correct: 1, explanation: "作用力與反作用力分別作用在兩個物體上，因此不會在同一個受力圖中互相抵消。" }
    ],
    momentum: [
      { prompt: "碰撞過程若系統受到的外力衝量可忽略，哪一個量守恆？", choices: ["每個物體的動量", "系統總動量", "系統動能", "每個物體的速度"], correct: 1, explanation: "外力衝量可忽略時，系統總動量守恆；個別物體的動量與速度仍可能改變。" },
      { prompt: "力－時間圖下方的面積代表？", choices: ["功", "動量", "衝量", "功率"], correct: 2, explanation: "衝量 J = FΔt，也等於動量的改變量 Δp；在 F-t 圖上就是曲線下的面積。" },
      { prompt: "完全非彈性碰撞後，兩物體黏在一起。通常何者正確？", choices: ["總動量與總動能都守恆", "只有總動量守恆", "只有總動能守恆", "兩者都不守恆"], correct: 1, explanation: "黏在一起代表部分動能轉成內能、聲音或形變能，但若外力可忽略，總動量仍守恆。" }
    ],
    energy: [
      { prompt: "合力對物體所作的功，等於哪一個量的改變？", choices: ["位能", "動能", "質量", "動量"], correct: 1, explanation: "這就是功能定理：合力作的功 = 動能的變化。" },
      { prompt: "有摩擦力時，力學能減少最常表示能量轉成？", choices: ["熱與內能", "質量", "電荷", "完全消失"], correct: 0, explanation: "能量不會消失，摩擦會把可見的力學能轉成內能、聲音等較難回收的形式。" },
      { prompt: "若只受保守力作用，物體從高處滑下時通常是？", choices: ["位能增加、動能減少", "位能減少、動能增加，總力學能不變", "總力學能一定增加", "速度保持不變"], correct: 1, explanation: "重力位能會轉成動能；只要沒有非保守力作功，兩者的總和維持不變。" }
    ],
    gravity: [
      { prompt: "「向心力」在圓周運動中最正確的意思是？", choices: ["一種額外的新力", "所有指向圓心的真實力合力", "永遠等於重力", "永遠與速度同方向"], correct: 1, explanation: "向心力不是另外一種力，是「提供向心加速度的那個合力」的稱呼，可能是張力、摩擦力或重力。" },
      { prompt: "衛星繞行地球時，主要提供向心力的是？", choices: ["引擎推力", "地球萬有引力", "離心力", "空氣阻力"], correct: 1, explanation: "衛星持續自由落向地球，萬有引力改變其速度方向，形成軌道。" },
      { prompt: "兩物體距離加倍時，萬有引力大小變成原本的？", choices: ["2 倍", "1/2", "1/4", "4 倍"], correct: 2, explanation: "萬有引力與距離平方成反比：F ∝ 1/r²，距離加倍會讓力降為四分之一。" }
    ],
    shm: [
      { prompt: "簡諧運動的平衡位置有什麼特徵？", choices: ["速度一定為零", "恢復力為零", "位能一定最大", "加速度一定最大"], correct: 1, explanation: "平衡位置是恢復力為零的位置；通過此處時速度通常最大。" },
      { prompt: "理想彈簧振子的週期 T = 2π√(m/k)，因此小振幅下週期不取決於？", choices: ["質量", "彈性常數", "振幅", "m 與 k 的比值"], correct: 2, explanation: "理想簡諧運動中，週期由質量與彈性常數決定，改變小振幅不改變週期。" },
      { prompt: "受迫振動最容易發生共振的條件是？", choices: ["驅動頻率接近系統自然頻率", "振幅為零", "完全沒有外力", "質量無限大"], correct: 0, explanation: "外力供能的節奏與系統自然頻率相近時，能量累積最有效，振幅會明顯放大。" }
    ],
    thermal: [
      { prompt: "兩個不同溫度的物體接觸後，熱量自發傳遞方向通常是？", choices: ["低溫到高溫", "高溫到低溫", "一定雙向相等", "與溫度無關"], correct: 1, explanation: "在沒有外加作功時，能量以熱的形式由高溫物體流向低溫物體，直到熱平衡。" },
      { prompt: "下列哪一項最能區分溫度與熱量？", choices: ["兩者都是能量單位", "溫度描述狀態，熱量是因溫差傳遞的能量", "熱量只存在於固體", "溫度越高質量一定越大"], correct: 1, explanation: "溫度是系統狀態的量；熱量是能量跨越系統邊界的傳遞方式。" },
      { prompt: "純物質在熔化或沸騰的過程中持續吸熱，溫度通常？", choices: ["持續上升", "持續下降", "大致維持不變", "一定變成零"], correct: 2, explanation: "相變期間吸收的能量主要用來改變分子間排列與位能，稱為潛熱。" }
    ],
    waves: [
      { prompt: "波速、頻率與波長的關係式是？", choices: ["v = fλ", "v = f/λ", "v = λ/f", "f = vλ"], correct: 0, explanation: "每秒通過 f 個波長，每個波長長度為 λ，因此波速 v = fλ。" },
      { prompt: "固定同一條繩子的張力與線密度，改變波源頻率時，最先固定不變的是？", choices: ["波速", "波長", "週期", "節點數"], correct: 0, explanation: "波速由介質性質決定；頻率變高時，波長會相應縮短以維持 v = fλ。" },
      { prompt: "兩個同相且振幅相近的波在同一位置相遇，最容易出現？", choices: ["建設性干涉，振幅增大", "完全消失", "波速停止", "頻率變成零"], correct: 0, explanation: "同相波峰遇波峰、波谷遇波谷，位移相加，形成建設性干涉。" }
    ],
    optics: [
      { prompt: "光從空氣斜射入玻璃時，折射光通常會？", choices: ["偏離法線", "靠近法線", "沿界面傳播", "停止傳播"], correct: 1, explanation: "進入折射率較大的介質時光速變小，依司乃耳定律折射角變小，因此靠近法線。" },
      { prompt: "雙狹縫干涉條紋間距 Δy 與下列何者成正比？", choices: ["狹縫間距 d", "螢幕距離 L", "狹縫數量", "光強度"], correct: 1, explanation: "Δy = λL/d；螢幕距離愈遠或波長愈長，條紋愈疏。" },
      { prompt: "凸透鏡把遠方物體成像在紙屏上時，所成的像通常是？", choices: ["正立虛像", "倒立實像", "沒有像", "只有彩色影子"], correct: 1, explanation: "能投影到紙屏上的必為實像；凸透鏡對焦遠物時形成倒立實像。" }
    ],
    electric: [
      { prompt: "在串聯電路中，各元件通過的電流大小通常？", choices: ["相同", "與電阻成正比", "都為零", "每個節點後必增加"], correct: 0, explanation: "串聯只有一條路徑，穩態下每秒通過各截面的電荷量相同，因此電流相同。" },
      { prompt: "歐姆定律適用的電阻元件，電壓與電流關係為？", choices: ["V = IR", "V = I/R", "V = R/I", "V 與 I 無關"], correct: 0, explanation: "在溫度等條件近似固定時，電壓 V 與電流 I 成正比，比例常數是電阻 R。" },
      { prompt: "將伏特計正確接入電路時，通常應該？", choices: ["與待測元件串聯", "與待測元件並聯", "直接把電源兩端短路", "放在任意位置都相同"], correct: 1, explanation: "伏特計量兩端的電位差，內電阻很大，因此應並聯在待測元件兩端。" }
    ],
    magnetism: [
      { prompt: "導體中產生感應電動勢的必要條件是？", choices: ["磁通量改變", "磁場完全靜止且沒有相對運動", "電阻為零", "導體沒有閉合迴路"], correct: 0, explanation: "法拉第定律指出感應電動勢來自磁通量的改變；閉合迴路才會形成可量到的感應電流。" },
      { prompt: "冷次定律所描述的感應電流方向是？", choices: ["永遠增強原磁通量變化", "阻礙磁通量的改變", "與磁場方向無關", "永遠順時針"], correct: 1, explanation: "感應效應會反抗造成它的磁通量變化，這反映能量守恆。" },
      { prompt: "載流直導線在均勻磁場中受力大小 F = BIL sinθ，何時最大？", choices: ["導線與磁場平行", "導線與磁場垂直", "電流為零", "磁場為零"], correct: 1, explanation: "sin 90° = 1，所以電流方向與磁場垂直時，磁力最大。" }
    ],
    modern: [
      { prompt: "光電效應中，光調得再強也打不出電子，是哪一種情況？", choices: ["頻率低於底限頻率", "頻率高於底限頻率", "金屬表面平滑", "電子數量太多"], correct: 0, explanation: "單一光子的能量 E = hf；頻率低於底限頻率時，每個光子的能量都比功函數小，再多光子也沒有用。" },
      { prompt: "原子光譜呈現離散譜線，最直接反映什麼概念？", choices: ["能階量子化", "所有能量連續", "光速會隨顏色大幅不同", "電子完全靜止"], correct: 0, explanation: "電子只能在特定能階間躍遷，吸收或放出的光子能量因此呈現離散值。" },
      { prompt: "放射性衰變的正確敘述是？", choices: ["每一顆原子在固定時刻衰變", "單次衰變可精準預測", "大量原子遵循可預測的半衰期統計規律", "半衰期會因樣品量加倍而加倍"], correct: 2, explanation: "個別原子何時衰變具有隨機性，但大量原子整體會呈現穩定的指數衰減與半衰期。" }
    ]
  };

  function getPracticeDone() {
    return new Set(store.strings("pl-practice-done"));
  }

  function getPracticeAnswers() {
    return store.object("pl-practice-answers");
  }

  // 複習答錯會把下次日期往後移。兩份舊紀錄都要清掉，否則重開就會沿用上次的「答對」。
  function setPracticeAnswer(id, answer) {
    const done = getPracticeDone(), answers = getPracticeAnswers();
    if (answer == null) {
      if (!done.has(id) && !(id in answers)) return;
      done.delete(id);
      delete answers[id];
    } else {
      done.add(id);
      answers[id] = answer;
    }
    store.set("pl-practice-answers", answers);
    store.set("pl-practice-done", [...done]);
  }

  /*
   * 答錯的題目過幾天再做一次
   * pl-review = { 題目代號: { d: 哪一天再做, n: 隔天之後連對幾次 } }
   * 答錯或看提示後答對 → 明天；到期那天獨立答對 → 再隔 3 天、7 天；三次都對就從清單拿掉。
   * 學生可以當場訂正拿到分數。複習的間隔要靠隔天自己解出來才會延長。
   */
  const GAPS = [1, 3, 7];
  const later = days => { const t = new Date(); t.setDate(t.getDate() + days); return todayKey(t); };
  const isDue = id => { const r = store.object("pl-review")[id]; return !!(r && r.d <= todayKey()); };
  function reviewFor(item, id) {
    item.dataset.practiceId = id;
    const note = el("p", "practice-review", item);
    note.setAttribute("aria-live", "polite");
    function paint(r, complete) {
      if (r && !/^\d{4}-\d{2}-\d{2}$/.test(r.d)) r = null;
      const due = r && r.d <= todayKey();
      item.classList.toggle("is-due", !!due);
      const state = complete ? "complete" : !r ? "" : due ? "due" : r.n ? "scheduled" : "tomorrow";
      item.dataset.review = state;
      note.hidden = !state;
      if (state === "due") note.textContent = "今天複習，先試著自己解。";
      if (state === "tomorrow") note.textContent = "明天再練一次。";
      if (state === "scheduled") note.textContent = "下次複習 " + r.d.slice(5).replace("-", "/");
      if (complete) note.textContent = "已連續三次獨立答對，完成複習。";
    }
    paint(store.object("pl-review")[id]);
    return ok => {
      const all = store.object("pl-review"), r = all[id];
      const helped = item.dataset.helped === "true";
      if (!ok || helped) all[id] = { d: later(GAPS[0]), n: 0 };
      else if (r && r.d <= todayKey()) {
        const n = (Number.isInteger(r.n) && r.n >= 0 ? r.n : 0) + 1;
        if (n < GAPS.length) all[id] = { d: later(GAPS[n]), n };
        else delete all[id];
      } else return;
      store.set("pl-review", all);
      paint(all[id], !all[id]);
    };
  }

  /*
   * 選項洗牌：用與計算題同一套「實驗 + 日期」種子決定順序，
   * 同一個學生同一天看到的排列固定，方便檢討；換一天、換一個人就不一樣，抄位置沒有用。
   */
  function shuffleAuthoredQuestion(q, salt) {
    const hash = questionSeed(String(salt || ""));
    let state = (hash >>> 0) || 1;
    const rand = () => {
      state = (state + 0x9e3779b9) >>> 0;
      let z = state;
      z = Math.imul(z ^ (z >>> 16), 0x21f0aaad) >>> 0;
      z = Math.imul(z ^ (z >>> 15), 0x735a2d97) >>> 0;
      return ((z ^ (z >>> 15)) >>> 0) / 4294967296;
    };
    const options = q.options.slice();
    let correct = q.correct;
    // Fisher–Yates：洗選項的同時跟著搬正解索引
    for (let i = options.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
      if (correct === i) correct = j; else if (correct === j) correct = i;
    }
    return Object.assign({}, q, { options, correct });
  }

  /*
   * 這個實驗要問哪幾題
   *
   * 226 個實驗都有逐題寫的題目（js/questions/）。只有兩題的，中間插一題「量測題」（sim-quiz.js）：
   * 答案由這個實驗台自己量出來，可以按「在實驗台上試」，把題目和剛才做的實驗接起來。
   * 正比那種一眼就知道的量測題（weight 1 以下）不放，寧可只問兩題。
   * 題庫載不到（離線、第一次開）時，先用量測題頂著。
   *
   * key 是存檔用的代號：-q 是原本就有專屬題目的實驗；-w 是後來才補寫的
   * （這些實驗以前的 -q 是樣板題，舊紀錄不能套到新題目上）；-m 是量測題。
   */
  function buildPracticeQuestions(f) {
    const id = f.exp.id, PL = engine(), measured = (PL && PL.quiz ? PL.quiz(id) : []).map((q, i) => Object.assign(q, { key: "-m" + i }));
    const bank = (window.PhysicsLabQuestionBank || {})[id] || [], letter = bank.length > 2 ? "-q" : "-w";
    const written = bank.map((q, i) => Object.assign(shuffleAuthoredQuestion(q, id + "#" + i), { key: letter + i }));
    if (!written.length) return measured;
    const link = written.length === 2 && measured.find(q => q.weight > 1);
    if (link) written.splice(1, 0, link);
    return written;
  }

  /*
   * 隨機化計算題
   * 每個學生、每一天拿到的數值都不同，必須真的算出一個數字並輸入。
   * 種子由「實驗 id + 使用者裝置代號 + 日期」決定：同一天重新整理是同一題
   * （不會因為想換簡單的題目就一直重整），隔天或換人才會換題。
   */
  function deviceSeed() {
    let seed = store.get("pl-seed", null);
    if (typeof seed !== "number") {
      seed = Math.floor(Math.random() * 2147483647);
      store.set("pl-seed", seed);
    }
    return seed;
  }

  function questionSeed(expId) {
    const base = deviceSeed() + todayKey().replace(/-/g, "");
    let hash = 2166136261;
    const text = expId + "|" + base;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  // 由數值能辨認的常見誤差，先給一個可驗算的步驟，不直接公布正解。
  function numberHint(exp, q, value) {
    const near = x => Math.abs(value - x) <= Math.abs(x) * (q.tolerance || 0.03);
    if (value && near(-q.answer)) return "大小接近了，請檢查正負號。";
    if (exp === "pendulum" || exp === "spring") {
      if (near(q.answer / (2 * Math.PI))) return "你算出的數值接近根號那一項。求週期還要乘上 2π。";
      if (near(q.answer / 2)) return "從一端到另一端只走了半個週期。要回到原處才算一次全振動。";
    }
    if (exp === "shm-energy") {
      if (near(q.answer * 10000)) return "振幅要先從公分換成公尺，再平方。";
      if (near(q.answer * 2)) return "力隨伸長量增加。力與伸長量圖下的面積是三角形，要除以 2。";
    }
    if (exp === "wire-resistivity" && near(q.answer / 4)) return "截面積用的是半徑。題目給的是直徑，先除以 2 再平方。";
    if (exp === "lens-focal-measurement" && near(1 / q.answer)) return "你算出的數值接近 1/q。再取一次倒數，才是像距。";
    if (exp === "resonance-tube-sound-speed" && near(q.answer / 4)) return "第一次共鳴時，空氣柱只占四分之一個波長。";
    const direction = value > q.answer ? "數值偏大。" : "數值偏小。";
    if (Math.abs(value - q.answer) <= Math.abs(q.answer) * 0.1) return direction + "很接近了，試試看把中間的計算多留幾位。";
    return direction + (q.hint || "請檢查單位換算與公式的移項方向。");
  }

  function renderNumericQuestion(root, f, index, local=false) {
    if (typeof window.PhysicsLabBuildNumericQuestion !== "function") return false;
    const key = "pl-numeric-" + f.exp.id, roll = store.get(key, 0);
    const link = !local && window.PhysicsLabSafe?.questionLink?.(window.location?.hash,f.exp.id);
    const seed = link?.seed ?? questionSeed(roll ? f.exp.id + "-" + roll : f.exp.id);
    const q = window.PhysicsLabBuildNumericQuestion(f.exp.id, seed);
    if (!q) return false;

    const id = f.exp.id + "-num";
    const done = getPracticeDone(), due = isDue(id);
    // 隔天數值變了，昨天的「答對」不能把今天這一題的答案直接公布。
    const solved = done.has(id) && !due && getPracticeAnswers()[id] === seed;

    const item = el("article", "practice-item practice-numeric" + (due ? " is-due" : ""), root);
    // 空白或格式錯誤只提示輸入，交作業仍依最後一次有效作答計分。
    item.dataset.solved = String(solved);
    item.dataset.practiceSeed = String(seed);
    const head = el("div", "practice-head", item);
    const type = el("span", "practice-type", head);
    type.textContent = "Q" + (index + 1) + " · " + q.type;
    const status = el("span", "practice-status", head);
    status.textContent = solved ? "答對" : "待作答";
    const record = reviewFor(item, id);

    const prompt = el("p", "practice-question", item);
    prompt.textContent = q.prompt;

    const row = el("div", "numeric-row", item);
    const input = el("input", "numeric-input", row);
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.placeholder = "輸入你算出的數值";
    input.setAttribute("aria-label", "作答欄位");
    if (q.unit) { const unit = el("span", "numeric-unit", row); unit.textContent = q.unit; }
    const submit = el("button", "numeric-submit", row);
    submit.type = "button"; submit.textContent = "檢查答案";

    const feedback = el("p", "practice-feedback" + (solved ? " is-correct" : ""), item);
    feedback.setAttribute("aria-live", "polite");
    feedback.hidden = !solved;
    if (solved) feedback.textContent = "答對了。正確答案 " + fmtNumber(q.answer, 3) + (q.unit ? " " + q.unit : "");

    const actions = el("div", "practice-actions", item);
    const hintBtn = el("button", "practice-btn", actions);
    hintBtn.type = "button"; hintBtn.textContent = "看提示"; hintBtn.setAttribute("aria-expanded", "false");
    const stepBtn = el("button", "practice-btn", actions);
    stepBtn.type = "button"; stepBtn.textContent = "看逐步解法"; stepBtn.setAttribute("aria-expanded", "false");
    const newBtn = el("button", "practice-btn", actions);
    newBtn.type = "button"; newBtn.textContent = "換一題";

    const hint = el("div", "practice-detail", item); hint.hidden = true; hint.textContent = q.hint || "";
    const steps = el("ol", "practice-detail numeric-steps", item); steps.hidden = true;
    (q.steps || []).forEach(line => { const li = el("li", null, steps); li.textContent = line; });

    const toggle = (btn, panel) => btn.addEventListener("click", () => {
      panel.hidden = !panel.hidden;
      if (!panel.hidden && item.dataset.solved !== "true") item.dataset.helped = "true";
      btn.setAttribute("aria-expanded", String(!panel.hidden));
    });
    toggle(hintBtn, hint);
    toggle(stepBtn, steps);

    newBtn.addEventListener("click", () => {
      // 只換這一題，其他實驗的數值和已經排好的選項都不動。
      let next = Number.isSafeInteger(roll) && roll < Number.MAX_SAFE_INTEGER - 8 ? roll + 1 : 1;
      // 臨界角、擺長等只取有限個刻度，相鄰種子可能抽到同一個題目。
      for (let i = 0; i < 8; i++, next++) {
        const candidate = window.PhysicsLabBuildNumericQuestion(f.exp.id, questionSeed(f.exp.id + "-" + next));
        if (candidate?.prompt !== q.prompt) break;
      }
      store.set(key, next);
      setPracticeAnswer(id, null);
      item.remove();
      renderNumericQuestion(root, f, index, true);
      typeset(root.lastElementChild);
      updateFinish();
      queueMicrotask(() => {
        const input = root.querySelector(".numeric-input");
        if (input && input.isConnected) input.focus({ preventScroll: true });
      });
    });

    function grade() {
      // 接受全形數字、課本的負號和科學記號。千分位必須每組三位，不能把 1,5 當成 15。
      // 先保留課本的上標邊界，避免 1.5×10⁻² 正規化後被看成 1.5×10−2。
      const text = input.value.trim().replace(/\s*[×x*]\s*10([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/i, "e$1")
        .normalize("NFKC").replace(/−/g, "-").replace(/\s*[×x*]\s*10\s*\^\s*([+-]?\d+)$/i, "e$1");
      const raw = /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(text) ? text.replace(/,/g, "") : text;
      const value = Number(raw);
      feedback.hidden = false;
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) || !isFinite(value)) {
        feedback.classList.remove("is-correct");
        feedback.textContent = "請先輸入一個數值。";
        return;
      }
      // 用相對容差，避免學生因為四捨五入位數不同被判錯
      const tol = q.tolerance || 0.03;
      const ok = Math.abs(value - q.answer) <= Math.abs(q.answer) * tol + 1e-9;
      item.dataset.solved = String(ok);
      feedback.classList.toggle("is-correct", ok);
      setPracticeAnswer(id, ok ? seed : null);
      record(ok);
      if (ok) {
        feedback.textContent = "答對了。正確答案 " + fmtNumber(q.answer, 3) + (q.unit ? " " + q.unit : "") +
          "（容差 ±" + (tol * 100).toFixed(0) + "%）";
        status.textContent = "答對";
        steps.hidden = false;
        stepBtn.setAttribute("aria-expanded", "true");
      } else {
        feedback.textContent = numberHint(f.exp.id, q, value);
        hint.hidden = true; hintBtn.setAttribute("aria-expanded", "false");
        status.textContent = "再試一次";
      }
    }

    submit.addEventListener("click", grade);
    input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); submit.click(); } });
    return true;
  }

  function renderPractice(f) {
    const root = $("#practice-list");
    if (!root) return;
    const done = getPracticeDone();
    const answers = getPracticeAnswers();
    root.innerHTML = "";
    const questions = buildPracticeQuestions(f), loaded = !!(window.PhysicsLabQuestionBank || {})[f.exp.id];
    questions.forEach((q, index) => {
      const id = f.exp.id + q.key;
      const due = isDue(id);
      const solved = !due && (answers[id] === q.correct || done.has(id));
      const item = el("article", "practice-item" + (due ? " is-due" : "") + (solved ? " is-solved" : ""), root);
      const head = el("div", "practice-head", item);
      const type = el("span", "practice-type", head); type.textContent = "Q" + (index + 1) + " · " + q.type;
      const status = el("span", "practice-status", head); status.textContent = solved ? "答對" : "待作答";
      const record = reviewFor(item, id);
      const prompt = el("p", "practice-question", item);
      prompt.textContent = q.prompt;
      if (q.formula) {
        // 公式是題幹的輔助行，不能蓋掉題目本身問什麼
        const formula = el("span", "practice-formula", prompt); formula.innerHTML = q.formula;
      }
      const choices = el("div", "practice-options", item);
      choices.setAttribute("role", "radiogroup");
      choices.setAttribute("aria-label", "第 " + (index + 1) + " 題選項");
      const optionButtons = [];
      q.options.forEach((choice, choiceIndex) => {
        const option = el("button", "practice-option", choices); option.type = "button";
        option.setAttribute("role", "radio");
        option.setAttribute("aria-checked", String(solved && q.correct === choiceIndex));
        if (solved) {
          option.disabled = true;
          if (choiceIndex === q.correct) option.classList.add("is-correct");
        }
        const label = el("span", "practice-option-key", option); label.textContent = String.fromCharCode(65 + choiceIndex);
        const text = el("span", "practice-option-text", option); text.textContent = choice;
        optionButtons.push(option);
      });
      const feedback = el("p", "practice-feedback" + (solved ? " is-correct" : ""), item);
      feedback.setAttribute("aria-live", "polite");
      feedback.hidden = !solved;
      if (solved) feedback.textContent = "答對了。";
      const actions = el("div", "practice-actions", item);
      const hintBtn = el("button", "practice-btn practice-ask", actions); hintBtn.type = "button"; hintBtn.textContent = "看提示"; hintBtn.setAttribute("aria-expanded", "false");
      const answerBtn = el("button", "practice-btn practice-ask", actions); answerBtn.type = "button"; answerBtn.textContent = "看解析"; answerBtn.setAttribute("aria-expanded", String(solved));
      if (q.run) {
        const runBtn = el("button", "practice-btn practice-run", actions); runBtn.type = "button"; runBtn.textContent = "在實驗台上試";
        runBtn.addEventListener("click", q.run);
      }
      const hint = el("div", "practice-detail", item); hint.hidden = true;
      const hintLabel = el("strong", null, hint); hintLabel.textContent = "提示：";
      hint.append(document.createTextNode(q.hint));
      const answer = el("div", "practice-detail practice-why", item); answer.hidden = !solved;
      const answerLabel = el("strong", null, answer); answerLabel.textContent = "解析：";
      answer.append(document.createTextNode(q.answer));
      hintBtn.addEventListener("click", () => {
        hint.hidden = !hint.hidden;
        if (!hint.hidden && !item.classList.contains("is-solved")) item.dataset.helped = "true";
        hintBtn.setAttribute("aria-expanded", String(!hint.hidden));
      });
      answerBtn.addEventListener("click", () => {
        answer.hidden = !answer.hidden;
        if (!answer.hidden && !item.classList.contains("is-solved")) item.dataset.helped = "true";
        answerBtn.setAttribute("aria-expanded", String(!answer.hidden));
      });
      const excluded = new Set();
      optionButtons.forEach((option, choiceIndex) => option.addEventListener("click", () => {
        if (item.classList.contains("is-solved")) return;
        optionButtons.forEach(button => button.setAttribute("aria-checked", "false"));
        option.setAttribute("aria-checked", "true");
        feedback.hidden = false;
        if (choiceIndex !== q.correct) {
          option.classList.add("is-incorrect");
          excluded.add(choiceIndex);
          status.textContent = "再試一次";
          feedback.classList.remove("is-correct");
          feedback.textContent = excluded.size === 1 ? "再想想：" + q.hint :
            excluded.size === optionButtons.length - 1 ? "只剩一個選項。先說說它為什麼成立，再作答。" :
            q.run ? "用「在實驗台上試」觀察讀數，再比較剩下的選項。" : "已排除兩個選項。試著用提示解釋剩下的選項。";
          hintBtn.hidden = excluded.size === 1;
          hint.hidden = true; hintBtn.setAttribute("aria-expanded", "false");
          setPracticeAnswer(id, null);
          record(false);
          return;
        }
        optionButtons.forEach(button => { button.disabled = true; });
        option.classList.add("is-correct");
        feedback.classList.remove("is-incorrect");
        feedback.classList.add("is-correct");
        feedback.textContent = excluded.size ? "訂正成功。" : item.dataset.helped ? "答對了。下次試著不看提示。" : "答對了。";
        status.textContent = "答對";
        item.classList.add("is-solved"); hint.hidden = true;
        answer.hidden = false;
        answerBtn.setAttribute("aria-expanded", "true");
        setPracticeAnswer(id, choiceIndex);
        record(true);
      }));
    });
    // 有隨機計算題的實驗，把它接在選擇題後面當作最後一題
    const numeric = renderNumericQuestion(root, f, questions.length);
    // 改版後已經不存在的題目，從複習清單拿掉，不然會一直說「答錯過」卻找不到那一題（題庫沒載到時不能清，題目還在）
    const all = store.object("pl-review"), live = questions.map(q => f.exp.id + q.key).concat(numeric ? f.exp.id + "-num" : []);
    const gone = Object.keys(all).filter(k => k.replace(/-(?:[qmw]\d+|num)$/, "") === f.exp.id && !live.includes(k));
    // 實驗台載入失敗時，沒有量測題不代表它已經下架。
    if (loaded && gone.length) {
      const canMeasure = !!(engine() && engine().quiz && $("#sim-root") && $("#sim-root").dataset.simId === f.exp.id);
      gone.forEach(k => { if (canMeasure || !/-m\d+$/.test(k)) delete all[k]; });
      store.set("pl-review", all);
    }
    typeset(root);
    updateFinish();
    return questions.length + (numeric ? 1 : 0);
  }

  /* ------------------------------- 章節檢核 ------------------------------- */
  let checkpointState = null;
  function startRound(state) {
    const bank = MODULE_CHECKPOINTS[state.mod.id], record = state.record;
    // 舊版只存總分，無法推知錯在哪幾題，回來時整章重練。
    const missed = record?.missed;
    const valid = Array.isArray(missed) && missed.length > 0 && record.total === bank.length &&
      record.score === bank.length - missed.length && new Set(missed).size === missed.length &&
      missed.every(i => Number.isInteger(i) && i >= 0 && i < bank.length);
    const ids = valid ? missed : bank.map((_, i) => i);
    const questions = ids.map(i => {
      const q = bank[i];
      const salt = "checkpoint:" + state.mod.id + "#" + i + (record ? ":" + (record.reviewedAt || record.completedAt) : "");
      const mixed = shuffleAuthoredQuestion({ options: q.choices, correct: q.correct }, salt);
      return { ...q, id: i, choices: mixed.options, correct: mixed.correct };
    });
    Object.assign(state, { questions, index: 0, answers: [], completed: false });
  }

  function finishRound(state) {
    const missed = state.questions.filter((q, i) => q.correct !== state.answers[i]).map(q => q.id);
    const total = MODULE_CHECKPOINTS[state.mod.id].length, score = total - missed.length;
    const old = state.record, now = new Date().toISOString();
    state.record = { score, total, missed, firstScore: old?.firstScore ?? old?.score ?? score, completedAt: old?.completedAt || now };
    if (old) state.record.reviewedAt = now;
    store.set("pl-checkpoint-" + state.mod.id, state.record);
    state.completed = true;
  }

  function showChapterCheckpoint(mod, nextMod, target, onClose) {
    const hash = window.location.hash;
    if (checkpointState && checkpointState.mod.id === mod.id) {
      Object.assign(checkpointState, { nextMod, target, hash, onClose });
      renderCheckpoint();
      return;
    }
    if (!MODULE_CHECKPOINTS[mod.id]?.length) { if (target) openExp(target); else onClose?.(); return; }
    const record = !target ? store.get("pl-checkpoint-" + mod.id, null) : null;
    checkpointState = { mod, nextMod, target, hash, onClose, record };
    startRound(checkpointState);
    const root = $("#chapter-checkpoint");
    root.style.setProperty("--checkpoint-color", mod.color);
    root.hidden = false;
    document.body.classList.add("checkpoint-active");
    renderCheckpoint();
    window.addEventListener("hashchange", cancelIfMoved);
  }

  function renderCheckpoint() {
    const state = checkpointState;
    const root = $("#checkpoint-content");
    if (!state || !root) return;
    root.innerHTML = "";
    const panel = $("#checkpoint-panel");
    panel.scrollTop = 0;

    const kicker = el("p", "checkpoint-kicker", root);
    kicker.textContent = (state.record ? "複習 · 模組 " : "離開前整理 · 模組 ") + state.mod.no;
    const title = el("h2", "checkpoint-title", root); title.id = "checkpoint-title";
    title.textContent = state.mod.title + "章節檢核";
    panel.focus({ preventScroll: true });

    if (state.completed) {
      renderCheckpointResult(root, state);
      return;
    }

    const intro = el("p", "checkpoint-intro", root);
    intro.textContent = state.record || !state.nextMod ? "重新作答，完成後會保留第一次的成績。" :
      "切換到「" + state.nextMod.title + "」前，先用 3 題確認這一章的重點都懂了。";
    const progress = el("div", "checkpoint-progress", root);
    const progressLabel = el("span", null, progress); progressLabel.textContent = "第 " + (state.index + 1) + " / " + state.questions.length + " 題";
    const progressBar = el("div", "checkpoint-progress-bar", progress);
    const progressFill = el("div", "checkpoint-progress-fill", progressBar);
    progressFill.style.width = ((state.index + 1) / state.questions.length * 100) + "%";

    const question = state.questions[state.index];
    const questionTitle = el("h3", "checkpoint-question", root); questionTitle.textContent = question.prompt;
    const choices = el("div", "checkpoint-choices", root);
    const selected = state.answers[state.index];
    question.choices.forEach((choice, choiceIndex) => {
      const button = el("button", "checkpoint-choice", choices); button.type = "button";
      button.disabled = selected !== undefined;
      if (selected !== undefined) {
        if (choiceIndex === question.correct) button.classList.add("correct");
        else if (choiceIndex === selected) button.classList.add("incorrect");
      }
      const index = el("span", "checkpoint-choice-index", button);
      index.textContent = selected !== undefined && choiceIndex === question.correct ? "✓" :
        choiceIndex === selected ? "×" : String.fromCharCode(65 + choiceIndex);
      const label = el("span", "checkpoint-choice-label", button); label.textContent = choice;
      button.addEventListener("click", () => {
        if (checkpointState.answers[checkpointState.index] !== undefined) return;
        checkpointState.answers[checkpointState.index] = choiceIndex;
        renderCheckpoint();
      });
    });

    if (selected !== undefined) {
      const feedback = el("p", "checkpoint-feedback", root);
      const correct = selected === question.correct;
      feedback.id = "checkpoint-explanation";
      el("strong", null, feedback).textContent = correct ? "答對了。" : "正解是「" + question.choices[question.correct] + "」。";
      feedback.append(document.createTextNode(question.explanation));
    }

    const actions = el("div", "checkpoint-actions", root);
    const skip = el("button", "checkpoint-skip", actions); skip.type = "button";
    skip.textContent = !state.target ? "回首頁" : state.record ? "結束重練，繼續" : "略過檢核，繼續";
    skip.addEventListener("click", () => leaveCheckpoint());
    if (selected !== undefined) {
      const next = el("button", "checkpoint-next", actions); next.type = "button";
      next.textContent = state.index === state.questions.length - 1 ? "查看結果" : "下一題";
      next.setAttribute("aria-describedby", "checkpoint-explanation");
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: "nearest" });
      next.addEventListener("click", () => {
        if (state.index < state.questions.length - 1) state.index += 1;
        else finishRound(state);
        renderCheckpoint();
      });
    }
  }

  function renderCheckpointResult(root, state) {
    const { score, total: count, firstScore, reviewedAt, missed } = state.record;
    const result = el("div", "checkpoint-result-score", root); result.textContent = score;
    const total = el("span", null, result); total.textContent = " / " + count;
    const note = el("p", "checkpoint-result-note", root);
    note.textContent = (reviewedAt ? "第一次 " + firstScore + " / " + count + " · " : "") +
      (missed.length ? "再練一次標示「待複習」的題目。" : "這一章的三題都答對了。");
    const review = el("div", "checkpoint-review", root);
    state.questions.forEach((question, index) => {
      const item = el("div", "checkpoint-review-item", review);
      const correct = state.answers[index] === question.correct;
      item.classList.add(correct ? "correct" : "incorrect");
      el("strong", null, item).textContent = (correct ? "已掌握 · " : "待複習 · ") + question.prompt;
      if (!correct) el("span", null, item).textContent = "你的答案「" + question.choices[state.answers[index]] +
        "」→ 正解「" + question.choices[question.correct] + "」";
      item.append(document.createTextNode(question.explanation));
    });
    const actions = el("div", "checkpoint-actions", root);
    if (missed.length) {
      const retry = el("button", "checkpoint-retry", actions); retry.type = "button";
      retry.textContent = "重練錯題" + " (" + missed.length + ")";
      retry.addEventListener("click", () => { startRound(state); renderCheckpoint(); });
    }
    const next = el("button", "checkpoint-next", actions); next.type = "button";
    next.textContent = state.nextMod ? "進入「" + state.nextMod.title + "」" : "回首頁";
    next.addEventListener("click", () => leaveCheckpoint());
  }

  // 手機按上一頁已由路由接手。收起檢核，不把返回當成略過，也不再開啟舊目標。
  function cancelIfMoved() {
    if (checkpointState && checkpointState.hash !== window.location.hash) closeCheckpoint();
  }

  function closeCheckpoint() {
    window.removeEventListener("hashchange", cancelIfMoved);
    checkpointState = null;
    $("#chapter-checkpoint").hidden = true;
    document.body.classList.remove("checkpoint-active");
  }

  function leaveCheckpoint() {
    cancelIfMoved();
    if (!checkpointState) return;
    const { target, onClose } = checkpointState;
    // 略過也要留下記錄，否則每次跨章節都會再被同一組題目攔一次。
    if (target && !checkpointState.record) {
      store.set("pl-checkpoint-" + checkpointState.mod.id, { score: null, skipped: true, completedAt: new Date().toISOString() });
    }
    closeCheckpoint();
    if (target && byId[target]) openExp(target);
    else onClose?.();
  }

  return {
    render: renderPractice, isDue,
    checkpoints: MODULE_CHECKPOINTS, checkpoint: showChapterCheckpoint, leaveCheckpoint,
    get checking() { return !!checkpointState; }
  };
};
