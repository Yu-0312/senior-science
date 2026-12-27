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
      if (/滑|動/.test(s)) return ["已經滑動：摩擦力變成動摩擦，比最大靜摩擦小", "bad"];
      return ["仍然靜止：靜摩擦力自動等於外力，還沒到上限", "ok"];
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
      if (Math.abs(th - tc) < 0.5) return ["剛好在臨界角：再抬高一點就會滑", "warn"];
      return th < tc
        ? ["還沒滑：目前 " + PL.fmt(th, 1) + "° 小於臨界角 " + PL.fmt(tc, 1) + "°", "ok"]
        : ["已經滑動：超過臨界角 " + PL.fmt(tc, 1) + "°", "bad"];
    },
    "incline-applied-force": r => {
      const f = r("實際摩擦力").n, max = r("最大靜摩擦").n, s = r("受力判讀").s;
      if (f == null || max == null) return null;
      return /滑/.test(s)
        ? [s + "：要擋住它，摩擦力得超過上限 " + PL.fmt(max, 1) + " N，現在只剩動摩擦 " + PL.fmt(f, 1) + " N", "bad"]
        : ["靜止：靜摩擦力 " + PL.fmt(f, 1) + " N，還沒到上限 " + PL.fmt(max, 1) + " N", "ok"];
    },
    /* 重物一直掛得好好的，鉛直分量合計永遠等於重量；會變的是繩子要出多大的力 */
    "two-rope-equilibrium": r => {
      const sum = r("鉛直分量合計").n, top = Math.max(r("左繩張力 Tₗ").n, r("右繩張力 Tᵣ").n);
      if (!(sum > 0) || !isFinite(top)) return null;
      return top > sum
        ? ["平衡，但繩子太平：比較吃力的那條要出 " + PL.fmt(top, 1) + " N，是重量的 " + PL.fmt(top / sum, 1) + " 倍", "warn"]
        : ["平衡：兩條繩子往上的分量合計 " + PL.fmt(sum, 1) + " N，剛好等於重量", "ok"];
    },
    /* --- 彈性限度：課本一定會提醒，但模擬常常忽略 --- */
    "hookes-law": r => {
      const x = r("伸長量 x").n;
      if (x == null) return null;
      return x <= 60                                   // 畫面上這條彈簧原長約 20 cm
        ? ["在彈性限度內：F 與 x 成正比，斜率就是彈性常數 k", "ok"]
        : ["拉到 " + PL.fmt(x, 0) + " cm，是原長的好幾倍：真的彈簧早就超過彈性限度，回不到原長了", "warn"];
    },
    /* --- 能量：摩擦有沒有把力學能吃掉 --- */
    "energy-track": r => {
      const q = r("熱能").n, tot = r("總能量").n;
      if (q == null || tot == null || tot <= 0) return null;
      return q < tot * 0.01
        ? ["力學能守恆：沒有摩擦，動能與位能此消彼長，總量不變", "ok"]
        : ["力學能不守恆：已有 " + PL.fmt(q / tot * 100, 0) + "% 變成熱能，回不去了", "warn"];
    },
    "vertical-circle": (r, ctx) => {
      const v = r("頂點速率").n, vm = r("過頂最小速率").n, v0 = val(ctx, "最低點速率 v₀", 0);
      if (vm == null) return null;
      // v₀² ≤ 2gr：升不到圓心的高度，繩子一直是緊的，只會來回擺，不會脫離圓周
      if (v0 * v0 <= 2 * vm * vm) return ["升不到圓心的高度：只在下半圈來回擺，繩子一直是緊的", "info"];
      if (v != null && Math.abs(v - vm) < 0.05) return ["剛好臨界：頂點繩張力恰為零", "warn"];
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
      if (Math.abs(th - tc) < 0.5) return ["剛好在臨界角：折射光沿著界面掠射", "warn"];
      return th < tc
        ? ["光折射出去：入射角 " + PL.fmt(th, 0) + "° 小於臨界角 " + PL.fmt(tc, 1) + "°", "ok"]
        : ["全反射：入射角超過臨界角 " + PL.fmt(tc, 1) + "°，光完全折不出去", "bad"];
    },
    "lens-displacement": r => {
      const img = r("光屏成像").s;
      if (/清晰|成像/.test(img) && !/未|不/.test(img)) return ["成像清晰：這是位移法的其中一個位置", "ok"];
      return ["尚未成像：移動透鏡直到光屏上出現清晰的像", "warn"];
    },
    "prism-spectrometer": r => {
      const dm = r("最小偏向角 Dₘ").n;
      if (dm == null) return null;
      return ["目前偏向角 " + PL.fmt(dm, 2) + "°：轉動稜鏡找出偏向角的最小值再讀數", "info"];
    },
    /* --- 電：過載與量測 --- */
    "household-circuit": r => {
      const load = r("負載率").n;
      if (load == null) return null;
      if (load > 100) return ["過載：斷路器會跳脫，裝它就是為了這個", "bad"];
      if (load > 80) return ["接近額定：負載率 " + PL.fmt(load, 0) + "%，再加電器就會跳脫", "warn"];
      return ["安全：負載率 " + PL.fmt(load, 0) + "%", "ok"];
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
      if (n < 3) return ["資料不足：至少記錄 5 組不同電壓，才有辦法作圖求斜率", "warn"];
      if (n < 5) return ["已記錄 " + n + " 組：再多幾組，斜率會更可靠", "warn"];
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
      if (Math.abs(q - 1) < 0.02) return ["臨界阻尼：最快回到平衡且不過衝", "warn"];
      return q < 1
        ? ["欠阻尼：仍會來回振盪，振幅逐漸衰減", "ok"]
        : ["過阻尼：不再振盪，緩慢爬回平衡位置", "bad"];
    },
    "photoelectric": r => {
      const k = r("最大動能 Kmax").n, f0 = r("底限頻率 f₀").n;
      if (k == null) return null;
      if (k <= 1e-9) {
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
        "固定物與光屏，兩者距離 <strong>D 必須大於 4f</strong>，否則找不到成像位置。",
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
      { name: "高度 h", tone: "a", note: "決定落地時間與速率：t = √(2h/g)、v = √(2gh)。高度變四倍，時間與速率都只變兩倍。" },
      { name: "重力 g", tone: "a", note: "同樣決定時間與速率。到月球（g 約 1.6）同樣的高度會落得慢很多。" },
      { name: "質量 m", tone: "b", note: "完全不影響。重的與輕的同時落地。重力和慣性都跟質量成正比，在 a = F/m 裡互相消掉了。" }
    ]},
    "inertia": { title: "慣性講的是「不需要力」", rows: [
      { name: "初速", tone: "a", note: "決定它跑多遠、多久停下來，但不決定「會不會停」。" },
      { name: "摩擦力", tone: "b", note: "決定它停不停。摩擦為零時滑塊會一直等速前進。維持運動不需要力，改變運動才需要。" },
      { name: "常見誤解", tone: "c", note: "「有速度就一定有力在推」是錯的。等速直線運動的合力為零，力是用來改變速度的，不是維持速度的。" }
    ]},
    "collision2d": { title: "碰撞裡什麼守恆、什麼不守恆", rows: [
      { name: "總動量", tone: "a", note: "守恆，而且是<strong>分量各自守恆</strong>：x 方向與 y 方向要分開列式。這是二維碰撞與一維最大的差別。" },
      { name: "總動能", tone: "b", note: "只有彈性碰撞才守恆。非彈性碰撞的動能會變成形變與熱，但動量照樣守恆。" },
      { name: "碰撞角度", tone: "c", note: "由碰撞瞬間兩球中心的連線決定，不是由入射方向決定，正碰和偏碰的差別就在這裡。" }
    ]},
    "recoil": { title: "反衝：動量守恆的因果", rows: [
      { name: "總動量", tone: "a", note: "爆炸前為零，爆炸後仍為零：兩邊的 mv 大小相等、方向相反。這是「守恆」的意思。" },
      { name: "速度分配", tone: "b", note: "由質量比決定：M·v₁ = m·v₂，所以砲身越重、後座速度越小。砲彈的動量並沒有「憑空出現」。" },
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
      { name: "第二階段", tone: "b", note: "合體後擺上去是<strong>力學能守恆</strong>：½(m+M)V² = (m+M)gh。這一段沒有能量損失。" },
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
    "incline-friction-coefficient": ctx => [
      { label: "調到剛好要滑", hint: "臨界角就是這個實驗要測的量",
        apply: () => {
          const tc = (ctx.readouts || []).find(x => x.label === "臨界角 θ_c");
          const s = sliderOf(ctx, "傾角 θ") || sliderOf(ctx, "目前傾角 θ");
          if (tc && tc.number != null && s) s.write(tc.number);
        } },
      { label: "換一個質量重測", hint: "臨界角應該完全不變，這是這個實驗最重要的結論",
        apply: () => {
          const m = sliderOf(ctx, "物體質量 m") || sliderOf(ctx, "質量 m");
          if (m) m.write(m.read() >= (m.min + m.max) / 2 ? m.min : m.max);
        } }
    ]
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
  const kinds = m => Object.keys(m).filter(k => k[0] === "=").length;
  const ASK = {
    "measurement-error": {
      q: "尺的零點偏了 2 mm。多量幾次再取平均，平均值會更接近真正的長度嗎？",
      a: ["會，量越多次越準", "不會，還是差大約 2 mm", "反而越差越多"], ok: 1,
      run: "按「未校零 +2mm」，再按「一次補滿到建議次數」，最後按「揭曉真值」。", see: "平均值與真值差",
      show: ["量測情境", "量測一次"], got: r => r("平均值與真值差").n != null && Math.abs(r("零點偏移 b（系統誤差）").n) >= 1,
      why: "每一筆都多了 2 mm，平均起來還是多 2 mm。多量幾次只能減少忽大忽小的隨機誤差；零點偏移要先歸零，或是最後扣掉。"
    },
    "inertia": {
      q: "地面完全沒有摩擦。推一下就放手，木箱會怎樣？",
      a: ["慢慢停下來", "一直用同樣的速度往前", "越滑越快"], ok: 1,
      run: "把「摩擦係數 μ」拉到 0，按「推一下」。再把 μ 調大一點，推第二次比比看。", see: "速度 v",
      show: ["推出初速", "摩擦係數 μ"], got: r => r("摩擦係數 μ").n < 0.005 && r("滑行距離").n > 8,
      why: "沒有力去改變它，速度就不變，這就是慣性。平常的東西會停下來，是因為有摩擦力在拉。"
    },
    "collision2d": {
      q: "白球和一顆靜止、質量相同的球發生彈性斜碰。撞完之後，兩顆球的速度方向夾幾度？",
      a: ["小於 90°", "剛好 90°", "大於 90°"], ok: 1,
      run: "按「發射」。換一個「瞄準參數 b」再發射一次，最後把「質量比 m₂/m₁」改成 2 比比看。", see: "夾角",
      show: ["瞄準參數 b", "質量比"], got: r => r("夾角").n > 1,
      why: "兩球質量相同，其中一球原本靜止。彈性斜碰時，動量和動能都守恆，所以碰後兩球的速度方向互相垂直。改變質量比，夾角也會改變。"
    },
    "recoil": {
      q: "砲彈不變，換一門比較重的砲。發射的時候，砲身往後退的速度會怎樣？",
      a: ["變快", "變慢", "一樣快"], ok: 1,
      run: "按「發射」，記下砲身後座的速度。把「砲身質量 M」拉到 30 kg，再發射一次。", see: "砲身後座 V",
      show: ["砲身質量 M"], got: (r, m) => { if (r("砲身後座 V").n > 0) m["=" + r("砲身質量 M").n] = 1; return kinds(m) > 1; },
      why: "開砲前的總動量是 0，開砲後也要是 0，所以砲身和砲彈的動量一樣大、方向相反。砲身越重，速度就越小。"
    },
    "ballistic-pendulum": {
      q: "子彈打進木塊，停在裡面，兩個一起盪上去。子彈原本的動能，有多少變成盪高的位能？",
      a: ["幾乎全部", "大約一半", "不到一成"], ok: 2,
      run: "按「發射」，看木塊盪得多高。再把「子彈質量 m」調大，發射第二次。", see: "上升高度 h",
      show: ["子彈質量 m"], got: r => r("上升高度 h").n > 0.02,
      why: "照一開始的設定，子彈的動能有 450 J，合體之後只剩大約 2.2 J，其餘在鑽進木塊時變成熱。碰撞的時候守恆的是動量；盪上去的時候，力學能才守恆。"
    },
    "work-energy": {
      q: "小車從靜止開始，拉過一樣長的距離。合力變成 4 倍，最後的速度會變成幾倍？",
      a: ["2 倍", "4 倍", "16 倍"], ok: 0,
      run: "按「阻力設為 0」，把「施力 F」調成 5 N，按「施力」讓小車跑到底，記下速度。再調成 20 N 跑一次。", see: "速度 v",
      show: ["施力", "操作重點"],
      got: (r, m) => { const f = r("施力 F").n - r("阻力 f").n; if (f > 0 && r("淨功 W_net").n / f > 15.9) m["=" + f] = 1; return kinds(m) > 1; },      // 跑完 16 m 才算一次
      why: "淨功變 4 倍，動能也變 4 倍。動能和速度的平方成正比，所以速度只變 2 倍。"
    },
    "heat-engine-principle": {
      q: "塞子噴出去的那一瞬間，試管裡氣體的內能會怎樣？",
      a: ["變大", "變小", "不變"], ok: 1,
      play: 1, run: "按「播放」加熱。壓力快滿的時候，注意塞子噴出去那一刻，內能是往上還是往下。", see: "管氣內能（相對）",
      show: ["酒精燈加熱功率"], got: r => parseFloat(r("塞子力學能").s) > 0,
      why: "氣體把塞子推出去，是在對外作功，用掉的是自己的內能，所以溫度也跟著下降。管口的白霧，就是水蒸氣變冷之後凝成的小水滴。"
    },
    "beats": {
      q: "另一支音叉固定 9 Hz，把這一支從 4 Hz 慢慢調到 12 Hz。聲音忽大忽小的次數（拍頻）會怎麼變？",
      a: ["一直變多", "先變少，再變多", "一直變少"], ok: 1,
      why: "拍頻就是兩個頻率的差。越接近 9 Hz，忽大忽小得越慢；兩支一樣的時候，就聽不到拍。"
    },
    "lens-displacement": {
      q: "物體和光屏都不動，只把中間的透鏡從左邊慢慢移到右邊。光屏上會出現幾次清楚的像？",
      a: ["1 次", "2 次", "一直都很清楚"], ok: 1,
      run: "把「透鏡位置 x/D」從最左慢慢拉到最右。每次變清楚，就按「記錄清晰像位置」。", see: "光屏成像",
      show: ["透鏡位置 x/D", "定位近端像", "記錄清晰像位置"], got: r => r("已記錄位置").n >= 2,
      why: "物距和像距可以對調：第一個位置成放大的像，第二個位置成縮小的像。量出這兩個位置的距離，就能算出焦距。"
    },
    "polarization": {
      q: "兩片偏振片本來方向相同，把其中一片從 0° 慢慢轉到 180°。穿過去的光會怎麼變？",
      a: ["一直變暗", "先變暗到全黑，再變亮", "亮度都不變"], ok: 1,
      why: "第二片只讓和它同方向的振動通過。轉到 90° 時一點都過不去，再轉下去又慢慢亮回來。"
    },
    "lenz": {
      q: "把磁鐵的 N 極推近線圈，線圈會把磁鐵往外推，還是往裡面拉？",
      a: ["往外推", "往裡面拉", "不推也不拉"], ok: 0,
      play: 1, run: "按「播放」看 N 極接近。再把「磁鐵動作」改成遠離，最後換成 S 極，每換一次就播放一次，把畫面上的表填滿。", see: "磁鐵與線圈",
      show: ["朝向線圈的磁極", "磁鐵動作"], got: (r, m) => { if (/[+−]/.test(r("檢流計").s)) m["=" + r("線圈近端感應極").s] = 1; return kinds(m) > 1; },
      why: "線圈總是反抗變化：靠近就往外推，離開就往回拉，換成 S 極也一樣。所以推磁鐵要出力，這份力作的功才會變成電能。"
    },
    "em-spectrum": {
      q: "哪一種電磁波會把原子裡的電子打出來（游離輻射）？",
      a: ["波長很長的無線電波", "看得見的光", "波長很短的 X 射線"], ok: 2,
      run: "依序按「FM 廣播 100 MHz」「綠光 550 nm」「X 光 0.05 nm」，比較光子能量。", see: "游離輻射？",
      show: ["波長 log₁₀(λ / m)", "生活中的例子"], got: r => r("光子能量 E = 1240 / λ(nm)").n >= 10,
      why: "波長越短、頻率越高，一個光子的能量就越大。X 射線的光子夠把電子打出原子；無線電波開得再強，每個光子的能量還是太小。"
    },
    "geiger-statistics": {
      q: "每次數的時間從 10 秒加長到 60 秒。計數忽多忽少的程度（占平均的百分之幾）會怎樣？",
      a: ["變大", "變小", "不變"], ok: 1,
      run: "按「連續計數 8 次」，記下相對標準差。把「每次量測時間窗」拉到 60 秒，再按一次。", see: "相對標準差 s/N̄",
      show: ["每次量測時間窗", "計數一次"], got: (r, m) => { if (r("相對標準差 s/N̄").n > 0) m["=" + r("每次量測時間窗").n] = 1; return kinds(m) > 1; },
      why: "衰變是隨機的，每次數到的都差一點，差的大小大約是 √N。數得越久，N 越大，差的比例就越小：10 秒大約 8%，60 秒大約 3%。"
    }
  };
  /* 給自學版的「先猜」、預測面板和關卡版用。每次呼叫都是新的一份（m 從空白開始） */
  PL.ask = ctx => {
    const a = ASK[ctx.id], r = reader(ctx), m = {}, knobs = () => (ctx.sliders || []).map(s => s.read()).join();
    let was = a && knobs();
    /* 滑桿剛動過的那一刻，讀數可能還是上一組的（畫面晚一格才更新）：等滑桿停住再看 */
    const got = () => { const now = knobs(), still = now === was; was = now; try { return still && !!a.got && !!a.got(r, m); } catch (e) { return false; } };
    return a ? Object.assign({}, a, { got }) : null;
  };
  PL.ask.ids = Object.keys(ASK);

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
