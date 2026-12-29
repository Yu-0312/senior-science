/* 長度測量與量具讀數 —— 游標卡尺與螺旋測微器
 *
 * 為什麼要單獨做這一個：
 * 中學所有實驗裡，只有量具讀數是「規則本身就是考點」。學生算得出物理，
 * 卻在讀數多寫一位或少寫一位上失分，而且錯的理由完全不同——
 * 游標卡尺不估讀，螺旋測微器一定要估讀。這件事光看課本文字學不會，
 * 必須看著刻度、跟著步驟做一次。
 *
 * 設計上的關鍵決定：
 *
 *  1. 一定要有放大窗。
 *     50 分度游標的一格錯位是 0.02 mm。整支尺畫在畫布上時，
 *     1 mm 大約 8 px，0.02 mm 連半個像素都不到——不管畫得多精細都看不出來。
 *     真正的卡尺也是要湊近瞇著眼看，所以模擬本來就該提供這扇窗，
 *     而不是假裝整尺看得出來。
 *
 *  2. 讀數要拆開顯示。
 *     學生卡住的地方通常不是最後相加，而是「主尺該讀到哪條線」與
 *     「哪一格才叫共線」。把 M、k、k×精度 三個中間量攤開，
 *     等於把解題過程可視化。
 *
 *  3. 要有練習模式。
 *     認識儀器和會讀數是兩件事。練習模式把答案蓋住、隨機出題，
 *     學生先自己讀再對答案，而且會針對「多寫一位／少寫一位」給出專屬回饋。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const MC = () => PL.col("m-color", "#4dd0e1");

  /*
   * 金屬色必須隨主題走：淺色主題是磨過的不鏽鋼，深色主題改用槍鐵灰，兩邊都像金屬、都不刺眼。
   * 每一種是 [上緣, 中段, 下緣]，畫成漸層。直接用 ctx 填，不走 D.rect：
   * 淺灰的面在淺色主題會被墨色層當成裝飾線壓成深藍，整支卡尺變成一根黑條，刻度也跟著看不見。
   */
  const TONES = {
    body:  [["#e6ebf1", "#c6ced8", "#a9b3c0"], ["#6a7683", "#525d69", "#414b56"]],
    slide: [["#d5dce5", "#b2bdca", "#94a1b1"], ["#5a6571", "#465059", "#363f49"]],
    drum:  [["#8f9aa8", "#dfe5ec", "#7f8a98"], ["#39434d", "#66727f", "#2f3841"]],
    anvil: [["#97a2b0", "#e4e9ef", "#8894a2"], ["#404a55", "#6d7986", "#363f49"]],
    frame: [["#566372", "#3e4956", "#2d3641"], ["#46515d", "#343e48", "#272f38"]]
  };
  const tone = k => TONES[k][PL.theme.isLight() ? 0 : 1];
  const METAL = {
    edge:  () => PL.theme.isLight() ? "rgba(40,52,68,0.62)" : "rgba(196,208,222,0.42)",
    tick:  () => PL.theme.isLight() ? "rgba(22,32,46,0.82)" : "rgba(228,236,246,0.82)",
    label: () => PL.theme.isLight() ? "#2b3440" : "#dfe7f1"
  };
  /* 一塊鋼件：影子落在桌上，面是漸層，再描一圈細邊；亮度登記進墨色層，刻度與數字才會選對顏色 */
  function metal(ctx, kind, path, box, flat) {
    const c = tone(kind), [x, y, w, h] = box;
    ctx.save();
    if (!flat) { ctx.save(); ctx.translate(1.5, 3); path(); ctx.fillStyle = "rgba(18,12,6,0.24)"; ctx.fill(); ctx.restore(); }
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, c[0]); g.addColorStop(0.42, c[1]); g.addColorStop(1, c[2]);
    path(); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = METAL.edge(); ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
    PL.theme.note(ctx, c[1], x, y, w, h);
  }
  const box = (ctx, kind, x, y, w, h, r, flat) => { if (w > 0) metal(ctx, kind, () => PL.apparatus.rrPath(ctx, x, y, w, h, r || 0), [x, y, w, h], flat); };
  const poly = (ctx, kind, pts) => {
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x = Math.min(...xs), y = Math.min(...ys);
    metal(ctx, kind, () => { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); }, [x, y, Math.max(...xs) - x, Math.max(...ys) - y]);
  };
  /* 待測物：黃銅圓棒 */
  function rod(ctx, x, y, w, h) {
    if (w < 1) return;
    ctx.fillStyle = "rgba(18,12,6,0.24)"; ctx.fillRect(x + 1, y + 4, w, h);
    PL.apparatus.brass(ctx, x, y, w, h);
    ctx.strokeStyle = "rgba(92,68,22,0.7)"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  /* splitmix32：出題用的亂數，相鄰種子也要給出不相關的題目 */
  function rng(seed) {
    let s = seed | 0;
    return function () {
      s = (s + 0x9e3779b9) | 0;
      let t = s ^ (s >>> 16); t = Math.imul(t, 0x21f0aaad);
      t = t ^ (t >>> 15); t = Math.imul(t, 0x735a2d97);
      return ((t = t ^ (t >>> 15)) >>> 0) / 4294967296;
    };
  }

  PL.register("vernier-micrometer", { build(root) {
    // 量具整尺要橫向鋪開：參數移到畫布下方
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet", instrument: false });
    /*
     * 讀數要靠放大窗，但教師演示版會收起畫布下方的面板，放大窗也跟著不見，投影出來根本讀不到。
     * 所以教師版把放大窗畫進同一張畫布，畫布也高一點；自學版維持畫布下方那一個。
     */
    const staged = document.body.classList.contains("demo-mode");
    const cv = PL.canvas.create(L.canvasWrap, staged ? 0.58 : 0.42, 900, { minH: staged ? 372 : 236 });

    let tool = "vernier";        // vernier | micrometer
    let divisions = 50;          // 游標分度：10 / 20 / 50
    let mode = "learn";          // learn 認識量具 | practice 讀數練習
    let value = 81.32;           // 目前的真實長度（mm）
    let seed = 20260802;
    let answered = null;         // 練習模式：學生按下的選項
    let shown = value;           // 畫面上量爪／螺桿實際停的位置（mm），播放時會移動
    let geo = {};

    /* ---------------- 量具規格 ---------------- */
    const VERNIER_MAX = 150;     // mm
    const MICRO_MAX = 25;        // mm
    const precision = () => tool === "vernier" ? 1 / divisions : 0.01;

    /*
     * 把長度拆成讀數的三個部分。
     * 游標：M 是游標 0 線左側最近的整毫米；k 是共線的格號。
     *   L = M + k × (1/n)，因此 k = (L − M) / 精度，且 k 必為整數 0..n−1。
     *   為了讓畫面與讀數永遠自洽，這裡先把 value 對齊到精度的整數倍。
     */
    function decompose(v) {
      const p = precision();
      const snapped = Math.round((v == null ? value : v) / p) * p;
      const M = Math.floor(snapped + 1e-9);
      const k = Math.round((snapped - M) / p);
      return { snapped, M, k, p };
    }

    /* 螺旋測微器：套管讀數以 0.5 mm 為階，微分筒 50 格對應 0.5 mm */
    function microParts(v) {
      const snapped = Math.round((v == null ? value : v) * 1000) / 1000;
      const halves = Math.floor(snapped / 0.5 + 1e-9);       // 露出的半毫米格數
      const sleeve = halves * 0.5;
      const thimble = (snapped - sleeve) / 0.01;             // 0..49.9…（含估讀）
      return { snapped, sleeve, thimble, halfShown: halves % 2 === 1 };
    }

    /* ---------------- 控制項 ---------------- */
    PL.ui.section(L.controls, "測定器具");
    const toolChips = PL.ui.chipGroup(L.controls, {
      value: "vernier", mode: "測定器具",
      options: [
        { value: "vernier", label: "ノギス" },
        { value: "micrometer", label: "マイクロメーター" }
      ],
      onChange: v => {
        tool = v;
        value = tool === "vernier" ? 81.32 : 6.721;
        answered = null;
        syncDivisionVisibility();
        sValue.setRange(0, tool === "vernier" ? VERNIER_MAX : MICRO_MAX);
        sValue.set(value);
        // 換了一支量具：量爪位置直接跳到新讀數，不要從卡尺的 81 mm 一路滑到測微器的 6 mm
        act = null; follow.snap(); follow.value = shown = value; follow.target = value;
        draw();
      }
    });

    const divWrap = PL.el("div", "", L.controls);
    PL.ui.section(divWrap, "副尺の目盛り数（何桁まで読めるかを決める）");
    const divChips = PL.ui.chipGroup(divWrap, {
      value: "50",
      options: [
        { value: "10", label: "10 目盛り" },
        { value: "20", label: "20 目盛り" },
        { value: "50", label: "50 目盛り" }
      ],
      onChange: v => { divisions = Number(v); value = Math.round(value / precision()) * precision(); sValue.set(value); answered = null; draw(); }
    });
    function syncDivisionVisibility() { divWrap.style.display = tool === "vernier" ? "" : "none"; }

    PL.ui.section(L.controls, "モード");
    PL.ui.chipGroup(L.controls, {
      value: "learn", mode: "モード",
      options: [
        { value: "learn", label: "器具を知る" },
        { value: "practice", label: "読む練習" }
      ],
      onChange: v => { mode = v; answered = null; if (v === "practice") newQuestion(); draw(); }
    });

    const valueWrap = PL.el("div", "", L.controls);
    const sValue = PL.ui.slider(valueWrap, {
      label: "ドラッグして読みを変える", min: 0, max: VERNIER_MAX, step: 0.001, value: 81.32,
      unit: "mm", digits: 2,
      onInput: v => { value = v; answered = null; draw(); }
    });

    /* 情境預設：這些是課本會特別提醒、學生也最常錯的位置 */
    PL.ui.presets(L.controls, {
      label: "よく出る位置",
      options: [
        { label: "ちょうど整数 mm", hint: "そろう目盛り k = 0。最後の桁の 0 も書く。省略しない",
          apply: () => { value = tool === "vernier" ? 42 : 7.000; sValue.set(value); answered = null; draw(); } },
        { label: "0.5 mm の線が見えたばかり", hint: "マイクロメーターでいちばん多いわな：スリーブの下の段の 0.5 mm の線が見えているか",
          apply: () => { tool === "micrometer" ? (value = 6.512) : (value = 42.5); sValue.set(value); answered = null; draw(); } },
        { label: "まん中でそろう", hint: "副尺のまん中あたりでそろうと、目盛りの番号をいちばん数えまちがえやすい",
          apply: () => { const p = precision(); value = tool === "vernier" ? 33 + Math.floor(divisions / 2) * p : 6.25; sValue.set(value); answered = null; draw(); } },
        { label: "ランダムに 1 問", hint: "別の位置で自分で読んでみる",
          apply: () => { newQuestion(); draw(); } }
      ]
    });

    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "リセット", () => {
      tool = "vernier"; divisions = 50; value = 81.32; answered = null;
      toolChips.set && toolChips.set("vernier"); divChips.set && divChips.set("50");
      syncDivisionVisibility(); sValue.setRange(0, VERNIER_MAX); sValue.set(value); draw();
    }, { primary: true });

    PL.ui.note(L.controls,
      "ノギスのしくみは「副尺の n 目盛りが主尺の n−1 mm にちょうど等しい」ことです。だから副尺の 1 目盛りは主尺より 1/n mm 短くなっています。" +
      "2 つの尺を並べると、ぴったりそろう目盛りは 1 つだけです。その番号に 1/n をかけたものが、1 mm に満たない部分です。" +
      "目盛り数を 10 や 20 に変えて同じ位置を見てみます。精度は器具で決まるもので、計算で出すものではありません。");

    /* ---------------- 讀數輸出 ---------------- */
    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });

    const rMain = PL.ui.readout(L.readouts, { label: "主尺 M", unit: "mm" });
    const rK = PL.ui.readout(L.readouts, { label: "そろう目盛り k" });
    const rFine = PL.ui.readout(L.readouts, { label: "k × 精度", unit: "mm" });
    const rRead = PL.ui.readout(L.readouts, { label: "読み", unit: "mm" });

    const dv = PL.ui.derived(L.canvasWrap.parentNode, [
      { label: "器具の精度（最小目盛り）", unit: "mm", hint: "器具そのもので決まる" },
      { label: "小数第何位まで書くか", hint: "多く書いても少なく書いてもまちがい" },
      { label: "この桁は目分量か", hint: "ノギスは目分量で読まない／マイクロメーターは必ず目分量で読む" }
    ]);

    /* 放大窗：整尺看不出 0.02 mm 的錯位 */
    const mag = PL.ui.magnifier(L.canvasWrap.parentNode, {
      title: "読み取り用の拡大窓",
      mode: "説明モード · そろう目盛りに印をつけています",
      note: "尺全体を見ても 0.02 mm のずれはわかりません（半ピクセルにも満たない）。本物のノギスでも近づいて見るので、読むときはこの拡大窓を使います。",
      aspect: 0.30, minH: 150
    });

    /* 步驟教學：兩把量具的流程不同，切換時整段換掉 */
    let proc = null;
    function renderProcedure() {
      if (proc && proc.remove) proc.remove();
      const host = L.controls;
      proc = tool === "vernier"
        ? PL.ui.procedure(host, {
            title: "読み方の 3 ステップ（ノギス）",
            steps: [
              "<strong>主尺を読む</strong>：副尺の 0 の線のすぐ<strong>左</strong>にある目盛りを読み、整数 mm の M を得る。",
              "<strong>そろう目盛りを探す</strong>：副尺で主尺の目盛りと<strong>ぴったりそろう</strong>目盛りを見つけ、番号 k を記録する。",
              "<strong>たし合わせる</strong>：L = M + k × " + PL.fmt(precision(), 2) + " mm。小数第 " +
                (divisions === 10 ? "1" : "2") + " 位まで書く。"
            ],
            rule: "ノギスは<strong>目分量で読まない</strong>：最小目盛りまで読む。1 桁多く書くとかえってまちがい" +
              "（12.34 を 12.340 と書かない）。"
          })
        : PL.ui.procedure(host, {
            title: "読み方の 3 ステップ（マイクロメーター）",
            steps: [
              "<strong>スリーブを読む</strong>：見えている整数 mm を数え、さらに下の段で<strong>0.5 mm の線が見えているか</strong>を確かめる。",
              "<strong>シンブルを読む</strong>：基準線が何目盛り目にあるかを見て、目盛り数 N に 0.01 mm をかける。",
              "<strong>たし合わせて目分量で 1 桁読む</strong>：結果は小数第 3 位まで書き、最後の桁は目分量。"
            ],
            rule: "マイクロメーターは<strong>必ず目分量で読む</strong>：1 桁少なくてもまちがい（2.35 は 2.350 と書く）。"
          });
    }

    /* ---------------- 練習模式 ---------------- */
    let choices = [], correctIndex = 0, choiceBox = null, choiceKey = "";
    const questionKey = () => [tool, divisions, seed, value].join("|");
    function newQuestion() {
      seed = (seed + 7919) | 0;
      const r = rng(seed);
      const p = precision();
      if (tool === "vernier") {
        const M = 5 + Math.floor(r() * (VERNIER_MAX - 20));
        const k = Math.floor(r() * divisions);
        value = M + k * p;
      } else {
        const halves = Math.floor(r() * 40);
        const n = Math.floor(r() * 50);
        const est = Math.floor(r() * 10);         // 估讀那一位
        value = halves * 0.5 + n * 0.01 + est * 0.001;
      }
      value = Math.min(value, tool === "vernier" ? VERNIER_MAX : MICRO_MAX);
      sValue.set(value);
      answered = null;
      buildChoices();
    }
    function buildChoices() {
      choiceKey = questionKey();
      const digits = tool === "vernier" ? (divisions === 10 ? 1 : 2) : 3;
      const truth = tool === "vernier" ? decompose().snapped : microParts().snapped;
      const right = truth.toFixed(digits);
      /*
       * 誘答選項刻意做成學生真正會犯的三種錯，而不是隨機亂數：
       *   · 多寫／少寫一位（位數錯）
       *   · 共線格數錯 1 格
       *   · 測微器漏看半毫米線（少 0.5 mm）——這是最經典的陷阱
       */
      const wrongs = tool === "vernier"
        ? [truth.toFixed(digits + 1), (truth + (truth >= VERNIER_MAX ? -2 : 1) * precision()).toFixed(digits), (truth + (truth <= 0 ? 2 : -1) * precision()).toFixed(digits)]
        : [truth.toFixed(2), (truth + (truth < 0.5 ? 0.5 : -0.5)).toFixed(3), (truth + (truth > 24.99 ? -0.01 : 0.01)).toFixed(3)];
      const all = [right].concat(wrongs.filter(w => w !== right)).slice(0, 4);
      const r = rng(seed ^ 0x5bf03635);
      for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        const t = all[i]; all[i] = all[j]; all[j] = t;
      }
      choices = all;
      correctIndex = all.indexOf(right);
      renderChoices();
    }
    function renderChoices() {
      if (choiceBox && choiceBox.remove) choiceBox.remove();
      if (mode !== "practice") { choiceBox = null; return; }
      choiceBox = PL.el("div", "sim-procedure-card", L.controls);
      const t = PL.el("div", "sim-procedure-card-title", choiceBox);
      t.textContent = "この位置の読みはいくつですか？";
      const list = PL.el("div", "sim-presets", choiceBox);
      choices.forEach((c, i) => {
        const b = PL.el("button", "sim-preset", list);
        b.type = "button";
        b.textContent = c + " mm";
        b.addEventListener("click", () => { answered = i; draw(); renderChoices(); });
        if (answered != null) {
          if (i === correctIndex) b.classList.add("is-active");
          if (i === answered && i !== correctIndex) b.style.borderColor = PL.col("danger");
        }
      });
      if (answered != null) {
        const fb = PL.el("p", "sim-magnifier-note", choiceBox);
        fb.textContent = answered === correctIndex
          ? "正解です。最後の桁に注意：" + (tool === "vernier"
              ? "ノギスは最小目盛りまでで止め、それより 1 桁多く書かない。"
              : "マイクロメーターは必ず 1000 分の 1 mm の桁まで目分量で読み、最後が 0 でも書く。")
          : feedbackFor(choices[answered]);
      }
    }
    function feedbackFor(picked) {
      const digits = tool === "vernier" ? (divisions === 10 ? 1 : 2) : 3;
      const truth = tool === "vernier" ? decompose().snapped : microParts().snapped;
      const dec = (picked.split(".")[1] || "").length;
      if (dec !== digits) {
        return dec > digits
          ? "桁が多すぎます。" + (tool === "vernier"
              ? "ノギスは目分量で読まず、最小目盛り " + PL.fmt(precision(), 2) + " mm までです。"
              : "マイクロメーターで目分量で読むのは 1 桁だけで、2 桁ではありません。")
          : "桁が足りません。" + (tool === "vernier"
              ? "最小目盛りは " + PL.fmt(precision(), 2) + " mm なので、小数をその桁まで書きます。"
              : "マイクロメーターは目分量で 1 桁読む必要があり、最後が 0 でも書きます。");
      }
      const diff = Number(picked) - truth;
      if (tool === "micrometer" && Math.abs(diff + 0.5) < 1e-6) {
        return "0.5 mm 足りません。スリーブの下の段の 0.5 mm の線がもう見えています。ここがいちばん見落としやすい所です。";
      }
      if (Math.abs(Math.abs(diff) - precision()) < 1e-9) {
        return "ちょうど 1 目盛りずれています。そろう目盛りの番号を数えまちがえているので、拡大窓でもう一度数えてください。";
      }
      return "拡大窓で緑色になっている目盛りをもう一度見てください。";
    }

    // 講解模式、或練習時已經作答：才把對齊的那一格標出來
    const tell = () => mode === "learn" || answered != null;

    /* ---------------- 繪圖：游標卡尺 ----------------
     * 兩把尺的刻線在主尺下緣碰在一起，對不對齊用看的就知道；
     * 固定爪、活動爪的量測面都在各自 0 刻線左邊 10 px，所以爪子之間的距離就是讀數。
     */
    function drawVernier(ctx, W, H) {
      // 畫面上的游標停在 shown（播放時會滑動）；視窗位置跟著真實讀數 value，
      // 拖曳把手時凍結視窗，否則指標底下的尺一直捲動、手感會失控
      const d = decompose(shown), dv0 = decompose();
      const pad = 40, C = 10, mmPx = (W - pad * 2) / 136;          // 畫面寬約 136 mm：量爪、主尺和整把游標尺都看得到
      const view0 = gripV.dragging && geo.view0 != null ? geo.view0 : Math.max(0, Math.max(dv0.M, d.M) - 84);
      const barY = staged ? 66 : H * 0.34, barH = 34, edge = barY + barH, tip = edge + 78, fixed = pad - C;
      const vLen = divisions === 10 ? 9 : divisions === 20 ? 19 : 49;   // 游標總長 = n−1 mm
      const X = mm => pad + (mm - view0) * mmPx, vx = X(d.snapped), face = vx - C, step = (vLen / divisions) * mmPx;

      const k0 = zoomFrom(d);
      geo = { view0, pad, mmPx, low: tip, from: [vx + (k0 - 0.4) * step, edge - 19, (zoomSpan() + 0.8) * step, 48] };
      leads(ctx, W);

      // 主尺、固定爪、待測物：物體比畫面長時，中間用折斷線省略一段，左邊那一截從 0 開始
      const main = from => {
        poly(ctx, "body", [[fixed - 12, barY + 2], [fixed - 12, barY - 8], [fixed - 6, barY - 26], [fixed - 2, barY - 26], [fixed, barY - 8], [fixed, barY + 2]]);
        poly(ctx, "body", [[fixed - 15, edge - 2], [fixed, edge - 2], [fixed, tip], [fixed - 5, tip], [fixed - 15, tip - 34]]);
        rod(ctx, fixed, edge + 34, pad + (dv0.snapped - from) * mmPx - C - fixed, 32);
        box(ctx, "body", pad - 26, barY, W - pad + 12, barH, 3);
        for (let mm = Math.ceil(from); mm <= VERNIER_MAX + vLen; mm += 1) {
          const x = pad + (mm - from) * mmPx, long = mm % 10 === 0;
          if (x > W - 18) break;
          D.line(ctx, x, edge - (long ? 17 : mm % 5 === 0 ? 12 : 8), x, edge, METAL.tick(), long ? 1.4 : 1);
          // 兩段畫在同一張布上，裁切範圍外的字不參與排版，斷口也不留半字。
          const visible=!view0||(from?x>=pad+32:x<pad+9);
          if (long&&visible) D.text(ctx, String(mm / 10), x, barY + 12, { color: METAL.label(), size: 10, align: "center", weight: "700" });
        }
        if(!from)D.text(ctx, "cm", pad - 24, barY + 12, { color: METAL.label(), size: 9.5 });
      };
      if (view0 > 0) {
        const zig = (x, side) => {
          ctx.save(); ctx.beginPath(); ctx.moveTo(side < 0 ? 0 : W, barY - 40);
          for (let y = barY - 40, i = 0; y <= tip + 10; y += 6, i++) ctx.lineTo(x + (i % 2 ? 3 : -3), y);
          ctx.lineTo(side < 0 ? 0 : W, tip + 10); ctx.closePath(); ctx.clip();
        };
        zig(pad + 14, -1); main(0); ctx.restore();
        zig(pad + 21, 1); main(view0); ctx.restore();
      } else main(0);

      // 游標：包住主尺的滑框（上緣一條、下緣是刻著游標的斜面）、活動爪、指輪
      const vw = vLen * mmPx + C + 14;
      D.disc(ctx, vx + Math.min(34, vw * 0.4), edge + 44, 8, { fill: tone("frame")[1] });
      poly(ctx, "slide", [[face, barY - 5], [face, barY - 8], [face + 2, barY - 26], [face + 6, barY - 26], [face + 12, barY - 8], [face + 12, barY - 5]]);
      poly(ctx, "slide", [[face, edge + 38], [face + 15, edge + 38], [face + 15, tip - 34], [face + 5, tip], [face, tip]]);
      box(ctx, "slide", face, barY - 7, vw, 8, 2);
      box(ctx, "slide", face, edge, vw, 44, 3);
      PL.apparatus.brassDisc(ctx, face + vw * 0.62, barY - 10, 4.5);
      const named = step * 5 > 17 ? 5 : 10, lit = tell() && !act;
      for (let i = 0; i <= divisions; i += 1) {
        const x = vx + i * step, tall = i % 5 === 0;
        D.line(ctx, x, edge, x, edge + (tall ? 15 : 9), METAL.tick(), 1);
        if (i % named === 0) D.text(ctx, String(i), x, edge + 26, { color: METAL.label(), size: 8.5, align: "center" });
      }
      if (lit) { const x = vx + d.k * step; D.line(ctx, x, edge - 13, x, edge + 15, PL.col("ok"), 2.4); }
      D.text(ctx, precision() + " mm", vx - 4, edge + 39, { color: METAL.label(), size: 9 });
      // 把手抓活動爪：學生真的是用拇指推這一片
      gripV.place(vx - 3, tip - 20); gripM.hide();
      return d;
    }

    /* 游標卡尺的放大窗：只放大共線格附近的幾格。練習時那一格不放在正中間，否則等於告訴他答案 */
    const zoomSpan = () => divisions === 20 ? 8 : 6;
    const zoomFrom = d => {
      const lead = mode === "learn" ? Math.floor(zoomSpan() / 2) : 1 + Math.abs(seed) % (zoomSpan() - 1);
      return Math.max(0, Math.min(divisions - zoomSpan(), d.k - lead));
    };
    function zoomVernier(ctx, W, H) {
      const d = decompose(shown), span = zoomSpan(), k0 = zoomFrom(d);
      const vLenMm = divisions === 10 ? 9 : divisions === 20 ? 19 : 49, per = vLenMm / divisions;
      const perMm = (W - 60) / (span * per), start = d.snapped + k0 * per, X = mm => 30 + (mm - start) * perMm;
      const edge = Math.round(H * 0.5), th = Math.min(64, H * 0.38);
      box(ctx, "body", -6, edge - th, W + 12, th, 0);
      box(ctx, "slide", -6, edge, W + 12, th, 0, true);
      // 主尺的整毫米線往上、游標的格線往下，在同一條邊上碰頭
      for (let mm = Math.floor(start) - 1; mm <= Math.min(VERNIER_MAX + vLenMm, start + span + 2); mm += 1) {
        const x = X(mm);
        if (mm < 0 || x < 8 || x > W - 8) continue;
        D.line(ctx, x, edge - th * (mm % 5 === 0 ? 0.56 : 0.44), x, edge, METAL.tick(), 1.5);
        D.text(ctx, String(mm), x, edge - th * 0.66, { color: METAL.label(), size: 10, align: "center" });
      }
      for (let i = Math.max(0, k0 - 1); i <= Math.min(divisions, k0 + span + 1); i += 1) {
        const x = X(d.snapped + i * per), hit = i === d.k && tell();
        if (x < 8 || x > W - 8) continue;
        D.line(ctx, x, edge, x, edge + th * (i % 5 === 0 ? 0.56 : 0.44), METAL.tick(), 1.5);
        D.text(ctx, String(i), x, edge + th * 0.66 + 8, { color: hit ? PL.col("ok") : METAL.label(), size: 10, align: "center", weight: hit ? "800" : "" });
      }
      D.text(ctx, "主尺", 12, edge - th - 5, { color: PL.col("text-dim"), size: 9.5 });
      D.text(ctx, "副尺", 12, edge + th + 13, { color: PL.col("text-dim"), size: 9.5 });
      // 共線指示：把上下兩條線連成一條，「對齊」這件事才看得見
      if (tell()) {
        const x = X(d.snapped + d.k * per);
        D.line(ctx, x, edge - th * 0.56, x, edge + th * 0.56, PL.col("ok"), 3);
        D.text(ctx,"そろう目盛り k = "+d.k,W-12,edge+th+13,{color:PL.col("ok"),size:11,weight:"700",align:"right"});
      }
    }

    /* ---------------- 繪圖：螺旋測微器 ----------------
     * 幾何照真的量具：砧座固定，測微螺桿與微分筒一起轉、一起前進。
     * 讀數 L 增加時，螺桿退出（砧座與螺桿之間的空隙 = L），
     * 微分筒的左緣同時沿套管往右移、多露出 L 那麼長的套管刻度——
     * 所以「套管露出多少」和「夾住的東西多厚」是同一個長度，學生看得到兩者一起變。
     * 微分筒上畫出 50 格中正對前方的那一半，基準線對到的那一格就是讀數。
     */
    function drawMicrometer(ctx, W, H) {
      const m = microParts(shown), mv = microParts();
      const cy = staged ? 84 : H * 0.4;
      const k = PL.clamp((Math.min(W, 900) - 230) / 50, 3, 12);     // 每 mm 幾 px
      const total = 160 + 50 * k, x0 = (W - total) / 2;
      const xa = x0 + 34;                         // 砧座端面
      const xsl = xa + 25 * k + 12;               // 套管起點（框架在這裡夾住套管）
      const xs0 = xsl + 8;                        // 套管上的 0 刻線
      const xT = xs0 + shown * k;                 // 微分筒左緣
      const xSp = xa + shown * k;                 // 螺桿端面
      // C 形框架：烤漆的鑄件，下緣是圓弧
      const foot = cy + 68, f = tone("frame"), bend = Math.min(44, (xsl - xa) * 0.3);
      geo = { xs0, k, low: foot + 32, from: [xT - 34, cy - 38, 70, 76] };
      leads(ctx, W);
      const frame = (dx, dy, color, w) => {
        ctx.beginPath(); ctx.moveTo(xa - 14 + dx, cy - 6 + dy); ctx.lineTo(xa - 14 + dx, cy + 20 + dy);
        ctx.quadraticCurveTo(xa - 14 + dx, foot + dy, xa - 14 + bend + dx, foot + dy); ctx.lineTo(xsl + 2 - bend + dx, foot + dy);
        ctx.quadraticCurveTo(xsl + 2 + dx, foot + dy, xsl + 2 + dx, cy + 20 + dy); ctx.lineTo(xsl + 2 + dx, cy + 6 + dy);
        ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
      };
      ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
      frame(1.5, 4, "rgba(18,12,6,0.26)", 22); frame(0, 0, f[2], 22); frame(0, -0.5, f[1], 18); frame(-3, -4, "rgba(255,255,255,0.16)", 2.5);
      ctx.restore();
      D.text(ctx, "測定範囲 0 – 25 mm · 1 目盛り 0.01 mm", (xa + xsl) / 2, foot + 28, { color: PL.col("text-dim"), size: 10, align: "center" });
      // 砧座
      box(ctx, "anvil", xa - 24, cy - 12, 24, 24, 2);
      // 待測物：厚度就是讀數 value，夾在砧座與螺桿之間
      if (mv.snapped > 0) rod(ctx, xa, cy - 27, mv.snapped * k, 54);
      // 測微螺桿（從套管伸出來）
      box(ctx, "anvil", xSp, cy - 9, Math.max(0, xsl - xSp), 18, 1);
      // 固定套管與刻度：上排整毫米、下排半毫米（只看得到微分筒左緣以左的部分）
      box(ctx, "anvil", xsl, cy - 19, Math.max(8, xT + 6 - xsl), 38, 3);
      ctx.save(); ctx.beginPath(); ctx.rect(xsl, cy - 40, Math.max(0, xT - xsl), 80); ctx.clip();
      for (let i = 0; i <= 25; i += 1) {
        const x = xs0 + i * k;
        D.line(ctx, x, cy - (i % 5 === 0 ? 9 : 6), x, cy, METAL.tick(), 1.2);
        if (i % 5 === 0 && x < xT - (i < 10 ? 4 : 7)) D.text(ctx, String(i), x, cy - 10, { color: METAL.label(), size: 8.5, align: "center" });
        // 下排的半毫米線：錯開半格，這排就是最常被漏看的那一排
        if (i < 25) D.line(ctx, x + k / 2, cy, x + k / 2, cy + 8, METAL.tick(), 1.2);
      }
      ctx.restore();
      D.line(ctx, xsl, cy, xT + 2, cy, PL.col("danger"), 1.4);   // 基準線
      // 微分筒：圓周 50 格，轉一圈前進 0.5 mm。左緣是斜面，刻線就刻在斜面上
      const dw = 88, R = 30;
      poly(ctx, "drum", [[xT, cy - 23], [xT + 9, cy - 34], [xT + dw, cy - 34], [xT + dw, cy + 34], [xT + 9, cy + 34], [xT, cy + 23]]);
      for (let i = 0; i < 50; i += 1) {
        const ph = (i - m.thimble) / 50 * TAU, cz = Math.cos(ph);
        if (cz < 0.12) continue;                   // 轉到背面的格線看不到
        const y = cy - R * Math.sin(ph), big = i % 5 === 0, x = xT + 1 + Math.max(0, Math.abs(y - cy) - 23) * 0.82;
        ctx.globalAlpha = Math.min(1, cz * 1.6);
        D.line(ctx, x, y, xT + (big ? 17 : 11), y, METAL.tick(), 1);
        if (big && cz > 0.55) D.text(ctx, String(i), xT + 20, y + 3, { color: METAL.label(), size: 8.5 });
        ctx.globalAlpha = 1;
      }
      // 滾花與棘輪旋柄：學生真的是轉這裡
      for (let i = 0; i < 10; i += 1) D.line(ctx, xT + 44 + i * 4, cy - 33, xT + 44 + i * 4, cy + 33, PL.theme.isLight() ? "rgba(40,52,68,0.2)" : "rgba(10,14,20,0.35)", 1.2);
      box(ctx, "slide", xT + dw, cy - 15, 24, 30, 4);
      for (let i = 1; i < 6; i += 1) D.line(ctx, xT + dw + i * 4, cy - 13, xT + dw + i * 4, cy + 13, METAL.edge(), 1);
      gripM.place(xT + dw + 12, cy); gripV.hide();
      return m;
    }

    /* 測微器的放大窗：微分筒的左緣固定在畫面中間，套管在底下進出、微分筒在右邊轉，和湊近看真的測微器一樣 */
    function zoomMicrometer(ctx, W, H) {
      const m = microParts(shown), cy = H * 0.5, hs = Math.min(46, H * 0.22), ht = hs + 14;
      const per = PL.clamp(W / 9, 44, 84), xE = W * 0.56, X = v => xE + (v - m.snapped) * per;
      box(ctx, "anvil", -6, cy - hs, xE + 14, hs * 2, 0);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, xE, H); ctx.clip();
      for (let i = 0; i <= 25; i += 1) {
        const x = X(i), xh = X(i + 0.5);
        if (x > -20 && x < xE + 0.5) {
          D.line(ctx, x, cy - hs * (i % 5 === 0 ? 0.5 : 0.38), x, cy, METAL.tick(), 1.6);
          if (tell() || i % 5 === 0) D.text(ctx, String(i), x, cy - hs * 0.58, { color: METAL.label(), size: 10, align: "center" });
        }
        if (i < 25 && xh > -20 && xh < xE + 0.5) D.line(ctx, xh, cy, xh, cy + hs * 0.42, tell() && Math.abs(i + 0.5 - m.sleeve) < 1e-9 ? PL.col("warn") : METAL.tick(), 1.6);
      }
      ctx.restore();
      D.line(ctx, 0, cy, xE + 2, cy, PL.col("danger"), 2);
      poly(ctx, "drum", [[xE, cy - hs - 2], [xE + 14, cy - ht], [W + 6, cy - ht], [W + 6, cy + ht], [xE + 14, cy + ht], [xE, cy + hs + 2]]);
      const R = ht * 2.5;
      for (let i = 0; i < 50; i += 1) {
        const ph = (i - m.thimble) / 50 * TAU, y = cy - R * Math.sin(ph), big = i % 5 === 0;
        if (Math.cos(ph) < 0.3 || Math.abs(y - cy) > ht - 5) continue;
        D.line(ctx, xE + 2 + Math.max(0, Math.abs(y - cy) - hs - 2), y, xE + (big ? 34 : 22), y, METAL.tick(), 1.5);
        if (big || tell()) D.text(ctx, String(i), xE + 40, y + 4, { color: METAL.label(), size: big ? 11 : 9.5, weight: big ? "700" : "" });
      }
      D.text(ctx, "上の段：整数 mm", 12, cy - hs - 7, { color: PL.col("text-dim"), size: 9.5 });
      D.text(ctx, "下の段：0.5 mm（見えていたら +0.5）", 12, cy + hs + 14, { color: PL.col("text-dim"), size: 9.5 });
      if (!tell()) return;
      const xs = X(m.sleeve);
      if (xs > 12) {
        D.line(ctx, xs, cy - hs, xs, cy + hs, PL.col("ok"), 2, [5, 4]);
        D.text(ctx, "スリーブ " + PL.fmt(m.sleeve, 1) + " mm", Math.min(xs + 4, xE - 4), cy - hs - 7, { color: PL.col("ok"), size: 11, weight: "700", align: "right" });
      }
      D.text(ctx, "シンブル " + PL.fmt(m.thimble, 1) + " 目盛り × 0.01 = " + PL.fmt(m.thimble * 0.01, 3) + " mm", W - 12, W < 560 ? cy + ht + 14 : cy + 4,
        { color: PL.col("ok"), size: 11, weight: "700", align: "right" });
    }

    /*
     * 放大窗：自學版畫在下方的面板；教師版畫在同一張畫布的下半部，器材上用細框標出放大的是哪裡，
     * 兩條虛線接到放大窗（先畫虛線再畫器材，線才不會從器材上面壓過去）。
     */
    const guide = a => PL.theme.isLight() ? "rgba(28,78,140," + a + ")" : "rgba(160,205,255," + a + ")";
    const zoomTop = () => geo.low + 26;
    function leads(ctx, W) {
      if (!staged) return;
      const [x, y, w, h] = geo.from;
      ctx.save(); ctx.strokeStyle = guide(0.6); ctx.lineWidth = 1.3; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(22, zoomTop()); ctx.moveTo(x + w, y + h); ctx.lineTo(W - 22, zoomTop()); ctx.stroke(); ctx.restore();
    }
    function drawZoom(main) {
      const zoom = tool === "vernier" ? zoomVernier : zoomMicrometer;
      if (!staged) { const c = mag.canvas; c.clear(); D.bg(c); zoom(c.ctx, c.W, c.H); return; }
      const { ctx, W, H } = main, x = 16, y = zoomTop(), w = W - 32, h = Math.min(170, H - y - 14);
      if (h < 80) return;
      ctx.save(); PL.apparatus.rrPath(ctx, ...geo.from, 5); ctx.strokeStyle = guide(0.85); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
      ctx.save(); PL.apparatus.rrPath(ctx, x, y, w, h, 8); ctx.clip();
      const bg = PL.theme.isLight() ? "#f4f1ea" : "#141b25";
      ctx.fillStyle = bg; ctx.fillRect(x, y, w, h); PL.theme.note(ctx, bg, x, y, w, h);
      ctx.translate(x, y); zoom(ctx, w, h); ctx.restore();
      ctx.save(); PL.apparatus.rrPath(ctx, x, y, w, h, 8); ctx.strokeStyle = guide(0.85); ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }

    /* ---------------- 量測動作（播放時） ----------------
     * 按下播放就做一次「量一次」的手部動作：
     *   游標卡尺——推開活動爪、再慢慢合上夾住待測物。合上的過程中，放大窗裡
     *     「對齊的那一格」會沿著游標一路跑過去：爪子只動 0.02 mm，共線就跳一格，
     *     這正是游標能把 1 mm 細分成 n 份的原因。
     *   螺旋測微器——先退三圈（1.5 mm），再轉棘輪把螺桿旋進去，碰到待測物時棘輪打滑「喀喀」響。
     *     微分筒每轉一圈套管就多露出（或蓋住）半毫米，轉動與前進的關係直接看得到。
     * 動作結束後量具停在讀數上；播放中再拖滑桿或把手，量爪會平順地追過去（不會穿過待測物而過衝）。
     * 讀數欄位一律顯示夾緊後的結果 value；暫停時沒有過渡，畫面直接停在讀數上。
     */
    let act = null;
    const follow = PL.motion.follower(value, { omega: 12, zeta: 1 });
    const ease = u => u * u * (3 - 2 * u);
    function actionPos(dt) {
      const vern = tool === "vernier", max = vern ? VERNIER_MAX : MICRO_MAX;
      const open = Math.max(0, Math.min(vern ? 8 : 1.5, max - value));
      const tOpen = 0.5, tHold = 0.25, tClose = vern ? 1.4 : 2.0, tClick = vern ? 0.6 : 0.8;
      act.t += dt;
      const t = act.t;
      act.phase = t < tOpen + tHold ? "open" : t < tOpen + tHold + tClose ? "close" : "clamp";
      if (t < tOpen) return value + open * ease(t / tOpen);
      if (t < tOpen + tHold) return value + open;
      if (t < tOpen + tHold + tClose) { const u = (t - tOpen - tHold) / tClose; return value + open * (1 - (1 - Math.pow(1 - u, 2.2))); }
      if (t > tOpen + tHold + tClose + tClick) act = null;
      return value;
    }
    function advance(dt, tick) {
      if (!clock.running) { act = null; shown = follow.update(value, 0, false); return; }
      // 迴圈剛啟動（按下播放）的第一格 dt = 0：開始一次量測動作
      if (tick && dt === 0 && !gripV.dragging && !gripM.dragging) act = { t: 0, phase: "open" };
      if (act && dt > 0) { shown = actionPos(dt); follow.value = shown; follow.vel = 0; follow.target = value; }
      else if (!act) shown = follow.update(value, dt, true);
    }
    const clock = PL.motion.clock(dt => draw(dt, true));

    /* 把手：游標卡尺抓活動爪、螺旋測微器抓棘輪旋柄，左右拖就是改讀數 */
    const gripV = PL.ui.handle(cv, { slider: sValue, label: "動くジョウ（左右に押す）",
      toValue: x => geo.mmPx ? geo.view0 + (x + 3 - geo.pad) / geo.mmPx : sValue.get(),
      onRelease: () => draw() });
    const gripM = PL.ui.handle(cv, { slider: sValue, label: "ラチェット（左右に引いてスピンドルを動かす）",
      toValue: x => geo.k ? (x - 88 - 12 - geo.xs0) / geo.k : sValue.get() });

    /* ---------------- 主繪圖 ---------------- */
    function draw(dt, tick) {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      advance(dt > 0 ? dt : 0, tick);
      // 量具平放在實驗桌上（俯視）：鋼尺的金屬色在木桌上最像真的
      if (PL.apparatus && PL.apparatus.deskTop) PL.apparatus.deskTop(ctx, 0, 0, W, H);

      let readingText, digits;
      if (tool === "vernier") {
        const d = drawVernier(ctx, W, H);
        digits = divisions === 10 ? 1 : 2;
        readingText = d.snapped.toFixed(digits);
        rMain.set(d.M, 0);
        rK.set(d.k, 0);
        rFine.set(d.k * d.p, 3);
        dv.set(0, precision(), 2);
        dv.set(1, digits + " 桁");
        dv.set(2, "いいえ。目分量で読まない");
        dv.tone(2, "warn");
      } else {
        const m = drawMicrometer(ctx, W, H);
        digits = 3;
        readingText = m.snapped.toFixed(3);
        rMain.set(m.sleeve, 1);
        rK.set(PL.fmt(m.thimble, 1) + " 目盛り引く");
        rFine.set(m.thimble * 0.01, 3);
        dv.set(0, 0.01, 2);
        dv.set(1, "小数第 3 位");
        dv.set(2, "はい。最後の桁は必ず目分量");
        dv.tone(2, "bad");
      }

      drawZoom(cv);

      // 練習模式把答案蓋住，否則等於直接給答案
      const hide = mode === "practice" && answered == null;
      const snap = number => tool === "vernier" ? decompose(number).snapped : microParts(number).snapped;
      cv.state = { tool, divisions, shown: snap(shown), value: snap(value), hide };
      valueWrap.style.display = hide ? "none" : "";
      const shownValue = valueWrap.querySelector(".ctrl-value");
      if (shownValue) shownValue.textContent = hide ? "？" : snap(value).toFixed(digits) + PL.unitText("mm");
      if (mode === "practice" && (!choiceBox || choiceKey !== questionKey())) buildChoices();
      if (mode !== "practice" && choiceBox) renderChoices();
      if (!hide && !staged && !act && H - geo.low >= 20) {
        const d = tool === "vernier" ? decompose(shown) : microParts(shown);
        const parts = tool === "vernier" ? d.M + " + " + d.k + " × " + d.p : d.sleeve.toFixed(1) + " + " + d.thimble.toFixed(1) + " × 0.01";
        D.text(ctx, parts + " = " + readingText + " mm", W / 2, H - 12,
          { color: PL.col("text"), size: 12, weight: "700", align: "center" });
      }
      rRead.set(hide ? "？？" : readingText);
      if (hide) { rMain.set("？"); rK.set("？"); rFine.set("？"); }

      if (mode === "practice") {
        if (answered == null) vd.set("読む練習中：まず自分で読んでから、答えを選ぶ", "info");
        else if (answered === correctIndex) vd.set("正解：" + readingText + " mm", "ok", 1);
        else vd.set("拡大窓をもう一度見る", "bad", 0.35);
        mag.setMode(hide ? "練習モード · そろう目盛りに印をつけません" : "練習モード · 読み取りの確認");
      } else {
        vd.set("読み " + readingText + " mm（精度 " + PL.fmt(precision(), 2) + " mm）", "ok", 1);
        mag.setMode("説明モード · そろう目盛りに印をつけています");
      }

      if (act) {
        const msg = tool === "vernier"
          ? (act.phase === "open" ? "動くジョウを開いて、測るものを入れる…" : act.phase === "close" ? "ジョウを閉じる：拡大窓の中のそろう目盛りが動いていく" : "しっかりはさんだ。ここで読む")
          : (act.phase === "open" ? "まずスピンドルを引く…" : act.phase === "close" ? "ラチェットを回して進める：1 回転で 0.5 mm 進む" : "カチ、カチとラチェットが空回りした。力がちょうどよいので読む");
        D.text(ctx, msg, 16, 24, { color: PL.col("text"), size: 12, weight: "700" });
      } else if (!clock.running && clock.t === 0) {
        D.text(ctx, "再生を押して、測定の動きを一通り見る", 16, 24, { color: PL.col("text-dim"), size: 11 });
      }

      PL.ui.caption(cv, tool === "vernier"
        ? "副尺の " + divisions + " 目盛りは主尺の " + (divisions - 1) + " mm にちょうど等しいので、1 目盛りで " +
          PL.fmt(precision(), 2) + " mm ずれます。主尺とそろう目盛りは 1 つだけで、その番号が答えの小数部分です。"
        : "ねじの 1 回転で 0.5 mm、1 周 50 目盛りなので、1 目盛りは 0.01 mm です。まずスリーブの下の段の 0.5 mm の線が見えているか確かめます。" +
          "この段を見落とすと 0.5 mm 少なくなります。");
    }

    syncDivisionVisibility();
    renderProcedure();
    const origToolChange = draw;
    cv.onResize(() => draw());
    mag.canvas.onResize(() => draw());
    draw();

    // 切換量具時步驟卡要跟著換
    const obs = setInterval(() => {
      const want = tool;
      if (proc && proc.dataset.tool !== want) { proc.dataset.tool = want; renderProcedure(); }
    }, 400);

    return {
      stop() { clearInterval(obs); clock.stop(); cv.destroy(); mag.canvas.destroy(); },
      rerender: () => draw()
    };
  }});
})();

/* ------------------------------------------------------------------
   以下由 extended.js 移入（該檔在場景實物化之後超過單檔大小上限）
   ------------------------------------------------------------------ */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const AP = PL.apparatus;
  const color = () => PL.col("m-color", "#35e0cf");
  const ease = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  /*
   * 不確定度是抽象概念：滑桿一拉就「算出 N 筆」學生不會有量測感。
   * 改成任務式：一按一筆，自己決定要不要再量，看平均值與離散如何收斂。
   */
  PL.register("measurement-error", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.7, 900, {minH:320});
    const trueLength = 100;                 // mm，模擬裡的真值（學生看不到直到揭曉）
    let readings = [];                      // 學生實際記錄的每一筆
    let revealed = false;
    const checking = () => root.dataset?.step === "try" && !root.classList.contains("is-tried");

    PL.ui.section(L.controls, "課題：この金属の棒を測る");
    const sResolution = PL.ui.slider(L.controls, { label: "ものさしの目盛りの細かさ r", min: 0.1, max: 5, step: 0.1, value: 1, unit: "mm", digits: 1, onInput: () => { clearRecords(); } });
    const sBias = PL.ui.slider(L.controls, { label: "ゼロ点のずれ b（系統誤差）", min: -2, max: 2, step: 0.1, value: 0, unit: "mm", digits: 1, onInput: () => { clearRecords(); } });
    const sTarget = PL.ui.slider(L.controls, { label: "すすめる測定回数", min: 3, max: 20, step: 1, value: 5, unit: "回", digits: 0 });

    /* 情境預設：課本會點名的量測情境——理想尺、精密尺、未校零、粗解析度 */
    PL.ui.presets(L.controls, {
      label: "測定の場面",
      options: [
        { label: "理想的なものさし r=1mm", hint: "目盛りは中くらいで、ゼロ点は校正ずみ。比べる基準にする",
          apply: () => { sResolution.set(1); sBias.set(0); sTarget.set(5); clearRecords(); } },
        { label: "精密なものさし r=0.1mm", hint: "目盛りの細かい定規に替え、測定値のばらつきを比べます。",
          apply: () => { sResolution.set(0.1); sBias.set(0); sTarget.set(5); clearRecords(); } },
        { label: "ゼロ点未校正 +2mm", hint: "同じ定規で 8 回測り、平均値と本当の値の差を確かめます。",
          apply: () => { sResolution.set(1); sBias.set(2); sTarget.set(8); clearRecords(); } },
        { label: "目の粗いものさし r=5mm", hint: "目盛りが粗い：どの読みも 5 mm の目盛りの上にしかならない",
          apply: () => { sResolution.set(5); sBias.set(0); sTarget.set(8); clearRecords(); } }
      ]
    });

    const row = PL.ui.buttonRow(L.controls);
    const bOnce = PL.ui.button(row, "1 回測る", () => measureOnce(), { primary: true });
    const bFill = PL.ui.button(row, "すすめる回数まで一度に測る", () => {
      const target = Math.round(sTarget.get());
      while (readings.length < target) measureOnce(true);
      draw();
    });
    const bClear = PL.ui.button(row, "記録を消す", () => { clearRecords(); });
    PL.ui.note(L.controls,
      "「1 回測る」を 1 回押すごとに、実際にものさしを 1 回読んだことにします。" +
      "点はどんどん積み重なり、平均値はだんだん安定します。でも、ゼロ点のずれによる全体のずれは、何回測ってもなくなりません。");

    const rCount = PL.ui.readout(L.readouts, { label: "記録した回数", unit: "件" });
    const rMean = PL.ui.readout(L.readouts, { label: "平均値 x̄", unit: "mm" });
    const rSpread = PL.ui.readout(L.readouts, { label: "読みのばらつき s", unit: "mm" });
    const rUncertainty = PL.ui.readout(L.readouts, { label: "合成した不確かさ u", unit: "mm" });
    const rDifference = PL.ui.readout(L.readouts, { label: "平均値と本当の値の差", unit: "mm" });
    const rReport = PL.ui.readout(L.readouts, { label: "報告するときの書き方" });
    const rTask = PL.ui.readout(L.readouts, { label: "課題の進み具合" });

    function normal(random = Math.random) {
      const u = Math.max(1e-8, random()), v = Math.max(1e-8, random());
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
    }
    function stats() {
      if (!readings.length) return { mean: NaN, spread: 0 };
      const mean = readings.reduce((sum, value) => sum + value, 0) / readings.length;
      const variance = readings.length > 1
        ? readings.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (readings.length - 1)
        : 0;
      return { mean, spread: Math.sqrt(variance) };
    }
    /*
     * 播放時，視線（讀到棒子末端的那條線）會在真實位置附近飄移：
     * 這是隨機誤差的來源——眼睛角度、棒端對不齊、手抖。飄移用 Ornstein–Uhlenbeck 過程，
     * 任一瞬間的偏差都服從同一個常態分布 N(0, (0.72 r)²)，和原本每次抽一個常態亂數的模型一致；
     * 按下「量測一次」就是把「這一瞬間」的視線位置記下來，再對齊到最近的刻度（解析度量化）。
     * 記下的那一筆會從尺上落進下方的散布圖，學生看得到「一筆資料是怎麼來的」。
     * 暫停時時間不走，量測沿用一次抽一個常態亂數、點直接出現。
     */
    const TAU_EYE = 0.35;
    let eye = normal() * sigma(), eyeR = sigma(), drops = [];
    function sigma() { return sResolution.get() * 0.72; }
    function stepEye(dt) {
      const sg = sigma();
      if (eyeR !== sg) { eye *= sg / Math.max(1e-9, eyeR); eyeR = sg; }   // 換了尺：飄移幅度跟著換
      // 精確的 Ornstein–Uhlenbeck 轉移，取樣分布不隨裝置幀率而偏移。
      if (dt > 0) {
        const decay = Math.exp(-dt / TAU_EYE);
        eye = decay * eye + sg * Math.sqrt(1 - decay * decay) * normal();
      }
      drops.forEach(d => { d.age += dt; }); drops = drops.filter(d => d.age < 1.1);
    }
    function measureOnce(silent, random) {
      const resolution = sResolution.get(), bias = sBias.get();
      const live = clock && clock.running && !silent;
      // 均勻量化到尺的刻度：讀數只能是解析度的整數倍
      const raw = trueLength + bias + (live ? eye : normal(random) * sigma());
      const snapped = Math.round(raw / resolution) * resolution;
      readings.push(snapped);
      if (live) drops.push({ idx: readings.length - 1, raw, snapped, age: 0 });
      if (!silent) draw();
    }
    function clearRecords() {
      readings = [];
      revealed = false;
      drops = [];
      draw();
    }
    function taskState() {
      const target = Math.round(sTarget.get());
      const n = readings.length;
      if (checking()) {
        if (sBias.get() !== 2 || sResolution.get() !== 1) return "まず「ゼロ点未校正 +2mm」を選び、この定規で測り直そう。";
        if (n < 8) return "記録した回数" + " " + n + " / 8";
      }
      if (n === 0) return "まだ測っていない：「1 回測る」を押して始める";
      if (n < target) return "" + n + " 回測った。報告する前に少なくとも " + target + " 回は測る";
      if (!revealed) return "十分な回数を測りました。「本当の値を見る」で平均値を確かめましょう。";
      if (Math.abs(sBias.get()) > 0.05) return "回数は足りているが、ゼロ点が校正されていないので、平均値が全体にずれる";
      return "回数は十分：x̄ ± u と書いて提出できる";
    }

    let rodDrag = null;
    // 把手抓待測棒：左右推動它，棒的起點就不再對準尺的零點——這就是「零點偏移」
    const grip = PL.ui.handle(cv, { slider: sBias, label: "金属棒を左右に動かしゼロ点を調整",
      toValue: x => { if (!rodDrag) rodDrag = { x, b: sBias.get() }; return rodDrag.b + (x - rodDrag.x) / 8; },
      onRelease: () => { rodDrag = null; } });
    const clock = PL.motion.clock(dt => { stepEye(dt); draw(); });
    const EYE_C = () => PL.theme.isLight() ? "#d0453a" : "#ff7a6b";

    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const resolution = sResolution.get(), bias = sBias.get(), result = stats();
      cv.state = { eye: clock.running ? eye : 0, readings, revealed, live: clock.running };
      const target = Math.round(sTarget.get());
      rCount.set(readings.length, 0);
      rTask.set(taskState());

      const AP = PL.apparatus;
      /* 鋼尺（實物）：銀色尺身＋刻線＋數字 */
      const steelRuler = (xa, xb, y, h) => {
        const g = ctx.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, "rgb(236,239,243)"); g.addColorStop(0.55, "rgb(204,209,216)"); g.addColorStop(1, "rgb(160,166,176)");
        ctx.fillStyle = g; ctx.fillRect(xa, y, xb - xa, h);
        ctx.strokeStyle = "rgba(40,46,56,0.55)"; ctx.lineWidth = 1; ctx.strokeRect(xa + 0.5, y + 0.5, xb - xa - 1, h - 1);
        PL.theme.note(ctx, "rgb(214,218,224)", xa, y, xb - xa, h);
      };
      const steelRod = (xa, xb, y, h) => {
        const g = ctx.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, "rgb(150,156,166)"); g.addColorStop(0.35, "rgb(236,240,245)"); g.addColorStop(1, "rgb(96,102,112)");
        ctx.fillStyle = g; AP.rrPath(ctx, xa, y, xb - xa, h, h / 2); ctx.fill();
        ctx.strokeStyle = "rgba(40,46,56,0.5)"; ctx.lineWidth = 1; ctx.stroke();
      };
      if (!readings.length) {
        AP.labRoom(ctx, W, H, H * 0.74, {});
        D.text(ctx, "同じ金属の棒：ものさしで長さを読む", W / 2, H * 0.099, { color: PL.col("text"), size: 15, align: "center", weight: "700" });
        D.text(ctx, "「1 回測る」で目盛りを 1 回読み取る", W / 2, H * 0.099 + 21,
          { color: PL.col("text-dim"), size: 12, align: "center", maxWidth: W - 24 });
        // 靜態示意：尺（刻度密疏跟解析度）與棒（位置跟零點偏移）
        const x0 = W * 0.104, x1 = W - x0, y = H * 0.74 - 34;
        steelRuler(x0, x1, y, 34);
        const zero = x0 + (x1 - x0) * 0.129, scale = (x1 - x0) * 0.74 / trueLength;
        const shift = scale * bias;
        const step = Math.max(1, Math.ceil(2 / (resolution * scale)));
        // 以實際分度的整數倍標數字。尺上保留棒端附近的未標刻度給學生估讀。
        const major = [1, 2, 5, 10, 20].find(n => n * step * resolution * scale >= 31) || 20;
        for (let j = 0; zero + j * resolution * scale <= x1; j += step) {
          const x = zero + j * resolution * scale;
          const mark = j % (major * step) === 0;
          D.line(ctx, x, y, x, y + (mark ? 16 : 9), "rgba(30,34,40,.85)", 1);
          if (mark && j * resolution < trueLength - 1) D.text(ctx, PL.fmt(j * resolution, 1), x, y + 28, { color: "#243141", size: 10, align: "center" });
        }
        steelRod(zero + shift, zero + scale * trueLength + shift, y - 16, 16);
        grip.place(zero + shift + scale * 30, y - 7);
        D.text(ctx, "mm", x0 + 5, y + 28, { color: "#243141", size: 10 });
        D.line(ctx, zero, y - 18, zero, y + 16, PL.col("accent-2"), 1.8);
        D.line(ctx, zero + shift, y - 18, zero + shift, y + 8, EYE_C(), 1.6, [3, 2]);
        // 放大零線、棒端和真正的一格，細尺也能分辨偏移方向。右端數值留到記錄後。
        const lx = W * .27, ly = H * .339, width = W * .222;
        const zoom = width / Math.max(2.8, 4 * resolution);
        D.line(ctx, zero, y - 19, lx, ly + 16, PL.theme.pale(0.52), 1.4, [3, 3]);
        steelRuler(lx - width, lx + width, ly - 2, 22);
        const stride = Math.max(1, Math.ceil(3 / (resolution * zoom)));
        for (let j = 0; j * resolution * zoom < width; j += stride) {
          for (const dir of [-1, 1]) {
            const x = lx + dir * j * resolution * zoom;
            D.line(ctx, x, ly - 2, x, ly + (j % (5 * stride) ? 6 : 12), "#27313c", 1.1);
          }
        }
        steelRod(lx + bias * zoom, lx + width, ly - 18, 16);
        D.line(ctx, lx, ly - 20, lx, ly + 18, PL.col("accent-2"), 2);
        D.line(ctx, lx + bias * zoom, ly - 20, lx + bias * zoom, ly + 18, EYE_C(), 1.8, [4, 2]);
        D.text(ctx, "ゼロ点のずれ " + PL.fmt(bias, 1) + " mm", W * .535, ly - 5, { color: EYE_C(), size: 11, weight: "700" });
        D.text(ctx, "r = " + PL.fmt(resolution, 1) + " mm", W * .535, ly + 14, { color: PL.col("text"), size: 11 });
        if (clock.running) {
          const ex = zero + scale * (trueLength + bias + eye);
          D.line(ctx, ex, y - 20, ex, y + 38, EYE_C(), 1.6, [3, 2]);
          D.text(ctx, "あなたの視線", ex, y + 50, { color: EYE_C(), size: 9.5, align: "center", weight: "700" });
        }
        // 建議次數進度格
        const gx = x0, gy = y + 66, cell = Math.min(22, (x1 - x0) / Math.max(8, target) - 3);
        D.text(ctx, "すすめる測定の進み具合" + "  0 / " + target, gx, gy - 6, { color: PL.col("text-faint"), size: 9 });
        for (let i = 0; i < target; i++) {
          D.rect(ctx, gx + i * (cell + 3), gy, cell, 8, { fill: PL.theme.pale(0.10), r: 2 });
        }
        rMean.set("—"); rSpread.set("—"); rUncertainty.set("—"); rDifference.set("—"); rReport.set("測ると表示される");
        return;
      }

      const standardError = result.spread / Math.sqrt(readings.length);
      const instrumentUncertainty = resolution / Math.sqrt(12);
      const uncertainty = Math.sqrt(standardError * standardError + instrumentUncertainty * instrumentUncertainty);
      const halfRange = Math.max(4 * resolution + Math.abs(bias), ...readings.map(value => Math.abs(value - trueLength) + resolution * 1.5));
      const min = trueLength - halfRange, max = trueLength + halfRange;
      const compact = H < 296;
      const split = compact && W >= 552;
      const x0 = W < 520 || split ? 23 : 60, x1 = split ? W * .60 : W - (W < 520 ? 23 : 42);
      const mapX = value => x0 + (value - min) / (max - min) * (x1 - x0);

      AP.labStrip(ctx, W, 92, 86, {});
      D.text(ctx, W < 520 ? "棒の端の拡大図" + " · n = " + readings.length : "課題：この金属の棒を測る（記録 " + readings.length + " 回）", x0, 25, { color: PL.col("text"), size: 12, weight: "700" });
      D.text(ctx, revealed ? "本当の値 " + trueLength + " mm" : "本当の値はまだ秘密", x1, 25, { color: PL.col("text-faint"), size: 9, align: "right" });

      // 尺與棒
      steelRuler(x0, x1, 52, 34);
      ctx.strokeStyle = "rgba(30,34,40,0.85)"; ctx.lineWidth = 1;
      const tickPx = resolution * (x1 - x0) / (max - min);
      const labelEach = Math.max(1, Math.ceil(38 / tickPx)), stride = Math.max(1, Math.ceil(2.5 / tickPx));
      for (let j = Math.ceil(min / resolution); j * resolution <= max; j++) {
        const value = j * resolution, x = mapX(value), major = j % labelEach === 0;
        if (major || j % stride === 0) D.line(ctx, x, 52, x, 52 + (major ? 16 : 9), "#253140", 1.1);
        if (major) D.text(ctx, PL.fmt(value, 1), x, 82, { color: "#1a2939", size: 9, align: "center" });
      }
      // 棒子由左邊伸進來（放大檢視棒子末端附近）。零點沒對準時整支棒相對尺錯開 b，
      // 所以末端落在尺上 L + b 的位置——讀值整群偏移的原因就在這裡看得到
      const rodEnd = mapX(trueLength + bias);
      steelRod(x0 - 12, rodEnd, 36, 16);
      if (W >= 520 && rodEnd - x0 > 136) D.text(ctx, "棒の端の拡大図", x0 - 2, 47.5, { color: "#2a3038", size: 9.5, weight: "700" });
      // Mark the observed end without printing a reading before the student
      // has seen the scale. The dash is the viewing line, not a second end.
      D.line(ctx, rodEnd, 36, rodEnd, 57, PL.col("text"), 1.5);
      grip.place(x0 + (rodEnd - x0) * (W < 520 ? .42 : .73), 44);
      if (clock.running) {
        const ex = mapX(trueLength + bias + eye);
        D.line(ctx, ex, 30, ex, 92, EYE_C(), 1.6, [3, 2]);
        D.text(ctx, "視線", ex + 5, 47, { color: EYE_C(), size: 9, weight: "700" });
      }

      // 散布：每一筆是一顆綠點，同值疊放。
      const scatterTop = compact ? 92 : Math.max(99, H * 0.265);
      const scatterBottom = split ? H - 38 : compact ? Math.max(138,H * .52) : Math.max(154, H * 0.52);
      D.rect(ctx, x0, scatterTop, x1 - x0, scatterBottom - scatterTop, { fill: PL.theme.pale(.055), stroke: PL.theme.pale(.18), r: 5 });
      D.text(ctx, "毎回の読み", x0 + 10, scatterTop + 17, { color: PL.col("text-faint"), size: 9 });
      if (revealed) D.line(ctx, mapX(trueLength), scatterTop + 25, mapX(trueLength), scatterBottom - 12, PL.col("warn"), 1.8, [4, 4]);
      D.line(ctx, mapX(result.mean), scatterTop + 25, mapX(result.mean), scatterBottom - 12, PL.col("accent-2"), 2);
      // 同值資料逐一往上堆疊，避免第五筆覆蓋第一筆而看不出多次量測。
      const levels = new Map(), rank = readings.map(value => {
        const h = levels.get(value) || 0;
        levels.set(value, h + 1);
        return h;
      });
      const tallest = Math.max(...levels.values()), gap = Math.min(14, (scatterBottom - scatterTop - 36) / Math.max(tallest, 1));
      const rowY = index => scatterBottom - 14 - rank[index] * gap;
      const flying = new Set(drops.filter(d => d.age < 0.9).map(d => d.idx));
      readings.forEach((value, index) => {
        if (flying.has(index)) return;
        const y = rowY(index);
        D.disc(ctx, mapX(value), y, Math.max(1.5, Math.min(5, gap * .44, tickPx * .4)), { fill: color(), glow: color(), glowSize: 4 });
      });
      /*
       * 剛記下的那一筆：先在尺上停在當下的視線位置（還沒量化），
       * 再吸到最近的一條刻度（讀數只能是解析度的整數倍），最後落進散布圖。
       */
      drops.forEach(d => {
        if (d.age >= 0.9) return;
        const a = d.age, xr0 = mapX(d.raw), xs = mapX(d.snapped);
        const x = a < 0.25 ? xr0 : a < 0.45 ? xr0 + (xs - xr0) * ease((a - 0.25) / 0.2) : xs;
        if (a < 0.45) {
          D.line(ctx, x, 30, x, 92, color(), 2.2);
          D.text(ctx, a < 0.25 ? "この瞬間を記録" : "目盛りに合わせる", x + 5, 104, { color: color(), size: 9.5, weight: "700" });
        } else {
          const u = ease((a - 0.45) / 0.45), y = 70 + (rowY(d.idx) - 70) * u;
          D.line(ctx, xs, 52, xs, 86, color(), 2.2);
          D.disc(ctx, xs, y, 5, { fill: color(), glow: color(), glowSize: 9 });
        }
      });
      D.text(ctx, "平均値", mapX(result.mean), scatterTop + 19, { color: PL.col("accent-2"), size: 9, align: "center" });
      if (revealed) D.text(ctx, "本当の値", mapX(trueLength), scatterBottom - 2, { color: PL.col("warn"), size: 9, align: "center" });

      // 直方圖
      // Use a separate scale on short projectors. Keep the same ten bins
      // and domain as the ruler. Even at minimum height no bar runs backwards.
      const histLeft = split ? x1+33 : x0, histRight = split ? W-25 : x1;
      const histX = v => histLeft + (v-min)/(max-min)*(histRight-histLeft);
      const histTop = split ? 50 : compact ? scatterBottom+28 : Math.max(scatterBottom+42,H*.64);
      const histBottom = Math.max(histTop+12,H-(compact && !split ? 24 : 42));
      const binCount = 10, binWidth = (max - min) / binCount;
      const bins = Array.from({ length: binCount }, () => 0);
      readings.forEach(value => { const bin = PL.clamp(Math.floor((value - min) / binWidth), 0, binCount - 1); bins[bin] += 1; });
      const maxBin = Math.max(1, ...bins), barWidth = (histRight - histLeft) / binCount;
      D.text(ctx, "読みの分布：回数が多いほど平均値は安定する", histLeft, histTop - (split ? 25 : 12), { color: PL.col("text"), size: 11, weight: "700", maxWidth:histRight-histLeft });
      D.line(ctx, histLeft, histBottom, histRight, histBottom, PL.theme.pale(.45), 1);
      if(split) for(const v of [min,(min+max)/2,max]) {
        D.text(ctx, PL.fmt(v,2), histX(v), histBottom+13, {color:PL.col("text-dim"),size:10,align:"center"});
      }
      bins.forEach((count, index) => {
        const height = (histBottom - histTop) * count / maxBin;
        if (count) D.text(ctx, String(count), histLeft + (index + .5) * barWidth, histBottom - height - 3, { color: PL.col("text"), size: 9, align: "center" });
        D.rect(ctx, histLeft + index * barWidth + 3, histBottom - height, Math.max(3, barWidth - 6), height, { fill: "rgba(53,224,207,0.52)", stroke: color(), r: 2 });
      });
      if (revealed) D.line(ctx, histX(trueLength), histTop, histX(trueLength), histBottom, PL.col("warn"), 1.5, [4, 4]);
      D.line(ctx, histX(result.mean), histTop, histX(result.mean), histBottom, PL.col("accent-2"), 2);
      const biasText = !revealed ? "b = " + PL.fmt(bias, 1) + " mm · n = " + readings.length : Math.abs(bias) < 0.05
        ? "ゼロ点は校正ずみ：何回も測ることで偶然誤差を小さくしている"
        : "ゼロ点のずれ " + PL.fmt(bias, 1) + " mm：系統誤差なので、何回測ってもなくならない";
      D.text(ctx, biasText, W / 2, H - (compact ? 8 : 16), { maxWidth:W-16, color: Math.abs(bias) < 0.05 ? PL.col("text-faint") : PL.col("danger"), size: 9.5, align: "center" });

      rMean.set(result.mean, 2);
      rSpread.set(result.spread, 2);
      rUncertainty.set(uncertainty, 2);
      rDifference.set(revealed ? result.mean - trueLength : "—", 2);
      const digits = Math.max(1, Math.min(3, Math.ceil(-Math.log10(uncertainty))));
      rReport.set(result.mean.toFixed(digits) + " ± " + uncertainty.toFixed(digits) + " mm");
    }

    PL.ui.button(row, "本当の値を見る", () => {
      if (!readings.length) return;
      if (checking() && (readings.length < 8 || sBias.get() !== 2 || sResolution.get() !== 1)) return;
      revealed = true;
      draw();
    });

    cv.onResize(() => draw()); draw();
    // 探索筆記重播原始樣本，回頭看時不重新取亂數。
    function sampleBatch(saved, example) {
      clearRecords();
      if (saved?.length) { readings = saved.slice(); draw(); }
      else if (example) {
        // The same normal deviates in units of one ruler division at
        // every resolution. Ordinary measurements still draw fresh samples.
        let seed = 38150;
        const drawExample = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) + .5) / 4294967296;
        const target = Math.round(sTarget.get());
        while (readings.length < target) measureOnce(true, drawExample);
        draw();
      }
      else bFill.click();
      return readings.slice();
    }
    return { sampleBatch, stop() { clock.stop(); cv.destroy(); }, rerender: () => draw() };
  }});


})();
