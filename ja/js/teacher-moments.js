/*
 * 教師演示專用。時間節點由模型給出，教材情境有明確的參數組合。
 * 其餘實驗依各自實測的主要關係挑比較值，顯示套用後的讀數。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL) return;
  const el = PL.el;
  const stop = c => c.loops.forEach(l => l.stop());

  // 這幾堂課在起點只有靜止讀數。分步講解與自學探索在同一時刻取樣。
  const elapsed = { inertia: 0.3, recoil: 0.2, "ballistic-pendulum": 0.5, "work-energy": 0.5, "heat-engine-principle": 1, lenz: 1 };
  function sample(c, saved, example = false) {
    if (c.api?.sampleBatch) {
      const batch = c.api.sampleBatch(saved, example);
      stop(c);
      return batch;
    }
    const dt = elapsed[c.id], loop = c.loops[0];
    if (!dt || !loop) return;
    c.resetButtons.forEach(b => b.click());
    loop.reset();
    c.root.querySelector("[data-trigger]")?.click();
    loop.stop();
    for (let i = 0; i < dt * 30; i++) loop.stepOnce(1 / 30);
    stop(c);
  }

  const sampleTime = (c, spec) => spec.kind === "time" ? c.loops[0]?.t : elapsed[c.id];

  // Some observations store the magnitude of a velocity. Keep their original
  // identifiers for saved results while spelling out the quantity on stage.
  const displayNames = {
    "semiconductor-led": ["バンドギャップに対応する波長 λ₀"],
    "wheatstone": [,, "抵抗比から求めた Rₓ"],
    "geiger-statistics": [,,, "標本からの推定値 √N̄"],
    "force-table": ["最初の2力の合力", "最初の2力の合力の向き"],
    "skateboard-push": ["B さんの速さ", "A さん（60 kg）の速さ"],
    recoil: ["砲の後退の速さ |V|"]
  };
  const teachingName = (c,r) => displayNames[c.id]?.[c.readouts.indexOf(r)] || r.displayLabel || r.label;

  function plan(c, legacy = false) {
    if (c.api && c.api.moments?.length) return { kind: "time", title: "注目する瞬間", items: c.api.moments };
    const presets = PL.teacherPresets && PL.teacherPresets[c.id];
    if (!legacy && presets?.length) return { kind: "scene", title: "条件の比較", items: presets };

    const rel = c.insight?.primary;
    const slider = rel?.slider || c.sliders.find(s => !s.named) || c.sliders[0];
    const concept = PL.lesson(c.id)?.points?.[0] || "";
    const numeric = c.states.filter(s => s.kind === "number");
    const state = slider && numeric[c.sliders.indexOf(slider)];
    if (!state) {
      const choice = c.states.find(s => s.options?.length > 1);
      if (!choice) return null;
      return { kind: "compare", title: choice.mode || "条件の比較", items: choice.options.map((v, i) => ({
        label: choice.labels?.[i] || v, note: concept, state: choice, value: v
      })) };
    }
    const a = Number.isFinite(rel?.from) ? rel.from : slider.min;
    // 彈道擺的碰後擺高須落在擺長內；上緣 100 g 時已超出小幅擺升的模型範圍。
    const b = c.id === "ballistic-pendulum" && !legacy ? 0.020 : Number.isFinite(rel?.to) ? rel.to : slider.max;
    const at = n => Number((slider.from0 + Math.round((n - slider.from0) / slider.step) * slider.step).toPrecision(12));
    const mid = slider.initial > a && slider.initial < b ? slider.initial : (a + b) / 2;
    const values = [...new Set([a, mid, b].map(at))];
    const named = ["始点", "中間値", "終了点"];
    const items = values.map((v, i) => ({
      state, value: v,
      label: slider.named ? named[i === values.length - 1 ? 2 : i] : PL.fmt(v, slider.digits) + PL.unitText(slider.unit),
      note: concept
    }));
    if (c.id === "energy-track") for (const item of items)
      if (/^\d/.test(item.label)) item.label = "出発位置 x₀ = " + item.label;
    if (c.id === "rutherford" || c.id === "bohr-hydrogen") for (const item of items)
      item.label = (c.id === "rutherford" ? "Z = " : "n_f = ") + item.label;
    const title=c.id==="vernier-micrometer" ? "ジョウの間隔" : slider.label;
    return { kind: "compare", title, items, readout: rel?.readout };
  }

  // 只有這些模式能直接控制教案指定的量。切換時沿用模型的 change 回呼，
  // 讓量程、量具刻度與隱藏的滑桿同步，再套用比較值。
  const comparisonModes = {
    "gas-laws": ["iso"],
    "mass-energy": ["one"],
    "vernier-micrometer": ["vernier", "50", "learn"],
    "parallel-plate-capacitor": ["on"]
  };
  function apply(c, item) {
    const ui = c.root._labTransport;
    stop(c);
    if (item.apply) {
      item.apply();
      // 有獨立發射鈕的實驗，從中途接著播放才需要傳輸列的播放鍵。
      if (ui && c.hasTrigger && c.loops.length) { ui.playBtn.hidden = false; ui.playHint.hidden = true; }
    } else {
      if (item.values) {
        if (item.values.length !== c.states.length) throw new Error("Invalid teaching preset: " + c.id);
        PL._hooks.restoreStates(c.states, new Map(c.states.map((s, i) => [s, item.values[i]])));
      } else {
        for (const value of comparisonModes[c.id] || []) {
          const mode = c.states.find(s => s.options?.includes(value));
          if (mode && mode.get() !== value) mode.set(value);
        }
        const s = item.state;
        s.set(s.kind === "number" ? Math.min(s.max, Math.max(s.min, item.value)) : item.value);
      }
      // 熔斷的保險絲、射出的塞子等狀態不在控制項裡，每次比較都要回到同一起點。
      if (c.api?.resetScene) {
        c.loops.forEach(l => l.reset());
        c.api.resetScene();
      }
      stop(c);
      if (c.api?.rerender) c.api.rerender();
      else c.loops.forEach(l => l.render());
    }
    // Some comparisons refer to a settled instrument (e.g. extension
    // after release). Use the same state for the projector, the preview
    // and the learner's observations. Free exploration still starts at rest.
    c.api?.teacherFrame?.();
    stop(c);   // stop 同步更新播放狀態和傳輸列時間
  }

  // Keep one unobstructed instrument in a teacher's first view. The complete
  // lesson and labels stay in the document, in reading and keyboard order.
  function compactStage(c, spec, visual, box, keys, opts) {
    const size = matchMedia("(max-width:600px), (orientation:landscape) and (max-width:1024px) and (max-height:500px)");
    const wrap = visual.querySelector(".sim-canvas-wrap");
    if (!wrap) return;
    let strip, back, current, action, jumps, frame, focusFrame, returnRow, heading, resize, fitFrame;
    // Applying the first manual adjustment clears the selected node. Its
    // shorter caption must not move a drag target out from under the finger.
    let reserved;
    function releaseHeight() {
      reserved = null;
      strip.style.removeProperty("min-height");
    }
    // The stage picker keeps its full accessible name. If it cannot show it
    // on one line, also print it beside the return key in the open lesson.
    // On a very short phone, put the condition below the instrument rather
    // than covering its lower controls. No clipping or smaller type.
    function fitStrip() {
      if (!strip?.offsetHeight) return;
      const title = document.getElementById("stage-picker-title");
      heading.hidden = !title || title.scrollWidth <= title.clientWidth + 1;
      if (!heading.hidden && heading.textContent !== title.textContent) heading.textContent = title.textContent;
      if (reserved && (reserved.width !== innerWidth || reserved.height !== innerHeight)) releaseHeight();
      if (reserved?.below) return;
      const open = action.parentNode;
      if (current.parentNode !== open) {
        strip.classList.remove("label-below");
        open.prepend(current);
      }
      if (!wrap.offsetHeight) return;
      const top = document.getElementById("stage-bar")?.getBoundingClientRect().bottom || 0;
      const cramped = (innerWidth <= 900 || innerHeight <= 380) &&
        (strip.offsetHeight + wrap.offsetHeight > innerHeight - top - 8 || innerHeight <= 360);
      if (reserved ? strip.getBoundingClientRect().height > reserved.pixels + .5 : cramped) {
        strip.classList.add("label-below");
        wrap.after(current);
      }
    }
    const tabs = () => box.querySelectorAll(".guide-tab");
    const guided = () => box.classList.contains("is-guided");
    // A guide answer can move the focused control a whole screen. Allow the
    // stage to reflow before checking its live scrollport and the fixed bar.
    function alignFocus() {
      cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(() => {
        const target = document.activeElement;
        if (!strip?.isConnected || !target?.getClientRects().length) return;
        if (strip.contains(target)) {
          // WebKit can restore its old vertical anchor after the canvas has
          // changed height on rotation, tucking the key behind the toolbar.
          const top = document.getElementById("stage-bar")?.getBoundingClientRect().bottom || 0;
          const r = target.getBoundingClientRect();
          if (r.top < top || r.bottom > innerHeight) {
            strip.scrollIntoView({ block: "start", inline: "nearest", behavior: "instant" });
          }
          return;
        }
        if (!box.contains(target)) return;
        const stage = c.root.getBoundingClientRect();
        if (target.closest(".guide-actions")) {
          box.scrollIntoView({block:"start", inline:"nearest", behavior:"instant"});
        }
        const r = target.getBoundingClientRect();
        const top = Math.max(stage.top, document.getElementById("stage-bar")?.getBoundingClientRect().bottom || 0);
        if (r.top < top + 3 || r.bottom > Math.min(innerHeight, stage.bottom) - 3) {
          target.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
        }
      });
    }
    function place(top, target) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!strip?.isConnected || !target?.getClientRects().length) return;
        target.focus({ preventScroll: true });
        top.scrollIntoView({ block: "start", inline: "nearest", behavior: "instant" });
        alignFocus();
      });
    }
    function update() {
      if (!strip) return;
      strip.hidden = box.hidden;
      const steps = guided() && tabs();
      const index = steps ? Array.from(steps).findIndex(b => b.hasAttribute("aria-current")) - 1 :
        keys.findIndex(b => b.getAttribute("aria-pressed") === "true");
      const selected = spec.items[index];
      if (steps || selected || box.hidden) releaseHeight();
      else if (strip.offsetHeight && jumps.some(b => b.getAttribute("aria-pressed") === "true")) {
        const pixels = strip.getBoundingClientRect().height;
        reserved = { width: innerWidth, height: innerHeight, pixels, below: strip.classList.contains("label-below") };
        strip.style.minHeight = pixels + "px";
      }
      jumps.forEach((button, i) => {
        const label = steps ? steps[i + 1].title : button.textContent + " · " + spec.items[i].label;
        button.title = label;
        button.setAttribute("aria-label", label);
        button.setAttribute("aria-pressed", String(index === i));
        button.tabIndex = i === (selected ? index : 0) ? 0 : -1;
        const seen = keys[i].hasAttribute("data-visited");
        button.toggleAttribute("data-visited", seen);
        if (seen) button.setAttribute("aria-description", keys[i].getAttribute("aria-description"));
        else button.removeAttribute("aria-description");
      });
      // A scene name can reveal the answer before the class has discussed it.
      const label = steps ? steps[index + 1].textContent : selected?.label;
      const caption = steps ? "解説の手順" + " · " + label :
        !selected ? spec.title : spec.kind === "compare" ? spec.title + " · " + label : label;
      if (current.textContent !== caption) {
        current.textContent = caption;
        PL.subscripts?.(current);
      }
      const first = box.querySelector(".moment-flip")?.textContent === "解説を見る";
      const link = steps ? "順に解説" : !selected ? "授業の要点" : first ? "発問" : "解説を見る";
      if (action.textContent !== link) action.textContent = link;
      fitStrip();
      if (box.contains(document.activeElement)) alignFocus();
    }
    // The advance key belongs above the answer here. Otherwise revealing
    // a long explanation can push the very next action out of sight.
    function orderLesson(short) {
      const row = box.querySelector(".moments-row"), card = box.querySelector(".guide-card");
      if (short) box.append(row); else box.prepend(row);
      if (!card) return;
      const actions = card.querySelector(".guide-actions"), pin = card.querySelector(".guide-pin");
      if (short) { card.prepend(actions); actions.append(pin); }
      else { card.append(actions); actions.prepend(pin); }
    }
    function layout() {
      const bar = visual.querySelector(":scope > .view3d-bar"), focused = document.activeElement;
      if (!size.matches) {
        if (!strip) return;
        const move = strip.contains(focused) || back === focused;
        resize?.disconnect(); releaseHeight();
        strip.remove(); strip = null; current.remove(); returnRow.remove();
        orderLesson(false);
        visual.prepend(box);
        if (bar) wrap.before(bar);
        if (move) (box.querySelector('.guide-tab[aria-current="step"],.moment-jump[aria-pressed="true"]') || keys[0]).focus({preventScroll:true});
        else if (box.contains(focused) || bar?.contains(focused)) focused.focus({preventScroll:true});
        return;
      }
      if (strip) return;
      strip = el("div", "moment-focus");
      strip.id = "moment-focus";
      visual.prepend(strip);
      if (bar) wrap.after(bar);
      (bar || wrap).after(box);
      const slots = el("div", "moment-slots", strip);
      slots.setAttribute("role", "toolbar");
      slots.setAttribute("aria-label", "解説ポイント");
      slots.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight Home End");
      jumps = keys.map((source, i) => {
        const b = el("button", "moment-stop", slots);
        b.type = "button"; b.textContent = String(i + 1);
        b.addEventListener("click", () => (guided() ? tabs()[i + 1] : source).click(), opts);
        return b;
      });
      slots.addEventListener("keydown", e => {
        if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
        const i = jumps.indexOf(e.target), n = jumps.length;
        const to = { Home: 0, End: n - 1, ArrowLeft: (i + n - 1) % n, ArrowRight: (i + 1) % n };
        if (i < 0 || !Object.hasOwn(to, e.key)) return;
        e.stopPropagation(); e.preventDefault();
        const b = jumps[to[e.key]];
        b.focus({ preventScroll: true }); b.click();
      }, opts);
      const explain = el("button", "moment-open", strip);
      explain.type = "button";
      explain.setAttribute("aria-controls", box.id);
      explain.addEventListener("click", () => place(box,back), opts);
      current = el("strong", "moment-condition", explain);
      current.id = "moment-condition";
      action = el("span", "moment-link", explain);
      action.id = "moment-link";
      explain.setAttribute("aria-labelledby", current.id + " " + action.id);
      orderLesson(true);
      returnRow = el("div", "moment-return");
      back = el("button", "moment-back", returnRow);
      back.type = "button"; back.textContent = "実験に戻る";
      back.setAttribute("aria-controls", strip.id);
      heading = el("strong", "moment-name", returnRow);
      box.prepend(returnRow);
      back.addEventListener("click", () => place(strip, jumps.find(b => b.tabIndex === 0)), opts);
      if (typeof ResizeObserver !== "undefined") {
        // Moving a label can itself affect the stage's observed height.
        // Wait until the current canvas resize notification has finished.
        resize = new ResizeObserver(() => {
          cancelAnimationFrame(fitFrame);
          fitFrame = requestAnimationFrame(() => {
            fitStrip();
            if (strip?.contains(document.activeElement)) alignFocus();
          });
        });
        resize.observe(wrap);
        const bar = document.getElementById("stage-bar");
        if (bar) resize.observe(bar);
      }
      update();
      if (keys.includes(focused)) place(strip, jumps[keys.indexOf(focused)]);
      else if (box.contains(focused) || bar?.contains(focused)) place(box, focused);
    }
    // 3D and 2D controls can mount in either order on the first visit.
    queueMicrotask(() => { if (visual.isConnected) layout(); });
    // Touch WebKit focuses the advance key only after the guide has repainted.
    box.addEventListener("focusin", () => { if (strip) alignFocus(); }, opts);
    const search = document.getElementById("stage-menu-input");
    search?.addEventListener("focus", () => {
      if (!strip || search.value) return;
      const item = document.querySelector(".stage-menu-list .stage-menu-item.current");
      if (item) {
        item.setAttribute("aria-current", "page");
        item.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
      }
    }, opts);
    search?.addEventListener("input", () => {
      // Enter opens the first match. Keep it visible after centring the
      // previous experiment deep in the unfiltered list.
      const list = strip && document.getElementById("stage-menu-list");
      if (list) list.scrollTop = 0;
    }, opts);
    size.addEventListener("change", layout, opts);
    c.dispose(() => {
      resize?.disconnect();
      cancelAnimationFrame(frame); cancelAnimationFrame(focusFrame); cancelAnimationFrame(fitFrame);
      size.removeEventListener("change", layout);
    });
    return {
      update,
      reveal(button) {
        if (!strip) return;
        if (box.hidden) place(wrap,button);
        else alignFocus();
      }
    };
  }

  function mount(c) {
    if (!document.body.classList.contains("stage-only")) return;
    const toggle = document.getElementById("stage-moments");
    const visual = c.root.querySelector(".sim-visual-panel");
    if (!toggle || !visual) return;
    // 舊簡報可能帶有老師自訂的參數。這些連結保留原本只調一項變因的行為。
    const legacy = PL.teacherPresetsFromComparison?.includes(c.id) && /[?&]s=/.test(location.hash) && /[?&]teach=[123](&|$)/.test(location.hash);
    const spec = plan(c, legacy);
    if (!spec || !spec.items.length) return;
    if (displayNames[c.id]) {
      const meters = c.root.querySelectorAll(".sim-readouts > .readout .readout-label");
      displayNames[c.id].forEach((name,i) => { if (meters[i]) meters[i].textContent = name; });
    }
    const box = el("section", "moments");
    box.id = "teacher-moments";
    box.setAttribute("aria-label", "解説ポイント");
    const row = el("div", "moments-row", box);
    const title = el("strong", "moments-title", row);
    if (spec.kind === "compare") title.classList.add("is-condition");
    title.textContent = spec.title;
    if (PL.subscripts) PL.subscripts(title);
    const group = el("div", "moments-steps", row);
    const note = el("div", "moments-note", box);
    note.setAttribute("role", "status"); note.setAttribute("aria-atomic", "true"); note.hidden = true;
    visual.prepend(box);
    const opts = c.signal ? { signal: c.signal } : false;
    let active = -1, changing = false, guide, ask = false;
    const keys = spec.items.map((item, i) => {
      const b = el("button", "moment-jump", group); b.type = "button";
      const n = el("span", "moment-index", b); n.setAttribute("aria-hidden", "true");
      n.textContent = String(i + 1).padStart(2, "0");
      el("span", null, b).textContent = item.label;
      b.setAttribute("aria-pressed", "false");
      b.title = item.note || item.label;
      b.addEventListener("click", () => select(i), opts);
      return b;
    });
    const compact = compactStage(c, spec, visual, box, keys, opts);
    const refit = () => { window.dispatchEvent(new Event("resize")); compact?.update(); };
    // In a wide classroom layout keep the preceding diagram in view. Copy
    // pixels before the jump, never apply a different state to take a shot.
    // The button is just another route to the original numbered key.
    let previous, still, stillTitle, difference, before, prior = -1, pending = 0;
    function captureReadings() {
      return c.readouts.map(r => {
        if (!Number.isFinite(r.number) || !r.value || r.allowMissing && r.value === "—") return "";
        return String(r.value) + PL.unitText(r.unit);
      });
    }
    function compareReadings() {
      if (prior < 0) return;
      difference.hidden = true;
      const now = captureReadings();
      const changed = i => before[i] && now[i] && before[i] !== now[i];
      const main = c.readouts.indexOf(spec.readout);
      const i = changed(main) ? main : c.readouts.findIndex((r,j) => changed(j) && r.label !== "時刻 t");
      difference.replaceChildren();
      if (i < 0) return;
      el("span", null, difference).textContent = teachingName(c,c.readouts[i]);
      el("strong", null, difference).textContent = before[i] + " → " + now[i];
    }
    function forget() {
      prior = -1;
      if (previous) previous.hidden = true;
    }
    function keepPicture(next) {
      if (legacy || guide?.phase() || ask || active < 0) { forget(); return; }
      if (next === active) return;
      const side = c.root.querySelector(":scope > .stage-side");
      const cv = c.canvases.find(n => n.isStage)?.canvas;
      if (!side || !cv?.width || !cv.height || matchMedia("(max-width: 819px)").matches) { forget(); return; }
      if (!previous) {
        previous = el("button", "moment-last", side);
        previous.type = "button";
        previous.hidden = true;
        const head = el("span", "last-head", previous);
        el("span", null, head).textContent = "前の場面";
        stillTitle = el("strong", null, head);
        still = el("canvas", null, previous);
        still.setAttribute("aria-hidden", "true");
        difference = el("span", "last-change", previous);
        el("span", "last-return", previous).textContent = "この場面に戻る";
        previous.addEventListener("click", () => { if (prior >= 0) select(prior, true); }, opts);
      }
      const scale = Math.min(1, 860 / cv.width, 530 / cv.height);
      still.width = Math.max(1, Math.round(scale * cv.width));
      still.height = Math.max(1, Math.round(scale * cv.height));
      const ink = still.getContext("2d");
      ink.imageSmoothingQuality = "high";
      ink.drawImage(cv, 0, 0, still.width, still.height);
      prior = active;
      before = captureReadings();
      stillTitle.textContent = String(prior + 1).padStart(2, "0") + "  " + spec.items[prior].label;
      PL.subscripts?.(stillTitle);
    }
    function fitPrevious() {
      if (!previous || pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        previous.hidden = true;
        const side = previous.parentElement;
        if (prior < 0 || !side?.isConnected || legacy || guide?.phase() || ask || box.hidden ||
            c.root.matches(".stage-chart-big,.is-touring") || side.classList.contains("is-overflowing") ||
            getComputedStyle(c.root).gridTemplateColumns.split(" ").length < 2) return;
        const bounds = side.getBoundingClientRect();
        const last = Math.max(bounds.top, ...Array.from(side.children, n => n.getBoundingClientRect().bottom));
        const desired = Math.round((bounds.width-24)*still.height/still.width);
        const room = Math.min(340, Math.floor(bounds.bottom - last - 14), desired + (difference.textContent ? 132 : 92));
        if (room < 164) return;
        previous.style.top = Math.ceil(last - bounds.top + 10) + "px";
        previous.style.height = room + "px";
        previous.hidden = false;
        difference.hidden = !difference.textContent || room < 212;
        if (difference.scrollHeight > 52 || difference.scrollWidth > difference.clientWidth ||
            previous.scrollHeight > room || still.clientHeight < 85) difference.hidden = true;
        if (previous.scrollHeight > room || still.clientHeight < 78) previous.hidden = true;
      });
    }

    function expand(open) {
      box.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      refit();
    }
    function link(i) {
      const url = new URL(location.href);
      // 分享引擎用原樣的 ~ 分隔欄位，不能讓 URLSearchParams 把它改成 %7E。
      const parts = (url.hash.split("?")[1] || "").split("&").filter(p => p && !/^(teach|guide|s|x)=/.test(p));
      if (i >= 0) {
        // 情境自帶整組參數，其他節點須一併記下老師另調的角度、質量等。
        if (spec.kind !== "scene" && PL.share) {
          const values = PL.share.encode(c).match(/[?&](s=[^&]+)/);
          if (values) parts.push(values[1]);
        }
        if (guide?.phase()) parts.push("guide=" + guide.phase());
        parts.push("teach=" + (i + 1));
      }
      url.hash = c.id + (parts.length ? "?" + parts.join("&") : "");
      try { history.replaceState(history.state, "", url); } catch (e) {}
    }
    function clear() {
      if (changing || active < 0) return;
      keys[active].setAttribute("aria-pressed", "false");
      forget();
      active = -1; note.hidden = true; note.replaceChildren();
      if (guide?.phase()) guide.changed();
      else link(-1);
      refit();
    }
    function select(i, focus) {
      const item = spec.items[i];
      if (!item || !c.root.isConnected) return;
      if (PL.tour?.open) PL.tour.close();
      if (c.root.classList.contains("stage-chart-big")) document.getElementById("stage-chart").click();
      if (box.hidden) expand(true);
      keepPicture(i);
      changing = true;
      try {
        guide?.restore();
        apply(c, item);
        const repeat = !guide?.phase() && !legacy;
        const batch = repeat && sample(c, null, true);
        active = i;
        compareReadings();
        keys[i].dataset.visited = "";
        keys[i].setAttribute("aria-description","今回の実演で表示済み");
        keys.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
        note.replaceChildren();
        const r = spec.readout;
        if (batch) el("strong","moment-reading",note).textContent = "授業用の標本" + " × " + batch.length;
        if (repeat && elapsed[c.id]) el("strong","moment-reading",note).textContent = "t = " + elapsed[c.id] + " s";
        if (r && r.value != null && r.value !== "—") el("strong", "moment-reading", note).textContent = teachingName(c,r) + " " + r.value + PL.unitText(r.unit);
        if (item.note) {
          const question = !legacy && PL.teacherQuestions?.[c.id]?.[i+1];
          const copy = el("span", "moment-copy", note);
          copy.textContent = item.note;
          if (question && question !== item.note) {
            const flip = el("button","moment-flip",note);
            flip.type = "button";
            const paint = () => {
              copy.textContent = ask ? question : item.note;
              flip.textContent = ask ? "解説を見る" : "問いへ";
              if (PL.subscripts) PL.subscripts(copy);
            };
            paint();
            flip.addEventListener("click", () => { ask = !ask; paint(); refit(); });
          }
        }
        note.hidden = !note.textContent;
        if (PL.subscripts) PL.subscripts(note);
        guide?.selected();
        if (focus) keys[i].focus({ preventScroll: true });
        if (group.scrollWidth > group.clientWidth) {
          const row = group.getBoundingClientRect(), chosen = keys[i].getBoundingClientRect();
          if (chosen.right > row.right - 4) group.scrollLeft += chosen.right - row.right + 4;
          else if (chosen.left < row.left + 4) group.scrollLeft += chosen.left - row.left - 4;
        }
        link(i);
      } finally { changing = false; refit(); }
    }
    group.addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const i = keys.indexOf(e.target);
      if (i < 0) return;
      const dest = { Home: 0, End: keys.length - 1, ArrowLeft: (i + keys.length - 1) % keys.length, ArrowRight: (i + 1) % keys.length };
      if (Object.hasOwn(dest, e.key)) {
        e.preventDefault(); e.stopPropagation(); select(dest[e.key], true);
      }
    }, opts);
    toggle.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    toggle.addEventListener("click", () => {
      const returning = PL.tour?.open || c.root.classList.contains("stage-chart-big");
      if (PL.tour?.open) PL.tour.close();
      if (c.root.classList.contains("stage-chart-big")) document.getElementById("stage-chart").click();
      expand(returning || box.hidden);
      if (!box.hidden) {
        if (!guide?.focus()) keys[Math.max(0, active)].focus({ preventScroll: true });
      } else toggle.focus({ preventScroll: true });
      compact?.reveal(toggle);
    }, opts);
    c.root.addEventListener("input", clear, opts);
    c.root.addEventListener("change", clear, opts);
    c.root.addEventListener("click", e => {
      if (!changing && !e.target.closest(".sim-speed") && e.target.closest(".sim-transport button, .sim-controls button, .sim-presets button")) clear();
    }, opts);
    c.root.addEventListener("pointerdown", e => {
      // 旋轉立體器材只改視角，沒有改實驗條件，講解應該留著。
      if (!e.target.closest(".board-volume,.lab3d,.moment-last") && e.target.closest(".sim-handle,canvas")) clear();
    }, opts);
    const api = { select, clear, fitPrevious, get index() { return active; }, items: spec.items, kind: spec.kind };
    c.root._teacherMoments = api;
    // 較早的自訂比較網址仍用原來的節點，不能套用後來的教案。
    if (!legacy) guide = PL.teacherGuide?.mount(c, spec, {
      box, row, select, current: () => active, note, relink: () => link(active), refit
    });
    PL.teacherLesson?.attach(c, api, row);
    c.dispose(() => {
      cancelAnimationFrame(pending);
      previous?.remove();
      delete c.root._teacherMoments;
      toggle.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    });
    const requestedHash = location.hash;
    const params = new URLSearchParams(requestedHash.split("?")[1] || "");
    const requested = params.get("teach"), phase = params.get("guide");
    if (/^[1-9]\d?$/.test(requested)) {
      // sim-share 會在建置結束後才還原滑桿，依回復後的值求最高點等時刻。
      const jump = () => {
        // A second navigation can change the address before hashchange
        // unmounts this instrument. Never relink a stale, deferred selection.
        if (!c.root.isConnected || location.hash !== requestedHash) return;
        if (Number(requested) > keys.length) link(-1);
        else if (guide && ["start", "step", "end"].includes(phase)) guide.open(phase, Number(requested) - 1);
        else select(Number(requested) - 1);
      };
      if (/[?&](s|v)=/.test(requestedHash)) setTimeout(jump, 0);
      else jump();
    }
  }
  // Only run this against a disposable lesson frame. Applying a node to
  // the teacher's live context would overwrite an in-progress demonstration.
  // A second rounded copy of the result obscures the controlled variable.
  // Keep genuinely new observations (e.g. harmonics, flow regime, lift-off).
  const showControl = new Set([
    "terminal-velocity", "motion-sensor", "rolling-motion", "lever-machine", "pulley-system",
    "contact-pressure", "multistage-rocket", "crumple-zone", "energy-forms",
    "simple-machine-efficiency", "hydroelectric-power", "wind-turbine", "rotation-dynamics",
    "cavendish-balance", "resonance-phase-lag", "heat-transfer", "continuity-hydraulic",
    "atmospheric-pressure", "surface-tension", "calorimetry-mixing", "u-tube-manometer",
    "metal-specific-heat", "heat-conduction", "string-wave-speed", "echo-ultrasound",
    "malus-law", "shadow-pinhole", "photometry-inverse-square", "prism-spectrometer",
    "semiconductor-led", "electrostatic-induction", "electric-heating", "rlc-resonance",
    "hall-effect", "current-balance", "eddy-current", "em-polarization", "compass-field",
    "tangent-galvanometer", "mutual-induction", "biot-savart-axis", "solar-cell", "oscilloscope"
  ]);
  function previews(c) {
    const spec = plan(c);
    const source = c.canvases.find(cv => cv.isStage)?.canvas || c.root.querySelector("canvas.sim-canvas");
    if (!spec || !source?.width || !source.height || !c.root.dataset.preview) return [];
    const proxy = document.createElement("canvas");
    const scale = Math.min(1, 1440 / source.width, 1000 / source.height);
    proxy.width = Math.round(source.width * scale);
    const apparatusHeight = Math.round(source.height * scale);
    const extra = c.api?.previewStrip ? Math.round(proxy.width * .22) : 0;
    proxy.height = apparatusHeight + extra;
    const ctx = proxy.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    const control = spec.kind === "compare" && showControl.has(c.id) &&
      c.sliders.find(s => !s.off && !s.named && s.label !== spec.title);
    const comment = c.readouts.findIndex(r=>r.label === "モデルの読み取り");
    const rows = spec.items.map(item => {
      apply(c, item);
      const batch = sample(c, null, true);
      ctx.clearRect(0, 0, proxy.width, proxy.height);
      ctx.drawImage(source, 0, 0, proxy.width, apparatusHeight);
      if (extra) {
        ctx.save();
        ctx.translate(0,apparatusHeight);
        c.api.previewStrip(ctx,proxy.width,extra);
        ctx.restore();
      }
      const readings = c.readouts.map(r => {
        const v = String(r.value ?? "");
        // A wordier translation must not drop a column and shift every
        // subsequent metric in the lesson. Wrap text at presentation time.
        if (!v || v === "—" || v.includes("…")) return "";
        return teachingName(c,r) + " · " + v + (/^[-−+≈~<>≤≥]?\s?\.?\d/.test(v) ? PL.unitText(r.unit) : "");
      });
      // Some readouts (e.g. a scattering angle before impact) are not yet
      // defined. The exploration model can still supply a measured distance.
      if (c.api?.exploreReadings) {
        for (const [label,value] of c.api.exploreReadings()) readings.push(label + " · " + value);
      }
      const t = sampleTime(c,spec);
      if (batch) {
        // Repetitions, not a prompt to start counting. Keep the classroom
        // example separate from a learner's trial record.
        const own = c.readouts.findIndex(r=>r.label==="課題の進み具合");
        if (own>=0) readings[own] = "授業用の標本" + " × " + batch.length;
      } else if (Number.isFinite(t)) {
        const known = c.readouts.some(r=>r.unit==="s" && r.label==="時刻 t");
        if (!known) readings.push("t = " + PL.fmt(t,3) + " s");
      }
      const held = control && control.label + " · " + PL.fmt(control.read(),control.digits) + PL.unitText(control.unit);
      return { label: item.label, image: proxy.toDataURL("image/webp",.95), readings, held };
    });
    const changed = rows[0].readings.map((_,i) => i)
      .filter(i => new Set(rows.map(row => row.readings[i])).size > 1);
    const primary = c.readouts.indexOf(spec.readout);
    // Compare distributions by mean, spread and relative spread, not the
    // final trial. For a timed push use the impulse accumulated so far.
    const focus = c.id==="geiger-statistics" ? [1,2,4] :
      c.id==="photoelectric" ? [0,5,4] :
      c.id==="measurement-error" ? [1,2,3] :
      c.id==="impulse" ? [c.readouts.length,c.readouts.length+1] : [];
    const order = [...new Set([...focus,primary, ...changed, ...rows[0].readings.map((_,i) => i)])];
    const metrics = order.filter(i => i >= 0 && rows.every(row => row.readings[i]));
    // The pairs refer to the original measurement order. Substitute only
    // after sorting so the two numbered measurements keep their positions.
    return rows.map(row => ({label:row.label, image:row.image, metrics:metrics.map(i => i===comment && row.held || row.readings[i]),
      reading:order.map(i => row.readings[i]).find(Boolean) || ""}));
  }

  PL.teacherMoments = { plan, apply, sample, sampleTime, teachingName, previews };
  PL._hooks.onBuilt(mount);
})();
