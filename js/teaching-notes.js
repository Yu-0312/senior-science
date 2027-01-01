/*
 * teaching-notes.js — 逐題的教學補充
 *
 * 為什麼集中在一個檔案：
 * 全站盤點發現 57 個實驗缺少「它自己的內容該有的教學鷹架」——
 * 有臨界條件卻沒有判定、是學生必做實驗卻沒有操作流程、
 * 多步計算卻沒把中間量攤開。這些內容需要逐題的專業判斷，
 * 自動生成只會產出空話。
 *
 * 但如果分散寫進 40 幾個實驗檔，就沒有人能一眼看完、也很難維持一致的用語。
 * 集中在這裡，等於把「這個站在教什麼」變成一份可以審閱的文件。
 *
 * 兩個原則（來自使用者這位物理教師的決定）：
 *
 *  1. 學生必做實驗的步驟寫「實體實驗室怎麼做」，不是「模擬裡怎麼拉滑桿」。
 *     模擬因此成為實驗課的預習工具：學生進實驗室前已經知道要量幾次、
 *     要作什麼圖、要從斜率求什麼。
 *
 *  2. 每一個都要寫誤差來源與注意事項。實驗課的重點本來就在這裡，
 *     學測的實驗題也幾乎都考這個——量到球心還是球頂、安培計內接還是外接。
 *
 * 方法類實驗（單位換算、實驗設計、誤差傳遞…）沒有自然的「成功／失敗」，
 * 因此改成自我檢核式：不判對錯，而是提示該檢查什麼。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL._hooks) return;

  /* 讀數存取：回傳數值與顯示字串；讀數裡沒有這一項就找同名的滑桿，都沒有才給 null */
  function reader(ctx) {
    return function (label) {
      const r = (ctx.readouts || []).find(x => x.label === label);
      if (!r) { const s = sliderOf(ctx, label); return s ? { n: s.read(), s: String(s.read()) } : { n: null, s: "" }; }
      return { n: r.number, s: String(r.value == null ? "" : r.value) };
    };
  }
  function sliderOf(ctx, label) {
    return (ctx.sliders || []).find(x => x.label === label) || null;
  }
  const val = (ctx, label, dflt) => {
    const s = sliderOf(ctx, label);
    return s ? s.read() : dflt;
  };

  /* =====================================================================
     判定徽章
     每一條都是這個實驗在物理上真正的成敗分野，不是硬湊的狀態列。
     ===================================================================== */
  const VERDICT = {
    /* --- 摩擦：靜止 vs 滑動，是這一整組實驗的核心判準 --- */
    "friction": r => {
      const s = r("狀態").s;
      if (s === "滑動") return ["滑動時受動摩擦力。減小拉力，觀察木塊何時停住。", "bad"];
      return ["木塊靜止。靜摩擦力與拉力大小相等、方向相反，大小不超過靜摩擦上限。", "ok"];
    },
    /*
     * 滑動之後讀到的是動摩擦，它本來就比最大靜摩擦小：拿「實際摩擦力 ≤ 上限」當判準，
     * 物體已經在滑了還會說撐得住。所以先看實驗自己判定的狀態。
     */
    "wall-friction": (r, ctx) => {
      const f = r("實際摩擦力 f").n, max = r("最大靜摩擦").n;
      if (f == null || max == null) return null;
      return r("判讀結果").s === "向下滑動"
        ? ["撐不住，往下滑：重量 " + PL.fmt(val(ctx, "物體質量 m", 0) * 9.8, 1) + " N 超過最大靜摩擦 " + PL.fmt(max, 1) + " N，現在是動摩擦 " + PL.fmt(f, 1) + " N", "bad"]
        : ["撐得住：所需摩擦力 " + PL.fmt(f, 1) + " N ≤ 最大靜摩擦 " + PL.fmt(max, 1) + " N", "ok"];
    },
    "table-hanger": r => {
      const a = r("系統加速度 a").n;
      if (a == null) return null;
      return Math.abs(a) < 1e-6
        ? ["靜止：最大靜摩擦足以抵住懸掛物的重量", "ok"]
        : ["開始運動：加速度 " + PL.fmt(a, 2) + " m/s²，摩擦力已不足以抵住", "warn"];
    },
    "stacked-block-friction": r => {
      const need = r("所需摩擦力").n, max = r("最大靜摩擦").n;
      if (need == null || max == null) return null;
      return need <= max + 1e-9
        ? ["上下一起走：所需 " + PL.fmt(need, 1) + " N ≤ 上限 " + PL.fmt(max, 1) + " N", "ok"]
        : ["上方物體會滑動：所需 " + PL.fmt(need, 1) + " N 超過上限 " + PL.fmt(max, 1) + " N", "bad"];
    },
    "incline-friction-coefficient": r => {
      const th = r("目前傾角 θ").n, tc = r("臨界角 θ_c").n;
      if (th == null || tc == null) return null;
      if (Math.abs(th - tc) < 1e-8) return ["斜板到達臨界角。記下起滑角，再換質量重測。", "warn"];
      if (th < tc && PL.fmt(th, 1) === PL.fmt(tc, 1)) return ["角度顯示到 0.1°，木塊還沒起滑。再把板端抬高一點。", "info"];
      return th < tc
        ? ["還沒滑：目前 " + PL.fmt(th, 1) + "° 小於臨界角 " + PL.fmt(tc, 1) + "°", "ok"]
        : ["已經滑動：超過臨界角 " + PL.fmt(tc, 1) + "°", "bad"];
    },
    "incline-applied-force": r => {
      const f = r("實際摩擦力").n, max = r("最大靜摩擦").n, s = r("受力判讀").s;
      if (f == null || max == null) return null;
      return s === "向下滑動" || s === "向上滑動"
        ? [s + "，動摩擦力與滑動方向相反，大小為 " + PL.fmt(f, 1) + " N", "warn"]
        : ["木塊靜止，所需靜摩擦力為 " + PL.fmt(f, 1) + " N，靜摩擦上限為 " + PL.fmt(max, 1) + " N", "ok"];
    },
    /* 讀數列出平衡所需的張力，主圖在振盪時另顯示瞬時張力。 */
    "two-rope-equilibrium": r => {
      const sum = r("鉛直分量合計").n, top = Math.max(r("左繩張力 Tₗ").n, r("右繩張力 Tᵣ").n);
      if (!(sum > 0) || !isFinite(top)) return null;
      return top > sum
        ? ["要維持平衡，張力較大的那條繩需要 " + PL.fmt(top, 1) + " N，是重量的 " + PL.fmt(top / sum, 1) + " 倍", "warn"]
        : ["平衡時，兩條繩子向上的分量合計 " + PL.fmt(sum, 1) + " N，剛好等於重量", "ok"];
    },
    /* --- 彈性限度：課本一定會提醒，但模擬常常忽略 --- */
    "hookes-law": r => {
      const x = r("伸長量 x").n;
      if (x == null) return null;
      return x === 0
        ? ["卸下砝碼，記下彈簧原長。再用 F–x 圖的斜率量彈性常數 k。", "info"]
        : ["理想彈簧的平衡伸長量為 " + PL.fmt(x, 1) + " cm。實物能否回到原長，要卸載檢驗彈性限度。", "info"];
    },
    /* --- 能量：摩擦有沒有把力學能吃掉 --- */
    "energy-track": (r, ctx) => {
      const q = r("熱能").n, tot = r("總能量").n;
      if (q == null || tot == null || tot <= 0) return null;
      const mu = val(ctx, "摩擦係數 μ", 0);
      if (q <= 1e-9) return mu > 0
        ? ["摩擦係數大於零，目前還沒有產生熱能。先觀察滑板者是否移動。", "info"]
        : ["力學能守恆。比較動能與位能的和。", "ok"];
      return ["累積熱能 " + PL.fmt(q, 2) + " J。" +
        (mu > 0 ? "動能、位能和熱能相加，總量仍不變。" : "摩擦調零後，先前產生的熱能仍保留。"), "warn"];
    },
    "vertical-circle": (r, ctx) => {
      const v = r("頂點速率").n, vm = r("過頂最小速率").n, v0 = val(ctx, "最低點速率 v₀", 0);
      if (vm == null) return null;
      // v₀² ≤ 2gr：升不到圓心的高度，繩子一直是緊的，只會來回擺，不會脫離圓周
      if (v0 * v0 <= 2 * vm * vm) return ["水桶在圓心等高處或更低處折返，觀察繩子的方向。", "info"];
      if (v != null && Math.abs(v - vm) < 1e-8) return ["剛好臨界：頂點繩張力恰為零", "warn"];
      return v > vm
        ? ["順利過頂：頂點速率 " + PL.fmt(v, 2) + " > 臨界 " + PL.fmt(vm, 2) + " m/s", "ok"]
        : ["過不了頂：速率不足 √(gr)，繩會鬆脫、物體脫離圓周", "bad"];
    },
    "simple-machine-efficiency": r => {
      const eff = r("有用輸出功").n, loss = r("摩擦生熱").n;
      if (eff == null || loss == null) return null;
      const ratio = eff / Math.max(1e-9, eff + loss);
      return ratio > 0.7
        ? ["效率 " + PL.fmt(ratio * 100, 0) + "%：多數的功都用在有用輸出上", "ok"]
        : ["效率只有 " + PL.fmt(ratio * 100, 0) + "%：每 100 J 的功，有 " + PL.fmt(100 - ratio * 100, 0) + " J 變成摩擦生熱", "warn"];
    },
    /* --- 光學：折射 vs 全反射 --- */
    "snell": r => {
      const t2 = r("折射角 θ₂").n, tc = r("臨界角 θ_c").n;
      if (t2 == null) return ["全反射：光完全折不出去", "bad"];
      if (tc != null && !isFinite(t2)) return ["全反射：入射角已超過臨界角 " + PL.fmt(tc, 1) + "°", "bad"];
      return ["有折射光：折射角 " + PL.fmt(t2, 1) + "°", "ok"];
    },
    "critical-angle": r => {
      const th = r("入射角 θ").n, tc = r("臨界角").n;
      if (th == null || tc == null) return null;
      if (Math.abs(th - tc) < 1e-8) return ["剛好在臨界角：折射光沿著界面掠射", "warn"];
      return th < tc
        ? ["入射角低於臨界角，仍能看到折射光。觀察折射光與界面的夾角。", "ok"]
        : ["全反射：入射角超過臨界角 " + PL.fmt(tc, 1) + "°，光完全折不出去", "bad"];
    },
    "lens-displacement": (r, ctx) => {
      const img = r("光屏成像").s;
      if (ctx?.root?.dataset?.step === "try" && r("已記錄位置").n < 2) {
        return ["光屏成像" + " · " + img, img === "清晰" ? "ok" : "warn"];
      }
      if (img === "D ≤ 4f") return r("物體到光屏距離 D").n === 4 * r("實際焦距 f").n
        ? ["D = 4f 時只有一個清晰像位置。加大物屏距，再找兩個位置。", "warn"]
        : ["D < 4f 時，透鏡移到哪裡都無法在光屏上聚焦。先加大物屏距。", "warn"];
      if (img === "清晰") return ["成像清晰：這是位移法的其中一個位置", "ok"];
      return ["尚未成像：移動透鏡直到光屏上出現清晰的像", "warn"];
    },
    "prism-spectrometer": r => {
      const dm = r("最小偏向角 Dₘ").n;
      if (dm == null) return null;
      return ["對稱光路的最小偏向角 Dₘ = " + PL.fmt(dm, 2) + "°。固定頂角 A，改變 Dₘ，觀察折射率。", "info"];
    },
    /* --- 電：過載與量測 --- */
    "household-circuit": r => {
      const load = r("負載率").n;
      if (load == null) return null;
      if (load > 100) return ["需求負載率超過 100%。模型中的斷路器跳脫後，實際電流降為零。", "bad"];
      if (load > 80) return ["需求負載率 " + PL.fmt(load, 0) + "%。估算再增加多少功率會超過額定電流。", "warn"];
      return ["未超過額定電流，需求負載率 " + PL.fmt(load, 0) + "%", "ok"];
    },
    "wire-resistivity": r => {
      const err = r("與公認值誤差").n;
      // 還沒記錄任何資料時 err 是 null——這時要給下一步的指示，不是一個破折號
      if (err == null) return ["先記錄幾組不同長度的資料，才能用斜率求電阻率", "info"];
      return Math.abs(err) < 5
        ? ["量得不錯：與公認值差 " + PL.fmt(Math.abs(err), 1) + "%", "ok"]
        : ["誤差偏大（" + PL.fmt(Math.abs(err), 1) + "%）：多記錄幾組不同長度再用斜率求 ρ", "warn"];
    },
    "iv-measurement": r => {
      const n = r("已記錄資料").n;
      if (n == null) return null;
      if (r("作圖斜率 R").n == null) return ["固定被測電阻，至少記錄兩個不同電流的測量點，才算得出斜率。", "warn"];
      if (n < 6) return ["已記錄 " + n + " 組：再多幾組，斜率會更可靠", "warn"];
      return ["已記錄 " + n + " 組：可以作 V–I 圖，斜率就是電阻", "ok"];
    },
    "seismic-triangulation": r => {
      const n = r("量測紀錄").n;
      if (n == null) return null;
      return n >= 3
        ? ["三個測站以上：可以交會出震央位置", "ok"]
        : ["只有 " + n + " 個測站：圓還交不出唯一的交點，至少需要三站", "warn"];
    },
    "damped-oscillation": r => {
      const q = r("阻尼比 β ÷ ω₀").n;
      if (q == null) return null;
      if (Math.abs(q - 1) < 1e-8) return ["臨界阻尼：最快回到平衡且不過衝", "warn"];
      return q < 1
        ? ["欠阻尼：仍會來回振盪，振幅逐漸衰減", "ok"]
        : ["過阻尼：不再振盪，緩慢爬回平衡位置", "bad"];
    },
    "photoelectric": (r, ctx) => {
      if (val(ctx, "光強度", 0) === 0) return ["光源關閉，沒有光電子。先增加光強度，再比較頻率和門檻。", "info"];
      const k = r("最大動能 Kmax").n, f0 = r("底限頻率 f₀").n;
      if (k == null || k <= 1e-9) {
        return ["沒有光電子逸出：光的頻率低於底限頻率" +
          (f0 != null ? "（" + PL.fmt(f0, 2) + "×10¹⁴ Hz）" : "") + "，再亮也沒用", "bad"];
      }
      return ["有光電子逸出：最大動能 " + PL.fmt(k, 2) + " eV。增加光強度只會增加電子數，不會增加動能", "ok"];
    },
    "e-deflection": r => r("板內偏轉量（向上為正）").n == null
      ? ["撞上極板：偏轉超過板距的一半，把電壓調小或讓電子快一點", "bad"]
      : ["穿過偏轉板：出板後不再受力，沿直線打到螢光屏", "ok"],
    /* --- 方法類：不判對錯，提示該檢查什麼 --- */
    "energy-forms": r => {
      const eff = r("轉換效率").n;
      if (eff == null) return null;
      return ["自我檢核：轉換效率 " + PL.fmt(eff, 0) + "%。剩下的並沒有消失，" +
        "而是變成熱散掉了。能量守恆，但能用的能量變少了", "info"];
    }
  };

  /* 情境預設：這兩個實驗的關鍵操作點需要特別指出 */
  const PRESETS = {
    "work-energy": ctx => [
      { label: "阻力設為 0", hint: "淨功全部變成動能，功能定理最乾淨的情形",
        apply: () => { const s = sliderOf(ctx, "阻力 f"); if (s) s.write(0); } },
      { label: "阻力等於施力", hint: "淨功為零，速度不再改變",
        apply: () => {
          const f = sliderOf(ctx, "施力 F"), fr = sliderOf(ctx, "阻力 f");
          // 阻力最多調到 10 N：施力比它大的話先把施力降下來，兩個才真的一樣大
          if (f && fr) { f.write(Math.min(fr.max, f.read())); fr.write(f.read()); }
        } }
    ],
    // 斜板由上端把手抬起，沒有角度滑桿。兩個預設都沿用實驗本身的抬升與記錄流程。
    "incline-friction-coefficient": ctx => {
      const m = sliderOf(ctx, "木塊質量 m");
      const lift = Array.from(ctx.root.querySelectorAll("button")).find(b => b.dataset?.trigger === "1");
      if (!m || !lift) return [];
      return [m.min, m.max].map(mass => ({
        label: PL.fmt(mass, 1) + " kg",
        hint: "固定接觸面，換載重後緩慢抬升。記錄兩次起滑角並比較。",
        apply() { m.write(mass); lift.click(); }
      }));
    }
  };

  /* =====================================================================
     自己寫的第一個問題（先猜）
     大部分實驗的「先猜」是量出來的：拉一根滑桿，問某個讀數變大還是變小。
     下面這 13 個量不到這種關係（要按發射、要記錄好幾筆、要換磁極，或是先降後升），
     自學版本來一打開只有一句「先調整一個初始條件」，學生不知道要看什麼，所以各寫一題：
       q 問題　a 三個答案　ok 對的是第幾個（從 0 數）　why 為什麼
       run 動手怎麼做　see 盯著哪個讀數　show 留在畫面上的控制項（其餘收進「其他設定」）
       got 做到什麼程度才公布答案；r(讀數) 讀現在的值，m 記做過哪幾種　play 做法要按播放
     沒有 run 的（拍、偏振）就照原本的做法，把滑桿從頭拉到尾。
     答案都用實驗台驗過，見 tools/tests/ask-test.js。
     ===================================================================== */
  // 只保留當次操作量到的證據。條件不同的兩輪（例如換了砲彈）不可湊成一組。
  function trials(m, ...conditions) {
    const key = conditions.join();
    if (key !== m.condition) { m.condition = key; m.samples = new Map(); }
    return m.samples;
  }
  const speed = v => PL.fmt(v, 2) + " m/s";
  const ASK = {
    "measurement-error": {
      q: "尺的零點偏了 2 mm。多量幾次再取平均，平均值會更接近真正的長度嗎？",
      a: ["會，量越多次越準", "不會，還是差大約 2 mm", "反而越差越多"], ok: 1,
      run: "選「未校零 +2mm」，按「一次補滿到建議次數」量滿 8 筆。先看平均值，再按「揭曉真值」算差距。", see: "平均值與真值差",
      show: ["量測情境", "量測一次"],
      got(r, m, s) {
        const n = s.readings.length, bias = r("零點偏移 b（系統誤差）").n;
        const ok = bias === 2 && r("尺的解析度 r").n === 1;
        const diff = r("平均值與真值差").n, ready = ok && n >= 8 && s.revealed && diff != null;
        if (!ok && (n || bias)) m.note = "先選「未校零 +2mm」，再用這支尺重新量。";
        else if (ok && !ready) m.note = n < 8 ? "還差 " + (8 - n) + " 筆才滿 8 筆。" : "按「揭曉真值」檢查差距。";
        if (n) m.rows = [[n + " 筆平均", PL.fmt(r("平均值 x̄").n, 2) + " mm"],
          ["平均值與真值差", ready ? (diff > 0 ? "+" : "") + PL.fmt(diff, 2) + " mm" : "—"]];
        return ready;
      },
      why: "這支尺每次都有 +2 mm 的偏移。多量幾次能減小隨機誤差對平均值的影響，卻無法消除偏移。要先校零，或從讀值扣掉偏移量。"
    },
    "inertia": {
      q: "地面完全沒有摩擦。推一下就放手，木箱會怎樣？",
      a: ["慢慢停下來", "一直用同樣的速度往前", "越滑越快"], ok: 1,
      run: "把「摩擦係數 μ」拉到 0，按「推一下」。保持地面不變，比較剛放手和滑過 8 m 後的速度。", see: "速度 v",
      show: ["推出初速", "摩擦係數 μ"], first: 1,
      got(r, m, s) {
        if (!(s.launch > 0)) return false;
        const free = r("摩擦係數 μ").n === 0 && s.v === s.launch;
        if (!free) m.note = "這趟有摩擦。先把 μ 調到 0，再推一次。";
        if (free && s.x >= 8) {
          m.rows = [["剛放手", speed(s.launch)], [PL.fmt(s.x, 1) + " m", speed(s.v)]];
          return true;
        }
        m.live = [PL.fmt(s.x, 1) + " m", speed(s.v)];
        return false;
      },
      why: "沒有力去改變它，速度就不變，這就是慣性。平常的東西會停下來，是因為有摩擦力在拉。"
    },
    "collision2d": {
      q: "白球和一顆靜止、質量相同的球發生彈性斜碰。撞完之後，兩顆球的速度方向夾幾度？",
      a: ["小於 90°", "剛好 90°", "大於 90°"], ok: 1,
      run: "先按「發射」。改變「瞄準參數 b」的大小，再斜碰一次。保持 b，把「質量比 m₂/m₁」調到 2，再發射比較。", see: "夾角",
      show: ["瞄準參數 b", "質量比"],
      got(r, m, s) {
        const b = Math.abs(r("瞄準參數 b").n), ratio = r("質量比 m₂/m₁").n, angle = r("夾角").n;
        const hits = trials(m), valid = b > 0 && b < 1;
        if (s.done && valid && angle > 0 && (ratio === 1 || ratio === 2)) {
          const pair = hits.get(b) || {};
          pair[ratio] = PL.fmt(angle, 1) + "°";
          hits.set(b, pair);
        }
        const equal = [...hits.keys()].filter(x => hits.get(x)[1]);
        const match = equal.find(x => hits.get(x)[2]);
        const last = match || (hits.get(b)?.[1] ? b : equal.at(-1));
        const first = equal.find(x => x !== last);
        const sample = (x, k) => [(k === 1 ? "等質量" : "質量比 2") + (x ? " · |b|=" + x : ""), hits.get(x)?.[k] || "—"];
        if (equal.length) m.rows = [sample(first || last, 1), sample(first && last, 1), sample(first && last, 2)];
        if (first && match) return true;
        if (!valid) m.note = "正碰或擦邊看不出兩條斜向速度。讓 |b| 介於 0 和 1 之間。";
        else if (equal.length < 2 && ratio !== 1) m.note = "先把質量比調回 1，找兩種不同的偏移量。";
        else if (equal.length === 1) m.note = "保持等質量，換一個不同的 |b| 再發射。";
        else if (last) m.note = "用 |b| = " + last + "、質量比 2 發射，對照同一個偏移量。";
        return false;
      },
      why: "等質量、其中一球原本靜止時，動量和動能守恆使兩球在彈性斜碰後垂直分開。換重球再撞，夾角就變了。"
    },
    "recoil": {
      q: "砲彈不變，換一門比較重的砲。發射的時候，砲身往後退的速度會怎樣？",
      a: ["變快", "變慢", "一樣快"], ok: 1,
      run: "按「發射」，記下後座速率。只改「砲身質量 M」，再發射一次，比較兩次的速率。", see: "砲身後座 V",
      show: ["砲身質量 M"],
      got(r, m, s) {
        const M = r("砲身質量 M").n, v = r("爆炸釋放（砲彈速度）").n;
        const shots = trials(m, r("砲彈質量 m").n, v);
        if (s.fired && s.v2 === v && s.v1 < 0) shots.set(M, speed(-s.v1));
        if (shots.size) {
          m.rows = [...shots].sort(([a], [b]) => a - b).map(([mass, u]) => [mass + " kg", u]);
          if (shots.size === 1) m.rows.push(["另一門砲", "—"]);
        }
        return shots.size >= 2;
      },
      why: "開砲前的總動量是 0，開砲後也要是 0，所以砲身和砲彈的動量一樣大、方向相反。砲身越重，速度就越小。"
    },
    "ballistic-pendulum": {
      q: "子彈打進木塊，停在裡面，兩個一起盪上去。子彈原本的動能，有多少變成盪高的位能？",
      a: ["幾乎全部", "大約一半", "不到一成"], ok: 2,
      run: "用預設的 0.010 kg 子彈按「發射」，等擺停下讀取高度。調大「子彈質量 m」再發射，比較位能占原動能的百分比。", see: "上升高度 h",
      show: ["子彈質量 m"],
      got(r, m, s) {
        const mass = r("子彈質量 m").n, M = r("木塊質量 M").n, v = r("子彈初速 v").n;
        const base = mass === .01 && M === 2 && v === 300;
        const end = s.phase === "swing" && Math.abs(s.thD - s.limit) < 1e-7;
        const h = r("上升高度 h").n;
        if (end && h > 0) {
          const fraction = (mass + M) * 9.8 * h / (.5 * mass * v * v);
          const row = [PL.fmt(mass * 1000, 0) + " g · " + PL.fmt(h, 3) + " m", PL.fmt(100 * fraction, 2) + "%"];
          if (base) m.base = row;
          else if (mass > .01) m.more = row;
        }
        if (m.base || m.more) m.rows = [m.base || ["10 g", "—"], m.more || ["較重的子彈", "—"]];
        if (!m.base && !base) m.note = "還缺預設條件的讀數。用 0.010 kg、木塊 2 kg、初速 300 m/s 發射。";
        else if (!end && s.phase !== "ready") m.live = ["上升高度 h", PL.fmt(h, 3) + " m"];
        else if (m.base && !m.more) m.note = "改用大於 0.010 kg 的子彈，再發射一次。";
        return m.base && m.more;
      },
      why: "嵌入時大部分動能轉成形變和熱。預設的 450 J 只剩約 2.2 J 動能可轉成位能。"
    },
    "work-energy": {
      q: "小車從靜止開始，拉過一樣長的距離。合力變成 4 倍，最後的速度會變成幾倍？",
      a: ["2 倍", "4 倍", "16 倍"], ok: 0,
      run: "按「阻力設為 0」，把「施力 F」調成 5 N，按「施力」跑完 16 m。換成 20 N，讓同一台車再跑完全程。", see: "速度 v",
      show: ["施力", "操作重點"], first: 1,
      got(r, m, s) {
        const f = r("施力 F").n, drag = r("阻力 f").n, runs = trials(m, r("質量 m").n);
        const reached = s.x >= 16;
        if (!drag && reached && (f === 5 || f === 20) && Math.abs(s.Wnet - 16 * f) < 1e-6) runs.set(f, speed(s.v));
        if (runs.size) m.rows = [5, 20].map(force => [force + " N · 16 m", runs.get(force) || "—"]);
        if (drag) m.note = "目前仍有阻力，按「阻力設為 0」。";
        else if (reached && !runs.has(f)) m.note = "設定好施力後，按「施力」從起點重跑。";
        else if (!reached && s.x) m.live = [PL.fmt(s.x, 1) + " / 16 m", speed(s.v)];
        return runs.size === 2;
      },
      why: "淨功變 4 倍，動能也變 4 倍。動能和速度的平方成正比，所以速度只變 2 倍。"
    },
    "heat-engine-principle": {
      q: "塞子噴出去的那一瞬間，試管裡氣體的內能會怎樣？",
      a: ["變大", "變小", "不變"], ok: 1,
      play: 1, run: "按「播放」加熱。壓力快滿的時候，注意塞子噴出去那一刻，內能是往上還是往下。", see: "管氣內能（相對）",
      show: ["酒精燈加熱功率"],
      got(r, m, s) {
        if (!s.release) { m.live = ["管氣內能（相對）", r("管氣內能（相對）").s]; return false; }
        m.rows = [["噴出前的內能", PL.fmt(s.release.before, 1)], ["噴出後的內能", PL.fmt(s.release.after, 1)]];
        return true;
      },
      why: "氣體把塞子推出去，是在對外作功，用掉的是自己的內能，所以溫度也跟著下降。管口的白霧，就是水蒸氣變冷之後凝成的小水滴。"
    },
    "beats": {
      q: "固定 f₂ = 9 Hz，把 f₁ 從 4 Hz 慢慢調到 12 Hz。示波器上每秒強弱起伏的次數（拍頻）會怎麼變？",
      a: ["一直變多", "先變少，再變多", "一直變少"], ok: 1,
      why: "拍頻是頻率差的絕對值。越接近 9 Hz，包絡起伏越慢。兩路同頻時拍頻為零，繼續調高就再次增加。"
    },
    "lens-displacement": {
      q: "物體和光屏相距 240 cm，凸透鏡焦距為 40 cm。把透鏡從左邊慢慢移到右邊，光屏上會出現幾次清楚的像？",
      a: ["1 次", "2 次", "一直都很清楚"], ok: 1,
      run: "慢慢掃過「透鏡位置 x/D」全程。看清晰度，接近峰值就左右微調，清晰時按「記錄清晰像位置」。", see: "光屏成像",
      show: ["透鏡位置 x/D", "記錄清晰像位置"],
      got(r, m, s) {
        const D = r("物體到光屏距離 D").n, f = r("實際焦距 f").n;
        if (D !== 240 || f !== 40) { m.note = "請把物屏距調回 240 cm、焦距 40 cm 再找。"; return false; }
        const sharp = s.clarityNow === 1, x = r("目前透鏡位置 x").n;
        const recorded = s.recorded.some(pos => (pos - D / 2) * (x - D / 2) > 0);
        if (s.recorded.length) m.rows = s.recorded.map(pos => ["已記錄位置", PL.fmt(pos, 1) + " cm"]);
        if (s.recorded.length === 2) return true;
        if (sharp) m.note = recorded ? "這裡已記錄，繼續掃過剩下的導軌。" : "現在清晰，可以記錄了。";
        else if (s.clarityNow > .6) m.note = "接近焦點了。每次只微調一格，看看有沒有更清楚。";
        return false;
      },
      why: "兩個位置的物距和像距剛好對調。透鏡靠近蠟燭時像放大，靠近光屏時像縮小。"
    },
    "polarization": {
      q: "兩片偏振片本來方向相同，把其中一片從 0° 慢慢轉到 180°。穿過去的光會怎麼變？",
      a: ["一直變暗", "先變暗到全黑，再變亮", "亮度都不變"], ok: 1,
      why: "第二片只讓和它同方向的振動通過。轉到 90° 時一點都過不去，再轉下去又慢慢亮回來。"
    },
    "lenz": {
      q: "把磁鐵的 N 極推近線圈，線圈會把磁鐵往外推，還是往裡面拉？",
      a: ["往外推", "往裡面拉", "不推也不拉"], ok: 0,
      play: 1, run: "按「播放」看 N 極接近。改「磁鐵動作」讓它遠離，再播放。把「朝向線圈的磁極」換成 S，重做這兩種動作。", see: "磁鐵與線圈",
      show: ["朝向線圈的磁極", "磁鐵動作"],
      got(r, m, s) {
        const cases = ["N1", "N0", "S1", "S0"];
        m.rows = cases.map(key => {
          const side = s.seen[key], label = key[0] + (key[1] === "1" ? " 極接近" : " 極遠離");
          return [label, side ? side + (side === key[0] ? " 極 · 排斥" : " 極 · 吸引") : "—"];
        });
        return cases.every(key => s.seen[key]);
      },
      why: "線圈總是反抗變化：靠近就往外推，離開就往回拉，換成 S 極也一樣。所以推磁鐵要出力，這份力作的功才會變成電能。"
    },
    "em-spectrum": {
      q: "哪一種電磁波會把原子裡的電子打出來（游離輻射）？",
      a: ["波長很長的無線電波", "看得見的光", "波長很短的 X 射線"], ok: 2,
      run: "選「FM 廣播 100 MHz」「綠光 550 nm」「X 光 0.05 nm」，比較單一光子的能量，找出達到模型 10 eV 門檻的波。", see: "游離輻射？",
      show: ["波長 log₁₀(λ / m)", "生活中的例子"], first: 1,
      got(r, m, s) {
        const cases = [["fm", "FM"], ["green", "綠光"], ["x", "X 光"]];
        m.rows = cases.map(([id, title]) => [title + " (eV)", s.samples[id] ? PL.fmt(s.samples[id], 2) : "—"]);
        if (cases.every(([id]) => s.samples[id])) return true;
        if (s.chosen) m.live = ["游離輻射？", r("游離輻射？").s];
        return false;
      },
      why: "波長越短、頻率越高，一個光子的能量就越大。X 射線的光子夠把電子打出原子；無線電波開得再強，每個光子的能量還是太小。"
    },
    "geiger-statistics": {
      q: "每次數的時間從 10 秒加長到 60 秒。計數忽多忽少的程度（占平均的百分之幾）會怎樣？",
      a: ["變大", "變小", "不變"], ok: 1,
      run: "用 10 秒的時間窗按「連續計數 8 次」。把「每次量測時間窗」拉到 60 秒，再按一次，對照兩組相對標準差。", see: "相對標準差 s/N̄",
      show: ["每次量測時間窗", "計數一次"], first: 1,
      got(r, m, s) {
        const win = r("每次量測時間窗").n, sets = s.comparison, n = s.trials.length;
        if (win !== 10 && win !== 60) m.note = "用相同計數率，比較 10 秒和 60 秒的時間窗。";
        else if (n && n < 8) m.note = "這組還差 " + (8 - n) + " 次。";
        else if (n && sets[win] == null) m.note = "還沒數到事件。繼續計數，再比較相對標準差。";
        m.rows = [10, 60].map(t => [t + " s", sets[t] == null ? "—" : PL.fmt(sets[t], 1) + "%"]);
        return sets[10] != null && sets[60] != null;
      },
      why: "計數有隨機起伏。平均每窗 N 次，預期的相對標準差約為 1/√N。計數率不變，時間窗越長，預期比例越小。只做 8 次有時看不出趨勢，可以多量幾組。"
    }
  };
  // 小螢幕的儀器可能已捲出畫面。把這一輪真正量到的數值留在操作區下方，
  // 與滑桿題共用讀數卡。連續變化的即時值不進入報讀器的通知區。
  function showTrial(root, m) {
    if (root.id !== "sim-root" || root.dataset.step !== "try" || !root.classList.contains("is-path")) return;
    const out = root.querySelector(".path-card > .path-out");
    if (!out) return;
    if (m.out !== out) {
      m.out = out;
      const panel = document.createElement("div");
      panel.className = "path-manual";
      panel.style.order = "5";
      out.before(panel);
      m.liveBox = document.createElement("div");
      m.summary = document.createElement("div");
      m.summary.setAttribute("role", "status");
      panel.append(m.liveBox, m.summary);
      m.last = m.lastLive = null;
    }
    function item(host, style, label, value) {
      const box = document.createElement("div"), name = document.createElement("span"), text = document.createElement("b");
      box.className = style;
      name.textContent = label;
      text.textContent = value;
      box.append(name, text);
      host.append(box);
    }
    const live = JSON.stringify(m.live);
    if (m.lastLive !== live) {
      m.lastLive = live;
      m.liveBox.replaceChildren();
      if (m.live) item(m.liveBox, "path-now", ...m.live);
    }
    const key = JSON.stringify([m.rows, m.note]);
    if (key === m.last) return;
    m.last = key;
    m.summary.replaceChildren();
    if (m.rows?.length) {
      const sheet = document.createElement("div");
      sheet.className = m.rows.length === 3 ? "path-pair three" : "path-pair";
      for (const row of m.rows) item(sheet, "path-sample", ...row);
      m.summary.append(sheet);
    }
    if (m.note) {
      const hint = document.createElement("p");
      hint.className = "path-flat";
      hint.textContent = m.note;
      m.summary.append(hint);
    }
  }
  /* 給自學版的「先猜」、預測面板和關卡版用。每次呼叫都是新的一份（m 從空白開始） */
  PL.ask = ctx => {
    const a = ASK[ctx.id], r = reader(ctx), knobs = () => (ctx.sliders || []).map(s => s.read()).join();
    let m = {}, was = a && knobs(), listening = false;
    /* 滑桿剛動過的那一刻，讀數可能還是上一組的（畫面晚一格才更新）：等滑桿停住再看 */
    const got = () => {
      if (!a.got || PL.probing) return false;
      const now = knobs(), still = now === was;
      was = now;
      if (!still && ctx.id !== "lens-displacement") return false;
      const scene = ctx.canvases?.find(c => c.isStage)?.state;
      if (!scene) return false;
      if (!listening && ctx.controls) {
        listening = true;
        ctx.controls.push(() => {
          m.liveBox?.parentNode?.remove();
          m = {};
        });
      }
      m.rows = m.note = m.live = null;
      const ready = !!a.got(r, m, scene);
      showTrial(ctx.root, m);
      return ready;
    };
    return a ? Object.assign({}, a, { got, trial: () => ({
      rows: m.rows?.map(row => row.slice()), note: m.note, live: m.live?.slice()
    }) }) : null;
  };
  PL.ask.ids = Object.keys(ASK);
  // 逐步自學和闖關先讓學生親手操作。自由探索、教師操作與獨立建置保留預測及定位工具。
  PL.ask.guided = root => root.dataset?.duoGuide === "1" ||
    (root.id === "sim-root" && !!document.getElementById("exp-view")?.classList.contains("is-path")
      && !/[?&]explore=1(?:&|$)/.test(location.hash));

  /* =====================================================================
     掛載
     ===================================================================== */
  /*
   * 演示模式只加一行「示範重點」。
   * 上台要的是：畫面乾淨、讀數大、知道下一句要問什麼——不是一整包備課資料。
   */
  function attachDemoTip(ctx) {
    if (!document.body.classList.contains("demo-mode")) return;
    const C = window.PhysicsLabCurriculum;
    if (!C || !C.modules) return;
    let exp = null;
    for (const m of C.modules) {
      exp = m.experiments.find(x => x.id === ctx.id);
      if (exp) break;
    }
    if (!exp) return;
    const tipText = (exp.points && exp.points[0]) || exp.concept || "";
    if (!tipText) return;
    const host = ctx.root.querySelector(".sim-readout-panel") || ctx.root;
    const tip = PL.el("p", "sim-demo-tip");
    tip.textContent = "示範重點：" + tipText;
    if (host.parentNode) host.parentNode.insertBefore(tip, host);
    else ctx.root.appendChild(tip);
  }

  function attach(ctx, api) {
    const id = ctx.id;
    const r = reader(ctx);
    let vd = null, poll = 0;

    try { attachDemoTip(ctx); } catch (e) {}

    const cz = PL.teachingCards?.CAUSALITY[id];
    if (cz && !(ctx.root.querySelector && ctx.root.querySelector(".sim-causality"))) {
      const host = ctx.root.querySelector(".sim-readout-panel") || ctx.root;
      PL.ui.causality(host, cz);
    }

    const pf = PRESETS[id];
    if (pf && !(ctx.root.querySelector && ctx.root.querySelector(".sim-presets"))) {
      const host = ctx.root.querySelector(".sim-controls") || ctx.root;
      let opts = [];
      try { opts = pf(ctx) || []; } catch (e) { opts = []; }
      if (opts.length) PL.ui.presets(host, { label: "操作重點", options: opts });
    }

    const proc = PL.teachingCards?.PROCEDURE[id];
    if (proc && !(ctx.root.querySelector && ctx.root.querySelector(".sim-procedure-card"))) {
      const host = ctx.root.querySelector(".sim-controls") || ctx.root;
      PL.ui.procedure(host, proc);
    }

    const vfn = VERDICT[id];
    if (vfn && !(ctx.root.querySelector && ctx.root.querySelector(".sim-verdict"))) {
      const host = ctx.root.querySelector(".sim-readout-panel") || ctx.root;
      vd = PL.ui.verdict(host, { label: "—" });
      const refresh = () => {
        let out = null;
        try { out = vfn(r, ctx); } catch (e) { out = null; }
        if (out) vd.set(out[0], out[1]);
      };
      refresh();
      /*
       * 判定必須跟著讀數更新，但實驗「進場不自動播放」時動畫迴圈不會跑，
       * 因此不能只靠 onTick。改用輕量輪詢：只讀幾個已經算好的數字，
       * 每 250 ms 一次，成本可以忽略，而且暫停時照樣正確。
       */
      poll = setInterval(refresh, 250);
      if (api && typeof api.stop === "function") {
        const orig = api.stop;
        api.stop = function () { clearInterval(poll); return orig.apply(this, arguments); };
      }
      // 同一個 root 被重建（載入失敗後重試）時沒有人會呼叫舊的 api.stop，也要停
      if (ctx.dispose) ctx.dispose(() => clearInterval(poll));
    }
  }

  PL._hooks.onBuilt((ctx, api) => {
    try { attach(ctx, api); } catch (e) { console.warn("教學補充掛載失敗：" + ctx.id, e); }
  });
})();
