/* sim-3d.js — 「立體器材／平面圖」切換
 *
 * 這支只負責介面與下載時機，很小，跟著引擎一起載入；
 * 真正畫 3D 的程式（three.js、攝影棚、零件庫、場景）要到第一次打開有立體器材的實驗才抓。
 * 沒有立體器材的實驗、不支援 WebGL 的裝置，畫面和以前完全一樣。
 *
 * 狀態只有一份：實驗在自己的 draw() 裡寫 cv.state = {...}，立體場景讀它來擺器材。
 * 滑桿、播放、讀數、圖表都是同一套，切換畫面不會重來。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL._hooks) return;
  const el = PL.el;

  /* 有立體器材的實驗 → 場景檔。由 tools/build-manifest.js 掃描 js/lab3d/scenes-*.js 產生，新增場景不必改這裡；
     課程目錄、側欄與搜尋也讀同一張表，標上「立體」。 */
  const SCENES = window.PhysicsLabScenes || {};
  const KEY = "pl-view3d", SLOW = "pl-view3d-slow";      // SLOW：這台裝置跑立體會卡（自動記下來的），下次先給平面圖
  // 日文版（ja/）和中文版共用同一份 three.js
  const embedded = document.documentElement.hasAttribute("data-embed-lab");
  const UP = /^ja/.test(document.documentElement.lang || "") ? "../" : "";
  const FILES = [UP + "js/vendor/three-lab.min.js", "js/lab3d/stage.js", "js/lab3d/parts.js", "js/missions/spatial.js"];

  function capable() {
    if (typeof document === "undefined" || typeof window.WebGL2RenderingContext === "undefined") return false;
    if (window.PhysicsLabNo3D) return false;
    return true;
  }
  const pref = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const setPref = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  /* 沒選過的人：預設看立體。省流量模式與記憶體很小的裝置先給平面圖，要看再按。 */
  function wants3d() {
    if (embedded) return false;
    const p = pref();
    if (p === "2d" || p === "3d") return p === "3d";
    try { if (localStorage.getItem(SLOW)) return false; } catch (e) {}
    const c = navigator.connection;
    if (c && (c.saveData || /2g/.test(c.effectiveType || ""))) return false;
    return !(navigator.deviceMemory && navigator.deviceMemory < 3);
  }

  /* ---------------- 下載 ---------------- */
  const loaded = new Map();
  function load(src) {
    if (src === FILES[0] && window.THREE) return Promise.resolve();
    if (!loaded.has(src)) {
      loaded.set(src, new Promise((res, rej) => {
        const s = document.createElement("script");
        const v = window.PhysicsLabSite && window.PhysicsLabSite.build;
        s.src = (embedded ? "../" : "") + src + (v ? "?v=" + v : "");
        s.async = false;                                      // 平行下載、照順序執行
        s.onload = () => res();
        s.onerror = () => { loaded.delete(src); s.remove(); rej(new Error("読み込みに失敗：" + src)); };
        document.head.appendChild(s);
      }));
    }
    return loaded.get(src);
  }
  const loadScene = id => Promise.all([
    ...FILES.concat("js/lab3d/scenes-" + SCENES[id] + ".js").map(load),
    load("js/lab3d/light-classroom.js").then(()=>window.PhysicsLabLights?.classroom?.ready).catch(()=>null)
  ])
    .then(() => { if (!PL.lab3d || !PL.lab3d.supported() || !PL.lab3d.scenes[id]) throw new Error("使える立体シーンがありません：" + id); return PL.lab3d.scenes[id]; });

  /* ---------------- 接到實驗上 ---------------- */
  // A narrow lesson starts with one line of controls. The disclosure stays
  // in the document next to the same camera buttons as the desktop version.
  let menuId=0;
  function cameraMenu(bar,cams) {
    const toggle=el("button","view3d-menu");
    toggle.type="button";toggle.textContent="視点";
    cams.id="camera-positions-"+(++menuId);
    toggle.setAttribute("aria-controls",cams.id);
    toggle.setAttribute("aria-expanded","false");
    bar.insertBefore(toggle,cams);
    function expand(on){
      toggle.setAttribute("aria-expanded",String(on));
      bar.classList.toggle("show-views",on);
    }
    toggle.onclick=()=>expand(!bar.classList.contains("show-views"));
    bar.addEventListener("keydown",e=>{
      if(e.key!=="Escape"||!toggle.offsetWidth||!bar.classList.contains("show-views"))return;
      e.stopPropagation();e.preventDefault();
      expand(false);toggle.focus({preventScroll:true});
    });
  }

  function attach(context) {
    const root = context.root, id = context.id;
    const cv = (context.canvases || []).find(c => c.isStage);
    const visual = root.querySelector && root.querySelector(".sim-visual-panel");
    const wrap = visual && visual.querySelector(".sim-canvas-wrap");
    if (!cv || !wrap || !capable()) return;

    const bar = el("div", "view3d-bar"); visual.insertBefore(bar, wrap);
    const seg = el("div", "view3d-seg", bar); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "表示");
    const b2 = el("button", null, seg), b3 = el("button", null, seg);
    b3.type = b2.type = "button"; b3.textContent = "立体装置"; b2.textContent = "平面図";
    b3.title = b2.title = "立体装置と平面図を切り替える（V）";
    const cams = el("div", "view3d-cams", bar); cams.setAttribute("role", "group"); cams.setAttribute("aria-label", "見る角度");
    cameraMenu(bar,cams);
    const partsBtn = el("button", "view3d-parts", bar); partsBtn.type = "button"; partsBtn.textContent = "ラベル"; partsBtn.title = "器具の名前"; partsBtn.setAttribute("aria-label","器具の名前"); partsBtn.setAttribute("aria-pressed", "false");

    let stage = null, on = false, busy = false, gone = false, cap = null, hero = null, asked = true, unhold = () => {}, room = 0;
    const paint = () => {
      b3.setAttribute("aria-pressed", String(on)); b2.setAttribute("aria-pressed", String(!on));
      b3.classList.toggle("is-on", on); b2.classList.toggle("is-on", !on);
      cams.hidden = !on; partsBtn.hidden = !on || !stage || !stage.hasParts;
      root.classList.toggle("is-3d", on); wrap.classList.toggle("is-3d", on);
    };

    let axes;
    function mount(def) {
      axes ||= PL.lessonParts?.(context,()=>stage?.invalidate());
      const lesson = PL.lesson(id) || {}, prof = context.profile || {};
      stage = PL.lab3d.createStage(wrap, def, {
        axes,
        title: lesson.title || "", question: def.question || "", points: lesson.points || [],
        kicker: "物理実験室 · ワークシート", no: prof.moduleNo ? "単元" + prof.moduleNo : "",
        color: getComputedStyle(document.documentElement).getPropertyValue("--m-color").trim() || "#1f7a5a"
      });
      // 主讀數：一個實驗只放大一個數字，其他的留在讀數列
      hero = el("div", "lab3d-hero", stage.box); hero.setAttribute("aria-hidden", "true");
      const hl = el("span", "lab3d-hero-k", hero), hv = el("b", null, hero), hu = el("i", null, hero);
      cap = el("p", "lab3d-cap", stage.box);
      const tip = el("p", "lab3d-tip", stage.box); tip.textContent = "背景で回転・ダブルクリックで正面";
      stage.canvas.addEventListener("pointerdown", () => { tip.hidden = true; }, { once: true });
      if (def.question) cap.textContent = "考えてみよう：" + def.question;
      stage.ui.onFrame = s => {
        if (!s || !stage.api) return;
        if (stage.api.hero) {
          const h = stage.api.hero(s);
          const val = typeof h.value === "number" ? PL.fmt(h.value, h.digits == null ? 2 : h.digits) : h.value;
          if (hl.textContent !== h.label) hl.textContent = h.label;
          if (hv.textContent !== val) hv.textContent = val;
          if (hu.textContent !== (h.unit || "")) hu.textContent = h.unit || "";
        }
        // 一進來先問問題；動手（播放或改參數）之後改成講解眼前這個狀態
        if (performance.now() > hold && !asked && stage.api.caption) { const c = stage.api.caption(s); if (c && cap.textContent !== c) cap.textContent = c; }
      };
      cams.textContent = "";
      def.views.forEach(v => {
        const b = el("button", null, cams); b.type = "button"; b.textContent = v.label; b.dataset.view = v.id;
        b.addEventListener("click", () => stage.setView(v.id));
      });
      // 換鏡位時說一句「從這裡要看什麼」，過幾秒或動了參數就換回目前狀態的解說
      let hold = 0;
      stage.ui.onView = vid => {
        Array.from(cams.children).forEach(b => b.classList.toggle("is-on", b.dataset.view === vid));
        const v = def.views.find(q => q.id === vid);
        if (v && v.say) { cap.textContent = v.say; hold = performance.now() + 9000; setTimeout(() => { if (stage) stage.invalidate(); }, 9100); } else hold = 0;
      };
      // 解析度降到底還是一格一格跳：換成平面圖，說一聲。自己選過立體的人不替他換
      stage.ui.onSlow = () => {
        if (!on || pref() === "3d") return;
        try { localStorage.setItem(SLOW, "1"); } catch (e) {}
        setView3d(false); note("この端末では立体表示の動きが重いので、平面図に切り替えました。立体で見たいときは、もう一度「立体装置」を押してください");
      };
      unhold = () => { hold = 0; };
      stage.ui.onView(stage.viewId);
      cv.onState = s => { if (stage && on) stage.push(s); };
      if (cv.state) stage.push(cv.state);
      // 解說固定預留兩行的高度，換句子時鏡頭才不會跳
      const st = getComputedStyle(cap), lh = parseFloat(st.lineHeight) || 22;
      room = lh * 2 + parseFloat(st.paddingTop || 0) + parseFloat(st.paddingBottom || 0) + parseFloat(st.bottom || 0) + 8;
      stage.setPad(root.classList.contains("is-touring") ? 0 : room);
      PL.lab3d.onLost(() => { if (stage) { setView3d(false); note("この端末の描画性能が足りないため、平面図にもどしました"); } });
    }
    function unmount() {
      if (stage) { stage.destroy(); stage = null; }
      cv.onState = null; cap = hero = null;
    }
    function note(text) { const n = el("p", "view3d-note", bar); n.setAttribute("role", "status"); n.textContent = text; setTimeout(() => n.remove(), 6000); }

    let want = null;                                          // 還在下載時又被切換：載完照最後一次的意思
    function setView3d(v, byUser) {
      if (gone) return;
      if (byUser) setPref(v ? "3d" : "2d");
      if (busy) { want = v; return; }
      if (!v) { on = false; paint(); unmount(); refit(); return; }
      if (on) return;
      busy = true; b3.classList.add("is-loading"); b3.setAttribute("aria-busy", "true");
      loadScene(id).then(def => {
        busy = false; b3.classList.remove("is-loading"); b3.removeAttribute("aria-busy");
        const skip = want === false; want = null;
        if (gone || skip) return;
        on = true; mount(def); paint(); stage.resize(); stage.grow(); refit();
      }).catch(err => {
        console.warn(err); want = null;
        busy = false; b3.classList.remove("is-loading"); b3.removeAttribute("aria-busy");
        if (gone) return;
        on = false; unmount(); paint();
        if (byUser) note(navigator.onLine === false ? "今はオフラインで、立体装置はまだダウンロードされていません" : "立体装置を読みこめなかったので、平面図を使います");
      });
    }
    // 工具列出現後高度變了，教師版的一頁排版要重算
    function refit() { try { window.dispatchEvent(new Event("resize")); } catch (e) {} }

    b3.addEventListener("click", () => setView3d(true, true));
    b2.addEventListener("click", () => setView3d(false, true));
    partsBtn.addEventListener("click", () => {
      const v = partsBtn.getAttribute("aria-pressed") !== "true";
      partsBtn.setAttribute("aria-pressed", String(v)); partsBtn.classList.toggle("is-on", v);
      if (stage) stage.showParts(v);
    });
    const started = () => { asked = false; unhold(); if (stage) stage.invalidate(); };
    const lopt = context.signal ? { signal: context.signal } : false;
    root.addEventListener("input", started, lopt);
    root.addEventListener("click", e => { if (e.target.closest && e.target.closest(".sim-transport, .sim-controls, .btn-row")) started(); }, lopt);
    document.addEventListener("keydown", e => {
      if (e.key !== "v" && e.key !== "V" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== "range") return;
      if (!root.isConnected) return;
      setView3d(!on, true);
    }, lopt);
    context.dispose(() => { gone = true; unmount(); });
    // 「帶我做一遍」進行中，解說改寫在導覽列上，畫面下緣就不必再留空
    const watcher=new MutationObserver(()=>stage?.invalidate());
    watcher.observe(root,{attributes:true,attributeFilter:["class","data-step"]});
    context.dispose(()=>watcher.disconnect());
    const captions = v => { if (stage) stage.setPad(v ? room : 0); };
    context.view3d = { set: setView3d, captions, get stage() { return stage; }, get on() { return on; }, get busy() { return busy; } };
    root._lab3d = context.view3d;
    asked = true;
    paint();
    if (wants3d() || /[?&]model=3d(?:&|$)/.test(location.hash)) setView3d(true);
  }

  PL._hooks.onBuilt(context => { if (SCENES[context.id]) attach(context); });
  PL.view3d = { scenes: SCENES, capable, load, cameraMenu };
})();
