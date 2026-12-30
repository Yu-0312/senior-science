/* 教師備課。演示時只保留實驗網址，節點名稱與講解一律讀取本語系的教材。 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, make = PL.el;
  const KEY = "pl-teacher-lesson-v1";
  const storage = window.PhysicsLabSafe.makeStore(() => window.localStorage);
  const modules = window.PhysicsLabCurriculum.modules;
  let load, closePicker, current, catalog, dialog, position = -1;
  // A back swipe in a live comparison should reveal the exact instrument
  // underneath. Never remount the simulation or consume a saved lesson step.
  let pairSerial = 0, recentPair;
  function trackPair(d) {
    const key = recentPair?.key === history.state?.plPair && recentPair?.url === location.href
      ? recentPair.key : Date.now() + "-" + (++pairSerial);
    if (history.state?.plPair !== key) {
      try { history.pushState({...history.state,plPair:key},""); }
      catch { return; }
    }
    const entry = recentPair = {key, url:location.href, dialog:d};
    d.addEventListener("close", () => {
      entry.dialog = null;
      if (history.state?.plPair === key && location.href === entry.url) history.back();
    },{once:true});
  }
  window.addEventListener("popstate", e => {
    const entry = recentPair;
    if (!entry) return;
    if (e.state?.plPair !== entry.key) {
      if (entry.dialog?.open) {
        entry.dialog.querySelector(".frame-lens[open]")?.close();
        entry.dialog.close();
      }
    } else if (entry.url === location.href && !dialog?.open && active()) show(true);
  });
  let draft, personal, visiting = false, temporary = false, issue = "";
  const number = n => String(n).padStart(2, "0");
  const text = (tag, cls, parent, value) => {
    const node = make(tag, cls, parent);
    node.textContent = value;
    return node;
  };
  const button = (parent, cls, label, act, hint) => {
    const b = text("button", cls, parent, label);
    b.type = "button";
    if (hint) { b.title = hint; b.setAttribute("aria-label", hint); }
    b.addEventListener("click", act);
    return b;
  };
  function index() {
    const all = new Map();
    for (const mod of modules) for (const exp of mod.experiments) {
      const meta = PL.teacherIndex[exp.id];
      if (!meta) continue;
      const items = meta.kind === "scene" ? PL.teacherPresets?.[exp.id] :
        meta.steps.map(([label, note]) => ({ label, note: note || exp.points?.[0] || "" }));
      if (items?.length) all.set(exp.id, { exp, mod, title: meta.title || "情境比較", items,
        questions: PL.teacherQuestions?.[exp.id], pair: PL.teacherPairs?.[exp.id] });
    }
    return all;
  }

  // 分享網址和本機資料都只能指定本站實驗。不能把不受信任的字串當成跳轉網址。
  function decode(hash) {
    if (typeof hash !== "string" || hash.length > 1500) return null;
    const match = /^#([a-z0-9-]+)\?((?:(?:s|v)=[a-zA-Z0-9._~%:+,-]+&)*)(?:guide=(start|step|end)&)?teach=([1-9]\d?)$/.exec(hash);
    if (!match) return null;
    const unit = catalog.get(match[1]), phase = match[3], i = Number(match[4]) - 1;
    if (!unit?.items[i]) return null;
    const old = match[2].includes("s=") && PL.teacherIndex[match[1]].legacy?.[i];
    if (phase && (old || !unit.questions || (phase === "start" && i !== 0) ||
        (phase === "end" && i !== unit.items.length - 1))) return null;
    const label = phase === "start" ? "提問" : phase === "end" ? "歸納" :
      phase === "step" ? "分步講解" + " · " + unit.items[i].label : old || unit.items[i].label;
    return { unit, i, hash, custom: !!match[2], label };
  }
  function readList(value) {
    if (!Array.isArray(value) || value.length > 500) return null;
    const entries = value.map(decode);
    return entries.every(Boolean) ? entries : null;
  }
  const saved = () => readList(storage.get(KEY, [])) || [];
  // 同時在兩個分頁備課，後開的分頁也要接住剛加入的節點。預覽別人的課時只更新自己的副本。
  function refreshPersonal() {
    if (!catalog || temporary || !personal) return;
    const latest = saved();
    if (latest.length === personal.length && latest.every((v, i) => v.hash === personal[i].hash)) return;
    personal = latest;
    if (visiting) return;
    draft = personal;
    if (position >= 0) { position = -1; remember(); }
    if (active()) controls(current);
    if (dialog?.open) dialog.refreshQueue?.();
  }
  window.addEventListener("storage", e => { if (e.key === KEY || e.key === null) refreshPersonal(); });
  function prepare(hash) {
    if (!catalog) catalog = index();
    if (!draft) personal = draft = saved();
    else refreshPersonal();
    if (!hash.startsWith("#prepare")) return;
    const raw = new URLSearchParams(hash.split("?")[1] || "").get("list");
    if (raw == null) return;
    let entries;
    try { if (raw.length <= 50000) entries = readList(JSON.parse(raw)); } catch (e) {}
    if (!entries?.length) { issue = "清單連結不完整，已保留原來的清單。"; return; }
    // 預覽別人傳來的清單時，不能蓋掉老師自己備好的課。
    visiting = true; position = -1; draft = entries;
  }
  const active = () => current?.ctx.root.isConnected ? current : null;
  // 每個瀏覽紀錄保存自己的頁碼，重複的節點也能分辨。分享預覽只跟著這個分頁。
  function remember() {
    const lesson = position < 0 ? null : { position, visiting, list: draft.map(item => item.hash) };
    try { history.replaceState({ ...history.state, lesson }, ""); } catch (e) {}
  }
  async function resume(c, state) {
    if (!state || !Number.isInteger(state.position) || !Array.isArray(state.list)) return;
    // 允許清單中途切到同一實驗的其他步驟，重整仍接回同一堂課。
    const entry = state.list[state.position];
    if (typeof entry !== "string" || entry.split("?")[0] !== location.hash.split("?")[0]) return;
    try {
      if (!catalog) await load();
      if (active() !== c || dialog?.open || !PL.teacherIndex || !PL.teacherPresets) return;
      prepare(location.hash);
      const entries = readList(state.list);
      if (!entries?.[state.position]) return;
      if (!state.visiting && JSON.stringify(state.list) !== JSON.stringify(personal.map(item => item.hash))) return;
      visiting = !!state.visiting;
      draft = visiting ? entries : personal;
      position = state.position;
      controls(c);
    } catch (e) { /* 單一節點仍然可以演示。 */ }
  }
  function go(i) {
    const item = draft?.[i];
    if (!item) return;
    position = i;
    jump(item.hash);
    remember();
  }
  function jump(hash) {
    if (dialog?.open) dialog.close();
    if (location.hash !== hash) location.hash = hash;
    else {
      const c = active();
      if (c) { c.api.select(decode(hash).i); controls(c); }
    }
  }
  function controls(c) {
    c.tools.replaceChildren();
    const playing = position >= 0 && draft?.[position];
    const label = playing ? (position + 1) + " / " + draft.length : "備課清單";
    c.placeLaunch?.();
    if (c.investigate && !playing) c.tools.append(c.investigate);
    if (playing) button(c.tools, "lesson-go", "‹", () => go(position - 1), "清單上一個（Page Up）").disabled = position === 0;
    const open = button(c.tools, "lesson-plan", label, show, "開啟備課清單（P）");
    if (playing) {
      open.setAttribute("aria-label", "備課清單" + " " + label);
      button(c.tools, "lesson-go", "›", () => go(position + 1), "清單下一個（Page Down）").disabled = position === draft.length - 1;
    }
  }
  function configure(fetchIndex, closeStageMenu) {
    load = fetchIndex; closePicker = closeStageMenu;
    const area = document.querySelector(".stage-menu-search");
    if (area && !document.getElementById("stage-prepare")) {
      const b = button(area, "lesson-plan", "備課清單", show);
      b.id = "stage-prepare"; b.setAttribute("aria-haspopup", "dialog");
    }
  }
  function attach(ctx, api, row) {
    if (!load) return;
    const c = current = { ctx, api, tools: make("div", "lesson-tools", row) };
    const pair = document.getElementById("stage-pair");
    if (window.PhysicsLabVolumes?.has(ctx.id) && window.PhysicsWorkspace) {
      const launch = make("a","lesson-model",null);
      window.PhysicsWorkspace.bind(launch,ctx.id,{label:"實作演示",demo:true});
      launch.setAttribute("aria-label","開啟專題實作演示");
      if (window.PhysicsWorkspace.investigate) {
        const choose = c.investigate = make("button","lesson-investigate",null);
        choose.type = "button";
        choose.textContent = "探究節點";
        choose.setAttribute("aria-haspopup","dialog");
        choose.onclick = () => window.PhysicsWorkspace.investigate(ctx.id, window.PhysicsLabVolumes.get(ctx.id), choose);
      }
      const wide = window.matchMedia("(min-width: 901px) and (orientation:landscape)");
      c.placeLaunch = () => {
        if (wide.matches && pair) {
          if (launch.nextElementSibling !== pair) pair.before(launch);
        } else c.tools.prepend(launch);
      };
      wide.addEventListener("change",c.placeLaunch);
      ctx.dispose(() => {
        wide.removeEventListener("change",c.placeLaunch);
        launch.remove();
      });
    }
    if (pair) {
      pair.hidden = !PL.teacherPairs?.[ctx.id];
      pair.onclick = () => show(true);
    }
    if (position >= 0 && draft[position].hash !== location.hash) position = -1;
    controls(c);
    ctx.dispose(() => {
      if (current !== c) return;
      if (pair) { pair.hidden = true; pair.onclick = null; }
      if (dialog) { dialog.close(); dialog.remove(); dialog = null; }
      current = null;
    });
    if (location.hash.split("?")[0] === "#prepare") show();
    else if (history.state?.lesson) resume(c, history.state.lesson);
  }
  function exit() {
    if (history.state?.lesson) { position = -1; remember(); }
    position = -1;
    if (visiting) { draft = personal; visiting = false; }
    if (!temporary) draft = null;
    if (dialog?.open) dialog.close();
  }
  // 講課中跨實驗翻頁，不搶輸入框、導覽、選單或其他對話框的按鍵。
  document.addEventListener("keydown", e => {
    if (!active() || e.defaultPrevented || e.isComposing || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ||
        e.target.closest?.("input,select,textarea,[contenteditable=true]") || document.querySelector("dialog[open],.share-back,#stage-menu:not([hidden])") ||
        PL.tour?.open || PL.exam?.active) return;
    if (e.key.toLowerCase() === "p") { e.preventDefault(); show(); }
    if (position >= 0 && (e.key === "PageUp" || e.key === "PageDown")) {
      e.preventDefault(); go(position + (e.key === "PageUp" ? -1 : 1));
    }
  });

  // 沿用首頁下載器的狀態與重試機制。只有老師按下按鈕才下載其他實驗。
  function offline(header, d) {
    const source = document.getElementById("btn-cache-all");
    const status = document.getElementById("offline-status");
    const progress = document.getElementById("offline-progress");
    if (!source || !status || !progress || !navigator.serviceWorker || !location.protocol.startsWith("http")) return;
    let requested = false;
    const download = button(header, "lesson-offline", source.textContent, () => {
      requested = true;
      source.click();
      sync();
    });
    function sync() {
      download.disabled = source.disabled;
      download.textContent = !progress.hidden && source.disabled ? progress.textContent.trim() : source.textContent;
      download.title = status.textContent;
      const note = d.querySelector(".lesson-notice");
      if (requested && note && (!source.disabled || progress.hidden)) {
        note.textContent = status.textContent;
        if (source.disabled) requested = false;
      }
    }
    const observer = new MutationObserver(sync);
    for (const node of [source, status, progress]) observer.observe(node, { childList: true, subtree: true, attributes: true });
    d.addEventListener("close", () => observer.disconnect(), { once: true });
    sync();
  }

  async function show(direct = false) {
    const c = active();
    if (!c || dialog?.open) return;
    const quick = direct === true ? document.getElementById("stage-pair") : null;
    closePicker();
    const running = c.ctx.loops.filter(l => l.running);
    running.forEach(l => l.stop());
    const before = location.hash;
    const d = dialog = make("dialog", "lesson", document.body);
    if (quick) d.classList.add("pair-loading");
    d.setAttribute("aria-labelledby", "lesson-title");
    const header = make("div", "lesson-header", d);
    text("h2", "", header, quick ? "分鏡對照" : "備課清單").id = "lesson-title";
    if (!quick) offline(header, d);
    button(header, "lesson-close", "×", () => d.close(), quick ? "關閉分鏡對照" : "關閉備課清單");
    d.addEventListener("keydown", e => e.stopPropagation());
    d.addEventListener("click", e => { if (e.target === d) d.close(); });
    d.addEventListener("close", () => {
      d.remove();
      if (dialog !== d) return;
      dialog = null;
      // A dialog's close event runs later. A newly opened lesson link must
      // survive even when its hashchange has not yet replaced this stage.
      if (location.hash === before && before.split("?")[0] === "#prepare" && c === active()) {
        history.replaceState(history.state, "", "#" + c.ctx.id);
      }
      if (c === active()) {
        if (location.hash === before && c.api.index < 0) running.forEach(l => l.start());
        (quick || c.tools.querySelector(".lesson-plan"))?.focus({ preventScroll: true });
      }
    });
    const pending = text("p", "lesson-pending", d, quick ? "正在繪製分鏡…" : "正在載入講解節點…");
    pending.setAttribute("role","status");
    d.showModal();
    if (quick) trackPair(d);
    function failed() {
      if (!d.open) return;
      pending.textContent = "載入失敗，請確認網路後再試。";
      button(pending, "lesson-btn", "重試", () => {
        d.addEventListener("close", () => { if (c === active()) show(!!quick); }, {once:true});
        d.close();
      });
    }
    try {
      const [, styled] = await load();
      if (!d.open || c !== active()) return;
      if (!styled || !PL.teacherIndex || !PL.teacherPresets) throw new Error("Lesson resources unavailable");
      if (quick) {
        // Keep this overlay independent of saved lessons and of the live instrument.
        if (!catalog) catalog = index();
        const unit = catalog.get(c.ctx.id);
        if (!unit?.pair) return failed();
        requestRows(d, unit, rows => {
          if (!d.open || c !== active()) return;
          const [a,b] = unit.pair;
          compareFrames(d,unit,rows,0,quick,{first:a-1,second:b-1,both:true,stage:true});
        }, failed);
        return;
      }
      prepare(location.hash);
      pending.remove();
      render(d, c);
    } catch (e) {
      failed();
    }
  }

  // Local exports must not expose a file path or point a student's phone
  // at localhost. A hosted copy stays on its own public origin.
  function frameURL(unit, pair, view, focus = "") {
    const local = location.protocol === "file:" || ["localhost","127.0.0.1","[::1]"].includes(location.hostname);
    // The generated Japanese site already has its own localized siteUrl.
    const base = local ? new URL(window.PhysicsLabSite.siteUrl) : new URL("./", location.href);
    base.hash="prepare?pair="+[unit.exp.id,...pair.map(r=>r.index+1),view].join(".")+focus;
    return base.href;
  }

  function matchesPair(unit, indices) {
    return !!unit.pair && indices.includes(unit.pair[0]-1) && indices.includes(unit.pair[1]-1);
  }

  function frameTitle(unit, label) {
    return PL.teacherIndex[unit.exp.id].kind === "compare" && /^[-−+]?\d/.test(label)
      ? unit.title + " · " + label : label;
  }

  // An offline 16:9 teaching slide. Snapshots and values come from the
  // same pair of model states, even if the selectors change while exporting.
  async function saveComparison(unit, pair, dark) {
    const source = await Promise.all(pair.map(async row => {
      const im = new Image();
      im.src = row.image;
      await im.decode();
      return im;
    }));
    const slide = document.createElement("canvas");
    slide.width = 1920; slide.height = 1080;
    const g = slide.getContext("2d");
    const fill = dark ? "#101b2c" : "#edf3f8", card = dark ? "#192c41" : "#ffffff";
    const ink = dark ? "#f4f8ff" : "#142b40", muted = dark ? "#c6d9eb" : "#334f6b";
    const accents = dark ? ["#6bf3d5","#ffcb7b"] : ["#006858","#8b4614"];
    const font = 'system-ui, "PingFang TC", "Hiragino Sans", sans-serif';
    function rect(x,y,w,h,r,color) {
      g.fillStyle = color;
      g.beginPath(); g.roundRect(x,y,w,h,r); g.fill();
    }
    function split(t,max,wrap) {
      const w = g.measureText(t).width;
      const lines = [t];
      if (wrap && w>max) {
        const glyphs = Array.from(t);
        let i=1;
        while (i<glyphs.length-1 && g.measureText(glyphs.slice(0,i).join("")).width<w/2) i++;
        while (i<glyphs.length-1 && (/[，。？！、）」）%°]/.test(glyphs[i]) ||
          /[\d.]/.test(glyphs[i-1]) && /[\d.]/.test(glyphs[i]))) i++;
        lines.splice(0,1,glyphs.slice(0,i).join(""),glyphs.slice(i).join(""));
      }
      return lines;
    }
    function label(t,x,y,max,size,weight,color,wrap=false) {
      if (!t) return;
      g.fillStyle = color;
      g.font = weight + " " + size + "px " + font;
      const lines=split(t,max,wrap);
      for (const [i,line] of lines.entries()) {
        const width=g.measureText(line).width;
        g.fillText(line,x,y+(i-(lines.length-1)/2)*size*1.27,Math.min(width+1,max));
      }
    }
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.textBaseline = "middle";
    rect(0,0,1920,1080,0,fill);
    const qr = window.PhysicsLabQR?.matrix(frameURL(unit,pair,"both"));
    const dot = qr && Math.floor(152/(qr.length+8));
    const question = matchesPair(unit,pair.map(v=>v.index)) ? unit.pair[2] : unit.questions?.[0] || unit.title;
    const max = dot ? 1590 : 1808;
    g.font = "800 46px " + font;
    const long = g.measureText(question).width > max;
    label("物理實驗室" + "   /   " + unit.exp.title,56,long?26:45,dot?1360:1808,29,750,accents[0]);
    label(question,56,long?101:106,max,long?38:46,800,ink,true);
    if (dot) {
      const size=(qr.length+8)*dot, left=1872-size, top=Math.floor((162-size)/2);
      g.textAlign="right";
      label("掃碼操作分鏡",left-24,45,286,26,650,muted);
      g.textAlign="left";
      rect(left,top,size,size,0,"#fff");
      g.fillStyle="#0b1822";
      qr.forEach((row,y)=>row.forEach((on,x)=>{
        if(on)g.fillRect(left+(x+4)*dot,top+(y+4)*dot,dot,dot);
      }));
    }
    const blocks = pair.map(row => row.lines.map((t,i) => {
      g.font=(i?550:750)+" 32px "+font;
      return split(t,848,true);
    }));
    // Align matching readings across the two frames, even when one wraps.
    const slots = Array.from({length:Math.max(...blocks.map(b=>b.length))},
      (_,i)=>Math.max(...blocks.map(b=>b[i]?.length||0)));
    const count=slots.reduce((a,b)=>a+b,0), dy=Math.min(51,168/count);
    pair.forEach((row,k) => {
      const im=source[k], x = 48 + k*924, accent=accents[k];
      rect(x,162,900,870,26,card);
      rect(x+22,182,54,48,12,accent);
      g.textAlign="center";
      label(k?"Ⅱ":"Ⅰ",x+49,206,50,31,800,card);
      g.textAlign="left";
      label(frameTitle(unit,row.label),x+96,206,778,36,750,ink);
      // Never crop a scale or distort the width/height of an instrument.
      const scale = Math.min(856/im.naturalWidth,500/im.naturalHeight);
      const w = Math.round(im.naturalWidth*scale), h = Math.round(im.naturalHeight*scale);
      g.drawImage(im,x+Math.round((900-w)/2),244+Math.round((500-h)/2),w,h);
      let y=832-(count-1)*dy/2;
      blocks[k].forEach((lines,i) => {
        lines.forEach((t,j) => label(t,x+26,y+(j+(slots[i]-lines.length)/2)*dy,848,
          Math.min(32,Math.floor(dy*.84)),i?550:750,i?muted:ink));
        y+=slots[i]*dy;
      });
      rect(x+24,923,852,3,2,accent);
      label(unit.questions?.[row.index+1],x+26,974,848,31,650,accent,true);
    });
    const blob = await new Promise(resolve=>slide.toBlob(resolve,"image/png"));
    if (!blob) throw Error("PNG");
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.download = "PhysicsLab-" + unit.exp.id + "-" + pair.map(r=>number(r.index+1)).join("-") + ".png";
    a.href = url;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }

  // Keep the two source frames untouched for printing. The origin is the
  // fraction of available travel, so even the edges align on another screen.
  function frameMagnifier(lens,bar,trigger,canvas,sides,grip,focus) {
    let zoom=focus?.zoom ?? 2, x=focus?.x ?? .5, y=focus?.y ?? .5;
    const map = make("canvas","frame-map",bar);
    map.tabIndex=0;
    map.setAttribute("role","group");
    map.setAttribute("aria-label","放大位置。方向鍵移動，Home 鍵置中。");
    const actions = make("div","frame-scale",bar);
    const out = button(actions,"","−",() => scale(zoom-1),"縮小一級");
    const level = text("output","",actions,"");
    const add = button(actions,"","＋",() => scale(zoom+1),"放大一級");
    const hint = text("p","",bar,"點選小圖，兩個節點會一起移動。");
    hint.id="frame-map-hint";
    map.setAttribute("aria-describedby",hint.id);
    const limit = n => Math.max(0,Math.min(1,n));
    function scale(next) {
      const factor = (1-1/zoom)/(1-1/next);
      zoom=next;
      x=limit(.5+(x-.5)*factor);
      y=limit(.5+(y-.5)*factor);
      if ((next===2 && document.activeElement===out) || (next===5 && document.activeElement===add))
        map.focus({preventScroll:true});
      paint();
    }
    function paint() {
      if (bar.hidden) return;
      canvas.style.setProperty("--magnification",zoom);
      canvas.style.setProperty("--focus-x",x*100+"%");
      canvas.style.setProperty("--focus-y",y*100+"%");
      if (level.value!==zoom+"×") level.value=zoom+"×";
      out.disabled=zoom===2; add.disabled=zoom===5;
      const [a,b]=sides.map(s=>s.im);
      if (![a,b].every(im=>im.complete && im.naturalWidth>0)) return;
      const w=480, h=Math.round(w*a.naturalHeight/a.naturalWidth);
      if (map.width!==w || map.height!==h) {
        map.width=w; map.height=h;
        map.style.setProperty("--map-ratio",w/h);
      }
      const pen=map.getContext("2d");
      const left=x*(w-w/zoom), top=y*(h-h/zoom);
      pen.clearRect(0,0,w,h);
      pen.drawImage(a,0,0,w,h);
      if (!lens.classList.contains("show-both")) {
        const edge=left+Number(grip.value)/100*w/zoom;
        pen.save(); pen.beginPath(); pen.rect(edge,0,w-edge,h); pen.clip();
        pen.drawImage(b,0,0,w,h); pen.restore();
      }
      pen.beginPath(); pen.rect(0,0,w,h); pen.rect(left,top,w/zoom,h/zoom);
      pen.fillStyle="rgba(4,21,43,.5)"; pen.fill("evenodd");
      pen.strokeStyle="#092842"; pen.lineWidth=12; pen.strokeRect(left,top,w/zoom,h/zoom);
      pen.strokeStyle="#ffdc63"; pen.lineWidth=6; pen.strokeRect(left,top,w/zoom,h/zoom);
    }
    function show(on) {
      bar.hidden=!on;
      trigger.setAttribute("aria-pressed",String(on));
      if (!on) canvas.style.removeProperty("--magnification");
      paint();
    }
    map.onkeydown=e=>{
      const step=(e.shiftKey ? .02 : .12)/(zoom-1);
      if (e.key==="ArrowLeft") x=limit(x-step);
      else if (e.key==="ArrowRight") x=limit(x+step);
      else if (e.key==="ArrowUp") y=limit(y-step);
      else if (e.key==="ArrowDown") y=limit(y+step);
      else if (e.key==="Home") x=y=.5;
      else if (e.key==="+" || e.key==="=") scale(Math.min(5,zoom+1));
      else if (e.key==="-") scale(Math.max(2,zoom-1));
      else return;
      e.preventDefault(); e.stopPropagation();
      paint();
    };
    let held;
    function aim(e) {
      const r=map.getBoundingClientRect();
      x=limit(((e.clientX-r.left)/r.width*zoom-.5)/(zoom-1));
      y=limit(((e.clientY-r.top)/r.height*zoom-.5)/(zoom-1));
      paint();
    }
    map.onpointerdown=e=>{
      if (held!=null || e.button!==0) return;
      e.preventDefault(); map.focus({preventScroll:true});
      held=e.pointerId; map.setPointerCapture(held); aim(e);
    };
    map.onpointermove=e=>{ if (held===e.pointerId) aim(e); };
    map.onpointerup=e=>{ if (held===e.pointerId) { aim(e); held=null; } };
    map.onpointercancel=map.onlostpointercapture=e=>{ if (held===e.pointerId) held=null; };
    show(!!focus);
    return {
      paint,
      toggle() { show(bar.hidden); lens.scrollTop=0; },
      suffix() { return bar.hidden ? "" : ".z"+zoom+"."+Math.round(x*1000)+"."+Math.round(y*1000); }
    };
  }

  // Both halves use the very same camera and pixel coordinates. The two
  // selectors are independent of a saved lesson, even on a shared device.
  function compareFrames(parent, unit, rows, first, trigger, shared) {
    const lens = make("dialog","frame-lens",parent);
    const head = make("div","lesson-header",lens);
    const title = text("h2","",head,unit.exp.title);
    title.id = "frame-lens-title";
    text("span","",title,"分鏡對照");
    lens.setAttribute("aria-labelledby","frame-lens-title");
    let pair=[];
    const sideBySide = button(head,"frame-side","雙圖",() => {
      const on = lens.classList.toggle("show-both");
      sideBySide.setAttribute("aria-pressed",String(on));
      sides[0].control.setAttribute("aria-label",on ? "第一個節點" : "左側節點");
      sides[1].control.setAttribute("aria-label",on ? "第二個節點" : "右側節點");
      optics.paint();
      lens.scrollTop = 0;
    });
    sideBySide.setAttribute("aria-pressed","false");
    sideBySide.title = "同時顯示兩個節點";
    const magnify = button(head,"frame-magnify","放大",() => optics.toggle());
    magnify.title = "同步放大兩個節點";
    const save = button(head,"frame-save","存圖",async () => {
      save.disabled = true;
      status.textContent="";
      try {
        await saveComparison(unit,pair,document.documentElement.dataset.theme==="dark");
        status.textContent="已產生並排對照圖（PNG）。";
      } catch {
        status.textContent="無法儲存圖片，請選擇雙圖後截圖。";
      } finally { save.disabled=false; }
    });
    save.title="儲存完整對照圖（PNG）";
    const copy=button(head,"frame-copy","複製連結",async () => {
      const href = frameURL(unit,pair,lens.classList.contains("show-both") ? "both" : grip.value,optics.suffix());
      status.replaceChildren();
      try {
        await navigator.clipboard.writeText(href);
        status.textContent="已複製這組分鏡的連結。";
      } catch {
        const field = make("input","frame-url",status);
        field.setAttribute("aria-label","分鏡連結");
        field.readOnly=true; field.value=href;
        field.focus(); field.select();
      }
    });
    copy.title="複製這組分鏡的連結";
    const dismiss = button(head,"lesson-close","×",() => lens.close(),"關閉分鏡對照");
    const pane = make("div","frame-pane",lens);
    const status = make("p","frame-save-status",pane);
    status.setAttribute("role","status");
    const lead = make("div","frame-lead",pane);
    const question = text("p","",lead,"");
    const suggest = button(lead,"frame-suggest","回到建議對照",() => {
      value[0] = unit.pair[0]-1;
      value[1] = unit.pair[1]-1;
      grip.value = 50;
      paint(); reveal();
      sides[0].control.focus();
    });
    const bar = make("div","frame-optics",pane);
    const picks = make("div","frame-picks",pane);
    const space = make("div","frame-space",pane);
    const canvas = make("div","frame-wipe",space);
    const notes = make("div","frame-data",pane);
    notes.setAttribute("aria-live","polite");
    notes.setAttribute("aria-atomic","true");
    const value = shared ? [shared.first,shared.second] : unit.pair && first === 0 ?
      [unit.pair[0]-1,unit.pair[1]-1] : [first,first === rows.length-1 ? 0 : rows.length-1];
    const sides = ["左側節點","右側節點"].map((label,k) => {
      const picker = make("label","frame-select",picks);
      text("span","",picker,k ? "Ⅱ" : "Ⅰ").setAttribute("aria-hidden","true");
      const control = make("select","",picker);
      control.setAttribute("aria-label",label);
      rows.forEach((row,i) => { text("option","",control, row.label).value = i; });
      control.onchange = () => {
        const next = Number(control.value);
        if (next===value[1-k]) value[1-k]=value[k];
        value[k]=next;
        paint();
      };
      const photo = make("div","frame-photo",canvas);
      const im = make("img","",photo);
      im.alt=""; im.draggable=false;
      im.onload = () => {
        if (!k) space.style.setProperty("--ratio",im.naturalWidth / im.naturalHeight);
        optics.paint();
      };
      return {control,im};
    });
    const line = make("div","frame-line",canvas);
    line.setAttribute("aria-hidden","true");
    const grip = make("input","frame-handle",canvas);
    grip.type="range"; grip.min="0"; grip.max="100"; grip.step="1"; grip.value=String(shared?.split ?? 50);
    grip.setAttribute("aria-label","左側畫面占比");
    const optics = frameMagnifier(lens,bar,magnify,canvas,sides,grip,shared?.focus);
    const tools = make("div","frame-tools",pane);
    for (const [v,label] of [[100,"只看左圖"],[50,"對半"],[0,"只看右圖"]]) {
      const b = button(tools,"",label,() => { grip.value=v; reveal(); });
      b.dataset.position = v;
    }
    const help = text("p","frame-hint",pane,"在圖上左右拖動分界線，或用方向鍵微調。");
    help.id="frame-drag-hint";
    grip.setAttribute("aria-describedby",help.id);
    function reveal() {
      canvas.style.setProperty("--split",grip.value+"%");
      line.hidden = grip.value==="0" || grip.value==="100";
      grip.setAttribute("aria-valuetext",grip.value+"%");
      optics.paint();
      for (const b of tools.children) b.setAttribute("aria-pressed", String(b.dataset.position===grip.value));
    }
    function paint() {
      const [a,b] = value.map(i => rows[i]);
      const diffs = a.metrics.map((_,i) => i).filter(i => a.metrics[i] !== b.metrics[i]);
      const recommended = matchesPair(unit,value);
      question.textContent = recommended ? unit.pair[2] : unit.questions?.[0] || unit.title;
      suggest.hidden = recommended || !unit.pair;
      const channels = recommended ? unit.pair[3] : [...new Set([0,...diffs,...a.metrics.map((_,i) => i)])].slice(0,3);
      const pairOnly = !recommended && (a.reading !== a.metrics[0] || b.reading !== b.metrics[0]);
      status.textContent="";
      pair = [];
      notes.replaceChildren();
      sides.forEach(({control,im},k) => {
        const row = rows[value[k]];
        control.value = value[k];
        im.src = row.image;
        const cell = make("div","",notes);
        text("strong","",cell,frameTitle(unit,row.label));
        const lines=[];
        if (pairOnly && row.reading) lines.push(row.reading);
        for (const i of channels) if (row.metrics[i] && (!pairOnly || row.metrics[i]!==row.reading))
          lines.push(row.metrics[i]);
        lines.forEach(line=>text("span","",cell,line));
        pair.push({...row,index:value[k],lines});
        const ask = unit.questions?.[value[k]+1];
        if (ask) text("p","frame-ask",cell,ask);
        button(cell,"frame-present","演示此節點",() => {
          position = -1;
          lens.close();
          jump("#" + unit.exp.id + "?teach=" + (value[k]+1));
          remember();
        },"演示此節點"+" · "+row.label);
      });
    }
    grip.oninput = reveal;
    // Map presses on the entire image, including the first/last pixel, to
    // the real slider. Native keyboard, VoiceOver and switch control stay on.
    let held;
    function positionAt(e) {
      const r=canvas.getBoundingClientRect();
      grip.value = Math.round((e.clientX-r.left)*100/r.width);
      reveal();
    }
    grip.onpointerdown = e => {
      if (held!=null || e.button!==0) return;
      e.preventDefault(); grip.focus({preventScroll:true});
      held=e.pointerId; grip.setPointerCapture(held); positionAt(e);
    };
    grip.onpointermove = e => {if (held===e.pointerId) positionAt(e);};
    grip.onpointerup = e => {
      if (held!==e.pointerId) return;
      positionAt(e); held=null;
    };
    grip.onpointercancel = grip.onlostpointercapture = e => {if (held===e.pointerId) held=null;};
    lens.addEventListener("close", () => {
      lens.remove();
      if (shared?.stage && parent.open) parent.close();
      else if (parent.open && trigger.isConnected) trigger.focus({preventScroll:true});
    },{once:true});
    lens.addEventListener("click",e => {if (e.target===lens) lens.close();});
    paint(); reveal(); lens.showModal();
    if (shared?.both) sideBySide.click();
    dismiss.focus({preventScroll:true});
  }

  // These are teacher-only snapshots. A separate frame lets a teacher look
  // ahead without changing any settings, time or progress in the live lab.
  function requestRows(d, unit, done, error) {
    const id = unit.exp.id;
    const shell = make("div","lesson-sandbox",d);
    shell.inert = true;
    shell.setAttribute("aria-hidden","true");
    const preview = make("iframe","lesson-engine",shell);
    preview.tabIndex = -1;
    preview.title = unit.exp.title;
    const url = new URL("duo/embed.html",location.href);
    url.searchParams.set("id",id); url.searchParams.set("maxh","430");
    url.searchParams.set("theme",document.documentElement.dataset.theme || "light");
    url.searchParams.set("preview","teacher");
    const timer = setTimeout(fail,15000);
    function dispose() {
      clearTimeout(timer);
      window.removeEventListener("message", receive);
      d.removeEventListener("close",dispose);
      shell.remove();
    }
    function fail() {
      dispose();
      error();
    }
    function receive(e) {
      if (e.source !== preview.contentWindow || e.data?.id !== id ||
        e.origin !== location.origin && !(location.protocol === "file:" && e.origin === "null")) return;
      if (e.data.type === "lab-error") return fail();
      if (e.data.type !== "teacher-preview") return;
      const rows = e.data.rows;
      if (!Array.isArray(rows) || rows.length !== unit.items.length ||
        !rows.every(row => row && typeof row.label==="string" && typeof row.reading === "string" && row.reading.length < 180 &&
          Array.isArray(row.metrics) && row.metrics.every(s=>typeof s==="string" && s.length<180) &&
          typeof row.image === "string" && /^data:image\/(?:png|webp);base64,/.test(row.image))) return fail();
      dispose();
      done(rows);
    }
    d.addEventListener("close",dispose,{once:true});
    window.addEventListener("message",receive);
    preview.src = url.href;
    return dispose;
  }

  function filmstrip(d, results, status, feature, addPair) {
    let pending = null;
    function close(block) {
      if (!block) return;
      if (pending?.block === block) { pending.dispose(); pending = null; feature(null); }
      const show = block.querySelector(".lesson-frames");
      show.textContent = "看分鏡"; show.setAttribute("aria-expanded","false");
      block.classList.remove("with-frames");
      block.querySelector(".frame-actions")?.remove();
      for (const extra of block.querySelectorAll(".frame-shot,.frame-reading")) extra.remove();
      for (const target of block.querySelectorAll(".lesson-jump")) {
        target.setAttribute("aria-label",target.dataset.label);
        const label = target.querySelector(".frame-title");
        if (label) target.textContent = label.textContent;
      }
      block.querySelector(".lesson-strip").removeAttribute("aria-busy");
    }
    function reset() {
      if (pending) close(pending.block);
    }
    d.addEventListener("close", reset, {once:true});
    function toggle(unit, block, show, shared) {
      if (pending?.block === block || block.classList.contains("with-frames")) {
        close(block); status.textContent = ""; return;
      }
      reset();
      const strip = block.querySelector(".lesson-strip");
      feature(unit, null, true);
      const dispose = requestRows(d, unit, rows => {
        pending = null;
        strip.removeAttribute("aria-busy");
        if (!results.contains(block) || !d.open) return;
        block.classList.add("with-frames");
        show.textContent = "收起分鏡";
        for (const target of strip.querySelectorAll(".lesson-jump")) {
          const row = rows[Number(target.dataset.index)];
          const image = make("img","frame-shot",null);
          image.src = row.image; image.alt = "";
          const title = text("span","frame-title",null,target.textContent);
          target.replaceChildren(image,title);
          text("small","frame-reading",target,row.reading);
          if (row.reading) target.setAttribute("aria-label",target.dataset.label+" · "+row.reading);
        }
        if (rows.length>1) {
          const bar = make("div","frame-actions",null);
          const first = Number(strip.querySelector(".lesson-jump").dataset.index);
          const open = button(bar,"frame-compare","拖曳對照",() => compareFrames(d,unit,rows,first,open));
          open.setAttribute("aria-haspopup","dialog");
          if (unit.pair && first === 0)
            button(bar,"frame-add-pair","＋ 加入兩格",() => addPair(unit));
          text("span","",bar,unit.pair && first === 0 ? unit.pair[2] : "選兩個節點，看哪裡改變了。");
          strip.before(bar);
          if (shared) compareFrames(d,unit,rows,first,open,shared);
        }
        status.textContent = "點分鏡直接演示，按 ＋ 加入清單。";
        const r = block.getBoundingClientRect(), list = results.getBoundingClientRect();
        if (r.top < list.bottom && r.bottom > list.bottom)
          results.scrollTop += Math.min(r.bottom - list.bottom, Math.max(0, r.top - list.top));
        feature(unit, rows);
      }, () => {
        close(block);
        status.textContent = "分鏡暫時無法載入，仍可直接選節點。";
      });
      pending = {block,dispose};
      show.textContent = "取消預覽";
      show.setAttribute("aria-expanded","true");
      strip.setAttribute("aria-busy","true");
      status.textContent = "正在繪製分鏡…";
    }
    return {toggle,reset};
  }

  function render(d, c) {
    const tabs = make("div", "lesson-tabs", d);
    const pick = button(tabs, "", "找節點", () => switchPane(false));
    const mine = button(tabs, "", "演示順序", () => switchPane(true));
    const grid = make("div", "lesson-grid", d);
    const browse = make("div", "lesson-browse", grid);
    const filters = make("div", "lesson-filters", browse);
    const search = make("input", "", filters);
    search.type = "search"; search.placeholder = "搜尋實驗、節點或講解";
    search.setAttribute("aria-label", search.placeholder);
    const filter = make("select", "", filters);
    filter.setAttribute("aria-label", "選擇單元");
    text("option", "", filter, "全部單元").value = "";
    for (const mod of modules) text("option", "", filter, mod.title).value = mod.id;
    const hint = text("p", "lesson-hint", browse, "點名稱直接演示，按 ＋ 加入清單。");
    const results = make("div", "lesson-results", browse);
    const cart = make("div", "lesson-cart", grid);
    const top = make("div", "lesson-top", cart);
    const heading = text("h3", "", top, "演示順序");
    const storageNote = make("p", "lesson-hint", cart);
    const queue = make("ol", "lesson-queue", cart);
    const footer = make("div", "lesson-footer", cart);
    const alert = make("p", "lesson-warning", d);
    alert.setAttribute("role", "status");
    const notice = make("div", "lesson-notice", d);
    notice.setAttribute("role", "status");
    const film = filmstrip(d, results, notice, feature, addPair);
    let featured, captures, cancel, waiting = false;
    const wide = window.matchMedia("(min-width: 801px)");
    wide.addEventListener("change", drawFeature);
    function cleanup() {
      wide.removeEventListener("change", drawFeature);
      cancel?.();
      film.reset();
    }
    d.addEventListener("close", cleanup, {once:true});
    const actions = make("div", "lesson-actions", footer);
    const share = button(actions, "lesson-btn", "複製清單連結", copy);
    const start = button(actions, "lesson-btn primary", "開始演示", () => go(0));
    const normalize = v => String(v || "").normalize("NFKC").replace(/−/g, "-").replace(/\s/g, "").toLowerCase();
    const status = text("span", "lesson-count", hint, "");
    status.setAttribute("role", "status");
    function switchPane(right) {
      d.classList.toggle("queue-view", right);
      pick.setAttribute("aria-pressed", String(!right)); mine.setAttribute("aria-pressed", String(right));
      drawFeature();
    }
    function update(message) {
      position = -1;
      remember();
      if (!visiting) temporary = !storage.set(KEY, draft.map(item => item.hash));
      controls(c);
      notice.textContent = message;
      paintQueue();
      mark();
    }
    function add(item) {
      if (!item || draft.length >= 500) { notice.textContent = "清單已滿，請先移除不用的節點。"; return; }
      draft.push(item);
      update("已加入" + " " + item.unit.exp.title + " · " + item.label);
      queue.scrollTop = queue.scrollHeight;
    }
    function addPair(unit) {
      if (draft.length > 498) {
        notice.textContent = "需要兩個空位，請先移除不用的節點。";
        return;
      }
      const next = unit.pair.slice(0,2).map(i => decode("#" + unit.exp.id + "?teach=" + i));
      if (!next.every(Boolean)) return;
      draft.push(...next);
      const inCart = queue.contains(document.activeElement);
      update("已加入" + " " + unit.exp.title + " · " + next.map(n=>n.label).join(" → "));
      queue.scrollTop = queue.scrollHeight;
      if (inCart) queue.children[draft.length - 2].querySelector(".lesson-skip").focus();
    }
    // Reuse the active filmstrip's data. Only draw a new suggestion when
    // the empty queue is on screen and the teacher has stopped typing.
    function feature(unit, rows, pending = false) {
      featured = unit;
      waiting = pending;
      captures = rows;
      drawFeature();
    }
    function drawFeature() {
      cancel?.();
      cancel = null;
      const card = queue.querySelector(".lesson-suggestion");
      if (!card || !d.open || draft.length) return;
      const unit = featured;
      card.hidden = !unit?.pair;
      card.replaceChildren();
      if (!unit?.pair || (!wide.matches && !d.classList.contains("queue-view"))) return;
      const [a,b,question,channels] = unit.pair;
      text("span","suggestion-name",card,unit.exp.title);
      text("strong","suggestion-question",card,question);
      if (!captures) {
        const progress = text("span","suggestion-status",card,"正在繪製分鏡…");
        if (waiting) return;
        const timer = setTimeout(() => {
          if (!card.isConnected || !d.open) return;
          cancel = requestRows(d, unit, rows => {
            cancel = null;
            feature(unit, rows);
          }, () => {
            cancel = null;
            progress.textContent = "分鏡暫時無法載入，仍可直接選節點。";
          });
        }, 220);
        cancel = () => clearTimeout(timer);
        return;
      }
      const frames = captures;
      const open = button(card,"suggestion-open","",() => compareFrames(d,unit,frames,0,open,{first:a-1,second:b-1,both:true}));
      open.setAttribute("aria-haspopup","dialog");
      for (const i of [a,b]) {
        const row = frames[i-1];
        const cell = make("span","suggestion-frame",open);
        const image = make("img","",cell);
        image.alt = ""; image.src = row.image;
        text("span","",cell,row.label);
        text("b","",cell,row.metrics[channels[0]] || row.reading);
      }
      text("span","suggestion-expand",open,"放大對照");
      button(card,"suggestion-add","＋ 加入兩格",() => addPair(unit));
    }
    d.refreshQueue = () => {
      paintQueue(); mark();
      notice.textContent = "備課清單已在另一個分頁更新。";
    };
    const live = c.api.index >= 0 && decode(location.hash);
    if (!live && !visiting && document.documentElement.lang !== "ja") {
      const guide = text("a", "lesson-guide", top, "12 單元示範課 ↗");
      guide.href = "lessons.html"; guide.target = "_blank"; guide.rel = "noopener";
    }
    if (live) button(top, "lesson-current", "＋ 加入目前節點", () => add(live), "加入目前節點與參數");
    if (visiting) button(top, "lesson-current", "回到我的清單", () => {
      visiting = false; draft = personal; position = -1;
      cleanup(); remember(); controls(c); grid.remove(); tabs.remove(); alert.remove(); notice.remove(); render(d, c);
    });
    function mark() {
      const counts = new Map();
      for (const item of draft) counts.set(item.hash, (counts.get(item.hash) || 0) + 1);
      for (const b of results.querySelectorAll(".lesson-add")) {
        const n = counts.get(b.dataset.key) || 0;
        b.classList.toggle("added", n > 0);
        b.textContent = n ? (n > 1 ? "×" + n : "✓") : "＋";
        b.setAttribute("aria-label", (n ? "再加入一次" : "加入清單") + " " + b.title);
      }
    }
    function move(i, delta) {
      const to = i + delta;
      if (to < 0 || to >= draft.length) return;
      [draft[i], draft[to]] = [draft[to], draft[i]];
      update("已移到第" + " " + (to + 1) + " " + "個");
      queue.children[to].querySelector(".lesson-skip").focus();
    }
    function paintQueue() {
      mine.textContent = heading.textContent = "演示順序" + " · " + draft.length;
      alert.textContent = visiting ? "這是分享清單，不會覆蓋自己的清單。" :
        temporary ? "無法存到裝置，離開前請複製清單連結。" : "";
      storageNote.textContent = alert.textContent ? "" : "自動儲存在本機。演示時可用 Page Up、Page Down 翻頁。";
      start.disabled = share.disabled = !draft.length;
      cancel?.(); cancel = null;
      queue.replaceChildren();
      if (!draft.length) {
        const empty = make("li", "lesson-empty", queue);
        make("div","lesson-suggestion",empty);
        text("span","lesson-invite",empty,"挑幾個節點排成一堂課。可以跨實驗，也可以重複加入。");
        drawFeature();
        const samples = [
          ["從自由落體到拋體", ["freefall:1", "freefall:2", "projectile:2", "projectile:3", "projectile:4"]],
          ["折射與全反射", ["snell:1", "snell:2", "snell:3", "critical-angle:1", "critical-angle:2"]],
          ["單擺與彈簧的能量轉換", ["pendulum:1", "pendulum:2", "spring:1", "spring:2", "shm-energy:2"]]
        ];
        text("strong", "lesson-samples", empty, "或從範例開始");
        for (const [name, keys] of samples) {
          const sample = keys.map(key => decode("#" + key.replace(":", "?teach=")));
          if (!sample.every(Boolean)) continue;
          button(empty, "lesson-sample", name, () => {
            draft.push(...sample);
            update("已加入" + " " + name);
            start.focus();
          });
        }
      }
      draft.forEach(({ unit, label, custom }, j) => {
        const li = make("li", "lesson-entry", queue);
        if (position === j) li.setAttribute("aria-current", "step");
        const skip = button(li, "lesson-skip", "", () => go(j));
        text("span", "lesson-num", skip, number(j + 1));
        const pair = make("span", "", skip);
        text("span", "lesson-exp", pair, unit.exp.title);
        text("strong", "", pair, label + (custom ? " · " + "自訂" : ""));
        const suffix = " " + number(j + 1) + " " + label;
        button(li, "lesson-shift", "↑", () => move(j, -1), "上移" + suffix).disabled = j === 0;
        button(li, "lesson-shift", "↓", () => move(j, 1), "下移" + suffix).disabled = j === draft.length - 1;
        button(li, "lesson-shift remove", "×", () => {
          draft.splice(j, 1);
          update("已移除" + " " + label);
          const next = queue.children[Math.min(draft.length - 1, j)];
          (next?.querySelector(".remove") || search).focus();
        }, "移除" + suffix);
      });
    }
    async function copy() {
      const url = new URL(location.protocol === "file:" ? window.PhysicsLabSite.siteUrl : location.href);
      url.hash = "prepare?list=" + encodeURIComponent(JSON.stringify(draft.map(item => item.hash)));
      if (url.hash.length > 50000) { notice.textContent = "清單太長，請分成較短的清單。"; return; }
      notice.replaceChildren();
      try { await navigator.clipboard.writeText(url.href); notice.textContent = "已複製清單連結"; }
      catch (e) {
        const input = make("input", "", notice);
        input.readOnly = true; input.setAttribute("aria-label", "清單連結"); input.value = url.href;
        input.focus(); input.select();
      }
    }
    function paint() {
      film.reset();
      notice.textContent = "";
      const words = search.value.trim().split(/\s+/).map(normalize);
      const term = normalize(search.value);
      results.replaceChildren(); results.scrollTop = 0;
      const matches = [];
      let count = 0;
      for (const unit of catalog.values()) {
        const { exp, mod, title, items } = unit;
        if (filter.value && filter.value !== mod.id) continue;
        const prefix = normalize(exp.title + mod.title + title);
        const found = items.map((item, i) => ({ ...item, i })).filter(it => words.every(w =>
          prefix.includes(w) || normalize(it.label + it.note).includes(w)));
        if (found.length) {
          // 例如搜「最高點」，Enter 應開在最高點，而非講解中提到它的發射前。
          const best = found.findIndex(it => normalize(it.label) === term || normalize(exp.title + it.label) === term);
          if (best > 0) found.unshift(...found.splice(best, 1));
          const rank = !term ? 0 : best >= 0 ? 3 : normalize(exp.title).includes(term) ? 2 :
            found.some(it => normalize(it.label).includes(term)) ? 1 : 0;
          matches.push({ unit, found, rank }); count += found.length;
        }
      }
      matches.sort((a, b) => b.rank - a.rank);
      feature(term || filter.value ? matches[0]?.unit : catalog.get(c.ctx.id) || matches[0]?.unit);
      status.textContent = count + " " + "個節點";
      if (!matches.length) text("p", "lesson-empty", results, "找不到符合的節點，請換個關鍵字或單元。");
      let at = 0;
      function batch() {
        const chunk = matches.slice(at, at + 16);
        at += chunk.length;
        for (const { unit, found } of chunk) {
          const block = make("div", "lesson-unit", results);
          const line = make("div", "lesson-caption", block);
          if (window.PhysicsLabVolumes?.has(unit.exp.id)) {
            const open = make("a","lesson-instrument",line);
            window.PhysicsWorkspace?.bind(open,unit.exp.id,{parts:true});
            open.setAttribute("aria-label","器材導覽"+" · "+unit.exp.title);
            const picture = make("img", "lesson-thumbnail", open);
            picture.loading = "lazy"; picture.alt = ""; picture.width = 80; picture.height = 48;
            picture.src = window.PhysicsLabSite.artwork(unit.exp.id);
          }
          text("h3", "", line, unit.exp.title);
          text("span", "", line, unit.title);
          if (unit.questions) {
            const startGuide = button(line, "lesson-guide-start", "分步講解", () => {
              position = -1; jump("#" + unit.exp.id + "?guide=start&teach=1"); remember();
            }, "分步講解" + " · " + unit.exp.title);
            startGuide.title = unit.questions[0];
          }
          const frames = button(line, "lesson-frames", "看分鏡", () => film.toggle(unit,block,frames));
          frames.setAttribute("aria-expanded","false"); frames.title = "看分鏡" + " · " + unit.exp.title;
          const strip = make("div", "lesson-strip", block);
          strip.id = "lesson-options-" + unit.exp.id;
          frames.setAttribute("aria-controls",strip.id);
          const note = text("p", "lesson-preview", block, found[0].note);
          for (const { label, i, note: explanation } of found) {
            const key = "#" + unit.exp.id + "?teach=" + (i + 1);
            const item = make("div", "lesson-option", strip);
            const target = button(item, "lesson-jump", label, () => { position = -1; jump(key); remember(); });
            target.title = explanation; target.setAttribute("aria-label", unit.exp.title + " · " + label);
            target.dataset.label = target.getAttribute("aria-label"); target.dataset.index = String(i);
            const plus = button(item, "lesson-add", "＋", () => add(decode(key)));
            plus.title = unit.exp.title + " · " + label; plus.dataset.key = key;
            item.onmouseenter = item.onfocusin = () => { note.textContent = explanation; };
          }
        }
        if (at < matches.length) {
          const more = button(results, "lesson-btn more", "顯示更多實驗", () => {
            const prev = more.previousElementSibling; more.remove(); batch();
            prev.nextElementSibling?.querySelector(".lesson-jump")?.focus();
          });
        }
        mark();
      }
      batch();
    }
    search.addEventListener("input", paint);
    search.addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.isComposing && !e.repeat) results.querySelector(".lesson-jump")?.click();
    });
    filter.addEventListener("change", paint);
    const shared = window.PhysicsLabSafe.frameLink(location.hash);
    const target = shared && catalog.get(shared.id);
    const valid = target?.items[shared.first] && target.items[shared.second];
    if (valid) search.value = target.exp.title;
    else if (location.hash.startsWith("#prepare?pair=")) issue="找不到這組分鏡，請重新選擇兩個節點。";
    paint(); paintQueue(); switchPane(!valid && (visiting || position >= 0));
    if (issue) { notice.textContent = issue; issue = ""; }
    if (valid) {
      const show = results.querySelector('.lesson-frames[aria-controls="lesson-options-'+shared.id+'"]');
      if (show) {
        show.focus();
        film.toggle(target, show.closest(".lesson-unit"), show, shared);
        return;
      }
    }
    if (position >= 0) queue.querySelector("[aria-current] .lesson-skip")?.focus();
    else if (!visiting && !window.matchMedia("(pointer: coarse)").matches) search.focus();
  }
  PL.teacherLesson = { configure, attach, exit };
})();
