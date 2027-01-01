/* Projection layout is needed only when a class actually opens the stage.
   The app supplies its DOM helpers and owns routing and keyboard focus. */
"use strict";
window.PhysicsLabStage = function ({ $, el }) {
  /*
   * 一頁式實驗台：整頁與右欄都不捲動。讀數橫排在畫布下方；右欄依序嘗試
   * 全部攤開 → 縮小圖表 → 兩個分頁 → 三個分頁（各再試緊湊排版），取第一個放得下的。
   */
  const STAGE_PANES = [
    { key: "params", label: "パラメータ", nodes: root => [
      ...Array.from(root.querySelectorAll(".sim-insight-block")).filter(n => n.querySelector(".sim-presets")),
      root.querySelector(".sim-control-deck")
    ] },
    { key: "charts", label: "グラフ", nodes: root => [root.querySelector(".sim-charts")] },
    { key: "ask", label: "発問", nodes: root => [root.querySelector(".sim-demo-tip"), root.querySelector(".sim-predict")] }
  ];
  let stageTab = "params";   // 換實驗時沿用上一次的分頁
  let stageFitRaf = 0, stageFitBusy = false, stageFitCount = 0, stageFitWindow = 0, stageFitLater = 0;

  function arrangeStage() {
    if (!document.body.classList.contains("stage-only")) return;
    const root = $("#sim-root");
    if (!root || !root.querySelector(".sim-stage")) return;
    let side = root.querySelector(":scope > .stage-side");
    if (!side) {
      side = el("aside", "stage-side", root); side.setAttribute("aria-label", "実験の操作");
      const tabs = el("div", "stage-tabs", side); tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "右側のタブ");
      STAGE_PANES.forEach((p, i) => {
        const pane = el("div", "stage-pane", side); pane.dataset.pane = p.key;
        pane.id = "stage-pane-" + p.key; pane.setAttribute("role", "tabpanel");
        const tab = el("button", "stage-tab", tabs); tab.type = "button"; tab.dataset.pane = p.key;
        tab.setAttribute("role", "tab"); tab.setAttribute("aria-controls", pane.id);
        tab.title = p.label + "（" + (i + 1) + "）";
        tab.addEventListener("click", () => selectStageTab(p.key, true));
      });
      const dock = el("div", "stage-dock", root); dock.setAttribute("aria-label", "測定値");
      // 內容長高（例如課堂提問揭曉答案）就重排
      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => {
          if (stageFitBusy) return;
          const s = root.querySelector(":scope > .stage-side");
          const v = root.querySelector(".sim-visual-panel");
          if ((s && s.scrollHeight > s.clientHeight + 1) || (v && v.scrollHeight > v.clientHeight + 1)) scheduleStageFit(true);
        });
        side.querySelectorAll(".stage-pane").forEach(p => ro.observe(p));
        ro.observe(dock);
        side._stageRo = ro;
      }
    }
    const transport = root.querySelector(".sim-transport");
    if (transport && transport.parentNode !== side) {
      side.insertBefore(transport, side.firstChild);
      // 播放鍵「播放／暫停」換字、提示換行都會改變傳輸列高度，也要觸發重排
      if (side._stageRo) side._stageRo.observe(transport);
    }
    // 換實驗時 #sim-root 被清空重建，放大圖表的旗標要跟著歸零
    if (root.classList.contains("stage-chart-big") && !root.querySelector(".stage-chart-overlay")) root.classList.remove("stage-chart-big");
    const big = root.classList.contains("stage-chart-big");
    STAGE_PANES.forEach(p => {
      if (big && p.key === "charts") return;
      const pane = side.querySelector('.stage-pane[data-pane="' + p.key + '"]');
      p.nodes(root).forEach(node => { if (node && node.parentNode !== pane) pane.appendChild(node); });
    });
    updateStageChartBtn();
    const dock = root.querySelector(":scope > .stage-dock");
    const readouts = root.querySelector(".sim-readout-panel");
    if (dock && readouts && readouts.parentNode !== dock) dock.appendChild(readouts);
    scheduleStageFit();
  }

  function scheduleStageFit(fromObserver) {
    if (fromObserver) {
      const now = Date.now();
      if (now - stageFitWindow > 1000) { stageFitWindow = now; stageFitCount = 0; }
      if (++stageFitCount > 10) {
        // 太頻繁就等一秒再補排一次，不要就此放著溢出
        if (!stageFitLater) stageFitLater = setTimeout(() => { stageFitLater = 0; scheduleStageFit(true); }, 1000);
        return;
      }
    }
    cancelAnimationFrame(stageFitRaf);
    stageFitRaf = requestAnimationFrame(fitStage);
  }

  function selectStageTab(key, user) {
    const side = document.querySelector("#sim-root > .stage-side");
    if (!side) return;
    const groups = side._stageGroups || [];
    if (!groups.length) return;
    const group = groups.find(g => g.includes(key)) || groups[0];
    const tabs = Array.from(side.querySelectorAll(".stage-tab")).filter(t => !t.hidden);
    const target = tabs.find(t => t.dataset.pane === group[0]);
    if (user) stageTab = key;
    side.parentElement._teacherMoments?.fitPrevious();
    tabs.forEach(t => {
      const on = t === target;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    side.querySelectorAll(".stage-pane").forEach(p => { p.hidden = !p._stageHasContent || !group.includes(p.dataset.pane); });
    // 隱藏時量不到寬度、不會重算；顯示出來後依當下的上限補算一次
    if (group.includes("charts")) side.querySelectorAll(".stage-pane[data-pane='charts'] .sim-chart > canvas.sim-canvas").forEach(refitCanvas);
  }

  /*
   * 圖表放大到主畫面（G）
   * 右欄的圖表只有三百多像素寬，投影到教室後排看不清楚刻度。按一下把整組圖表搬到畫布的位置、
   * 撐滿實驗台；右欄的滑桿照樣能拉，曲線即時更新。再按一次（或 Esc）搬回右欄。
   * 搬的是同一個 DOM 節點，圖表的繪圖程式不需要知道自己被搬過。
   */
  function updateStageChartBtn() {
    const btn = $("#stage-chart"), root = $("#sim-root");
    if (!btn || !root) return;
    const has = !!root.querySelector(".sim-charts .sim-chart");
    const on = root.classList.contains("stage-chart-big");
    btn.hidden = !has;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    const label = btn.querySelector("span"), short = btn.querySelector("small");
    const action = on ? "実験に戻る" : "グラフを拡大";
    if (label) label.textContent = action;
    if (short) short.textContent = on ? "閉じる" : "グラフ";
    if (!btn.dataset.chartTip) btn.dataset.chartTip = btn.title;
    btn.title = on ? "実験の画面に戻る（G）" : btn.dataset.chartTip;
    btn.setAttribute("aria-label", on && short ? short.textContent + " · " + action : action);
    btn.setAttribute("aria-keyshortcuts", "G");
    if (on) btn.setAttribute("aria-controls", "stage-chart-panel");
    else btn.removeAttribute("aria-controls");
  }

  // 等圖表重新量過寬高再決定捲動。開啟時報讀「放大的結果圖」，
  // 返回時保留原控制點；從固定工具列進來則把器材帶回視野。
  function focusChartView(stage, overlay, opening) {
    requestAnimationFrame(() => {
      if (!stage.isConnected || !document.body.classList.contains("stage-only") ||
          opening !== overlay.isConnected || !opening && stage.querySelector(".stage-chart-overlay")) return;
      const button = $("#stage-chart"), prior = overlay._returnTo;
      const target = opening ? overlay : prior?.isConnected && prior.getClientRects().length ? prior : button;
      if (!target) return;
      target.focus({ preventScroll: true });
      const view = target === button ? stage.querySelector(".sim-canvas-wrap") || stage : target;
      const rect = view.getBoundingClientRect(), bar = $(".stage-bar")?.getBoundingClientRect().bottom || 0;
      if (rect.top < bar || rect.bottom > window.innerHeight) {
        view.scrollIntoView({ block: view === prior ? "center" : "start", inline: "nearest", behavior: "instant" });
      }
    });
  }
  function toggleStageChart(force) {
    const root = $("#sim-root");
    if (!root) return;
    const stage = root.querySelector(":scope > .sim-stage");
    const charts = root.querySelector(".sim-charts");
    const was = root.classList.contains("stage-chart-big");
    const on = !!(force == null ? !was : force) && !!stage && !!charts && document.body.classList.contains("stage-only");
    let ov = stage && stage.querySelector(":scope > .stage-chart-overlay");
    if (on) {
      if (!ov) {
        ov = el("div", "stage-chart-overlay", stage);
        ov.id = "stage-chart-panel"; ov.tabIndex = -1;
        ov.setAttribute("role", "region"); ov.setAttribute("aria-label", "拡大した結果のグラフ");
        const active = document.activeElement;
        ov._returnTo = root.contains(active) ? active : $("#stage-chart");
        const back = el("button", "stage-chart-back", ov); back.type = "button"; back.textContent = "実験の画面に戻る（G）";
        back.addEventListener("click", () => toggleStageChart(false));
      }
      ov.appendChild(charts);
      root.classList.add("stage-chart-big");
      scheduleStageFit();     // 右欄少了圖表分頁，重新分組；fitStage 最後會量放大後的圖表
      if (!was) focusChartView(stage, ov, true);
    } else if (was || ov) {
      root.classList.remove("stage-chart-big");
      if (charts) {
        charts.querySelectorAll(".sim-chart").forEach(w => { w._stageMaxH = 0; w._stageMinH = 0; });
        const pane = root.querySelector('.stage-pane[data-pane="charts"]');
        if (pane && charts.parentNode !== pane) pane.appendChild(charts);
      }
      if (ov) ov.remove();
      scheduleStageFit();
      if (ov && document.body.classList.contains("stage-only")) focusChartView(stage, ov, false);
    }
    updateStageChartBtn();
  }
  function fitBigCharts() {
    const root = $("#sim-root");
    const charts = root && root.classList.contains("stage-chart-big") && root.querySelector(".stage-chart-overlay > .sim-charts");
    if (!charts) return;
    const wraps = Array.from(charts.querySelectorAll(":scope > .sim-chart"));
    if (!wraps.length) return;
    const cols = Math.max(1, getComputedStyle(charts).gridTemplateColumns.split(" ").length);
    const rows = Math.ceil(wraps.length / cols);
    const gap = parseFloat(getComputedStyle(charts).rowGap) || 10;
    const per = (charts.clientHeight - gap * (rows - 1)) / rows;
    wraps.forEach(w => {
      const c = w.querySelector(":scope > canvas.sim-canvas");
      if (!c) return;
      const chrome = w.getBoundingClientRect().height - c.getBoundingClientRect().height;
      const cap = Math.max(140, Math.floor(per - chrome - 2));
      if (Math.abs((w._stageMaxH || 0) - cap) > 1) { w._stageMaxH = cap; w._stageMinH = 140; refitCanvas(c); }
    });
  }

  function refitCanvas(canvas) {
    const cv = canvas && canvas._labCv;
    if (!cv || typeof cv.refit !== "function" || !canvas.parentNode.getBoundingClientRect().width) return;
    try {
      // 分頁裡的圖表可能剛解除隱藏。先同步可見性，才不會在畫布
      // 重設後仍跳過繪圖，暫停時也沒有下一幀能補畫。
      if (cv.ctx?._hidden) cv.sync?.();
      cv.refit();
    } catch (e) {
      console.warn("Stage canvas resize", canvas.closest?.("[data-sim-id]")?.dataset.simId, e);
    }
  }

  function fitStage() {
    if (!document.body.classList.contains("stage-only")) return;
    const root = $("#sim-root");
    const side = root && root.querySelector(":scope > .stage-side");
    if (!side) return;
    // 直式／窄螢幕上下排列、可捲動
    const style = getComputedStyle(root);
    const stacked = style.gridTemplateColumns.split(" ").length < 2;
    const flow = stacked || style.overflowY === "auto";
    // Rotating a phone can split a long list into a scrolling side pane.
    // Keep the control being edited in that pane. A parameter change alone
    // must not reset the teacher's scroll position.
    const viewport = innerWidth + "x" + innerHeight;
    const focused = flow && viewport !== side._stageViewport && root.querySelector(".moment-focus") &&
      side.contains(document.activeElement) && document.activeElement.closest(".stage-pane") && document.activeElement;
    side._stageViewport = viewport;
    stageFitBusy = true;
    try {
      const dock = root.querySelector(":scope > .stage-dock");
      if (dock) {
        const r = dock.querySelector(".sim-readout-panel");
        dock.hidden = !r || r.hidden || getComputedStyle(r).display === "none" || !r.querySelector(".readout");
      }
      const panes = Array.from(side.querySelectorAll(".stage-pane"));
      panes.forEach(p => {
        p._stageHasContent = Array.from(p.children).some(n => getComputedStyle(n).display !== "none");
      });
      const present = panes.filter(p => p._stageHasContent).map(p => p.dataset.pane);
      const chartWraps = Array.from(side.querySelectorAll(".stage-pane[data-pane='charts'] .sim-chart"));
      const chartCanvas = w => w.querySelector(":scope > canvas.sim-canvas");
      const setChartCap = (cap, min) => chartWraps.forEach(w => {
        const c = chartCanvas(w); if (!c) return;
        w._stageMaxH = cap; w._stageMinH = min;
        refitCanvas(c);
      });

      // A short landscape phone scrolls inside the fixed stage, while a
      // portrait phone scrolls the page. Only the former has a stable height.
      // Measure from the viewport and the actual node strip, never from the
      // growing lesson below the instrument or from a previous canvas height.
      const fitPhone = () => {
        const visual = root.querySelector(".sim-visual-panel");
        const main = visual?.querySelector(".sim-canvas-wrap > canvas.sim-canvas");
        if (!main) return;
        const wrap = main.parentNode;
        const strip = !stacked && visual.querySelector(".moment-focus");
        let cap = 0;
        if (strip?.offsetHeight) {
          const top = main.getBoundingClientRect().top - visual.getBoundingClientRect().top;
          const pad = parseFloat(getComputedStyle(wrap).paddingBottom);
          cap = Math.max(200, Math.floor(root.clientHeight - top - pad - 1));
        }
        if ((wrap._stageMaxH || 0) !== cap) {
          wrap._stageMaxH = cap; wrap._stageMinH = 0;
          refitCanvas(main);
        }
      };
      if (flow) {
        root.querySelectorAll(".stage-chart-overlay .sim-chart").forEach(w => {
          w._stageMaxH = w._stageMinH = 0;
          refitCanvas(chartCanvas(w));
        });
      }
      if (stacked) {
        fitPhone();
        root._teacherMoments?.fitPrevious();
        // 單欄版沿用同一組圖表，依正常文件高度排列，轉向時也保留目前檢視。
        side.classList.remove("is-compact", "is-dense", "is-wide", "is-tight", "is-overflowing", "has-tabs");
        root.classList.remove("stage-wide");
        side._stageGroups = [present];
        side.querySelector(".stage-tabs").hidden = true;
        panes.forEach(p => { p.hidden = !p._stageHasContent; });
        setChartCap(0, 0);
        return;
      }

      // 主畫布：扣掉讀數列與畫布卡其他內容後的高度
      const fitMain = () => {
        const stage = root.querySelector(":scope > .sim-stage");
        const visual = stage && stage.querySelector(".sim-visual-panel");
        const main = visual && visual.querySelector(".sim-canvas-wrap > canvas.sim-canvas");
        if (!main) return;
        const wrap = main.parentNode;
        let chrome = 0;
        Array.from(visual.children).forEach(n => {
          if (getComputedStyle(n).display === "none" || getComputedStyle(n).position === "absolute") return;
          if (n === wrap) {
            const cs = getComputedStyle(n);
            chrome += (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
            Array.from(n.children).forEach(k => {
              if (k === main) return;
              const ks = getComputedStyle(k);
              if (ks.display === "none" || ks.position === "absolute" || ks.position === "fixed") return;
              chrome += k.getBoundingClientRect().height;
            });
          } else {
            const ns = getComputedStyle(n);
            chrome += n.getBoundingClientRect().height + (parseFloat(ns.marginTop) || 0) + (parseFloat(ns.marginBottom) || 0);
          }
        });
        const vs = getComputedStyle(visual);
        chrome += (parseFloat(vs.borderTopWidth) || 0) + (parseFloat(vs.borderBottomWidth) || 0) + (parseFloat(vs.paddingTop) || 0) + (parseFloat(vs.paddingBottom) || 0);
        const cap = Math.floor(stage.clientHeight - chrome - 2);
        // 右欄改為寬版時高度可能不變，仍須依最後的欄寬重排畫布。
        const width = wrap.clientWidth;
        if (cap > 0 && (Math.abs((wrap._stageMaxH || 0) - cap) > 1 || wrap._stageWidth !== width)) {
          wrap._stageWidth = width; wrap._stageMaxH = cap; wrap._stageMinH = 160; refitCanvas(main);
        }
      };

      const tabsBar = side.querySelector(".stage-tabs");
      const has = k => present.includes(k);
      const plans = [];
      const all = [present];
      plans.push({ groups: all, shrink: false });
      if (has("charts")) plans.push({ groups: all, shrink: true, min: 130 });
      if (has("charts") && present.length > 1) {
        const rest = present.filter(k => k !== "charts");
        plans.push({ groups: [rest, ["charts"]], shrink: true, min: 110 });
      }
      if (present.length > 2 || (present.length === 2 && !has("charts"))) plans.push({ groups: present.map(k => [k]), shrink: true, min: 100 });

      const overflow = () => side.scrollHeight - side.clientHeight;
      const applyGroups = groups => {
        side._stageGroups = groups;
        const tabbed = groups.length > 1;
        side.classList.toggle("has-tabs", tabbed);
        tabsBar.hidden = !tabbed;
        side.querySelectorAll(".stage-tab").forEach(t => {
          const g = groups.find(x => x[0] === t.dataset.pane);
          t.hidden = !g;
          if (g) {
            const label = g.map(k => STAGE_PANES.find(p => p.key === k).label).join("・");
            const n = g.includes("charts") ? chartWraps.length : 0;
            t.textContent = label + (n > 1 ? " " + n : "");
          }
        });
      };
      const groupFits = (group, plan) => {
        side.querySelectorAll(".stage-pane").forEach(p => { p.hidden = !p._stageHasContent || !group.includes(p.dataset.pane); });
        if (group.includes("charts") && chartWraps.length) {
          setChartCap(0, 0);
          let over = overflow();
          if (over > 1 && plan.shrink) {
            const heights = chartWraps.map(w => { const c = chartCanvas(w); return c ? c.getBoundingClientRect().height : 0; });
            const cap = Math.floor(Math.max(...heights) - over / chartWraps.length) - 2;
            if (cap < plan.min) return false;
            setChartCap(cap, plan.min);
            over = overflow();
          }
          return over <= 1;
        }
        return overflow() <= 1;
      };
      const DENSITY = [[], ["is-compact"], ["is-compact", "is-dense"]];
      const setDensity = (d, wide, tight) => {
        side.classList.remove("is-compact", "is-dense", "is-wide", "is-tight", "is-overflowing");
        root.classList.toggle("stage-wide", !!wide);
        DENSITY[d].forEach(c => side.classList.add(c));
        if (wide) side.classList.add("is-wide");
        if (tight) side.classList.add("is-tight");
      };

      setDensity(0, false);
      let chosen = null;
      const tryPlan = (plan, d, wide, tight) => {
        setDensity(d, wide, tight);
        applyGroups(plan.groups);
        const caps = [];
        for (const g of plan.groups) {
          if (!groupFits(g, plan)) return false;
          caps.push(g.includes("charts") ? (chartWraps[0] && chartWraps[0]._stageMaxH) || 0 : null);
        }
        chosen = { plan, d, wide, tight, caps };
        return true;
      };
      outer:
      for (const plan of plans) {
        for (let d = 0; d < DENSITY.length; d++) {
          if (d === 2 && plan.groups.length === 1 && plans.length > 1) continue;
          if (tryPlan(plan, d, false)) break outer;
        }
      }
      if (!chosen) {
        const last = plans[plans.length - 1];
        // 分步講解時固定翻頁鍵的位置。加寬側欄可能讓讀數多佔一排，
        // 低矮螢幕會在兩種版面之間來回切換，改讓放不下的參數分頁自己捲動。
        const wide = !root.querySelector(".moments.is-guided:not([hidden])");
        if (!(wide && tryPlan(last, 2, wide)) && !tryPlan(last, 2, wide, true)) {
          chosen = { plan: last, d: 2, wide, caps: [], scroll: true };
          setDensity(2, wide, true); applyGroups(last.groups);
        }
      }
      side.classList.toggle("is-overflowing", !!chosen.scroll);
      const chartsGroupIndex = chosen.plan.groups.findIndex(g => g.includes("charts"));
      if (chartsGroupIndex >= 0) {
        const cap = chosen.caps[chartsGroupIndex];
        const g = chosen.plan.groups[chartsGroupIndex];
        panes.forEach(p => { p.hidden = !p._stageHasContent || !g.includes(p.dataset.pane); });
        setChartCap(cap || 0, chosen.plan.min || 0);
      }
      if (flow) fitPhone();
      else fitMain();
      selectStageTab(stageTab, false);
      if (!flow) fitBigCharts();
    } finally {
      requestAnimationFrame(() => {
        stageFitBusy = false;
        if (focused && focused === document.activeElement && focused.getClientRects().length) {
          const pane = focused.closest(".stage-pane"), r = focused.getBoundingClientRect();
          const bounds = pane.getBoundingClientRect();
          const top = Math.max($("#stage-bar").getBoundingClientRect().bottom, bounds.top);
          const bottom = Math.min(innerHeight, bounds.bottom);
          if (r.top < top || r.bottom > bottom) {
            if (getComputedStyle(pane).overflowY === "auto") {
              pane.scrollTop += r.top < top ? r.top - top - 4 : r.bottom - bottom + 4;
            } else focused.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
          }
        }
        // 排版期間內容又變了（例如播放中按鈕文字改變）就再排一次
        if (side.isConnected && side.scrollHeight > side.clientHeight + 1) scheduleStageFit(true);
      });
    }
  }

  return { arrangeStage, toggleStageChart, scheduleStageFit, panes: STAGE_PANES };
};
