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
      { prompt: "速度－時間グラフで、グラフの傾きはどの物理量を表しますか？", choices: ["変位", "加速度", "平均の速さ", "質量"], correct: 1, explanation: "速度がどれだけ速く変わるかが加速度なので、v-t グラフの傾きは加速度です。変位に対応するのはグラフの下の面積です。" },
      { prompt: "空気抵抗を無視して、質量の違う物体を同じ高さから同時に落とすとどうなりますか？", choices: ["重いほうが先に着く", "軽いほうが先に着く", "同時に着く", "物体の体積による"], correct: 2, explanation: "自由落下の加速度はどれも g です。質量は重力と慣性の両方に効くので、落ちる時間には影響しません。" },
      { prompt: "水平な地面での放物運動は、どの 2 つの独立した運動に分けるとよいですか？", choices: ["水平方向は等速、鉛直方向は等加速度", "水平方向は等加速度、鉛直方向は等速", "どちらの方向も等速", "どちらの方向も円運動"], correct: 0, explanation: "空気抵抗を無視すると、水平方向には合力がなく、鉛直方向は重力だけなので、2 つの方向を別々に考えられます。" }
    ],
    newton: [
      { prompt: "物体が粗い壁に押しつけられて静止しているとき、壁からの静止摩擦力はふつうどうなっていますか？", choices: ["いつも μₛN に等しい", "ちょうど重力とつり合っていて、最大値とは限らない", "必ず 0", "向きは必ず下向き"], correct: 1, explanation: "静止摩擦力は最大摩擦力の範囲内で大きさが変わります。止まっているときは、上向きに重力とつり合っていることが多いです。" },
      { prompt: "運動方程式の F は何を表していますか？", choices: ["いちばん大きい 1 つの力", "物体が受ける合力", "重力", "摩擦力"], correct: 1, explanation: "F = ma の F は、すべての外力のベクトル和です。力を図に描いてから、方向ごとに合力を書きます。" },
      { prompt: "作用と反作用について正しいものはどれですか？", choices: ["どちらも同じ物体にはたらく", "大きさが等しく向きが反対で、別々の物体にはたらく", "打ち消し合うので物体を動かせない", "止まっている物体だけにある"], correct: 1, explanation: "作用と反作用はそれぞれ別の物体にはたらくので、1 つの物体の力の図の中で打ち消し合うことはありません。" }
    ],
    momentum: [
      { prompt: "衝突のあいだに系が受ける外力の力積を無視できるとき、保存されるのはどれですか？", choices: ["それぞれの物体の運動量", "系全体の運動量", "系の運動エネルギー", "それぞれの物体の速度"], correct: 1, explanation: "外力の力積を無視できれば、系全体の運動量は保存されます。物体 1 つ 1 つの運動量や速度は変わってもかまいません。" },
      { prompt: "力－時間グラフの下の面積は何を表しますか？", choices: ["仕事", "運動量", "力積", "仕事率"], correct: 2, explanation: "力積 J = FΔt は運動量の変化 Δp に等しく、F-t グラフではグラフの下の面積になります。" },
      { prompt: "完全非弾性衝突で 2 つの物体がくっついたとき、ふつう正しいのはどれですか？", choices: ["運動量の和も運動エネルギーの和も保存される", "運動量の和だけが保存される", "運動エネルギーの和だけが保存される", "どちらも保存されない"], correct: 1, explanation: "くっつくと運動エネルギーの一部が内部エネルギーや音、変形のエネルギーに変わります。それでも外力を無視できれば、運動量の和は保存されます。" }
    ],
    energy: [
      { prompt: "合力が物体にした仕事は、何の変化に等しいですか？", choices: ["位置エネルギー", "運動エネルギー", "質量", "運動量"], correct: 1, explanation: "仕事と運動エネルギーの関係です。合力がした仕事 = 運動エネルギーの変化。" },
      { prompt: "摩擦があるとき、力学的エネルギーが減るのは、ふつうエネルギーが何に変わったからですか？", choices: ["熱と内部エネルギー", "質量", "電荷", "完全に消えた"], correct: 0, explanation: "エネルギーはなくなりません。摩擦によって、目に見える力学的エネルギーが内部エネルギーや音など、取り出しにくい形に変わります。" },
      { prompt: "保存力だけがはたらくとき、物体が高い所からすべり下りるとどうなりますか？", choices: ["位置エネルギーが増え、運動エネルギーが減る", "位置エネルギーが減り、運動エネルギーが増え、力学的エネルギーの和は変わらない", "力学的エネルギーの和は必ず増える", "速度は変わらない"], correct: 1, explanation: "重力による位置エネルギーが運動エネルギーに変わります。保存力以外の力が仕事をしなければ、2 つの和は一定です。" }
    ],
    gravity: [
      { prompt: "円運動の「向心力」の意味として最も正しいものはどれですか？", choices: ["別にある新しい力", "中心を向く実際の力の合力", "いつも重力に等しい", "いつも速度と同じ向き"], correct: 1, explanation: "向心力は別の種類の力ではなく、「向心加速度を生む合力」の呼び名です。張力、摩擦力、重力などがその役をします。" },
      { prompt: "人工衛星が地球のまわりを回るとき、向心力のおもなもとは何ですか？", choices: ["エンジンの推力", "地球の万有引力", "遠心力", "空気抵抗"], correct: 1, explanation: "衛星はずっと地球に向かって落ち続けていて、万有引力が速度の向きを変えることで軌道になります。" },
      { prompt: "2 つの物体の距離を 2 倍にすると、万有引力の大きさははじめの何倍になりますか？", choices: ["2 倍", "1/2", "1/4", "4 倍"], correct: 2, explanation: "万有引力は距離の 2 乗に反比例します（F ∝ 1/r²）。距離が 2 倍になると、力は 4 分の 1 になります。" }
    ],
    shm: [
      { prompt: "単振動のつり合いの位置にはどんな特徴がありますか？", choices: ["速度は必ず 0", "復元力が 0", "位置エネルギーが必ず最大", "加速度が必ず最大"], correct: 1, explanation: "つり合いの位置は復元力が 0 になる位置です。ここを通るとき、速さはふつう最大になります。" },
      { prompt: "理想的なばね振り子の周期は T = 2π√(m/k) です。振幅が小さいとき、周期に関係しないのはどれですか？", choices: ["質量", "ばね定数", "振幅", "m と k の比"], correct: 2, explanation: "理想的な単振動では、周期は質量とばね定数で決まり、振幅を変えても周期は変わりません。" },
      { prompt: "強制振動で共振が起こりやすい条件はどれですか？", choices: ["外から加える振動数が固有振動数に近い", "振幅が 0", "外力がまったくない", "質量が無限に大きい"], correct: 0, explanation: "外力がエネルギーを与えるリズムが固有振動数に近いと、エネルギーが効率よくたまり、振幅が大きくなります。" }
    ],
    thermal: [
      { prompt: "温度の違う 2 つの物体を接触させると、熱は自然にどちら向きに移りますか？", choices: ["低温から高温", "高温から低温", "必ず両方向に同じだけ", "温度とは関係ない"], correct: 1, explanation: "外から仕事を加えなければ、エネルギーは熱として高温の物体から低温の物体へ移り、熱平衡になるまで続きます。" },
      { prompt: "温度と熱量の違いを最もよく表しているのはどれですか？", choices: ["どちらもエネルギーの単位", "温度は状態を表し、熱量は温度差によって移るエネルギー", "熱量は固体にしかない", "温度が高いほど質量は必ず大きい"], correct: 1, explanation: "温度は系の状態を表す量で、熱量はエネルギーが系の境界をこえて移る形の 1 つです。" },
      { prompt: "純物質がとけたり沸騰したりしているあいだ、熱を吸収し続けても温度はふつうどうなりますか？", choices: ["上がり続ける", "下がり続ける", "ほぼ一定", "必ず 0 になる"], correct: 2, explanation: "状態変化のあいだに吸収したエネルギーは、おもに分子の並び方や分子間の位置エネルギーを変えるのに使われます。これを潜熱といいます。" }
    ],
    waves: [
      { prompt: "波の速さ、振動数、波長の関係式はどれですか？", choices: ["v = fλ", "v = f/λ", "v = λ/f", "f = vλ"], correct: 0, explanation: "1 秒間に f 個の波長分が通り、1 波長の長さが λ なので、波の速さは v = fλ です。" },
      { prompt: "同じひもの張力と線密度を変えずに波源の振動数を変えたとき、変わらないのはどれですか？", choices: ["波の速さ", "波長", "周期", "節の数"], correct: 0, explanation: "波の速さは媒質の性質で決まります。振動数を上げると、v = fλ を保つように波長が短くなります。" },
      { prompt: "同位相で振幅の近い 2 つの波が同じ場所で出会うと、何が起こりやすいですか？", choices: ["強め合う干渉で振幅が大きくなる", "完全に消えた", "波が止まる", "振動数が 0 になる"], correct: 0, explanation: "同位相なら山と山、谷と谷が重なって変位が足し合わされ、強め合います。" }
    ],
    optics: [
      { prompt: "光が空気からガラスに斜めに入ると、屈折した光はふつうどうなりますか？", choices: ["法線から遠ざかる", "法線に近づく", "境界面に沿って進む", "進まなくなる"], correct: 1, explanation: "屈折率の大きい媒質に入ると光の速さが小さくなり、屈折の法則から屈折角が小さくなるので、法線に近づきます。" },
      { prompt: "二重スリットの干渉じまの間隔 Δy に比例するのはどれですか？", choices: ["スリットの間隔 d", "スクリーンまでの距離 L", "スリットの数", "光の強さ"], correct: 1, explanation: "Δy = λL/d なので、スクリーンが遠いほど、また波長が長いほど、しまの間隔は広くなります。" },
      { prompt: "凸レンズで遠くの物体の像を紙のスクリーンに映したとき、像はふつうどうなっていますか？", choices: ["正立の虚像", "倒立の実像", "像はできない", "色のついた影だけ"], correct: 1, explanation: "スクリーンに映せるのは必ず実像です。凸レンズで遠くの物体にピントを合わせると倒立の実像ができます。" }
    ],
    electric: [
      { prompt: "直列回路で、それぞれの部品を流れる電流の大きさはふつうどうなっていますか？", choices: ["同じ", "抵抗に比例する", "すべて 0", "分岐点を通るたびに増える"], correct: 0, explanation: "直列回路は道が 1 本だけなので、定常状態ではどの断面を 1 秒間に通る電荷も同じで、電流は等しくなります。" },
      { prompt: "オームの法則が成り立つ抵抗で、電圧と電流の関係はどれですか？", choices: ["V = IR", "V = I/R", "V = R/I", "U と I は関係ない"], correct: 0, explanation: "温度などの条件がほぼ一定なら、電圧 V は電流 I に比例し、比例定数が抵抗 R です。" },
      { prompt: "電圧計を回路に正しくつなぐには、ふつうどうしますか？", choices: ["測りたい部品と直列につなぐ", "測りたい部品と並列につなぐ", "電源の両端に直接つなぐ", "どこにつないでも同じ"], correct: 1, explanation: "電圧計は両端の電位差を測る器具で、内部抵抗がとても大きいので、測りたい部品の両端に並列につなぎます。" }
    ],
    magnetism: [
      { prompt: "導体に誘導起電力が生じるために必要な条件はどれですか？", choices: ["磁束が変化する", "磁場が止まっていて相対運動もない", "抵抗が 0", "導体が閉じた回路になっていない"], correct: 0, explanation: "ファラデーの電磁誘導の法則から、誘導起電力は磁束の変化から生じます。閉じた回路になっていれば、測れる誘導電流が流れます。" },
      { prompt: "レンツの法則が表している誘導電流の向きはどれですか？", choices: ["いつも元の磁束の変化を強める", "磁束の変化を妨げる", "磁場の向きとは関係ない", "いつも時計回り"], correct: 1, explanation: "誘導の効果は、その原因になった磁束の変化に逆らう向きに生じます。これはエネルギー保存則の表れです。" },
      { prompt: "一様な磁場の中で電流が流れる導線が受ける力は F = BIL sinθ です。最大になるのはいつですか？", choices: ["導線が磁場と平行", "導線が磁場と垂直", "電流が 0", "磁場が 0"], correct: 1, explanation: "sin 90° = 1 なので、電流の向きが磁場と垂直のとき、電流が磁場から受ける力が最大になります。" }
    ],
    modern: [
      { prompt: "光電効果で、光をいくら強くしても電子が飛び出さないのは、どんなときですか？", choices: ["振動数が限界振動数より小さい", "振動数が限界振動数より大きい", "金属の表面がなめらか", "電子の数が多すぎる"], correct: 0, explanation: "光子 1 個のエネルギーは E = hf です。振動数が限界振動数より小さいと、光子 1 個のエネルギーが仕事関数に届かないので、光子がいくら多くても電子は飛び出しません。" },
      { prompt: "原子のスペクトルがとびとびの線になることは、何を最もよく表していますか？", choices: ["エネルギー準位がとびとびであること", "エネルギーはすべて連続", "光の速さが色によって大きく違う", "電子が完全に止まっている"], correct: 0, explanation: "電子は決まったエネルギー準位のあいだでしか移れないので、吸収・放出する光子のエネルギーもとびとびの値になります。" },
      { prompt: "放射性崩壊について正しいものはどれですか？", choices: ["どの原子も決まった時刻に崩壊する", "1 回の崩壊を正確に予測できる", "たくさんの原子は、予測できる半減期の統計的な規則にしたがう", "試料の量を 2 倍にすると半減期も 2 倍になる"], correct: 2, explanation: "1 個の原子がいつ崩壊するかはランダムですが、たくさん集まると、安定した指数関数的な減少と半減期が現れます。" }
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
      if (state === "due") note.textContent = "今日は復習の日です。まずは自力で解いてみてください。";
      if (state === "tomorrow") note.textContent = "明日もう一度解く問題です。";
      if (state === "scheduled") note.textContent = "次の復習 " + r.d.slice(5).replace("-", "/");
      if (complete) note.textContent = "自力で3回連続正解。復習は完了です。";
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
    if (value && near(-q.answer)) return "絶対値はほぼ合っています。符号を確認してください。";
    if (exp === "pendulum" || exp === "spring") {
      if (near(q.answer / (2 * Math.PI))) return "平方根の部分に近い値です。周期を求めるには、さらに 2π を掛けます。";
      if (near(q.answer / 2)) return "一方の端から反対の端までは半周期です。元の端に戻るまでが1周期です。";
    }
    if (exp === "shm-energy") {
      if (near(q.answer * 10000)) return "振幅を cm から m に換算してから2乗します。";
      if (near(q.answer * 2)) return "伸びに比例して力が増えます。力と伸びのグラフの下は三角形なので、面積を求めるときは2で割ります。";
    }
    if (exp === "wire-resistivity" && near(q.answer / 4)) return "断面積には半径を使います。問題の値は直径なので、2で割ってから2乗します。";
    if (exp === "lens-focal-measurement" && near(1 / q.answer)) return "1/q に近い値です。もう一度逆数を取ると像までの距離になります。";
    if (exp === "resonance-tube-sound-speed" && near(q.answer / 4)) return "最初に共鳴するとき、気柱の長さは波長の4分の1です。";
    const direction = value > q.answer ? "値が大きすぎます。" : "値が小さすぎます。";
    if (Math.abs(value - q.answer) <= Math.abs(q.answer) * 0.1) return direction + "あと少しです。途中の計算で桁数を多めに残してみてください。";
    return direction + (q.hint || "単位の換算と式の移項を確認してください。");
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
    status.textContent = solved ? "正解" : "未回答";
    const record = reviewFor(item, id);

    const prompt = el("p", "practice-question", item);
    prompt.textContent = q.prompt;

    const row = el("div", "numeric-row", item);
    const input = el("input", "numeric-input", row);
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.placeholder = "計算した値を入力";
    input.setAttribute("aria-label", "解答欄");
    if (q.unit) { const unit = el("span", "numeric-unit", row); unit.textContent = q.unit; }
    const submit = el("button", "numeric-submit", row);
    submit.type = "button"; submit.textContent = "答え合わせ";

    const feedback = el("p", "practice-feedback" + (solved ? " is-correct" : ""), item);
    feedback.setAttribute("aria-live", "polite");
    feedback.hidden = !solved;
    if (solved) feedback.textContent = "正解です。答えは " + fmtNumber(q.answer, 3) + (q.unit ? " " + q.unit : "");

    const actions = el("div", "practice-actions", item);
    const hintBtn = el("button", "practice-btn", actions);
    hintBtn.type = "button"; hintBtn.textContent = "ヒントを見る"; hintBtn.setAttribute("aria-expanded", "false");
    const stepBtn = el("button", "practice-btn", actions);
    stepBtn.type = "button"; stepBtn.textContent = "解き方を順に見る"; stepBtn.setAttribute("aria-expanded", "false");
    const newBtn = el("button", "practice-btn", actions);
    newBtn.type = "button"; newBtn.textContent = "別の問題";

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
        feedback.textContent = "先に数値を入力してください。";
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
        feedback.textContent = "正解です。答えは " + fmtNumber(q.answer, 3) + (q.unit ? " " + q.unit : "") +
          "（許容誤差 ±" + (tol * 100).toFixed(0) + "%）";
        status.textContent = "正解";
        steps.hidden = false;
        stepBtn.setAttribute("aria-expanded", "true");
      } else {
        feedback.textContent = numberHint(f.exp.id, q, value);
        hint.hidden = true; hintBtn.setAttribute("aria-expanded", "false");
        status.textContent = "もう一度試そう";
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
      const status = el("span", "practice-status", head); status.textContent = solved ? "正解" : "未回答";
      const record = reviewFor(item, id);
      const prompt = el("p", "practice-question", item);
      prompt.textContent = q.prompt;
      if (q.formula) {
        // 公式是題幹的輔助行，不能蓋掉題目本身問什麼
        const formula = el("span", "practice-formula", prompt); formula.innerHTML = q.formula;
      }
      const choices = el("div", "practice-options", item);
      choices.setAttribute("role", "radiogroup");
      choices.setAttribute("aria-label", "第 " + (index + 1) + " 問の選択肢");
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
      if (solved) feedback.textContent = "正解です。";
      const actions = el("div", "practice-actions", item);
      const hintBtn = el("button", "practice-btn practice-ask", actions); hintBtn.type = "button"; hintBtn.textContent = "ヒントを見る"; hintBtn.setAttribute("aria-expanded", "false");
      const answerBtn = el("button", "practice-btn practice-ask", actions); answerBtn.type = "button"; answerBtn.textContent = "解説を見る"; answerBtn.setAttribute("aria-expanded", String(solved));
      if (q.run) {
        const runBtn = el("button", "practice-btn practice-run", actions); runBtn.type = "button"; runBtn.textContent = "実験台で試す";
        runBtn.addEventListener("click", q.run);
      }
      const hint = el("div", "practice-detail", item); hint.hidden = true;
      const hintLabel = el("strong", null, hint); hintLabel.textContent = "ヒント：";
      hint.append(document.createTextNode(q.hint));
      const answer = el("div", "practice-detail practice-why", item); answer.hidden = !solved;
      const answerLabel = el("strong", null, answer); answerLabel.textContent = "解説：";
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
          status.textContent = "もう一度試そう";
          feedback.classList.remove("is-correct");
          feedback.textContent = excluded.size === 1 ? "もう一度考えてみよう：" + q.hint :
            excluded.size === optionButtons.length - 1 ? "残りは1つです。なぜそれが正しいのか、説明してから選んでください。" :
            q.run ? "「実験台で試す」で値を観察してから、残った選択肢を比べてください。" : "選択肢を2つ除外しました。ヒントを使って残りの選択肢を説明してみてください。";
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
        feedback.textContent = excluded.size ? "解き直して正解です。" : item.dataset.helped ? "正解です。次はヒントなしで試してみてください。" : "正解です。";
        status.textContent = "正解";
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
    kicker.textContent = (state.record ? "復習 · 単元 " : "次へ進む前のまとめ · 単元 ") + state.mod.no;
    const title = el("h2", "checkpoint-title", root); title.id = "checkpoint-title";
    title.textContent = state.mod.title + " 単元チェック";
    panel.focus({ preventScroll: true });

    if (state.completed) {
      renderCheckpointResult(root, state);
      return;
    }

    const intro = el("p", "checkpoint-intro", root);
    intro.textContent = state.record || !state.nextMod ? "解き直しても初回の点数は記録に残ります。" :
      "「" + state.nextMod.title + "」に進む前に、3 問でこの単元のポイントを確認します。";
    const progress = el("div", "checkpoint-progress", root);
    const progressLabel = el("span", null, progress); progressLabel.textContent = "第 " + (state.index + 1) + " / " + state.questions.length + " 問";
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
      el("strong", null, feedback).textContent = correct ? "正解です。" : "正解は「" + question.choices[question.correct] + "」。";
      feedback.append(document.createTextNode(question.explanation));
    }

    const actions = el("div", "checkpoint-actions", root);
    const skip = el("button", "checkpoint-skip", actions); skip.type = "button";
    skip.textContent = !state.target ? "トップへ戻る" : state.record ? "復習を終了して進む" : "チェックを飛ばして進む";
    skip.addEventListener("click", () => leaveCheckpoint());
    if (selected !== undefined) {
      const next = el("button", "checkpoint-next", actions); next.type = "button";
      next.textContent = state.index === state.questions.length - 1 ? "結果を見る" : "次の問題";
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
    note.textContent = (reviewedAt ? "初回 " + firstScore + " / " + count + " · " : "") +
      (missed.length ? "「要復習」の問題をもう一度解いてみてください。" : "この単元の3問はすべて正解です。");
    const review = el("div", "checkpoint-review", root);
    state.questions.forEach((question, index) => {
      const item = el("div", "checkpoint-review-item", review);
      const correct = state.answers[index] === question.correct;
      item.classList.add(correct ? "correct" : "incorrect");
      el("strong", null, item).textContent = (correct ? "できた · " : "要復習 · ") + question.prompt;
      if (!correct) el("span", null, item).textContent = "あなたの解答「" + question.choices[state.answers[index]] +
        "」→ 正解「" + question.choices[question.correct] + "」";
      item.append(document.createTextNode(question.explanation));
    });
    const actions = el("div", "checkpoint-actions", root);
    if (missed.length) {
      const retry = el("button", "checkpoint-retry", actions); retry.type = "button";
      retry.textContent = "間違えた問題を解き直す" + " (" + missed.length + ")";
      retry.addEventListener("click", () => { startRound(state); renderCheckpoint(); });
    }
    const next = el("button", "checkpoint-next", actions); next.type = "button";
    next.textContent = state.nextMod ? "次へ：「" + state.nextMod.title + "」" : "トップへ戻る";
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
