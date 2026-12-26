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
  const TEXTBOOK_BRIDGES = app.bridges;

  // 離開模組時用三題收束概念；題目刻意著重判斷與模型，不要求背誦公式。
  const MODULE_CHECKPOINTS = {
    kinematics: [
      { prompt: "在速度－時間圖中，圖線的斜率代表哪一個物理量？", choices: ["位移", "加速度", "平均速率", "質量"], correct: 1, explanation: "速度改變得多快就是加速度，因此 v-t 圖的斜率是加速度；圖下方面積才對應位移。" },
      { prompt: "忽略空氣阻力時，不同質量的物體從同一高度同時自由落下，結果是？", choices: ["較重者先落地", "較輕者先落地", "同時落地", "要看物體體積"], correct: 2, explanation: "自由落體的加速度都是 g，質量會同時影響重力與慣性，所以不影響落下時間。" },
      { prompt: "平地拋體最適合拆成哪兩個彼此獨立的運動？", choices: ["水平方向等速、鉛直方向等加速度", "水平方向等加速、鉛直方向等速", "兩方向都等速", "兩方向都做圓周運動"], correct: 0, explanation: "忽略空氣阻力後，水平方向沒有合力，鉛直方向只受重力，兩方向可分開分析。" }
    ],
    newton: [
      { prompt: "物體靜止貼在粗糙牆面上時，牆面提供的靜摩擦力通常為何？", choices: ["永遠等於 μsN", "恰好平衡物體的重力，未必達最大值", "一定為零", "方向一定向下"], correct: 1, explanation: "靜摩擦力會在最大靜摩擦力範圍內自行調整；靜止時它常向上平衡重力。" },
      { prompt: "牛頓第二定律中的 F 指的是？", choices: ["單一最大的力", "物體受的合力", "重力", "摩擦力"], correct: 1, explanation: "F = ma 中的 F 是所有外力的向量和。畫受力圖後，才能正確列出各方向的合力。" },
      { prompt: "一對作用力與反作用力的正確敘述是？", choices: ["都作用在同一物體上", "大小相等、方向相反，作用在不同物體上", "會互相抵消所以不能讓物體運動", "只有靜止物體才有"], correct: 1, explanation: "作用力與反作用力分別作用在兩個物體上，因此不會在同一個受力圖中互相抵消。" }
    ],
    momentum: [
      { prompt: "碰撞過程若系統受到的外力衝量可忽略，哪一個量守恆？", choices: ["每個物體的動量", "系統總動量", "系統動能", "每個物體的速度"], correct: 1, explanation: "外力衝量可忽略時，系統總動量守恆；個別物體的動量與速度仍可能改變。" },
      { prompt: "力－時間圖下方的面積代表？", choices: ["功", "動量", "衝量", "功率"], correct: 2, explanation: "衝量 J = FΔt，也等於動量的改變量 Δp；在 F-t 圖上就是曲線下的面積。" },
      { prompt: "完全非彈性碰撞後，兩物體黏在一起。通常何者正確？", choices: ["總動量與總動能都守恆", "只有總動量守恆", "只有總動能守恆", "兩者都不守恆"], correct: 1, explanation: "黏在一起代表部分動能轉成內能、聲音或形變能，但若外力可忽略，總動量仍守恆。" }
    ],
    energy: [
      { prompt: "對一個物體所做的合功，等於哪一個量的改變？", choices: ["位能", "動能", "質量", "動量"], correct: 1, explanation: "功能定理指出 Wnet = ΔK；合力做的總功直接決定動能改變。" },
      { prompt: "有摩擦力時，機械能減少最常表示能量轉成？", choices: ["熱與內能", "質量", "電荷", "完全消失"], correct: 0, explanation: "能量不會消失，摩擦會把可見的機械能轉成內能、聲音等較難回收的形式。" },
      { prompt: "若只受保守力作用，物體從高處滑下時通常是？", choices: ["位能增加、動能減少", "位能減少、動能增加，總機械能不變", "總機械能一定增加", "速度保持不變"], correct: 1, explanation: "重力位能會轉成動能；只要沒有非保守力做功，兩者的總和維持不變。" }
    ],
    gravity: [
      { prompt: "「向心力」在圓周運動中最正確的意思是？", choices: ["一種額外的新力", "所有指向圓心的真實力合力", "永遠等於重力", "永遠與速度同方向"], correct: 1, explanation: "向心力不是另外一種力，是「提供向心加速度的那個合力」的稱呼，可能是張力、摩擦力或重力。" },
      { prompt: "衛星繞行地球時，主要提供向心力的是？", choices: ["引擎推力", "地球萬有引力", "離心力", "空氣阻力"], correct: 1, explanation: "衛星持續自由落向地球，萬有引力改變其速度方向，形成軌道。" },
      { prompt: "兩物體距離加倍時，萬有引力大小變成原本的？", choices: ["2 倍", "1/2", "1/4", "4 倍"], correct: 2, explanation: "萬有引力與距離平方成反比：F ∝ 1/r²，距離加倍會讓力降為四分之一。" }
    ],
    shm: [
      { prompt: "簡諧運動的平衡位置有什麼特徵？", choices: ["速度一定為零", "恢復力為零", "位能一定最大", "加速度一定最大"], correct: 1, explanation: "平衡位置是恢復力為零的位置；通過此處時速度通常最大。" },
      { prompt: "理想彈簧振子的週期 T = 2π√(m/k)，因此小振幅下週期不取決於？", choices: ["質量", "彈簧勁度", "振幅", "m 與 k 的比值"], correct: 2, explanation: "理想簡諧運動中，週期由質量與彈簧勁度決定，改變小振幅不改變週期。" },
      { prompt: "受迫振動最容易發生共振的條件是？", choices: ["驅動頻率接近系統固有頻率", "振幅為零", "完全沒有外力", "質量無限大"], correct: 0, explanation: "外力供能的節奏與系統固有頻率相近時，能量累積最有效，振幅會明顯放大。" }
    ],
    thermal: [
      { prompt: "兩個不同溫度的物體接觸後，熱量自發傳遞方向通常是？", choices: ["低溫到高溫", "高溫到低溫", "一定雙向相等", "與溫度無關"], correct: 1, explanation: "在沒有外加做功時，能量以熱的形式由高溫物體流向低溫物體，直到熱平衡。" },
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
      { prompt: "歐姆定律適用的電阻元件，電壓與電流關係為？", choices: ["U = IR", "U = I/R", "U = R/I", "U 與 I 無關"], correct: 0, explanation: "在溫度等條件近似固定時，電壓 U 與電流 I 成正比，比例常數是電阻 R。" },
      { prompt: "將電壓表正確接入電路時，通常應該？", choices: ["與待測元件串聯", "與待測元件並聯", "直接短接電源兩端", "放在任意位置都相同"], correct: 1, explanation: "電壓表量兩端的電位差，內電阻很大，因此應並聯在待測元件兩端。" }
    ],
    magnetism: [
      { prompt: "導體中產生感應電動勢的必要條件是？", choices: ["磁通量改變", "磁場完全靜止且沒有相對運動", "電阻為零", "導體沒有閉合迴路"], correct: 0, explanation: "法拉第定律指出感應電動勢來自磁通量的改變；閉合迴路才會形成可量到的感應電流。" },
      { prompt: "楞次定律所描述的感應電流方向是？", choices: ["永遠增強原磁通量變化", "阻礙磁通量的改變", "與磁場方向無關", "永遠順時針"], correct: 1, explanation: "感應效應會反抗造成它的磁通量變化，這反映能量守恆。" },
      { prompt: "載流直導線在均勻磁場中受力大小 F = BIL sinθ，何時最大？", choices: ["導線與磁場平行", "導線與磁場垂直", "電流為零", "磁場為零"], correct: 1, explanation: "sin 90° = 1，所以電流方向與磁場垂直時，安培力最大。" }
    ],
    modern: [
      { prompt: "光電效應中，即使增強光強度，仍無法打出電子的情況是？", choices: ["頻率低於臨界頻率", "頻率高於臨界頻率", "金屬表面平滑", "電子數量太多"], correct: 0, explanation: "單一光子的能量 E = hf；頻率低於臨界值時，每個光子能量都不足以克服逸出功。" },
      { prompt: "原子光譜呈現離散譜線，最直接反映什麼概念？", choices: ["能階量子化", "所有能量連續", "光速會隨顏色大幅不同", "電子完全靜止"], correct: 0, explanation: "電子只能在特定能階間躍遷，吸收或放出的光子能量因此呈現離散值。" },
      { prompt: "放射性衰變的正確敘述是？", choices: ["每一顆原子在固定時刻衰變", "單次衰變可精準預測", "大量原子遵循可預測的半衰期統計規律", "半衰期會因樣品量加倍而加倍"], correct: 2, explanation: "個別原子何時衰變具有隨機性，但大量原子整體會呈現穩定的指數衰減與半衰期。" }
    ]
  };

  function compactText(text, fallback, limit) {
    const raw = String(text || fallback || "").replace(/<[^>]*>/g, "").replace(/\\[()[\]]/g, "").replace(/\s+/g, " ").trim();
    return raw.length > limit ? raw.slice(0, limit - 1) + "…" : raw;
  }

  function getPracticeDone() {
    return new Set(store.strings("pl-practice-done"));
  }

  function setPracticeDone(id, done) {
    const state = getPracticeDone();
    if (done) state.add(id); else state.delete(id);
    store.set("pl-practice-done", [...state]);
  }

  function getPracticeAnswers() {
    return store.object("pl-practice-answers");
  }

  function setPracticeAnswer(id, answer) {
    const state = getPracticeAnswers();
    state[id] = answer;
    store.set("pl-practice-answers", state);
  }

  /*
   * 答錯的題目過幾天再做一次
   * pl-review = { 題目代號: { d: 哪一天再做, n: 隔天之後連對幾次 } }
   * 答錯 → 明天；到期那天答對 → 再隔 3 天、7 天；三次都對就從清單拿掉。到期時再答錯，重新從明天算起。
   * 以前這裡只記答對，首頁的「練習答錯 N 題」因此永遠不會出現。
   */
  const GAPS = [1, 3, 7];
  const later = days => { const t = new Date(); t.setDate(t.getDate() + days); return todayKey(t); };
  const isDue = id => { const r = store.object("pl-review")[id]; return !!(r && r.d <= todayKey()); };
  function noteAnswer(id, ok) {
    const all = store.object("pl-review"), r = all[id];
    if (!ok) all[id] = { d: later(GAPS[0]), n: 0 };
    else if (r && r.d <= todayKey()) { const n = (r.n || 0) + 1; if (n < GAPS.length) all[id] = { d: later(GAPS[n]), n }; else delete all[id]; }
    else return;
    store.set("pl-review", all);
  }

  function makeChoices(correctOption, distractors, seed) {
    const options = distractors.slice(0, 3);
    const correct = Math.abs(seed || 0) % (options.length + 1);
    options.splice(correct, 0, correctOption);
    return { options, correct };
  }

  /*
   * 誘答選項的來源
   * 樣板題原本的誘答是「只需背下名詞」這類明顯錯誤的敘述，用刪去法就能全對。
   * 改成從「同模組其他實驗的學習重點」取材：每個選項都是真的物理敘述，
   * 只是描述的不是這一個實驗，學生必須真的分辨概念才選得出來。
   */
  function neighbourDistractors(f, count, offset) {
    const siblings = f.mod.experiments.filter(e => e.id !== f.exp.id && Array.isArray(e.points) && e.points.length);
    /*
     * 自己實驗的學習重點一個都不能當誘答：有些主題（如光譜與能階躍遷）
     * 的兄弟實驗會出現相同敘述，若正解與某選項一模一樣，題目就有兩個
     * 正確答案。先把本實驗全部重點集合成 Set，取樣時跳過。
     */
    const own = new Set((f.exp.points || []).map(p => compactText(p, f.exp.title, 72)));
    const picked = [];
    const shift = offset || 0;
    // 以 order 當起點等距取樣，讓同一個實驗每次進來的誘答固定，方便師生討論。
    for (let i = 0; i < siblings.length && picked.length < count; i += 1) {
      const item = siblings[(f.order * 3 + shift + i * 5) % siblings.length];
      const text = compactText(item.points[(f.order + shift + i) % item.points.length], item.title, 72);
      if (text && !picked.includes(text) && !own.has(text)) picked.push(text);
    }
    while (picked.length < count) picked.push("這個現象與實驗中量測的物理量沒有直接關係。");
    return picked;
  }

  /*
   * 手寫題的選項洗牌。題庫裡正解固定寫在第 0 位（撰寫方便），渲染前若不洗牌，
   * 「答案永遠是 A」等於把評量結果送給會看位置的學生。用與計算題同一套
   * 「實驗 + 日期」種子決定順序：同一個學生同一天看到的排列固定，方便檢討。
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

  function buildPracticeQuestions(f) {
    const { exp, mod } = f;
    // 有逐題撰寫的題目就優先使用（渲染前洗牌）；其餘實驗由樣板生成。
    const authored = window.PhysicsLabQuestionBank && window.PhysicsLabQuestionBank[exp.id];
    if (Array.isArray(authored) && authored.length) {
      return authored.map((q, i) => shuffleAuthoredQuestion(q, exp.id + "#" + i));
    }

    // 沒有專屬題目：先用實驗台自己量出來的題目（sim-quiz.js），不夠兩題才拿樣板補
    const PL = engine(), measured = PL && PL.quiz ? PL.quiz(exp.id) : [];
    if (measured.length > 1) return measured;

    const points = Array.isArray(exp.points) && exp.points.length ? exp.points : [exp.concept || exp.title];
    const core = compactText(points[0], exp.title, 72);
    const support = compactText(points[1] || exp.concept, exp.title, 72);
    const bridge = TEXTBOOK_BRIDGES[mod.id] || {};
    const conceptChoices = makeChoices(core, neighbourDistractors(f, 3, 0), f.order);
    /*
     * 第二題改問「結論歸屬」：四句都是真的物理敘述，只有一句是這個實驗支持的。
     * 正解取本實驗的第二個學習重點，誘答取別的實驗的重點（取樣偏移與第一題錯開，
     * 不會出現同一句話在兩題裡重複登場）。
     */
    const claimChoices = makeChoices(
      support,
      neighbourDistractors(f, 3, 2),
      f.order + 1
    );
    /*
     * 第三題改問「觀察方法」：正解是本模組的觀察建議，誘答是其他模組的——
     * 它們也都是正確的方法，只是用在這裡會文不對題。
     */
    const otherBridges = Object.keys(TEXTBOOK_BRIDGES).filter(id => id !== mod.id);
    const methodDistractors = [];
    for (let i = 0; i < otherBridges.length && methodDistractors.length < 3; i += 1) {
      const text = TEXTBOOK_BRIDGES[otherBridges[(f.order + i) % otherBridges.length]].observe;
      if (!methodDistractors.includes(text)) methodDistractors.push(text);
    }
    const methodChoices = makeChoices(
      bridge.observe || "固定其他條件，只改變一個量，對照讀數與圖形的變化。",
      methodDistractors,
      f.order + 2
    );
    return measured.concat([
      {
        type: "單選題 · 觀念",
        prompt: "下列何者最能說明「" + exp.title + "」的主要觀念？",
        options: conceptChoices.options,
        correct: conceptChoices.correct,
        hint: "操作模擬時一次只動一個滑桿，先看讀數，再看圖形的斜率、面積或峰值是否同步改變。",
        answer: "把參數的變化連回這個概念：" + core + "。若觀察結果不同，通常代表還有另一個條件沒有固定。"
      },
      {
        type: "單選題 · 結論歸屬",
        prompt: "四位同學各自寫下一句「看完模擬後的結論」，其中只有一句是「" + exp.title + "」的結果撐得住的。是哪一句？",
        options: claimChoices.options,
        correct: claimChoices.correct,
        hint: "先把每句話裡的「因為什麼、所以什麼」圈出來，再回頭對照模擬裡實際量到的關係。",
        answer: "本實驗支持的敘述是：「" + support + "」。其餘選句都是課程裡真實的物理，但屬於其他實驗的結論，放在這裡就是文不對題。"
      },
      {
        type: "單選題 · 觀察方法",
        prompt: "想用「" + exp.title + "」的模擬把關係看清楚，下列哪一組操作建議最合適？",
        options: methodChoices.options,
        correct: methodChoices.correct,
        hint: "好的觀察流程會先固定條件、一次改一個量，並把讀數或圖形的變化記下來比對。",
        answer: "本模組的建議流程：" + (bridge.observe || "固定其他條件，只改變一個量，對照讀數與圖形的變化。") + " 其餘選項是其他主題（如光學、電路）的正確方法，用在這個實驗會量錯東西。"
      }
    ].slice(measured.length, 2));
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

  function renderNumericQuestion(root, f, index) {
    if (typeof window.PhysicsLabBuildNumericQuestion !== "function") return false;
    const q = window.PhysicsLabBuildNumericQuestion(f.exp.id, questionSeed(f.exp.id));
    if (!q) return false;

    const id = f.exp.id + "-num";
    const done = getPracticeDone(), due = isDue(id);
    const solved = done.has(id) && !due;

    const item = el("article", "practice-item practice-numeric" + (due ? " is-due" : ""), root);
    const head = el("div", "practice-head", item);
    const type = el("span", "practice-type", head);
    type.textContent = "Q" + (index + 1) + " · " + q.type;
    const status = el("span", "practice-status", head);
    status.textContent = solved ? "答對" : "待作答";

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
      btn.setAttribute("aria-expanded", String(!panel.hidden));
    });
    toggle(hintBtn, hint);
    toggle(stepBtn, steps);

    newBtn.addEventListener("click", () => {
      // 換一題＝換種子；已作答狀態一併清掉
      store.set("pl-seed", Math.floor(Math.random() * 2147483647));
      setPracticeDone(id, false);
      renderPractice(f);
    });

    function grade() {
      const raw = input.value.trim().replace(/[，,\s]/g, "");
      const value = Number(raw);
      feedback.hidden = false;
      if (!raw || !isFinite(value)) {
        feedback.classList.remove("is-correct");
        feedback.textContent = "請先輸入一個數值。";
        return;
      }
      // 用相對容差，避免學生因為四捨五入位數不同被判錯
      const tol = q.tolerance || 0.03;
      const ok = Math.abs(value - q.answer) <= Math.abs(q.answer) * tol + 1e-9;
      feedback.classList.toggle("is-correct", ok);
      if (ok) {
        feedback.textContent = "答對了。正確答案 " + fmtNumber(q.answer, 3) + (q.unit ? " " + q.unit : "") +
          "（容差 ±" + (tol * 100).toFixed(0) + "%）";
        status.textContent = "答對";
        setPracticeDone(id, true); noteAnswer(id, true);
        steps.hidden = false;
        stepBtn.setAttribute("aria-expanded", "true");
      } else {
        const off = ((value - q.answer) / q.answer) * 100;
        feedback.textContent = "還不對。你的答案比正確值" + (off > 0 ? "大" : "小") +
          " " + Math.abs(off).toFixed(0) + "%，先檢查單位換算與公式的移項方向。";
        status.textContent = "再試一次";
        noteAnswer(id, false);
      }
    }

    submit.addEventListener("click", grade);
    input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); grade(); } });
    return true;
  }

  function renderPractice(f) {
    const root = $("#practice-list");
    if (!root) return;
    const done = getPracticeDone();
    const answers = getPracticeAnswers();
    root.innerHTML = "";
    const questions = buildPracticeQuestions(f);
    questions.forEach((q, index) => {
      const id = f.exp.id + (q.measured ? "-m" : "-q") + index;      // 換過題目的另外記，舊答案才不會套到新題目上
      const due = isDue(id);
      const item = el("article", "practice-item" + (due ? " is-due" : ""), root);
      const head = el("div", "practice-head", item);
      const type = el("span", "practice-type", head); type.textContent = "Q" + (index + 1) + " · " + q.type;
      const savedAnswer = Number(answers[id]);
      const solved = !due && (savedAnswer === q.correct || done.has(id));
      const selectedAnswer = savedAnswer === q.correct ? savedAnswer : (solved ? q.correct : null);
      const status = el("span", "practice-status", head); status.textContent = solved ? "答對" : "待作答";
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
        option.setAttribute("aria-checked", String(selectedAnswer === choiceIndex));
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
      if (solved) feedback.textContent = "答對了，這個判斷可以帶進下一題。";
      const actions = el("div", "practice-actions", item);
      const hintBtn = el("button", "practice-btn", actions); hintBtn.type = "button"; hintBtn.textContent = "看提示"; hintBtn.setAttribute("aria-expanded", "false");
      const answerBtn = el("button", "practice-btn", actions); answerBtn.type = "button"; answerBtn.textContent = "看解析"; answerBtn.setAttribute("aria-expanded", "false");
      if (q.run) {
        const runBtn = el("button", "practice-btn practice-run", actions); runBtn.type = "button"; runBtn.textContent = "在實驗台上試";
        runBtn.addEventListener("click", q.run);
      }
      const hint = el("div", "practice-detail", item); hint.hidden = true;
      const hintLabel = el("strong", null, hint); hintLabel.textContent = "提示：";
      hint.append(document.createTextNode(q.hint));
      const answer = el("div", "practice-detail", item); answer.hidden = true;
      const answerLabel = el("strong", null, answer); answerLabel.textContent = "解析：";
      answer.append(document.createTextNode(q.answer));
      hintBtn.addEventListener("click", () => {
        hint.hidden = !hint.hidden;
        hintBtn.setAttribute("aria-expanded", String(!hint.hidden));
      });
      answerBtn.addEventListener("click", () => {
        answer.hidden = !answer.hidden;
        answerBtn.setAttribute("aria-expanded", String(!answer.hidden));
      });
      optionButtons.forEach((option, choiceIndex) => option.addEventListener("click", () => {
        if (solved) return;
        optionButtons.forEach(button => {
          button.classList.remove("is-incorrect");
          button.setAttribute("aria-checked", "false");
        });
        option.setAttribute("aria-checked", "true");
        feedback.hidden = false;
        if (choiceIndex !== q.correct) {
          option.classList.add("is-incorrect");
          feedback.classList.remove("is-correct");
          feedback.textContent = "再想想：" + q.hint;
          noteAnswer(id, false);
          return;
        }
        optionButtons.forEach(button => { button.disabled = true; });
        option.classList.add("is-correct");
        feedback.classList.remove("is-incorrect");
        feedback.classList.add("is-correct");
        feedback.textContent = "答對了，這個判斷可以帶進下一題。";
        status.textContent = "答對";
        answer.hidden = false;
        answerBtn.setAttribute("aria-expanded", "true");
        setPracticeAnswer(id, choiceIndex);
        setPracticeDone(id, true); noteAnswer(id, true);
      }));
    });
    // 有隨機計算題的實驗，把它接在選擇題後面當作最後一題
    const numeric = renderNumericQuestion(root, f, questions.length);
    // 改版後已經不存在的題目，從複習清單拿掉，不然會一直說「答錯過」卻找不到那一題
    const all = store.object("pl-review"), live = questions.map((q, i) => f.exp.id + (q.measured ? "-m" : "-q") + i).concat(numeric ? f.exp.id + "-num" : []);
    const gone = Object.keys(all).filter(k => k.replace(/-(?:[qm]\d+|num)$/, "") === f.exp.id && !live.includes(k));
    if (gone.length) { gone.forEach(k => delete all[k]); store.set("pl-review", all); }
    typeset(root);
    updateFinish();
  }

  /* ------------------------------- 章節檢核 ------------------------------- */
  let checkpointState = null, pendingChapterTarget = null;
  function showChapterCheckpoint(mod, nextMod, target) {
    pendingChapterTarget = target;
    if (checkpointState && checkpointState.mod.id === mod.id) { checkpointState.nextMod = nextMod; renderCheckpoint(); return; }
    /*
     * 章節檢核的選項也要洗牌。
     * 題目資料為了撰寫方便常把正解放在第一個（生物、地科版 36 題全部是 A），
     * 直接照順序顯示，學生很快就會發現「檢核一律選 A」，三題等於白考。
     * 與練習題共用同一套「裝置 + 日期」種子：同一天重開順序不變，方便檢討；隔天換一種排列。
     */
    const questions = (MODULE_CHECKPOINTS[mod.id] || []).map((q, i) => {
      const mixed = shuffleAuthoredQuestion({ options: q.choices, correct: q.correct }, "checkpoint:" + mod.id + "#" + i);
      return Object.assign({}, q, { choices: mixed.options, correct: mixed.correct });
    });
    if (!questions || !questions.length) { openExp(pendingChapterTarget); return; }
    checkpointState = { mod, nextMod, questions, index: 0, answers: [], completed: false };
    const root = $("#chapter-checkpoint");
    root.style.setProperty("--checkpoint-color", mod.color);
    root.hidden = false;
    document.body.classList.add("checkpoint-active");
    renderCheckpoint();
    setTimeout(() => $("#checkpoint-panel").focus(), 0);
  }

  function renderCheckpoint() {
    const state = checkpointState;
    const root = $("#checkpoint-content");
    if (!state || !root) return;
    root.innerHTML = "";

    const kicker = el("p", "checkpoint-kicker", root);
    kicker.textContent = "離開前整理 · 模組 " + state.mod.no;
    const title = el("h2", "checkpoint-title", root); title.id = "checkpoint-title";
    title.textContent = state.mod.title + "章節檢核";

    if (state.completed) {
      renderCheckpointResult(root, state);
      return;
    }

    const intro = el("p", "checkpoint-intro", root);
    intro.textContent = "切換到「" + state.nextMod.title + "」前，先用 3 題確認這一章的重點都懂了。";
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
      const index = el("span", "checkpoint-choice-index", button); index.textContent = String.fromCharCode(65 + choiceIndex);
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
      feedback.innerHTML = "<strong>" + (correct ? "答對了。" : "再想一下，這題要看的是：") + "</strong>" + question.explanation;
    }

    const actions = el("div", "checkpoint-actions", root);
    const skip = el("button", "checkpoint-skip", actions); skip.type = "button"; skip.textContent = "略過檢核，繼續";
    skip.addEventListener("click", () => leaveCheckpoint());
    if (selected !== undefined) {
      const next = el("button", "checkpoint-next", actions); next.type = "button";
      next.textContent = state.index === state.questions.length - 1 ? "查看結果" : "下一題";
      next.addEventListener("click", () => {
        if (checkpointState.index < checkpointState.questions.length - 1) {
          checkpointState.index += 1;
        } else {
          checkpointState.completed = true;
          const score = checkpointState.answers.reduce((total, answer, index) => total + (answer === checkpointState.questions[index].correct ? 1 : 0), 0);
          store.set("pl-checkpoint-" + checkpointState.mod.id, { score, total: checkpointState.questions.length, completedAt: new Date().toISOString() });
        }
        renderCheckpoint();
      });
    }
  }

  function renderCheckpointResult(root, state) {
    const score = state.answers.reduce((total, answer, index) => total + (answer === state.questions[index].correct ? 1 : 0), 0);
    const result = el("div", "checkpoint-result-score", root); result.textContent = score;
    const total = el("span", null, result); total.textContent = " / " + state.questions.length;
    const note = el("p", "checkpoint-result-note", root);
    note.textContent = score === state.questions.length
      ? "三題都對，可以往下一章了。"
      : "已記錄本次結果。下面的題目可作為回到這一章時優先複習的起點。";
    const review = el("div", "checkpoint-review", root);
    state.questions.forEach((question, index) => {
      const item = el("div", "checkpoint-review-item", review);
      const correct = state.answers[index] === question.correct;
      item.classList.add(correct ? "correct" : "incorrect");
      item.textContent = (correct ? "已掌握 · " : "待複習 · ") + question.explanation;
    });
    const actions = el("div", "checkpoint-actions", root);
    const next = el("button", "checkpoint-next", actions); next.type = "button";
    next.textContent = "進入「" + state.nextMod.title + "」";
    next.addEventListener("click", () => leaveCheckpoint());
  }

  function leaveCheckpoint() {
    const target = pendingChapterTarget;
    // 略過也要留下記錄，否則每次跨章節都會再被同一組題目攔一次。
    if (checkpointState && !checkpointState.completed) {
      store.set("pl-checkpoint-" + checkpointState.mod.id, { score: null, skipped: true, completedAt: new Date().toISOString() });
    }
    checkpointState = null;
    pendingChapterTarget = null;
    const root = $("#chapter-checkpoint");
    root.hidden = true;
    document.body.classList.remove("checkpoint-active");
    if (target && byId[target]) openExp(target);
  }

  return {
    render: renderPractice, isDue,
    checkpoints: MODULE_CHECKPOINTS, checkpoint: showChapterCheckpoint, leaveCheckpoint,
    get checking() { return !!checkpointState; }
  };
};
