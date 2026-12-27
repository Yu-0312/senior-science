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
          return { type: type || "觀念題", prompt, formula, options, correct, hint, answer };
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
      type: "計算題 · 每次數值不同",
      unit: "m/s²",
      tolerance: 0.03,
      hint: "先由「總時間 ÷ 次數」得到單一週期 T，再從 T = 2π√(L/g) 解出 g。",
      generate(rand) {
        const L = rand(0.40, 1.20, 0.05);
        const n = rand(10, 30, 5);
        const g = 9.80;
        const T = 2 * Math.PI * Math.sqrt(L / g);
        const total = T * n;
        return {
          prompt: "某同學把單擺擺長調到 " + L.toFixed(2) + " m，測量 " + n +
            " 次全振動共花了 " + total.toFixed(2) + " s。請由這組數據求出重力加速度 g。",
          answer: g,
          steps: [
            "單一週期 T = " + total.toFixed(2) + " ÷ " + n + " = " + T.toFixed(4) + " s",
            "由 T = 2π√(L/g) 平方得 T² = 4π²L/g",
            "移項 g = 4π²L / T² = 4π² × " + L.toFixed(2) + " ÷ " + T.toFixed(4) + "² ",
            "g ≈ " + g.toFixed(2) + " m/s²"
          ]
        };
      }
    },

    "incline-friction-coefficient": {
      type: "計算題 · 每次數值不同",
      unit: "",
      tolerance: 0.03,
      hint: "臨界角的正切值就是靜摩擦係數，質量是多餘條件。",
      generate(rand) {
        const deg = rand(14, 40, 1);
        const mass = rand(0.4, 2.4, 0.2);
        const mu = Math.tan(deg * Math.PI / 180);
        return {
          prompt: "質量 " + mass.toFixed(1) + " kg 的木塊放在可調傾角的斜面上。緩慢抬升斜面，當傾角達到 " +
            deg + "° 時木塊開始下滑。求此接觸面的靜摩擦係數 μs。",
          answer: mu,
          steps: [
            "即將滑動時：mg sinθ_c = μₛ · mg cosθ_c",
            "兩邊的 m 與 g 相消 → μₛ = tanθ_c（所以 " + mass.toFixed(1) + " kg 是多餘條件）",
            "μₛ = tan " + deg + "° ≈ " + mu.toFixed(3)
          ]
        };
      }
    },

    "wire-resistivity": {
      type: "計算題 · 每次數值不同",
      unit: "Ω",
      tolerance: 0.04,
      hint: "先由直徑算截面積 A = π(d/2)²，注意 mm 要換成 m，再代 R = ρℓ/A。",
      generate(rand) {
        const len = rand(0.5, 2.5, 0.1);
        const dmm = rand(0.3, 1.0, 0.1);
        const rho = 1.10e-6;                    // 鎳鉻合金
        const A = Math.PI * Math.pow(dmm / 2000, 2);
        const R = rho * len / A;
        // 課本的寫法：1.96×10⁻⁷，不是 1.96e-7
        const sci = (n, d) => n.toExponential(d).replace(/e\+?(-?\d+)$/, (m, p) => "×10" + p.replace(/[-\d]/g, c => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]));
        return {
          prompt: "一條鎳鉻合金導線（ρ = 1.10×10⁻⁶ Ω·m）長 " + len.toFixed(1) +
            " m、直徑 " + dmm.toFixed(1) + " mm。求它的電阻 R。",
          answer: R,
          steps: [
            "半徑 r = " + dmm.toFixed(1) + " mm ÷ 2 = " + (dmm / 2).toFixed(2) + " mm = " + sci(dmm / 2000, 2) + " m",
            "截面積 A = πr² = " + sci(A, 3) + " m²",
            "R = ρℓ/A = 1.10×10⁻⁶ × " + len.toFixed(1) + " ÷ " + sci(A, 3),
            "R ≈ " + R.toFixed(2) + " Ω"
          ]
        };
      }
    },

    "lens-focal-measurement": {
      type: "計算題 · 每次數值不同",
      unit: "cm",
      tolerance: 0.03,
      hint: "用 1/p + 1/q = 1/f，先算 1/q 再取倒數。單位全部用 cm 就不必換算。",
      generate(rand) {
        const f = rand(10, 20, 1);
        const u = rand(f * 1.3, f * 3.2, 1);
        const v = 1 / (1 / f - 1 / u);
        return {
          prompt: "焦距 " + f + " cm 的凸透鏡，物體放在透鏡前 " + u +
            " cm 處。求成像位置（像距 q，取正值表示在透鏡另一側）。",
          answer: v,
          steps: [
            "1/q = 1/f − 1/p = 1/" + f + " − 1/" + u,
            "1/q = " + (1 / f).toFixed(5) + " − " + (1 / u).toFixed(5) + " = " + (1 / v).toFixed(5),
            "q = " + v.toFixed(2) + " cm（正值＝實像，位於透鏡另一側）",
            "放大率 |q/p| = " + Math.abs(v / u).toFixed(2) + " 倍，倒立"
          ]
        };
      }
    },

    "resonance-tube-sound-speed": {
      type: "計算題 · 每次數值不同",
      unit: "m/s",
      tolerance: 0.03,
      hint: "第一共鳴時空氣柱長 L = λ/4，先求 λ 再用 v = fλ。此題忽略端點修正。",
      generate(rand) {
        const f = rand(256, 1024, 32);
        const room = rand(10, 35, 1);
        // 聲速隨溫度變化：v ≈ 331 + 0.6T，順便讓學生看到室溫要一併記錄的理由
        const v = 331 + 0.6 * room;
        const L = v / (4 * f);
        return {
          prompt: "室溫 " + room + " °C。用 " + f + " Hz 的音叉在一端開口的共鳴管上調整水位，" +
            "第一次聽到明顯共鳴時空氣柱長為 " + (L * 100).toFixed(1) + " cm。求當時的聲速（忽略端點修正）。",
          answer: v,
          steps: [
            "第一共鳴：L = λ/4 → λ = 4L = 4 × " + L.toFixed(4) + " = " + (4 * L).toFixed(3) + " m",
            "v = fλ = " + f + " × " + (4 * L).toFixed(3),
            "v ≈ " + v.toFixed(1) + " m/s",
            "對照理論值 v = 331 + 0.6 × " + room + " = " + v.toFixed(1) + " m/s，兩者一致"
          ]
        };
      }
    },

    "newton-cooling": {
      type: "計算題 · 每次數值不同",
      unit: "°C",
      tolerance: 0.03,
      hint: "先算出「溫差」隨時間減半的次數，再回推當時的水溫。",
      generate(rand) {
        const env = rand(18, 28, 1);
        const start = rand(70, 95, 5);
        const half = rand(4, 10, 1);
        const halves = rand(1, 3, 1);
        const elapsed = half * halves;
        const temp = env + (start - env) / Math.pow(2, halves);
        return {
          prompt: "室溫 " + env + " °C。一杯 " + start + " °C 的熱水，其「與室溫的溫差」每 " +
            half + " 分鐘減半。請問經過 " + elapsed + " 分鐘後，水溫是幾 °C？",
          answer: temp,
          steps: [
            "起始溫差 ΔT₀ = " + start + " − " + env + " = " + (start - env) + " °C",
            elapsed + " 分鐘 ÷ " + half + " 分鐘 = " + halves + " 個半衰期",
            "剩餘溫差 = " + (start - env) + " ÷ 2^" + halves + " = " + ((start - env) / Math.pow(2, halves)).toFixed(2) + " °C",
            "水溫 = 室溫 + 剩餘溫差 = " + env + " + " + ((start - env) / Math.pow(2, halves)).toFixed(2) + " ≈ " + temp.toFixed(2) + " °C"
          ]
        };
      }
    },

    "spring-measure-k": {
      type: "計算題 · 每次數值不同",
      unit: "N/m",
      tolerance: 0.03,
      hint: "由 T = 2π√(m/k) 平方後移項求 k。",
      generate(rand) {
        const m = rand(0.15, 0.90, 0.05);
        const k = rand(12, 40, 2);
        const T = 2 * Math.PI * Math.sqrt(m / k);
        return {
          prompt: "在一條彈簧下掛 " + m.toFixed(2) + " kg 的砝碼，測得振動週期為 " +
            T.toFixed(3) + " s。求這條彈簧的彈性常數 k。",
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
      type: "計算題 · 每次數值不同",
      unit: "Ω",
      tolerance: 0.03,
      hint: "金屬電阻 R = R₀(1 + αT)，把已知的 R₀、α 與 T 直接代入。",
      generate(rand) {
        const R0 = rand(80, 120, 5);
        const alpha = 0.00385;
        const T = rand(20, 100, 10);
        const R = R0 * (1 + alpha * T);
        return {
          prompt: "一個白金電阻在 0 °C 時的電阻為 " + R0 + " Ω，溫度係數 α = 0.00385 /°C。" +
            "求它在 " + T + " °C 時的電阻。",
          answer: R,
          steps: [
            "R = R₀(1 + αT)",
            "R = " + R0 + " × (1 + 0.00385 × " + T + ")",
            "R = " + R0 + " × " + (1 + alpha * T).toFixed(5),
            "R ≈ " + R.toFixed(2) + " Ω"
          ]
        };
      }
    },

    /* ---------------- 模組六 · 簡諧運動 ---------------- */
    "spring": {
      type: "計算題 · 每次數值不同",
      unit: "s",
      tolerance: 0.03,
      hint: "由 T = 2π√(m/k) 直接代入：先算 m/k，開根號，最後才乘 2π。",
      generate(rand) {
        const m = rand(0.5, 3, 0.1);
        const k = rand(8, 40, 2);
        const T = 2 * Math.PI * Math.sqrt(m / k);
        return {
          prompt: "把 " + m.toFixed(1) + " kg 的滑車接上彈性常數 " + k + " N/m 的彈簧，在無摩擦軌道上振動。求振動週期 T。",
          answer: T,
          steps: [
            "m/k = " + m.toFixed(1) + " ÷ " + k + " = " + (m / k).toFixed(4) + " s²",
            "開根號：√(m/k) = " + Math.sqrt(m / k).toFixed(4) + " s",
            "T = 2π × " + Math.sqrt(m / k).toFixed(4) + " ≈ " + T.toFixed(3) + " s",
            "驗算：振幅大小不影響這個結果（等時性）"
          ]
        };
      }
    },

    "pendulum": {
      type: "計算題 · 每次數值不同",
      unit: "s",
      tolerance: 0.03,
      hint: "小角度下 T = 2π√(L/g)；擺錘質量與擺角都是多餘條件。",
      generate(rand) {
        const L = rand(0.30, 1.80, 0.05);
        const g = 9.80;
        const T = 2 * Math.PI * Math.sqrt(L / g);
        return {
          prompt: "小角度單擺的擺長為 " + L.toFixed(2) + " m（擺錘質量 0.05 kg、擺角 5°）。取 g = 9.8 m/s²，求它的週期 T。",
          answer: T,
          steps: [
            "週期公式 T = 2π√(L/g) 中沒有質量與擺角，兩個都是干擾條件",
            "√(L/g) = √(" + L.toFixed(2) + " ÷ 9.8) = " + Math.sqrt(L / 9.8).toFixed(4) + " s",
            "T = 2π × " + Math.sqrt(L / 9.8).toFixed(4) + " ≈ " + T.toFixed(3) + " s"
          ]
        };
      }
    },

    "shm-energy": {
      type: "計算題 · 每次數值不同",
      unit: "J",
      tolerance: 0.03,
      hint: "總能 E = ½kA²；這個值也等於振子通過平衡點時的動能。",
      generate(rand) {
        const k = rand(40, 220, 10);
        const A = rand(0.04, 0.30, 0.02);
        const E = 0.5 * k * A * A;
        return {
          prompt: "彈性常數 " + k + " N/m 的彈簧振子以 " + (A * 100).toFixed(0) + " cm 的振幅振動。求系統的總力學能 E。",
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
      type: "計算題 · 每次數值不同",
      unit: "m/s",
      tolerance: 0.03,
      hint: "導軌光滑，兩棒受的磁力大小相等、方向相反，動量守恆：m₁v₀ = (m₁+m₂)v*。",
      generate(rand) {
        const m1 = rand(0.4, 2.0, 0.2);
        const m2 = rand(0.6, 2.4, 0.2);
        const v0 = rand(2, 6, 0.5);
        const vStar = m1 * v0 / (m1 + m2);
        const Q = 0.5 * m1 * v0 * v0 - 0.5 * (m1 + m2) * vStar * vStar;
        return {
          prompt: "質量 " + m1.toFixed(1) + " kg 的導體棒在光滑平行導軌上以 " + v0.toFixed(1) +
            " m/s 滑向前方 " + m2.toFixed(1) + " kg、原本靜止的另一根棒（磁場垂直紙面，兩棒經導軌構成迴路）。" +
            "假設兩棒全程沒有碰撞，求共同速度 v* 和迴路產生的焦耳熱 Q。",
          answer: vStar,
          steps: [
            "兩棒受的磁力大小相等、方向相反，系統所受外力的合力為零 → 動量守恆",
            "m₁v₀ = (m₁+m₂)v* → v* = " + m1.toFixed(1) + " × " + v0.toFixed(1) + " ÷ " + (m1 + m2).toFixed(1) + " = " + vStar.toFixed(3) + " m/s",
            "焦耳熱 = 動能損失 = ½m₁v₀² − ½(m₁+m₂)v*² = " + Q.toFixed(3) + " J",
            "（看清楚題目問的是速度還是熱，兩個答案都在上面）"
          ]
        };
      }
    },

    "damped-oscillation": {
      type: "計算題 · 每次數值不同",
      unit: "cm",
      tolerance: 0.04,
      hint: "A(t) = A₀e^(−βt)：指數項只管「還剩幾倍」，先算 βt，再算 e^(−βt)。",
      generate(rand) {
        const A0 = rand(4, 12, 1);
        const beta = rand(0.10, 0.60, 0.05);
        const t = rand(2, 8, 1);
        const A = A0 * Math.exp(-beta * t);
        return {
          prompt: "振子的初始振幅 " + A0.toFixed(0) + " cm，阻尼常數 β = " + beta.toFixed(2) + " s⁻¹。" +
            "請求出 t = " + t + " s 時的振幅（小阻尼近似）。",
          answer: A,
          steps: [
            "βt = " + beta.toFixed(2) + " × " + t + " = " + (beta * t).toFixed(2),
            "e^(−βt) = e^(−" + (beta * t).toFixed(2) + ") ≈ " + Math.exp(-beta * t).toFixed(4),
            "A = " + A0.toFixed(0) + " × " + Math.exp(-beta * t).toFixed(4) + " ≈ " + A.toFixed(2) + " cm",
            "阻尼不影響週期（欠阻尼），衰減的只有包絡"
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
