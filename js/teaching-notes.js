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
      if (/滑|動/.test(s)) return ["滑動時受動摩擦力。減小拉力，觀察木塊何時停住。", "bad"];
      return ["木塊靜止。靜摩擦力與拉力大小相等、方向相反，大小不超過靜摩擦上限。", "ok"];
    },
    /*
     * 滑動之後讀到的是動摩擦，它本來就比最大靜摩擦小：拿「實際摩擦力 ≤ 上限」當判準，
     * 物體已經在滑了還會說撐得住。所以先看實驗自己判定的狀態。
     */
    "wall-friction": (r, ctx) => {
      const f = r("實際摩擦力 f").n, max = r("最大靜摩擦").n;
      if (f == null || max == null) return null;
      return /滑/.test(r("判讀結果").s)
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
      return /滑/.test(s)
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
      if (/清晰|成像/.test(img) && !/未|不/.test(img)) return ["成像清晰：這是位移法的其中一個位置", "ok"];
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

  /* =====================================================================
     學生必做實驗的操作流程

     寫的是「拿到器材之後在實驗室怎麼做」，不是「在這個畫面上怎麼拉滑桿」。
     模擬因此成為實驗課的預習工具：學生進實驗室前已經知道要量幾次、
     要作什麼圖、要從斜率求什麼。

     每一個都附「鐵律」——實驗課真正的重點在誤差來源，
     學測的實驗題也幾乎都考這個。
     ===================================================================== */
  const PROCEDURE = {
    "pendulum-measure-g": {
      title: "實驗流程：單擺測重力加速度",
      steps: [
        "量<strong>擺長 L</strong>：從懸點量到<strong>球心</strong>，也就是線長加上球的半徑。",
        "拉開<strong>小於 10°</strong>放手。角度太大時 sinθ ≈ θ 不成立，週期會偏長。",
        "計時<strong>連續 20 次全振動</strong>的總時間，除以 20 得到 T。",
        "換 5～6 個不同的 L 重複，作 <strong>T²–L 圖</strong>。",
        "由斜率求 g：T² = (4π²/g)·L，所以 <strong>g = 4π² / 斜率</strong>。"
      ],
      rule: "擺長要量到<strong>球心</strong>不是球頂；計時要數<strong>多次</strong>再除，" +
        "才能把每次按碼錶的反應時間攤掉。只量一次的誤差可以到好幾個百分比。"
    },
    "spring-measure-k": {
      title: "實驗流程：測彈簧的彈性常數",
      steps: [
        "先記下不掛砝碼時指針的<strong>原始讀數</strong>，之後所有伸長量都以它為基準。",
        "逐次加掛砝碼，每次記錄<strong>總質量 m 與對應的伸長量 x</strong>。",
        "至少取 6 組，並確認最後幾組仍落在直線上（沒有超過彈性限度）。",
        "作 <strong>F–x 圖</strong>（F = mg），斜率就是彈性常數 k。",
        "再<strong>逐次卸下</strong>砝碼記錄一遍，比較上升與下降兩條線是否重合。"
      ],
      rule: "超過<strong>彈性限度</strong>後 F–x 不再是直線，而且彈簧會永久變形，" +
        "卸載後回不到原長。上下兩趟不重合就是已經拉壞了，那幾組資料不能用。"
    },
    "lens-focal-measurement": {
      title: "實驗流程：測凸透鏡焦距",
      steps: [
        "<strong>粗測</strong>：用遠處窗景在光屏上成像，此時屏距約等於 f，先有個概念。",
        "把物、透鏡、光屏排在光具座上，<strong>三者中心等高共軸</strong>。",
        "調整位置直到光屏上出現最清晰的像，記下<strong>物距 p 與像距 q</strong>。",
        "換 5 組以上不同的 p 重複。",
        "用 <strong>1/q 對 1/p 作圖</strong>，兩軸截距都是 1/f（直線斜率為 −1）。"
      ],
      rule: "三者<strong>不共軸</strong>是最常見的系統誤差，像會歪掉且判斷不出最清晰的位置。" +
        "另外 p 必須大於 f 才成實像，p < f 時光屏上永遠接不到像。"
    },
    "lens-displacement": {
      title: "實驗流程：位移法（共軛法）測焦距",
      steps: [
        "固定物與光屏。要找到兩個清晰像位置，<strong>D 必須大於 4f</strong>。D = 4f 時兩個位置會重合。",
        "移動透鏡，會找到<strong>兩個</strong>都能成清晰像的位置（一個成放大像、一個成縮小像）。",
        "記下這兩個位置的距離 <strong>d</strong>。",
        "代入 <strong>f = (D² − d²) / (4D)</strong>。",
        "換不同的 D 重複幾次，取平均。"
      ],
      rule: "位移法的好處是<strong>不必量物距與像距</strong>。透鏡中心的位置很難量準，" +
        "這個方法完全避開它，只量兩個成像位置的相對距離，所以比 1/p+1/q 法準。"
    },
    "lens": {
      title: "實驗流程：凸透鏡成像規律",
      steps: [
        "先確認焦距 f，並在光具座上標出 <strong>f 與 2f</strong> 的位置。",
        "把物依序放在 <strong>p > 2f、p = 2f、f < p < 2f、p = f、p < f</strong> 五個區間。",
        "每一個區間都在光屏上找像，記錄<strong>倒立／正立、放大／縮小、實像／虛像</strong>。",
        "p = f 時光屏上接不到像（平行光射出），p < f 時要從透鏡另一側<strong>用眼睛看</strong>虛像。",
        "整理成表格，對照 1/p + 1/q = 1/f 驗算。"
      ],
      rule: "<strong>虛像接不到光屏上</strong>。p < f 時不是實驗失敗，是成了正立放大的虛像，" +
        "要移開光屏、從透鏡另一側直接看。這一點每年都考。"
    },
    "mirror": {
      title: "實驗流程：面鏡成像規律",
      steps: [
        "用平行光找出凹面鏡的<strong>焦點</strong>，量出焦距 f（約為曲率半徑的一半）。",
        "把物放在 <strong>p > 2f、p = 2f、f < p < 2f、p < f</strong> 各區間。",
        "凹面鏡在 p > f 時成實像，可用光屏承接；<strong>p < f 成正立放大虛像</strong>，要用眼睛看。",
        "換凸面鏡重做：不論物在哪裡，凸面鏡永遠成<strong>正立縮小虛像</strong>。",
        "以 1/p + 1/q = 1/f 驗算，並注意<strong>凸面鏡的 f 取負值</strong>。"
      ],
      rule: "符號規則是這一題最常錯的地方：<strong>凸面鏡焦距為負、虛像的像距為負</strong>。" +
        "算出負的像距不是算錯，負號就表示這是虛像。"
    },
    "iv-measurement": {
      title: "實驗流程：伏特計與安培計測電阻",
      steps: [
        "依電路圖接線，安培計<strong>串聯</strong>、伏特計<strong>並聯</strong>在待測電阻兩端。",
        "先把可變電阻調到<strong>最大</strong>再合上開關，避免一通電就過流。",
        "逐次調小可變電阻，記錄<strong>至少 6 組</strong>對應的 V 與 I。",
        "作 <strong>V–I 圖</strong>，若為直線則此電阻為定值電阻。",
        "由<strong>斜率</strong>求 R，不要用單一組的 V/I，那等於只量了一次。"
      ],
      rule: "電表接法要看待測電阻大小：<strong>大電阻用安培計內接</strong>（安培計誤差相對小）、" +
        "<strong>小電阻用安培計外接</strong>。接反了會產生系統誤差，而且圖形照樣是漂亮的直線，看不出來。"
    },
    "heat-engine-principle": {
      title: "操作檢核與台灣 108 對應",
      steps: [
        "先用「課本標準」預設播一次：注意壓力條要<strong>累積到阻力門檻</strong>才會噴，不是一加熱就噴。",
        "換「弱火慢熱」與「強火快噴」：比較壓力爬升的速度：火力決定內能累積得多快，塞子多緊決定門檻多高。",
        "塞子射出瞬間盯住管口：<strong>白霧出現</strong>與<strong>內能下降／力學能上升</strong>是同一件事的兩面。",
        "讀因果面板：火焰到內能是「熱傳遞」，內能到塞子是「作功」，這兩種改變內能的方式不要混在一起。",
        "想一想：為什麼這個演示<strong>不能</strong>叫完整熱機？（沒有循環、沒有把塞子送回起點、廢熱沒有被利用）"
      ],
      rule: "迷思鐵律：<strong>白霧不是水蒸氣</strong>（蒸氣不可見，白霧是液化小液滴）；" +
        "內能也<strong>不會 100% 變成力學能</strong>（器壁吸熱與散熱必然存在）。" +
        "108 對應：國中自然「物質與能量／能源」→ 高中必修能量守恆 → 選修熱力學與本站 heat-engine。"
    },
    "circuit-sandbox": {
      title: "操作檢核：自由接線前先想清楚",
      steps: [
        "接線前先在腦中畫迴路：電池<strong>正極→開關→安培計→燈泡→負極</strong>，別邊接邊猜。",
        "安培計<strong>串聯</strong>在迴路裡、伏特計<strong>並聯</strong>在待測元件兩端。接反了讀不到數字，還可能弄壞儀表。",
        "合上開關後盯著燈泡亮度與安培計：把可變電阻調大，電流怎麼變？",
        "把伏特計改接到可變電阻兩端，比較它和燈泡分到的電壓，就能看到串聯分壓。",
        "挑戰：把電池兩極直接接起來（短路），看電流衝到多少。實驗室禁止短路就是這個原因。"
      ],
      rule: "任何時候都要先確認<strong>迴路完整、電表接法正確</strong>再合上開關。" +
        "短路時電流只受電池內阻限制（這裡約 15 A），實際電池會發熱損壞；" +
        "伏特計並聯、安培計串聯接反是實驗室最危險也最常見的錯誤。"
    },
    "wheatstone": {
      title: "實驗流程：惠斯登電橋測電阻",
      steps: [
        "接好電橋，把待測電阻 Rx 與標準電阻 Rs 分別接在兩臂。",
        "檢流計<strong>先串一個保護電阻</strong>，避免偏轉過大燒壞。",
        "移動滑動接點，找到<strong>檢流計指零</strong>的平衡位置。",
        "平衡後<strong>移除保護電阻</strong>再細調一次，提高靈敏度。",
        "由 <strong>Rx / Rs = L₁ / L₂</strong> 算出 Rx；交換 Rx 與 Rs 的位置再測一次取平均。"
      ],
      rule: "電橋準是因為它看的是「<strong>指零</strong>」，不是讀數值。指零時電流為零，" +
        "檢流計本身的刻度誤差完全不影響結果，所以比用伏特計和安培計量更準。" +
        "平衡點應盡量落在<strong>滑線中段</strong>，兩端的相對誤差較大。"
    },
    "closed-circuit-emf": {
      title: "實驗流程：測電池的電動勢與內電阻",
      steps: [
        "電池串聯可變電阻與安培計，伏特計<strong>並聯在電池兩端</strong>。",
        "改變可變電阻，記錄<strong>至少 6 組</strong>對應的端電壓 V 與電流 I。",
        "外電阻<strong>不要調得太小</strong>，以免電流過大使電池發熱、內阻改變。",
        "作 <strong>V–I 圖</strong>，得到一條下降的直線。",
        "<strong>縱軸截距 = 電動勢 ε，斜率的絕對值 = 內電阻 r</strong>（V = ε − Ir）。"
      ],
      rule: "電池用久了內阻會上升，所以整個實驗要<strong>盡快完成</strong>，" +
        "而且每組資料之間讓電池<strong>稍作休息</strong>。前後兩組資料若明顯不在同一直線上，" +
        "多半是電池在實驗過程中變了，不是量錯。"
    },
    "resistance-vs-temperature": {
      title: "實驗流程：電阻隨溫度的變化",
      steps: [
        "把待測金屬線圈浸入水浴，溫度計的<strong>感溫泡要靠近線圈</strong>，不要碰到容器壁。",
        "緩慢加熱，每升高約 10 °C 記錄一次<strong>溫度 T 與電阻 R</strong>。",
        "每次讀數前<strong>停止加熱並攪拌</strong>，等溫度穩定再讀，不然線圈和水的溫度不一樣。",
        "作 <strong>R–T 圖</strong>，金屬在中溫區間近似直線。",
        "由 R = R₀(1 + αT) 求溫度係數 α：<strong>α = 斜率 / R₀</strong>。"
      ],
      rule: "加熱太快是最大的誤差來源：<strong>水溫已經上去了，線圈還沒跟上</strong>，" +
        "量到的是兩個不同溫度的東西。務必停火、攪拌、等穩定再讀。"
    },
    "resonance-tube-sound-speed": {
      title: "實驗流程：共鳴管測聲速",
      steps: [
        "把音叉敲響後<strong>橫置</strong>於管口上方，不要碰到管口。",
        "緩緩改變管內水位（或抽拉管長），聽到<strong>聲音明顯變大</strong>的位置就是共鳴。",
        "記下<strong>第一共鳴</strong>的管長 L₁，繼續調找出<strong>第二共鳴</strong>的 L₂。",
        "波長 <strong>λ = 2(L₂ − L₁)</strong>。",
        "由 <strong>v = fλ</strong> 求聲速，並與當時室溫下的理論值比較。"
      ],
      rule: "不要用 L₁ = λ/4 直接算，管口有<strong>管口修正</strong>（約 0.6 倍管半徑），" +
        "第一共鳴的位置本來就不在剛好 λ/4。用<strong>兩次共鳴的差</strong>可以把這個修正完全消掉，" +
        "所以一定要找第二共鳴。"
    },
    "current-balance": {
      title: "實驗流程：電流天平測磁場",
      steps: [
        "通電<strong>之前</strong>先調整天平<strong>歸零</strong>，記下平衡狀態。",
        "通入電流 I，磁場對導線施力使天平失衡。",
        "加砝碼使天平<strong>回到原來的平衡位置</strong>，記下所加質量 m。",
        "此時 <strong>BIL = mg</strong>，可求出磁場 B。",
        "改變 I 重複 5～6 次，作 <strong>mg–I 圖</strong>，由斜率求 B（斜率 = BL）。"
      ],
      rule: "有效長度 L 只算<strong>位於磁場中的那一段</strong>導線，不是整條導線。" +
        "另外導線必須與磁場<strong>垂直</strong>，否則要乘上 sinθ。這兩點是這個實驗最常失分的地方。"
    },
    "cathode-ray-em": {
      title: "實驗流程：測電子的荷質比 e/m",
      steps: [
        "先只加<strong>電場</strong>，記錄電子束的偏轉量。",
        "再只加<strong>磁場</strong>，觀察偏轉方向與電場時相反。",
        "同時施加兩者並調整大小，直到電子束<strong>回到不偏轉的直線</strong>。",
        "此時電力與磁力平衡：<strong>eE = evB</strong>，得速度 <strong>v = E/B</strong>。",
        "移除電場，由磁場中的圓半徑 r 求 <strong>e/m = v / (Br)</strong>。"
      ],
      rule: "電場與磁場必須<strong>互相垂直、且都垂直於電子束</strong>，速度選擇器才成立。" +
        "另外偏轉板電壓與加速電壓是<strong>兩回事</strong>，不要混用：" +
        "加速電壓決定電子多快，偏轉電壓決定它偏多少。"
    },
    "motion-sensor": {
      title: "實驗流程：超音波測距與位置–時間圖",
      steps: [
        "把感測器固定，正對要追蹤的物體，距離<strong>不小於 0.15 m</strong>（太近測不到）。",
        "確認感測器與物體之間<strong>沒有其他反射面</strong>，否則會抓到錯的回波。",
        "開始記錄，讓物體做等速、加速、折返等不同運動。",
        "由 <strong>位置–時間圖的斜率</strong>讀出速度，斜率變化即為加速度。",
        "與碼錶＋米尺的手動量測比較，看看兩者差多少。"
      ],
      rule: "超音波測的是<strong>回波往返時間</strong>，再乘聲速的一半。" +
        "聲速會隨溫度改變，這會直接影響結果，不同室溫下要重新校正。"
    }};

  /* =====================================================================
     因果面板（自動探測看不出來的那些）

     探測引擎只能量「拉這根滑桿、那個讀數怎麼變」。
     但物理裡最重要的因果常常不是滑桿量得出來的：
     作用力與反作用力是同時存在的一對、冷次定律的方向由「反抗變化」決定、
     慣性講的是「不需要力」。這些要用寫的。
     ===================================================================== */
  const CAUSALITY = {
    "measurement-error": { title: "隨機誤差 vs 系統誤差", rows: [
      { name: "量測次數", tone: "a", note: "只壓低<strong>隨機誤差</strong>：平均值的標準誤約為 s/√N，量越多越穩。" },
      { name: "零點偏移", tone: "b", note: "<strong>系統誤差</strong>：平均值整體偏移，重複量測無法消除，必須校正儀器。" },
      { name: "解析度", tone: "c", note: "讀數只能落在刻度上，貢獻約 r/√12 的儀器不確定度。" }
    ]},
    "geiger-statistics": { title: "放射性計數為何每次都不一樣", rows: [
      { name: "平均計數率", tone: "a", note: "決定平均 N；時間窗越長，N 越大。" },
      { name: "隨機衰變", tone: "b", note: "單一原子何時衰變不可預測；多次量測的離散大約是 √N。" },
      { name: "相對誤差", tone: "c", note: "s/N ≈ 1/√N：計數越多，相對誤差越小，所以量久一點比較準。" }
    ]},
    "freefall": { title: "誰決定落體的快慢", rows: [
      { name: "高度 h", tone: "a", note: "從靜止釋放，全程保持 g 不變，t = √(2h/g)、v = √(2gh)。高度變四倍，時間與落地速率都變兩倍。" },
      { name: "重力 g", tone: "a", note: "同樣決定時間與速率。到月球（g 約 1.6）同樣的高度會落得慢很多。" },
      { name: "質量 m", tone: "b", note: "忽略空氣阻力時，a = mg/m = g。同一高度同時從靜止釋放，輕、重兩球同時落地。" }
    ]},
    "inertia": { title: "慣性講的是「不需要力」", rows: [
      { name: "初速", tone: "a", note: "決定它跑多遠、多久停下來，但不決定「會不會停」。" },
      { name: "摩擦力", tone: "b", note: "決定它停不停。摩擦為零時滑塊會一直等速前進。維持運動不需要力，改變運動才需要。" },
      { name: "常見誤解", tone: "c", note: "「有速度就一定有力在推」是錯的。等速直線運動的合力為零，力是用來改變速度的，不是維持速度的。" }
    ]},
    "collision2d": { title: "碰撞裡什麼守恆、什麼不守恆", rows: [
      { name: "總動量", tone: "a", note: "守恆，而且是<strong>分量各自守恆</strong>：x 方向與 y 方向要分開列式。這是二維碰撞與一維最大的差別。" },
      { name: "總動能", tone: "b", note: "只有彈性碰撞才守恆。非彈性碰撞的動能會變成形變與熱，但動量照樣守恆。" },
      { name: "碰撞角度", tone: "c", note: "光滑球的碰撞衝量沿兩球中心的連線。改變瞄準參數或質量比，再看兩球的速度方向。" }
    ]},
    "recoil": { title: "反衝：動量守恆的因果", rows: [
      { name: "總動量", tone: "a", note: "爆炸前為零，爆炸後仍為零：兩邊的 mv 大小相等、方向相反。這是「守恆」的意思。" },
      { name: "速度分配", tone: "b", note: "取發射方向為正，砲身與砲彈滿足 MV + mv = 0。固定砲彈的質量與速度，砲身越重，反衝速率越小。" },
      { name: "動能", tone: "c", note: "不守恆。爆炸把化學能轉成動能，總動能從零變成正的。動量守恆與動能守恆是兩回事。" }
    ]},
    "conservative": { title: "保守力與非保守力", rows: [
      { name: "重力作的功", tone: "a", note: "只看起點與終點的<strong>高度差</strong>，與走哪條路完全無關。保守力的定義就是這樣。" },
      { name: "摩擦作的功", tone: "b", note: "阻力大小固定時，作功與<strong>路徑長度</strong>成正比。繞遠路就損失更多，而且永遠是負功、拿不回來。" },
      { name: "能否定義位能", tone: "c", note: "只有保守力才能定義位能。摩擦力沒有「摩擦位能」這種東西，因為它的功取決於路徑。" }
    ]},
    "newton-cooling": { title: "冷卻速率由什麼決定", rows: [
      { name: "溫差", tone: "a", note: "冷卻速率正比於物體與環境的<strong>溫差</strong>：越燙降溫越快，接近室溫後越降越慢。" },
      { name: "環境溫度", tone: "a", note: "決定最後停在哪裡：物體只會趨近環境溫度，不會比它低。" },
      { name: "不是等速下降", tone: "b", note: "溫度隨時間是<strong>指數衰減</strong>不是直線。「每分鐘降幾度」這個說法在這裡不成立。" }
    ]},
    "polarization": { title: "偏振片的三個常見誤解", rows: [
      { name: "第一片", tone: "a", note: "不論入射的自然光偏振方向如何，通過後強度都變成一半，因為自然光在各方向均勻分布。" },
      { name: "第二片", tone: "a", note: "遵守馬呂士定律 I = I₀cos²θ，θ 是兩片<strong>透振方向的夾角</strong>，不是與入射光的夾角。" },
      { name: "夾在中間的第三片", tone: "b", note: "兩片正交時完全消光，但中間<strong>插入</strong>一片 45° 反而又有光透出來。這不矛盾，因為每一片都會改變光的偏振方向。" }
    ]},
    "diode-rectifier": { title: "整流電路裡誰決定誰", rows: [
      { name: "二極體", tone: "a", note: "決定電流<strong>方向</strong>：只讓一個方向通過，因此把交流變成脈動直流。" },
      { name: "濾波電容", tone: "b", note: "決定<strong>漣波大小</strong>：電容越大，電壓下降得越慢，輸出越平穩。它不改變平均值的方向。" },
      { name: "負載", tone: "c", note: "負載越重（電阻越小），電容放電越快，漣波就越明顯，所以濾波效果跟負載有關。" }
    ]},
    "current-field": { title: "電流的磁效應：方向怎麼定", rows: [
      { name: "電流方向", tone: "a", note: "決定磁場的<strong>環繞方向</strong>：右手握住導線，拇指指電流，四指的環繞方向就是 B。" },
      { name: "距離", tone: "a", note: "決定磁場<strong>強弱</strong>：長直導線的 B 與距離成反比，離兩倍遠只剩一半。" },
      { name: "磁場沒有起點終點", tone: "b", note: "磁力線是<strong>封閉曲線</strong>，不像電力線有正負端點，因為沒有磁單極。" }
    ]},
    "lenz": { title: "冷次定律：方向由「反抗」決定", rows: [
      { name: "感應電流方向", tone: "a", note: "永遠<strong>反抗磁通量的改變</strong>：磁鐵靠近就排斥它、遠離就吸引它。" },
      { name: "不是反抗磁場", tone: "b", note: "反抗的是<strong>變化</strong>不是磁場本身。磁鐵停著不動時磁通量再大，也沒有感應電流。" },
      { name: "為什麼一定是反抗", tone: "c", note: "若感應電流反而助長變化，磁鐵會自己越跑越快，能量憑空變多，違反能量守恆。所以冷次定律是能量守恆的結果。" }
    ]},
    "ampere-force": { title: "載流導線受的磁力：大小與方向", rows: [
      { name: "電流與磁場的夾角", tone: "a", note: "F = BIL·sinθ。<strong>平行時力為零</strong>、垂直時最大。這是最常被忽略的一點。" },
      { name: "力的方向", tone: "b", note: "同時垂直於電流與磁場（右手開掌定則／F = IL × B），不在電流方向上，也不在磁場方向上。" },
      { name: "有效長度", tone: "c", note: "L 只算<strong>位於磁場中</strong>的那一段導線，不是整條導線的長度。" }
    ]},
    /*
     * 這兩個實驗只有一到三根滑桿，探測引擎找不到「兩條以上的有效關係」，
     * 因此自動因果面板不會生成——但它們各自都有一個學生一定會搞錯的重點，
     * 所以手寫。
     */
    "ballistic-pendulum": { title: "彈道擺：兩個階段要分開算", rows: [
      { name: "第一階段", tone: "a", note: "子彈嵌入木塊是<strong>完全非彈性碰撞</strong>：動量守恆、動能不守恆（大量動能變成形變與熱）。用 mv = (m+M)V。" },
      { name: "第二階段", tone: "b", note: "擺升時<strong>力學能守恆</strong>，V² = v² + 2gh。若到折返點才停下，v = 0。若先鬆繩或抵達圓頂，還要計入當時的動能。" },
      { name: "最常見的錯", tone: "c", note: "把兩個階段合起來用「能量守恆」一次算完，這樣算出來的初速是錯的，因為碰撞那一瞬間動能沒有守恆。" }
    ]},
    "rutherford": { title: "散射實驗推論出什麼", rows: [
      { name: "瞄準參數 b", tone: "a", note: "決定散射角：<strong>b 越小、越接近正對，偏折越大</strong>。b 很大時幾乎直線通過。" },
      { name: "原子核電荷 Z", tone: "a", note: "決定庫侖斥力的強度。Z 越大，同樣的 b 會偏折得更多。" },
      { name: "推論的依據", tone: "b", note: "要看的不是「大部分粒子直線通過」，是<strong>極少數被反彈回來</strong>。" +
        "這在均勻分布的模型下機率幾乎為零，因此正電荷必定<strong>集中在極小的核</strong>裡。" }
    ]},
    // 讀數永遠是 0，自動量不出關係；而「改什麼都還是 0」正是這個實驗要教的
    "electrostatic-shield": { title: "殼內為什麼是零", rows: [
      { name: "外加電場 E", tone: "c", note: "改了也沒用：不管外面多強，<strong>殼內都是 0</strong>。外面越強，外表面的感應電荷就越多，剛好把它抵銷。" },
      { name: "屏蔽厚度", tone: "c", note: "也不影響。電荷只待在表面，殼再薄都擋得住靜電場。" },
      { name: "感應電荷", tone: "b", note: "一側聚正電、一側聚負電，它們在殼內造出的電場和外加的<strong>大小相同、方向相反</strong>。" }
    ]},
    "incline-friction-coefficient": { title: "臨界角測 μs 的因果", rows: [
      { name: "傾角", tone: "a", note: "決定重力沿斜面的分量。角度越大，下滑的趨勢越強。" },
      { name: "臨界角", tone: "b", note: "由<strong>接觸面的材質</strong>決定，tan θ_c = μₛ。這是這個實驗要測的量。" },
      { name: "質量", tone: "c", note: "完全不影響臨界角，mg 在等式兩邊同時出現，消掉了。換更重的物體重測，臨界角一樣。" }
    ]}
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

    const cz = CAUSALITY[id];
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

    const proc = PROCEDURE[id];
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
