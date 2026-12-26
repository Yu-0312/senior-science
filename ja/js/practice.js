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
      { prompt: "速度－時間グラフで、グラフの傾きはどの物理量を表しますか？", choices: ["変位", "加速度", "平均の速さ", "質量"], correct: 1, explanation: "速度がどれだけ速く変わるかが加速度なので、v-t グラフの傾きは加速度です。変位に対応するのはグラフの下の面積です。" },
      { prompt: "空気抵抗を無視して、質量の違う物体を同じ高さから同時に落とすとどうなりますか？", choices: ["重いほうが先に着く", "軽いほうが先に着く", "同時に着く", "物体の体積による"], correct: 2, explanation: "自由落下の加速度はどれも g です。質量は重力と慣性の両方に効くので、落ちる時間には影響しません。" },
      { prompt: "水平な地面での放物運動は、どの 2 つの独立した運動に分けるとよいですか？", choices: ["水平方向は等速、鉛直方向は等加速度", "水平方向は等加速度、鉛直方向は等速", "どちらの方向も等速", "どちらの方向も円運動"], correct: 0, explanation: "空気抵抗を無視すると、水平方向には合力がなく、鉛直方向は重力だけなので、2 つの方向を別々に考えられます。" }
    ],
    newton: [
      { prompt: "物体が粗い壁に押しつけられて静止しているとき、壁からの静止摩擦力はふつうどうなっていますか？", choices: ["いつも μsN に等しい", "ちょうど重力とつり合っていて、最大値とは限らない", "必ず 0", "向きは必ず下向き"], correct: 1, explanation: "静止摩擦力は最大摩擦力の範囲内で大きさが変わります。止まっているときは、上向きに重力とつり合っていることが多いです。" },
      { prompt: "運動方程式の F は何を表していますか？", choices: ["いちばん大きい 1 つの力", "物体が受ける合力", "重力", "摩擦力"], correct: 1, explanation: "F = ma の F は、すべての外力のベクトル和です。力を図に描いてから、方向ごとに合力を書きます。" },
      { prompt: "作用と反作用について正しいものはどれですか？", choices: ["どちらも同じ物体にはたらく", "大きさが等しく向きが反対で、別々の物体にはたらく", "打ち消し合うので物体を動かせない", "止まっている物体だけにある"], correct: 1, explanation: "作用と反作用はそれぞれ別の物体にはたらくので、1 つの物体の力の図の中で打ち消し合うことはありません。" }
    ],
    momentum: [
      { prompt: "衝突のあいだに系が受ける外力の力積を無視できるとき、保存されるのはどれですか？", choices: ["それぞれの物体の運動量", "系全体の運動量", "系の運動エネルギー", "それぞれの物体の速度"], correct: 1, explanation: "外力の力積を無視できれば、系全体の運動量は保存されます。物体 1 つ 1 つの運動量や速度は変わってもかまいません。" },
      { prompt: "力－時間グラフの下の面積は何を表しますか？", choices: ["仕事", "運動量", "力積", "仕事率"], correct: 2, explanation: "力積 J = FΔt は運動量の変化 Δp に等しく、F-t グラフではグラフの下の面積になります。" },
      { prompt: "完全非弾性衝突で 2 つの物体がくっついたとき、ふつう正しいのはどれですか？", choices: ["運動量の和も運動エネルギーの和も保存される", "運動量の和だけが保存される", "運動エネルギーの和だけが保存される", "どちらも保存されない"], correct: 1, explanation: "くっつくと運動エネルギーの一部が内部エネルギーや音、変形のエネルギーに変わります。それでも外力を無視できれば、運動量の和は保存されます。" }
    ],
    energy: [
      { prompt: "物体にされた仕事の合計は、どの量の変化に等しいですか？", choices: ["位置エネルギー", "運動エネルギー", "質量", "運動量"], correct: 1, explanation: "仕事と運動エネルギーの関係 W = ΔK から、合力がした仕事がそのまま運動エネルギーの変化になります。" },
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
      { prompt: "オームの法則が成り立つ抵抗で、電圧と電流の関係はどれですか？", choices: ["U = IR", "U = I/R", "U = R/I", "U と I は関係ない"], correct: 0, explanation: "温度などの条件がほぼ一定なら、電圧 U は電流 I に比例し、比例定数が抵抗 R です。" },
      { prompt: "電圧計を回路に正しくつなぐには、ふつうどうしますか？", choices: ["測りたい部品と直列につなぐ", "測りたい部品と並列につなぐ", "電源の両端に直接つなぐ", "どこにつないでも同じ"], correct: 1, explanation: "電圧計は両端の電位差を測る器具で、内部抵抗がとても大きいので、測りたい部品の両端に並列につなぎます。" }
    ],
    magnetism: [
      { prompt: "導体に誘導起電力が生じるために必要な条件はどれですか？", choices: ["磁束が変化する", "磁場が止まっていて相対運動もない", "抵抗が 0", "導体が閉じた回路になっていない"], correct: 0, explanation: "ファラデーの電磁誘導の法則から、誘導起電力は磁束の変化から生じます。閉じた回路になっていれば、測れる誘導電流が流れます。" },
      { prompt: "レンツの法則が表している誘導電流の向きはどれですか？", choices: ["いつも元の磁束の変化を強める", "磁束の変化を妨げる", "磁場の向きとは関係ない", "いつも時計回り"], correct: 1, explanation: "誘導の効果は、その原因になった磁束の変化に逆らう向きに生じます。これはエネルギー保存則の表れです。" },
      { prompt: "一様な磁場の中で電流が流れる導線が受ける力は F = BIL sinθ です。最大になるのはいつですか？", choices: ["導線が磁場と平行", "導線が磁場と垂直", "電流が 0", "磁場が 0"], correct: 1, explanation: "sin 90° = 1 なので、電流の向きが磁場と垂直のとき、電流が磁場から受ける力が最大になります。" }
    ],
    modern: [
      { prompt: "光電効果で、光を強くしても電子が飛び出さないのはどんなときですか？", choices: ["振動数が限界振動数より小さい", "振動数が限界振動数より大きい", "金属の表面がなめらか", "電子の数が多すぎる"], correct: 0, explanation: "光子 1 個のエネルギーは E = hf です。振動数が限界値より小さいと、どの光子も仕事関数をこえるエネルギーを持ちません。" },
      { prompt: "原子のスペクトルがとびとびの線になることは、何を最もよく表していますか？", choices: ["エネルギー準位がとびとびであること", "エネルギーはすべて連続", "光の速さが色によって大きく違う", "電子が完全に止まっている"], correct: 0, explanation: "電子は決まったエネルギー準位のあいだでしか移れないので、吸収・放出する光子のエネルギーもとびとびの値になります。" },
      { prompt: "放射性崩壊について正しいものはどれですか？", choices: ["どの原子も決まった時刻に崩壊する", "1 回の崩壊を正確に予測できる", "たくさんの原子は、予測できる半減期の統計的な規則にしたがう", "試料の量を 2 倍にすると半減期も 2 倍になる"], correct: 2, explanation: "1 個の原子がいつ崩壊するかはランダムですが、たくさん集まると、安定した指数関数的な減少と半減期が現れます。" }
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
    while (picked.length < count) picked.push("この現象は、実験で測っている物理量とは直接関係しません。");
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
      bridge.observe || "ほかの条件は変えずに 1 つの量だけを変え、測定値とグラフの変化を見比べます。",
      methodDistractors,
      f.order + 2
    );
    return measured.concat([
      {
        type: "選択問題 · 考え方",
        prompt: "「" + exp.title + "」の考え方を最もよく説明しているのはどれですか？",
        options: conceptChoices.options,
        correct: conceptChoices.correct,
        hint: "シミュレーションでは一度に 1 本のスライダーだけを動かします。まず測定値を見て、次にグラフの傾き、面積、ピークが一緒に変わるかを見ます。",
        answer: "パラメータの変化をこの考え方に結びつけます：" + core + "。結果が違って見えるときは、たいてい固定し忘れた条件がもう 1 つあります。"
      },
      {
        type: "選択問題 · どの実験の結論か",
        prompt: "4 人がそれぞれ「シミュレーションを見てわかったこと」を 1 文で書きました。「" + exp.title + "」の結果から言えるのは 1 つだけです。どれですか？",
        options: claimChoices.options,
        correct: claimChoices.correct,
        hint: "それぞれの文の「何が原因で、何が起きるか」に印をつけてから、シミュレーションで実際に測った関係と比べます。",
        answer: "この実験から言えるのは「" + support + "」です。ほかの文も物理としては正しいのですが、別の実験の結論なので、ここには当てはまりません。"
      },
      {
        type: "選択問題 · 観察の進め方",
        prompt: "「" + exp.title + "」のシミュレーションで関係をはっきり見るには、どの手順が最も適していますか？",
        options: methodChoices.options,
        correct: methodChoices.correct,
        hint: "よい観察では、まず条件をそろえ、一度に 1 つの量だけを変えて、測定値やグラフの変化を記録して比べます。",
        answer: "この単元のおすすめの手順：" + (bridge.observe || "ほかの条件は変えずに 1 つの量だけを変え、測定値とグラフの変化を見比べます。") + " ほかの選択肢はほかのテーマ（光や電気回路など）では正しい方法ですが、この実験に使うとちがうものを測ってしまいます。"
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
    status.textContent = solved ? "正解" : "未回答";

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
        feedback.textContent = "先に数値を入力してください。";
        return;
      }
      // 用相對容差，避免學生因為四捨五入位數不同被判錯
      const tol = q.tolerance || 0.03;
      const ok = Math.abs(value - q.answer) <= Math.abs(q.answer) * tol + 1e-9;
      feedback.classList.toggle("is-correct", ok);
      if (ok) {
        feedback.textContent = "正解です。答えは " + fmtNumber(q.answer, 3) + (q.unit ? " " + q.unit : "") +
          "（許容誤差 ±" + (tol * 100).toFixed(0) + "%）";
        status.textContent = "正解";
        setPracticeDone(id, true); noteAnswer(id, true);
        steps.hidden = false;
        stepBtn.setAttribute("aria-expanded", "true");
      } else {
        const off = ((value - q.answer) / q.answer) * 100;
        feedback.textContent = "まだ違います。正しい値より" + (off > 0 ? "大きく" : "小さく") +
          " " + Math.abs(off).toFixed(0) + "% ずれています。単位の換算と式の変形の向きを確かめてください。";
        status.textContent = "もう一度";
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
      const status = el("span", "practice-status", head); status.textContent = solved ? "正解" : "未回答";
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
      if (solved) feedback.textContent = "正解です。この判断は次の問題にも使えます。";
      const actions = el("div", "practice-actions", item);
      const hintBtn = el("button", "practice-btn", actions); hintBtn.type = "button"; hintBtn.textContent = "ヒントを見る"; hintBtn.setAttribute("aria-expanded", "false");
      const answerBtn = el("button", "practice-btn", actions); answerBtn.type = "button"; answerBtn.textContent = "解説を見る"; answerBtn.setAttribute("aria-expanded", "false");
      if (q.run) {
        const runBtn = el("button", "practice-btn practice-run", actions); runBtn.type = "button"; runBtn.textContent = "実験台で試す";
        runBtn.addEventListener("click", q.run);
      }
      const hint = el("div", "practice-detail", item); hint.hidden = true;
      const hintLabel = el("strong", null, hint); hintLabel.textContent = "ヒント：";
      hint.append(document.createTextNode(q.hint));
      const answer = el("div", "practice-detail", item); answer.hidden = true;
      const answerLabel = el("strong", null, answer); answerLabel.textContent = "解説：";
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
          feedback.textContent = "もう一度考えてみよう：" + q.hint;
          noteAnswer(id, false);
          return;
        }
        optionButtons.forEach(button => { button.disabled = true; });
        option.classList.add("is-correct");
        feedback.classList.remove("is-incorrect");
        feedback.classList.add("is-correct");
        feedback.textContent = "正解です。この判断は次の問題にも使えます。";
        status.textContent = "正解";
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
    kicker.textContent = "次へ進む前のまとめ · 単元 " + state.mod.no;
    const title = el("h2", "checkpoint-title", root); title.id = "checkpoint-title";
    title.textContent = state.mod.title + " 単元チェック";

    if (state.completed) {
      renderCheckpointResult(root, state);
      return;
    }

    const intro = el("p", "checkpoint-intro", root);
    intro.textContent = "「" + state.nextMod.title + "」に進む前に、3 問でこの単元のポイントを確認します。";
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
      feedback.innerHTML = "<strong>" + (correct ? "正解です。" : "もう一度考えてみよう。この問題で見るところは：") + "</strong>" + question.explanation;
    }

    const actions = el("div", "checkpoint-actions", root);
    const skip = el("button", "checkpoint-skip", actions); skip.type = "button"; skip.textContent = "チェックを飛ばして進む";
    skip.addEventListener("click", () => leaveCheckpoint());
    if (selected !== undefined) {
      const next = el("button", "checkpoint-next", actions); next.type = "button";
      next.textContent = state.index === state.questions.length - 1 ? "結果を見る" : "次の問題";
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
      ? "3 問とも正解です。次の単元に進めます。"
      : "今回の結果を記録しました。下の問題は、この単元に戻ってきたときの復習の手がかりになります。";
    const review = el("div", "checkpoint-review", root);
    state.questions.forEach((question, index) => {
      const item = el("div", "checkpoint-review-item", review);
      const correct = state.answers[index] === question.correct;
      item.classList.add(correct ? "correct" : "incorrect");
      item.textContent = (correct ? "できた · " : "要復習 · ") + question.explanation;
    });
    const actions = el("div", "checkpoint-actions", root);
    const next = el("button", "checkpoint-next", actions); next.type = "button";
    next.textContent = "次へ：「" + state.nextMod.title + "」";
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
