/*
 * sim-a11y.js — 模擬的無障礙描述層
 * canvas 對報讀器是空白方塊；這裡提供：操作說明、文字版讀數、即時播報。
 */
(function () {
  "use strict";
  /* 讀數的朗讀文字：單位只接在數字後面（「不適用」「至少 2 筆」後面不掛單位），與畫面上的讀數一致 */
  const valueText = r => (r.value || "—") + (r.unit && /^[-−+≈~<>≤≥]?\s?\.?\d/.test(String(r.value)) ? PL.unitText(r.unit) : "");
  const PL = window.PhysicsLab;
  if (!PL || !PL._hooks) return;

  const el = PL.el;

  function readoutSentence(readouts) {
    const parts = readouts
      .filter(r => r.value && r.value !== "—")
      .map(r => r.label + " " + valueText(r));
    return parts.length ? parts.join("、") : "まだ測定値がありません";
  }

  function relationSentence(insight) {
    if (!insight) return "";
    const lines = [];
    const primary = insight.primary;
    if (primary && (primary.direction === "up" || primary.direction === "down")) {
      lines.push("「" + primary.slider.label + "」を大きくすると、「" + primary.readout.label + "」が" +
        (primary.direction === "up" ? "大きくなる" : "小さくなる") + "。");
    }
    (insight.invariants || []).slice(0, 1).forEach(r => {
      lines.push("「" + r.readout.label + "」は「" + r.slider.label + "」の影響を受けません。");
    });
    return lines.join("");
  }

  function setting(s) {
    // 有些滑桿選的是名稱或換算後的量，報讀畫面上的刻度，避免只聽見陣列索引。
    const mark = s.named && s.el.closest?.(".ctrl-slider")?.querySelector(".ctrl-value");
    return mark?.textContent || PL.fmt(s.read(), s.digits) + PL.unitText(s.unit);
  }

  // 有些儀表的欄名附有推導式，例如「波長 λ = v/f」。預測時先只念量名；
  // 題幹中的已知條件（如固定 f₂ = 9 Hz）與操作鈕上的字樣須原樣保留。
  function quantity(label) {
    if (label === "2 か所の距離 d") return "変位 d";
    return PL.quantity(label);
  }
  function question(text) {
    return text.replace(/「([^」]+)」/g, (_, label) => "「" + quantity(label) + "」");
  }

  // 只取本步驟的題幹與操作提示。不要讀整張卡片（裡面也有選項、答案和上回的紀錄）。
  function guideFor(root) {
    const text = sel => root.querySelector(sel)?.textContent.trim() || "";
    const compare = "今の測定値を記録してから、問題に沿って操作し、値を比べましょう。";
    if (document.documentElement.hasAttribute?.("data-embed-lab")) {
      // 關卡版由外層在交卷時揭曉結果。教師備課的預覽也使用這個嵌入頁。
      if (root.dataset.preview === "teacher") return null;
      const knob = text(".duo-aim .ctrl-label");
      return { help: knob ? "問題に沿って「" + knob + "」を調整し、操作の前後で測定値を比べましょう。" : compare };
    }
    const view = document.getElementById("exp-view");
    if (!view?.contains(root) || document.body.classList.contains("stage-only") ||
        document.body.classList.contains("demo-mode")) return null;
    // 建置初期先看外層版面，避免在步驟卡掛載之前短暫寫入解答。
    if (view.classList.contains("is-path")) {
      const step = root.dataset.step, title = question(text(".path-card .path-title"));
      if (root.classList.contains("is-exploring")) {
        return root.querySelector(".explore-success") ? null : { help: title + " " + compare };
      }
      if (step === "why" || (step === "try" && root.classList.contains("is-tried"))) return null;
      if (step === "use") return { help: compare };
      if (step === "try") {
        const action = text(".path-card .path-text") ||
          (root.querySelector(".path-end") ? "目盛りの値が書かれたボタンを押して、測定値を順に比べることもできます。" : compare);
        return { help: title + " " + action };
      }
      const focus = quantity(text(".readout.is-key .readout-label"));
      const watch = focus && !title.includes(focus) ? " 注目するのは「" + focus + "」。" : "";
      return { guess: true, help: title + watch + " まず予想を選び、次の「操作」で確かめましょう。" };
    }
    // 「一次看全部」仍有自己的預測卡，控制項和讀數在作答前也可以使用。
    if (root.querySelector(".sim-predict-result")?.hidden) {
      return { help: question(text(".sim-predict-question")) + " " + compare };
    }
    return null;
  }

  function howToStart(root, context) {
    const playBtn = root.querySelector(".sim-transport-play");
    const playHint = root.querySelector(".sim-transport-hint");
    const stepBtn = root.querySelector(".sim-transport-btn");
    const resetBtn = root.querySelector(".sim-transport-reset");
    const trigger = context.triggerLabel ||
      (function () {
        const b = root.querySelector(".sim-controls .btn-primary");
        return b ? b.textContent.trim() : "";
      })();

    const hasPlay = playBtn && !playBtn.hidden;
    const hasStep = stepBtn && !stepBtn.hidden;
    const hasReset = resetBtn && !resetBtn.hidden;

    const lines = [];
    if (hasPlay) {
      lines.push("「再生」で開始／一時停止します。" +
        (hasStep ? "「コマ送り」で 1 コマずつ見られます。" : "") +
        (hasReset ? "「すべてリセット」で最初に戻ります。" : ""));
    } else if (trigger) {
      lines.push("再生ボタンはありません。パラメータの欄の「" + trigger + "」で始めます。" +
        (hasStep ? "始めたあとは「コマ送り」で 1 コマずつ見られます。" : ""));
    } else if (playHint && !playHint.hidden && playHint.textContent) {
      lines.push(playHint.textContent.replace(/^[▶\s]+/, "") + "。");
    } else {
      lines.push("パラメータの欄で操作すると、画面と測定値がすぐ更新されます。" +
        (hasReset ? "わからなくなったら「すべてリセット」。" : ""));
    }

    if (context.sliders && context.sliders.length) {
      lines.push("調整できるパラメータは " + context.sliders.length + " 個です。Tab で選んで左右の矢印キーで調整します。");
    }
    const buttons = Array.from(root.querySelectorAll(".sim-controls button"))
      .filter(b => !b.disabled && b.type !== "submit");
    if (buttons.length) {
      const names = buttons.slice(0, 6).map(b => b.textContent.trim()).filter(Boolean);
      if (names.length) lines.push("ボタン：" + names.join("、") + "。");
    }
    return lines.join("");
  }

  function paintTransportNames(root, context) {
    const playBtn = root.querySelector(".sim-transport-play");
    const playHint = root.querySelector(".sim-transport-hint");
    const stepBtn = root.querySelector(".sim-transport-btn");
    const resetBtn = root.querySelector(".sim-transport-reset");
    const speed = root.querySelector(".sim-speed");
    const time = root.querySelector(".sim-transport-time");

    if (playBtn) {
      const running = !!(context.loops && context.loops.some(l => l.running));
      playBtn.setAttribute("aria-label", running ? "シミュレーションを一時停止" : "シミュレーションを再生");
      playBtn.setAttribute("aria-pressed", running ? "true" : "false");
    }
    if (playHint && !playHint.hidden) {
      playHint.setAttribute("role", "note");
      playHint.setAttribute("aria-label", "操作のヒント：" + playHint.textContent);
    }
    if (stepBtn) stepBtn.setAttribute("aria-label", "コマ送り：1/60 秒進めて止めます");
    if (resetBtn) resetBtn.setAttribute("aria-label", "すべてリセット：パラメータ、データ、時間を最初に戻します");
    if (speed) speed.setAttribute("aria-label", "再生の速さ");
    if (time) time.setAttribute("aria-label", "いまのシミュレーションの時間");
  }

  PL._hooks.onBuilt((context, api) => {
    const root = context.root;
    const canvasInfo = context.stageCanvas;
    const canvas = canvasInfo && canvasInfo.cv && canvasInfo.cv.canvas;
    const sliders = context.sliders || [];
    // 讀數的原始名稱是存檔識別碼。先猜時有些實驗會把它換成中性標籤。
    const records = context.readouts || [];
    const meters = root.querySelectorAll(".sim-readouts .readout-label");
    let investigating = true;
    const readouts = records.map((r, i) => ({
      get label() {
        const label = (meters.length === records.length && meters[i].textContent.trim()) || r.label;
        return investigating ? quantity(label) : label;
      },
      get value() { return r.value; },
      get unit() { return r.unit; }
    }));
    const profile = context.profile || {};
    const experiment = (function () {
      const modules = (window.PhysicsLabCurriculum || {}).modules || [];
      for (const m of modules) {
        const found = m.experiments.find(e => e.id === context.id);
        if (found) return found;
      }
      return null;
    })();

    const title = experiment ? experiment.title : (profile.stage || "シミュレーション");
    const concept = experiment && experiment.concept ? experiment.concept : "";

    /* 傳輸列按鈕：沒有明確 name 時，報讀器只會唸「按鈕」 */
    paintTransportNames(root, context);

    /* 主要地標加上可讀名稱 */
    const visual = root.querySelector(".sim-visual-panel");
    if (visual) {
      visual.setAttribute("role", "region");
      visual.setAttribute("aria-label", title + " の実験画面");
    }
    const controlDeck = root.querySelector(".sim-control-deck");
    if (controlDeck) {
      controlDeck.setAttribute("role", "region");
      controlDeck.setAttribute("aria-label", "実験のパラメータ");
    }
    const readoutPanel = root.querySelector(".sim-readout-panel");
    if (readoutPanel) {
      readoutPanel.setAttribute("role", "region");
      readoutPanel.setAttribute("aria-label", "測定値");
    }
    const transport = root.querySelector(".sim-transport");
    if (transport) {
      transport.setAttribute("role", "group");
      transport.setAttribute("aria-label", "時間の操作");
    }

    /* -----------------------------------------------------------------
       1. 畫布的文字替代：是什麼 + 怎麼開始 + 現在讀數
       ----------------------------------------------------------------- */
    const a11yPanelId = "lab-a11y-" + (context.id || "sim");
    if (canvas) canvas.setAttribute("role", "img");
    function describe() {
      const guide = guideFor(root);
      investigating = !!guide;
      const help = guide ? guide.help.trim() : howToStart(root, context);
      if (howBody.textContent !== help) howBody.textContent = help;
      if (!canvas) return;
      const explanation = !guide && concept ? concept + " " : "";
      const text = title + " のインタラクティブなシミュレーション。" + explanation + help + " " +
        (guide?.guess ? "" :
          "いまのパラメータ：" + (sliders.length ? sliders.map(s => s.label + " " + setting(s)).join("、") : "調整できるパラメータはありません") + "。" +
          "いまの測定値：" + readoutSentence(readouts) + "。") +
        (guide ? "" : relationSentence(context.insight)) +
        "数値と操作方法は「操作の説明と文字の測定値」にまとめてあります。";
      if (canvas.getAttribute("aria-label") !== text) canvas.setAttribute("aria-label", text);
    }
    context.describeCanvas = describe;

    /* -----------------------------------------------------------------
       2. 操作說明 + 文字版讀數
       即使這支實驗沒有滑桿也沒有讀數（只有按鈕），仍然要建立說明，
       否則「只有發射鍵」的實驗對報讀器完全沒有指引。
       ----------------------------------------------------------------- */
    const panel = el("section", "sim-a11y");
    panel.id = a11yPanelId;
    panel.setAttribute("aria-label", "操作の説明と文字の測定値");

    const details = el("details", "sim-a11y-details", panel);
    const summary = el("summary", null, details);
    summary.textContent = "操作の説明と文字の測定値（スクリーンリーダー向け）";

    const howBlock = el("div", "sim-a11y-howto", details);
    const howTitle = el("p", "sim-a11y-howto-title", howBlock);
    howTitle.textContent = "この実験の使い方";
    const howBody = el("p", "sim-a11y-howto-body", howBlock);

    const list = el("dl", "sim-a11y-list", details);
    // 保留原節點，更新值時讓正在逐項報讀的游標留在同一列。
    const updates = [];
    function row(item, value, isReadout) {
      const wrap = el("div", "sim-a11y-row" + (isReadout ? " is-readout" : ""), list);
      const dt = el("dt", null, wrap), dd = el("dd", null, wrap);
      updates.push(() => {
        const next = value();
        if (dt.textContent !== item.label) dt.textContent = item.label;
        if (dd.textContent !== next) dd.textContent = next;
      });
    }
    sliders.forEach(s => row(s, () => setting(s) + (s.named ? "" :
      "（調整できる範囲 " + PL.fmt(s.min, s.digits) + " ～ " + PL.fmt(s.max, s.digits) + "）")));
    readouts.forEach(r => row(r, () => valueText(r), true));
    if (!updates.length) row({ label: "状態" }, () => "この実験はボタンで操作します。上の説明を見てください。");
    const paintList = () => updates.forEach(update => update());

    const hint = el("p", "sim-a11y-hint", details);
    hint.textContent = "キーボード：Tab で移動、矢印キーで微調整、Home／End で最小／最大、Enter/Space でボタン。";

    /* -----------------------------------------------------------------
       3. 即時播報
       ----------------------------------------------------------------- */
    const live = el("p", "sim-a11y-live", panel);
    live.setAttribute("aria-live", "polite");
    live.setAttribute("aria-atomic", "true");

    let announceTimer = 0;
    function report(prefix, delay = 350) {
      if (PL.probing) return;
      clearTimeout(announceTimer);
      announceTimer = setTimeout(() => {
        if (context.signal?.aborted || guideFor(root)?.guess) return;
        paintTransportNames(root, context);
        describe();
        paintList();
        live.textContent = prefix() + readoutSentence(readouts) + "。";
      }, delay);
    }
    function announce(changed) {
      report(() => changed?.label ? changed.label + " を " + setting(changed) + "。" : "");
    }

    context.root.addEventListener("pl-rule", () => announce(), context.signal ? { signal: context.signal } : false);
    sliders.forEach(s => {
      s.el.addEventListener("input", () => announce(s));
      s.el.addEventListener("change", () => announce(s));
    });

    // 傳輸列：播放／暫停／單步／重設都要讓使用者知道發生了什麼
    root.querySelector(".sim-transport-play")?.addEventListener("click", () => {
      paintTransportNames(root, context);
      report(() => context.loops.some(l => l.running) ? "シミュレーションを再生中。" : "シミュレーションを一時停止しました。", 200);
    });
    root.querySelector(".sim-transport-btn")?.addEventListener("click", () =>
      report(() => "1/60 秒進めました。", 200));
    root.querySelector(".sim-transport-reset")?.addEventListener("click", () =>
      report(() => "すべてのパラメータをリセットしました。"));

    // 實驗自己的觸發鈕（發射／釋放／開始）
    Array.from(root.querySelectorAll(".sim-controls button")).forEach(btn => {
      const label = btn.textContent.trim();
      if (!label || label === "リセット" || label === "データを消す") return;
      btn.addEventListener("click", () => report(() => "「" + label + "」。", 280));
    });

    /*
     * 動畫進行中時，每隔一段時間更新一次文字版讀數，
     * 但不播報——持續播報會讓報讀器完全無法使用。
     */
    const previousTick = context.onTick;
    let acc = 0;
    context.onTick = (dt, t) => {
      if (previousTick) previousTick(dt, t);
      if (PL.probing || context.signal?.aborted) return;
      acc += dt;
      if (!context.loops.some(l => l.running)) {
        // 自己跑到終點時未必還有下一次計時，補上最後一筆。
        acc = 0; describe(); paintList(); paintTransportNames(root, context);
      } else if (acc >= 1.5) { acc = 0; paintList(); }
    };

    // 畫布指向操作說明，報讀器讀完圖像後可直接跳到說明
    if (canvas && a11yPanelId) canvas.setAttribute("aria-describedby", a11yPanelId);

    // 放在讀數面板之後：先操作、再看數值，順序才自然
    if (readoutPanel && readoutPanel.parentNode) {
      readoutPanel.parentNode.insertBefore(panel, readoutPanel.nextSibling);
    } else if (controlDeck && controlDeck.parentNode) {
      controlDeck.parentNode.insertBefore(panel, controlDeck.nextSibling);
    } else {
      root.appendChild(panel);
    }
    context.a11y = { announce, paintList, panel, get howTo() { return howBody.textContent; } };

    // 兩套立體畫布都有自己的相機操作說明。另以 aria-describedby 指向平面圖的
    // 同一份替代文字，鏡位、步驟和讀數隨時一致。切換時釋放共用畫布上的參照。
    let model = null, previousDescription = null, observer;
    function detach() {
      if (!model) return;
      if (previousDescription) model.setAttribute("aria-describedby", previousDescription);
      else model.removeAttribute("aria-describedby");
      model = null;
    }
    function syncModel() {
      if (!canvas || !root.classList.contains("is-3d")) return detach();
      const viewport = root.querySelector(".board-volume .viewport");
      const next = viewport ? viewport.querySelector("canvas") : root.querySelector(".lab3d-canvas");
      // 課堂模型先顯示外框，再非同步載入器材。只監看這一層，不追蹤每一幀的標記。
      if (viewport && !next) observer?.observe(viewport, { childList: true });
      if (model === next) return;
      detach();
      if (!next) return;
      model = next;
      previousDescription = model.getAttribute("aria-describedby");
      if (!canvas.id) canvas.id = a11yPanelId + "-diagram";
      model.setAttribute("aria-describedby", [previousDescription, canvas.id].filter(Boolean).join(" "));
    }

    // 由實際顯示的步驟決定能否報讀概念，不以網址、裝置寬度或存檔推斷。
    // 受保護的「先猜」也可能是學生從「看懂」返回的，清掉舊播報和延遲中的讀數。
    let step;
    function sync() {
      if (context.signal?.aborted) return;
      const before = investigating;
      describe();
      if (step !== root.dataset.step || (!before && investigating)) {
        clearTimeout(announceTimer);
        live.textContent = "";
        step = root.dataset.step;
      }
      paintList();
      syncModel();
    }
    if (window.MutationObserver) {
      observer = new MutationObserver(sync);
      observer.observe(root, { attributes: true, attributeFilter: ["class", "data-step"] });
      // 各附加元件在同一輪 build 內依序建立，步驟卡與預測面板可能比本元件晚。
      queueMicrotask(() => {
        if (context.signal?.aborted) return;
        const card = root.querySelector(".path-card"), result = root.querySelector(".sim-predict-result");
        if (card) observer.observe(card, { childList: true });
        if (result) observer.observe(result, { attributes: true, attributeFilter: ["hidden"] });
        sync();
      });
    }
    sync();
    context.dispose?.(() => {
      observer?.disconnect();
      clearTimeout(announceTimer);
      detach();
    });
  });
})();
