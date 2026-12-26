/*
 * question-bank.js — 練習題庫的共用部分：題目怎麼登記、每次數值都不同的計算題
 *
 * 226 個實驗、493 題全部是逐題寫的，依模組分檔放在 js/questions/<模組>.js，
 * 打開那個模組的實驗才下載（以前整份題庫 41 KB 一次下載，而且有 185 個實驗沒有專屬題目）。
 * 寫題的原則：
 *   1. 誘答選項要對應真實的迷思概念，或常見的計算失誤，而不是隨便寫錯。
 *   2. 至少有一題要動手算、推倍數或讀圖，不能只靠語感。
 *   3. 解析要說明「為什麼那個選項會吸引人」，而不只是重述正確答案。
 *   4. 解析、提示不可以用「選項 A」「第一個」指稱選項：顯示時順序會換。
 * tools/tests/bank-test.js 會檢查格式，並且把計算題重新算一遍。
 */
(function () {
  "use strict";

  const bank = {};
  /* 正解在檔案裡固定寫第一個。學習單照順序印、不會洗牌，所以登記時先移到一個固定、但每題不同的位置 */
  const placeOf = key => { let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ (h >>> 13)) >>> 0) % 4; };
  window.PhysicsLabQuestions = {
    add(items) {
      Object.keys(items).forEach(id => {
        bank[id] = items[id].map(([prompt, list, answer, hint, type, formula], i) => {
          const correct = placeOf(id + i), options = list.slice(1);
          options.splice(correct, 0, list[0]);
          return { type: type || "考え方の問題", prompt, formula, options, correct, hint, answer };
        });
      });
    }
  };

  /* =========================================================================
     隨機化計算題（Physics Aviary 式）

     選擇題再怎麼寫，學生都可能靠刪去法過關；而且同學之間答案一樣，
     很容易互相對答案而不是自己算。這一組題目每次開啟時數值都不同，
     學生必須真的動筆算出一個數字並輸入，系統以相對容差判斷對錯。

     每題提供 generate(rand)：
       · rand(min, max, step) 產生這次的題目數值
       · 回傳 { values, answer, unit, tolerance, prompt, steps }
     steps 是逐步解法，只有在學生答對或主動要求時才顯示。
     ========================================================================= */
  const numericBank = {
    "pendulum-measure-g": {
      type: "計算問題 · 毎回数値が変わる",
      unit: "m/s²",
      tolerance: 0.03,
      hint: "まず「全体の時間 ÷ 回数」で 1 回の周期 T を求め、それから T = 2π√(L/g) を g について解く。",
      generate(rand) {
        const L = rand(0.40, 1.20, 0.05);
        const n = rand(10, 30, 5);
        const g = 9.80;
        const T = 2 * Math.PI * Math.sqrt(L / g);
        const total = T * n;
        return {
          prompt: "ある生徒が単振り子の長さを " + L.toFixed(2) + " m にして、" + n +
            " 回の往復にかかる時間を測ると " + total.toFixed(2) + " s でした。このデータから重力加速度 g を求めなさい。",
          answer: g,
          steps: [
            "1 回の周期 T = " + total.toFixed(2) + " ÷ " + n + " = " + T.toFixed(4) + " s",
            "T = 2π√(L/g) を 2 乗すると T² = 4π²L/g",
            "移項して g = 4π²L / T² = 4π² × " + L.toFixed(2) + " ÷ " + T.toFixed(4) + "² ",
            "g ≈ " + g.toFixed(2) + " m/s²"
          ]
        };
      }
    },

    "incline-friction-coefficient": {
      type: "計算問題 · 毎回数値が変わる",
      unit: "",
      tolerance: 0.03,
      hint: "摩擦角の正接が静止摩擦係数。質量は使わない条件。",
      generate(rand) {
        const deg = rand(14, 40, 1);
        const mass = rand(0.4, 2.4, 0.2);
        const mu = Math.tan(deg * Math.PI / 180);
        return {
          prompt: "質量 " + mass.toFixed(1) + " kg の木片を、傾きを変えられる斜面に置きます。斜面をゆっくり持ち上げると、傾きが " +
            deg + "° になったとき木片がすべり出しました。この面の静止摩擦係数 μs を求めなさい。",
          answer: mu,
          steps: [
            "すべり出す直前：mg sinθ_c = μₛ · mg cosθ_c",
            "両辺の m と g が消える → μₛ = tanθ_c（だから " + mass.toFixed(1) + " kg は使わない条件）",
            "μₛ = tan " + deg + "° ≈ " + mu.toFixed(3)
          ]
        };
      }
    },

    "wire-resistivity": {
      type: "計算問題 · 毎回数値が変わる",
      unit: "Ω",
      tolerance: 0.04,
      hint: "まず直径から断面積 A = π(d/2)² を求める。mm を m に直すことに注意して、R = ρℓ/A に代入する。",
      generate(rand) {
        const len = rand(0.5, 2.5, 0.1);
        const dmm = rand(0.3, 1.0, 0.1);
        const rho = 1.10e-6;                    // 鎳鉻合金
        const A = Math.PI * Math.pow(dmm / 2000, 2);
        const R = rho * len / A;
        // 課本的寫法：1.96×10⁻⁷，不是 1.96e-7
        const sci = (n, d) => n.toExponential(d).replace(/e\+?(-?\d+)$/, (m, p) => "×10" + p.replace(/[-\d]/g, c => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]));
        return {
          prompt: "ニクロム線（ρ = 1.10×10⁻⁶ Ω·m）の長さが " + len.toFixed(1) +
            " m、直径が " + dmm.toFixed(1) + " mm です。この抵抗 R を求めなさい。",
          answer: R,
          steps: [
            "半径 r = " + dmm.toFixed(1) + " mm ÷ 2 = " + (dmm / 2).toFixed(2) + " mm = " + sci(dmm / 2000, 2) + " m",
            "断面積 A = πr² = " + sci(A, 3) + " m²",
            "R = ρℓ/A = 1.10×10⁻⁶ × " + len.toFixed(1) + " ÷ " + sci(A, 3),
            "R ≈ " + R.toFixed(2) + " Ω"
          ]
        };
      }
    },

    "lens-focal-measurement": {
      type: "計算問題 · 毎回数値が変わる",
      unit: "cm",
      tolerance: 0.03,
      hint: "1/p + 1/q = 1/f を使い、まず 1/q を計算してから逆数をとる。単位をすべて cm にすれば換算しなくてよい。",
      generate(rand) {
        const f = rand(10, 20, 1);
        const u = rand(f * 1.3, f * 3.2, 1);
        const v = 1 / (1 / f - 1 / u);
        return {
          prompt: "焦点距離 " + f + " cm の凸レンズの前 " + u +
            " cm の所に物体を置きます。像の位置（像までの距離 q。正ならレンズの反対側）を求めなさい。",
          answer: v,
          steps: [
            "1/q = 1/f − 1/p = 1/" + f + " − 1/" + u,
            "1/q = " + (1 / f).toFixed(5) + " − " + (1 / u).toFixed(5) + " = " + (1 / v).toFixed(5),
            "q = " + v.toFixed(2) + " cm（正＝実像で、レンズの反対側にできる）",
            "倍率 |q/p| = " + Math.abs(v / u).toFixed(2) + " 倍、倒立"
          ]
        };
      }
    },

    "resonance-tube-sound-speed": {
      type: "計算問題 · 毎回数値が変わる",
      unit: "m/s",
      tolerance: 0.03,
      hint: "1 回目の共鳴では空気の柱の長さ L = λ/4。まず λ を求め、それから v = fλ を使う。この問題では開口端補正を考えない。",
      generate(rand) {
        const f = rand(256, 1024, 32);
        const room = rand(10, 35, 1);
        // 聲速隨溫度變化：v ≈ 331 + 0.6T，順便讓學生看到室溫要一併記錄的理由
        const v = 331 + 0.6 * room;
        const L = v / (4 * f);
        return {
          prompt: "室温 " + room + " °C です。" + f + " Hz の音さを使い、一端が開いた共鳴管の水位を調節すると、" +
            "はじめてはっきり共鳴したときの空気の柱の長さは " + (L * 100).toFixed(1) + " cm でした。このときの音の速さを求めなさい（開口端補正は考えない）。",
          answer: v,
          steps: [
            "1 回目の共鳴：L = λ/4 → λ = 4L = 4 × " + L.toFixed(4) + " = " + (4 * L).toFixed(3) + " m",
            "v = fλ = " + f + " × " + (4 * L).toFixed(3),
            "v ≈ " + v.toFixed(1) + " m/s",
            "理論値 v = 331 + 0.6 × " + room + " = " + v.toFixed(1) + " m/s と比べると、一致する"
          ]
        };
      }
    },

    "newton-cooling": {
      type: "計算問題 · 毎回数値が変わる",
      unit: "°C",
      tolerance: 0.03,
      hint: "まず「温度差」が何回半分になったかを数えて、そこからそのときの水温を求める。",
      generate(rand) {
        const env = rand(18, 28, 1);
        const start = rand(70, 95, 5);
        const half = rand(4, 10, 1);
        const halves = rand(1, 3, 1);
        const elapsed = half * halves;
        const temp = env + (start - env) / Math.pow(2, halves);
        return {
          prompt: "室温 " + env + " °C です。" + start + " °C の湯の「室温との温度差」は " +
            half + " 分ごとに半分になります。" + elapsed + " 分後の水温は何 °C ですか？",
          answer: temp,
          steps: [
            "はじめの温度差 ΔT₀ = " + start + " − " + env + " = " + (start - env) + " °C",
            elapsed + " 分 ÷ " + half + " 分 = " + halves + " 回半分になる",
            "残りの温度差 = " + (start - env) + " ÷ 2^" + halves + " = " + ((start - env) / Math.pow(2, halves)).toFixed(2) + " °C",
            "水温 = 室温 + 残りの温度差 = " + env + " + " + ((start - env) / Math.pow(2, halves)).toFixed(2) + " ≈ " + temp.toFixed(2) + " °C"
          ]
        };
      }
    },

    "spring-measure-k": {
      type: "計算問題 · 毎回数値が変わる",
      unit: "N/m",
      tolerance: 0.03,
      hint: "T = 2π√(m/k) を 2 乗して移項し、k を求める。",
      generate(rand) {
        const m = rand(0.15, 0.90, 0.05);
        const k = rand(12, 40, 2);
        const T = 2 * Math.PI * Math.sqrt(m / k);
        return {
          prompt: "ばねに " + m.toFixed(2) + " kg のおもりをつるすと、振動の周期は " +
            T.toFixed(3) + " s でした。このばねのばね定数 k を求めなさい。",
          answer: k,
          steps: [
            "T = 2π√(m/k) → T² = 4π²m/k",
            "k = 4π²m / T² = 4π² × " + m.toFixed(2) + " ÷ " + T.toFixed(3) + "²",
            "k ≈ " + k.toFixed(1) + " N/m"
          ]
        };
      }
    },

    "resistance-vs-temperature": {
      type: "計算問題 · 毎回数値が変わる",
      unit: "Ω",
      tolerance: 0.03,
      hint: "金属の抵抗 R = R₀(1 + αT)。わかっている R₀、α、T をそのまま代入する。",
      generate(rand) {
        const R0 = rand(80, 120, 5);
        const alpha = 0.00393;
        const T = rand(20, 100, 10);
        const R = R0 * (1 + alpha * T);
        return {
          prompt: "白金の抵抗の 0 °C での値は " + R0 + " Ω、温度係数は α = 0.00393 /°C です。" +
            "" + T + " °C での抵抗を求めなさい。",
          answer: R,
          steps: [
            "R = R₀(1 + αT)",
            "R = " + R0 + " × (1 + 0.00393 × " + T + ")",
            "R = " + R0 + " × " + (1 + alpha * T).toFixed(5),
            "R ≈ " + R.toFixed(2) + " Ω"
          ]
        };
      }
    },

    /* ---------------- 模組六 · 簡諧運動 ---------------- */
    "spring": {
      type: "計算問題 · 毎回数値が変わる",
      unit: "s",
      tolerance: 0.03,
      hint: "T = 2π√(m/k) にそのまま代入する：まず m/k を計算し、平方根をとって、最後に 2π をかける。",
      generate(rand) {
        const m = rand(0.5, 3, 0.1);
        const k = rand(8, 40, 2);
        const T = 2 * Math.PI * Math.sqrt(m / k);
        return {
          prompt: "" + m.toFixed(1) + " kg の台車をばね定数 " + k + " N/m のばねにつなぎ、摩擦のないレールの上で振動させます。振動の周期 T を求めなさい。",
          answer: T,
          steps: [
            "m/k = " + m.toFixed(1) + " ÷ " + k + " = " + (m / k).toFixed(4) + " s²",
            "平方根をとる：√(m/k) = " + Math.sqrt(m / k).toFixed(4) + " s",
            "T = 2π × " + Math.sqrt(m / k).toFixed(4) + " ≈ " + T.toFixed(3) + " s",
            "確かめ：振幅の大きさはこの結果に影響しない（等時性）"
          ]
        };
      }
    },

    "pendulum": {
      type: "計算問題 · 毎回数値が変わる",
      unit: "s",
      tolerance: 0.03,
      hint: "振れが小さいとき T = 2π√(L/g)。おもりの質量も振れの角も使わない条件。",
      generate(rand) {
        const L = rand(0.30, 1.80, 0.05);
        const g = 9.80;
        const T = 2 * Math.PI * Math.sqrt(L / g);
        return {
          prompt: "振れの小さい単振り子の糸の長さは " + L.toFixed(2) + " m です（おもりの質量 0.05 kg、振れの角 5°）。g = 9.8 m/s² として、周期 T を求めなさい。",
          answer: T,
          steps: [
            "周期の式 T = 2π√(L/g) には質量も振れの角も入っていない。どちらもまどわせるための条件",
            "√(L/g) = √(" + L.toFixed(2) + " ÷ 9.8) = " + Math.sqrt(L / 9.8).toFixed(4) + " s",
            "T = 2π × " + Math.sqrt(L / 9.8).toFixed(4) + " ≈ " + T.toFixed(3) + " s"
          ]
        };
      }
    },

    "shm-energy": {
      type: "計算問題 · 毎回数値が変わる",
      unit: "J",
      tolerance: 0.03,
      hint: "エネルギーの合計 E = ½kA²。この値は、振動子がつり合いの位置を通るときの運動エネルギーにも等しい。",
      generate(rand) {
        const k = rand(40, 220, 10);
        const A = rand(0.04, 0.30, 0.02);
        const E = 0.5 * k * A * A;
        return {
          prompt: "ばね定数 " + k + " N/m のばね振り子が " + (A * 100).toFixed(0) + " cm の振幅で振動しています。系の力学的エネルギー E を求めなさい。",
          answer: E,
          steps: [
            "E = ½kA² = ½ × " + k + " × " + A.toFixed(2) + "²",
            "= ½ × " + k + " × " + (A * A).toFixed(4),
            "E ≈ " + E.toFixed(3) + " J"
          ]
        };
      }
    },

    "rail-rods": {
      type: "計算問題 · 毎回数値が変わる",
      unit: "m/s",
      tolerance: 0.03,
      hint: "レールはなめらかで、磁場から受ける力は系の内力なので、運動量が保存される：m₁v₀ = (m₁+m₂)v*。",
      generate(rand) {
        const m1 = rand(0.4, 2.0, 0.2);
        const m2 = rand(0.6, 2.4, 0.2);
        const v0 = rand(2, 6, 0.5);
        const vStar = m1 * v0 / (m1 + m2);
        const Q = 0.5 * m1 * v0 * v0 - 0.5 * (m1 + m2) * vStar * vStar;
        return {
          prompt: "質量 " + m1.toFixed(1) + " kg の導体棒が、なめらかな平行レールの上を " + v0.toFixed(1) +
            " m/s で、前にある " + m2.toFixed(1) + " kg の止まっているもう 1 本の棒に向かってすべります（磁場は紙面に垂直で、2 本の棒はレールを通して回路をつくる）。" +
            "2 本の棒が共通の速さになったときの速さ v* と、そのあいだに回路で出るジュール熱 Q を求めなさい。",
          answer: vStar,
          steps: [
            "磁場から受ける力は 2 本の棒のあいだの 1 組のはたらき合い（大きさが等しく向きが逆）で、系の外力の合計は 0 → 運動量が保存される",
            "m₁v₀ = (m₁+m₂)v* → v* = " + m1.toFixed(1) + " × " + v0.toFixed(1) + " ÷ " + (m1 + m2).toFixed(1) + " = " + vStar.toFixed(3) + " m/s",
            "ジュール熱 = 運動エネルギーの損失 = ½m₁v₀² − ½(m₁+m₂)v*² = " + Q.toFixed(3) + " J",
            "（問われているのが速さか熱かをよく見る。答えはどちらも上にある）"
          ]
        };
      }
    },

    "damped-oscillation": {
      type: "計算問題 · 毎回数値が変わる",
      unit: "cm",
      tolerance: 0.04,
      hint: "A(t) = A₀e^(−βt)：指数の部分は「あと何倍残っているか」だけを表す。まず βt を計算し、それから e^(−βt) を計算する。",
      generate(rand) {
        const A0 = rand(4, 12, 1);
        const beta = rand(0.10, 0.60, 0.05);
        const t = rand(2, 8, 1);
        const A = A0 * Math.exp(-beta * t);
        return {
          prompt: "振動子のはじめの振幅は " + A0.toFixed(0) + " cm、減衰定数は β = " + beta.toFixed(2) + " s⁻¹。" +
            "t = " + t + " s での振幅を求めなさい（減衰が小さいとして近似する）。",
          answer: A,
          steps: [
            "βt = " + beta.toFixed(2) + " × " + t + " = " + (beta * t).toFixed(2),
            "e^(−βt) = e^(−" + (beta * t).toFixed(2) + ") ≈ " + Math.exp(-beta * t).toFixed(4),
            "A = " + A0.toFixed(0) + " × " + Math.exp(-beta * t).toFixed(4) + " ≈ " + A.toFixed(2) + " cm",
            "減衰振動では減衰は周期に影響せず、小さくなるのは包絡線だけ"
          ]
        };
      }
    }
  };

  /*
   * 依種子產生可重現的隨機值：同一個學生同一天重新整理會拿到同一題，換人或隔天才換題。
   *
   * 這裡用 splitmix32：單純的線性同餘產生器對「相鄰種子」的第一個輸出幾乎一樣
   * （只差 1/2^32），量化到 step 之後常常落在同一格，會出現「按了換一題卻沒換」。
   * splitmix32 每一步都做雪崩混合，相鄰種子產生的序列完全不同。
   */
  function seededRandom(seed) {
    let state = (seed >>> 0) || 1;
    return function rand(min, max, step) {
      state = (state + 0x9e3779b9) >>> 0;
      let z = state;
      z = Math.imul(z ^ (z >>> 16), 0x21f0aaad) >>> 0;
      z = Math.imul(z ^ (z >>> 15), 0x735a2d97) >>> 0;
      z = (z ^ (z >>> 15)) >>> 0;
      const r = z / 4294967296;
      if (!step) return min + (max - min) * r;
      const steps = Math.floor((max - min) / step);
      return min + Math.round(r * steps) * step;
    };
  }

  function buildNumericQuestion(id, seed) {
    const spec = numericBank[id];
    if (!spec) return null;
    const data = spec.generate(seededRandom(seed));
    return Object.assign({
      kind: "numeric",
      type: spec.type,
      unit: spec.unit,
      tolerance: spec.tolerance,
      hint: spec.hint
    }, data);
  }

  window.PhysicsLabQuestionBank = bank;
  window.PhysicsLabNumericBank = numericBank;
  window.PhysicsLabBuildNumericQuestion = buildNumericQuestion;
})();
