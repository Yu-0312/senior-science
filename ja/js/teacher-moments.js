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
  function sample(c, saved) {
    if (c.api?.sampleBatch) {
      const batch = c.api.sampleBatch(saved);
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
    return { kind: "compare", title: slider.label, items, readout: rel?.readout };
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
    stop(c);   // stop 同步更新播放狀態和傳輸列時間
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
    const box = el("section", "moments");
    box.id = "teacher-moments";
    box.setAttribute("aria-label", "解説ポイント");
    const row = el("div", "moments-row", box);
    const title = el("strong", "moments-title", row);
    title.textContent = spec.title;
    if (PL.subscripts) PL.subscripts(title);
    const group = el("div", "moments-steps", row);
    const note = el("div", "moments-note", box);
    note.setAttribute("role", "status"); note.setAttribute("aria-atomic", "true"); note.hidden = true;
    visual.prepend(box);
    const opts = c.signal ? { signal: c.signal } : false;
    let active = -1, changing = false, guide;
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
    const refit = () => window.dispatchEvent(new Event("resize"));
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
      changing = true;
      try {
        guide?.restore();
        apply(c, item);
        active = i;
        keys.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
        note.replaceChildren();
        const r = spec.readout;
        if (r && r.value != null && r.value !== "—") el("strong", "moment-reading", note).textContent = r.label + " " + r.value + PL.unitText(r.unit);
        if (item.note) el("span", null, note).textContent = item.note;
        note.hidden = !note.textContent;
        if (PL.subscripts) PL.subscripts(note);
        guide?.selected();
        if (focus) keys[i].focus({ preventScroll: true });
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
      if (!box.hidden) { if (!guide?.focus()) keys[Math.max(0, active)].focus({ preventScroll: true }); }
      else toggle.focus({ preventScroll: true });
    }, opts);
    c.root.addEventListener("input", clear, opts);
    c.root.addEventListener("change", clear, opts);
    c.root.addEventListener("click", e => {
      if (!changing && !e.target.closest(".sim-speed") && e.target.closest(".sim-transport button, .sim-controls button, .sim-presets button")) clear();
    }, opts);
    c.root.addEventListener("pointerdown", e => {
      // 旋轉立體器材只改視角，沒有改實驗條件，講解應該留著。
      if (e.target.closest(".sim-handle,canvas:not(.lab3d-canvas)")) clear();
    }, opts);
    const api = { select, clear, get index() { return active; }, items: spec.items, kind: spec.kind };
    c.root._teacherMoments = api;
    // 較早的自訂比較網址仍用原來的節點，不能套用後來的教案。
    if (!legacy) guide = PL.teacherGuide?.mount(c, spec, {
      box, row, select, current: () => active, note, relink: () => link(active), refit
    });
    PL.teacherLesson?.attach(c, api, row);
    c.dispose(() => {
      delete c.root._teacherMoments;
      toggle.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    });
    const params = new URLSearchParams(location.hash.split("?")[1] || "");
    const requested = params.get("teach"), phase = params.get("guide");
    if (/^[1-9]\d?$/.test(requested)) {
      // sim-share 會在建置結束後才還原滑桿，依回復後的值求最高點等時刻。
      const jump = () => {
        if (!c.root.isConnected) return;
        if (Number(requested) > keys.length) link(-1);
        else if (guide && ["start", "step", "end"].includes(phase)) guide.open(phase, Number(requested) - 1);
        else select(Number(requested) - 1);
      };
      if (/[?&](s|v)=/.test(location.hash)) setTimeout(jump, 0);
      else jump();
    }
  }
  PL.teacherMoments = { plan, apply, sample, sampleTime };
  PL._hooks.onBuilt(mount);
})();
