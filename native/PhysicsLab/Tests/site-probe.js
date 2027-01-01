/* PhysicsLab • XCTest only. Inject into the .page world AFTER didFinish.
   Use a fresh .nonPersistent WKWebsiteDataStore. This code exercises real UI,
   including the normal save path, and never writes storage directly. */
(() => {
  "use strict";
  const PROTOCOL = "1.0";
  if (window.SiteProbe?.version === PROTOCOL) return true;
  const q = (selector, base = document) => base?.querySelector(selector);
  const all = (selector, base = document) => Array.from(base?.querySelectorAll(selector) || []);
  const shown = node => !!node?.isConnected && node.getBoundingClientRect().width > 0 &&
    node.getBoundingClientRect().height > 0 && !node.closest("[hidden],[inert]") &&
    node.ownerDocument.defaultView.getComputedStyle(node).visibility !== "hidden";
  const txt = node => node?.textContent?.trim() || "";
  const textOK = text => !!text && !/(?:NaN|undefined|Infinity|\[object Object\])/.test(text);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const now = () => performance.now(), sleepMs = n => new Promise(resolve => setTimeout(resolve,n));
  const primary = () => q("#sim-root");
  const series = () => window.PhysicsLabCurriculum?.modules?.flatMap(m => m.experiments.map(e => e.id))
    || window.ProbeLab?.catalog?.map(([id]) => id) || [];
  const act = (name, parent = document) => q('[data-action="' + name + '"]', parent);
  const item = (n, key, val) => all(n).find(el => el.dataset[key] === val);
  const size = el => {const r = el?.getBoundingClientRect();return [Math.round(r?.width || 0), Math.round(r?.height || 0)];};
  const get = key => JSON.parse(localStorage.getItem(key) || "null");
  const here = () => location.pathname.endsWith("/duo/index.html") ? "duo/index.html" : location.pathname.split("/").at(-1);
  const problems = [];
  const log = (message) => { if (problems.length < 60) problems.push(String(message).slice(0,190)); };
  window.addEventListener("error", e => {
    const resource = e.target;
    if (resource === window) log([e.message,e.filename?.split("/").at(-1),e.lineno].filter(Boolean).join(" "));
    else if (resource?.tagName === "SCRIPT" || resource?.rel === "stylesheet")
      log("resource " + String(resource.src || resource.href).split("/").slice(-3).join("/"));
  }, true);
  window.addEventListener("unhandledrejection", e => log(e.reason?.message || e.reason));
  let active = false, row, step, deadline;
  function stage(label) {
    step = label;
    if (now() > deadline) throw Error("Batch time budget exhausted. Retry with a smaller count.");
  }
  function insist(ok, message) {
    if (!ok) throw Error(message);
  }
  function clean(node, label) {insist(textOK(txt(node)), "Missing or invalid " + label);}
  function click(button, label = "") {
    const b = typeof button === "string" ? q(button) : button;
    insist(shown(b) && !b.disabled && b.getAttribute("aria-disabled") !== "true",
      "Missing, hidden or disabled control " + (label || (typeof button === "string" ? button : b?.dataset?.action || b?.className || "")));
    b.click();
    row.clicks++;
    return b;
  }
  function input(el, value) {
    insist(shown(el) && !el.disabled, "Missing or disabled field " + (el?.className || ""));
    el.value = String(value);
    for (const name of ["input","change"]) el.dispatchEvent(new el.ownerDocument.defaultView.Event(name, {bubbles:true}));
    row.inputs++;
  }
  async function wait(read, message, ms = 2500) {
    const end = Math.min(deadline, now()+ms);
    let v;
    do {
      v = read();
      if (v) return v;
      await sleepMs(16);
    } while (now() < end);
    // WebKit can coalesce the 16 ms timer during a cold start. Observe
    // the actual state once after that sleep before reporting a timeout.
    v = read();
    if (v) return v;
    throw Error("Timed out waiting for " + message);
  }
  const frames = async (n = 1) => {
    for (let i = 0; i<n; i++) await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error("Animation frame stalled. Make WKWebView visible.")), 4500);
      requestAnimationFrame(() => {clearTimeout(timer);resolve();});
    });
  };
  function fit() {
    const extra = document.documentElement.scrollWidth - innerWidth;
    insist(extra <= 3, "Horizontal page overflow +" + extra + " px");
  }
  function renderable(c, label) {
    const [w,h] = size(c);
    insist(shown(c) && c.width >= 80 && c.height >= 48 && w >= 110 && h >= 50,
      label + " missing or collapsed " + w + "x" + h);
    insist(textOK(c.getAttribute("aria-label") || c.getAttribute("aria-labelledby")), label + " not labelled");
  }
  const swatch = document.createElement("canvas");
  swatch.width = 108; swatch.height = 68;
  const pixels = swatch.getContext("2d", {willReadFrequently:true});
  function stamp(c) {
    pixels.clearRect(0,0,108,68);
    pixels.drawImage(c,0,0,108,68);
    const data = new Uint32Array(pixels.getImageData(0,0,108,68).data.buffer);
    let hash = 2166136261;
    const colors = new Set();
    for (const n of data) {hash = Math.imul(hash ^ n, 16777619); if(colors.size < 96) colors.add(n);}
    return {colors:colors.size,hash:(hash>>>0).toString(16)};
  }
  function painted(c, label) {
    renderable(c, label);
    const sample = stamp(c);
    insist(sample.colors >= 9, label + " looks blank (" + sample.colors + " sampled colors)");
    return sample.hash;
  }
  const saveKeys = id => ["pl-last-viewed","pl-progress","pl-path","pl-path-pair-"+id,"pl-path-explore-"+id,
    "pl-challenge-"+id,"probe-studio-v3-"+id,"duo2-state"].map(k=>localStorage.getItem(k));
  async function route(hash, ready, timeout=3600) {
    if (location.hash !== "#" + hash) {
      let changed = false;
      const moved = () => {changed=true;};
      addEventListener("hashchange", moved, {once:true});
      try {
        location.hash = "#" + hash;
        // Teacher pages may normalize the remaining query with preset values.
        await wait(() => changed,"hashchange #" + hash,8000);
      } finally {removeEventListener("hashchange",moved);}
    }
    await wait(ready, "#" + hash, timeout);
  }
  async function openIndex(id, mode) {
    stage("Open " + mode);
    const teacher = mode === "teacher", model = mode === "model";
    if (!teacher && document.body.classList.contains("stage-only"))
      await route("home", () => !document.body.classList.contains("stage-only"));
    const suffix = teacher ? "?teach=1" : "?step=try" + (model ? "&model=3d" : "");
    await route(id+suffix, () => primary()?.dataset.simId === id && q("canvas.sim-canvas",primary()) &&
      (teacher ? q(".moment-jump",primary()) : primary().dataset.step === "try" && !primary().classList.contains("is-exploring")));
    insist(!q(".sim-error,.step-fallback", primary()), "Simulation fallback");
    insist(!!window.PhysicsLab.get(id), "No registered simulation");
    const switches = all(".view3d-seg button", primary());
    if (!model) {
      if (switches.length && (primary()._lab3d?.busy || primary()._lab3d?.on)) click(switches[0],"2D diagram");
      await wait(() => !primary()._lab3d?.busy && !primary()._lab3d?.on, "2D diagram");
    } else {
      insist(switches.length === 2, "3D switch unavailable");
      if (!primary()._lab3d?.busy && !primary()._lab3d?.on) click(switches[1],"3D model");
    }
    await frames();
    if (!model) {
      stage("Render 2D");
      const c = q("canvas.sim-canvas",primary());
      row.frame = painted(c,"2D canvas"); row.size = size(c);
      row.readouts = all(".readout-value",primary()).length;
      insist(row.readouts>0,"No live readout fields");
    }
    fit();
    if (!model) {
      stage("Original lesson bridge");
      const trigger = teacher ? q(".lesson-investigate",primary()) : q("#exp-investigate");
      click(trigger,"Open investigation chooser");
      const box = q("dialog.investigate[open]");
      insist(!!box, "Investigation chooser did not open");
      await wait(() => window.PhysicsInquiryIndex?.get(id)?.[0] === txt(q("h2",box)), "Lesson-specific prompt");
      const links = all(".investigate-activities a,.investigate-nodes a",box);
      const routes = ["/try","/studio","/challenge/board","/teach/board/1","/teach/board/2","/teach/board/3"];
      insist(links.length === 6 && links.every((a,i) => a.hash === "#"+id+routes[i] &&
        a.pathname.endsWith("/missions.html") && a.search === "?view=3d"),"A link lost its experiment, mode or 3D setting");
      insist(box.scrollWidth <= box.clientWidth+1,"Chooser overflows");
      const pic = q("img",box);
      await pic.decode();
      insist(pic.naturalWidth > 0,"No instrument illustration");
      if (id==="photoelectric"){
        const steps=all(".investigate-optics a",box);
        insist(steps.length===11&&new Set(steps.map(a=>a.hash)).size===11&&steps.every(a=>a.hash.endsWith("&teach=1")),"Teacher scenes");
        insist(q(".investigate-dark",box).hash.endsWith(teacher?"&teach=1":"=dark"),"Initial role");
      }
      const extra = window.PhysicsApplicationIndex?.get(id);
      const scenes = all(".investigate-application a",box);
      insist(scenes.length === (extra ? 4 : 0),"Unexpected application count");
      if (extra) {
        const paths = ["/challenge","/teach/apply/1","/teach/apply/2","/teach/apply/3"];
        insist(scenes.every((a,i) => a.hash === "#"+id+paths[i] && a.dataset.application === id &&
          txt(a).includes(extra[i])),"Missing application or scene label");
        const sketch = q("img",scenes[0]);
        sketch.loading = "eager";
        await sketch.decode();
        insist(sketch.naturalWidth === 1600,"No application preview");
        row.applications = scenes.length;
      }
      row.destinations=links.length;
      row.prompt=txt(q("h2",box));
      click(q(".investigate-head button",box),"Close investigation chooser");
      await wait(() => !box.isConnected,"Close investigation chooser");
    }
  }
  function readings(root=primary()) {
    const values = all(".readout-value",root).map(txt);
    insist(values.length && values.some(Boolean) && values.every(x => !x || textOK(x)), "Missing or invalid readouts");
    return values.join("|");
  }
  function controls(root=primary()) {
    return all(".ctrl-slider input,.ctrl-stepper .stepper-val,.ctrl-select select,.ctrl-check input,.chip-row button",root)
      .map(x => x.type==="checkbox" ? x.checked : x.tagName==="BUTTON" ? x.getAttribute("aria-pressed") : x.value ?? txt(x));
  }
  async function teacher(id) {
    const before = saveKeys(id);
    await openIndex(id,"teacher");
    const root = primary();
    insist(document.body.classList.contains("stage-only"), "Teacher stage missing");
    const buttons = all(".moment-jump",root);
    row.nodes = buttons.length;
    insist(row.nodes >= 2, "Missing teaching nodes");
    const observed = new Set(), prompts = new Set();
    for (let i=0; i<buttons.length; ++i) {
      stage("Teacher node " + (i+1));
      const b = buttons[i];
      if (i || root._teacherMoments?.index !== i) click(b,step);
      await wait(() => root._teacherMoments?.index === i && b.getAttribute("aria-pressed")==="true",step);
      await frames();
      insist(all('.moment-jump[aria-pressed=true]',root).length === 1, "Ambiguous active teaching node");
      const note = q(".moments-note .moment-copy",root) || q(".moments-note",root);
      clean(note,"teaching cue");
      prompts.add(txt(note));
      const flip = q(".moment-flip",root);
      if (shown(flip)) {
        const cue = () => txt(q(".moments-note .moment-copy",root));
        const old = cue();
        click(flip);
        insist(cue() && cue() !== old,"Teaching question did not replace explanation");
        row.questions = (row.questions || 0)+1;
        prompts.add(cue());
        click(q(".moment-flip",root));
        insist(cue() === old,"Teaching explanation did not return");
      }
      const mark = painted(q("canvas.sim-canvas",root),step);
      observed.add(mark+" "+readings(root));
    }
    row.different = observed.size;row.cues = prompts.size;
    insist(observed.size >= 2 && prompts.size >= 2,"Teaching nodes did not update the model or the discussion");
    insist(same(before,saveKeys(id)), "Teacher navigation wrote student progress");
    fit();
  }
const visibleInputs = (selector, root = primary()) => all(selector,root).filter(x=>shown(x)&&!x.disabled);
  function changeField(root = primary()) {
    if (root.dataset.simId === "measurement-error") {
      // The first scene is already the ideal instrument. Use the prescribed
      // +2 mm offset, take the readings and expose the underlying difference.
      for (const label of [/未校零|ゼロ点未校正/, /一次補滿到建議次數|すすめる回数まで一度に測る/, /揭曉真值|本当の値を見る/]) {
        const b = visibleInputs("button", root).find(el => label.test(txt(el)));
        insist(b, "Missing metrology control " + label);
        click(b);
      }
      return "offset-samples";
    }
    const dial = visibleInputs(".ctrl-slider input[type=range],.ctrl-stepper input[type=range]",root)
      .find(r=>+r.max>+r.min);
    if (dial) {
      const before = dial.value;
      input(dial,Math.abs(+dial.max - +before) >= Math.abs(+dial.min - +before) ? dial.max : dial.min);
      insist(dial.value !== before, "Range did not move");
      return "slider";
    }
    const tap = visibleInputs(".stepper-btn,.chip-row [aria-pressed=false],.ctrl-check input",root)[0];
    if (tap) {click(tap);return "choice";}
    const select = visibleInputs(".ctrl-select select",root).find(s=>s.options.length>=2);
    if (select) {
      input(select,select.options[(select.selectedIndex+1)%select.options.length].value);
      return "select";
    }
    const other = visibleInputs(".sim-controls .btn-row button,.sim-transport-play",root)[0];
    if (other) {click(other);return "button";}
    throw Error("No operable experiment control");
  }
  async function tryIt() {
    stage("Change physical input");
    const root = primary(), c = q("canvas.sim-canvas",root);
    const initial = controls(), display = readings();
    const ends = visibleInputs(".path-end");
    if (ends.length>1) {
      row.control = "endpoints";
      const stamps = new Set(), answers = new Set();
      for (const b of ends) {
        click(b);
        await frames();
        stamps.add(painted(c,"experiment")); answers.add(readings());
      }
      row.readingChanged = answers.size > 1;
      row.frameChanged = stamps.size > 1;
      insist(row.readingChanged || row.frameChanged,"Endpoint comparison did not update the instrument");
    } else {
      row.control = changeField(root);
      await frames(2);
      row.frameChanged = row.frame !== painted(c, "adjusted experiment");
      row.readingChanged = readings() !== display;
      insist(row.frameChanged || row.readingChanged || !same(controls(),initial), "No change in experiment");
    }
  }
  async function compareFrames() {
    const open = q(".study-open",primary());
    if (!shown(open)) return;
    stage("Compare two observed frames");
    click(open);
    const dialog = q("dialog.study-compare[open]");
    const stills = all(".study-still canvas",dialog);
    insist(stills.length === 2 && stills.every(shown),"Two observations were not visible");
    const [a,b] = stills.map(stamp);
    insist(a.colors > 8 && b.colors > 8, "Blank observation");
    row.pair = a.hash===b.hash ? "same" : "different";
    const split = q(".study-frame-split",dialog);
    if (shown(split)) {
      click(split);
      const x = q(".study-curtain",dialog);
      input(x,35);
      insist(+x.value===35 && x.getAttribute("aria-valuetext")?.includes("35"),"Comparison curtain did not move");
    }
    click(q(".study-close",dialog));
    await wait(()=>!dialog.isConnected,"close comparison");
  }
  function answerCheckpoint(record) {
    // Exercise the visible answer controls only. This is a UI reachability
    // sweep; correctness of the physics itself is checked separately.
    const scale = q(".study-estimate");
    const choices = all(".study-choice");
    if (!scale && !choices.length) return;
    insist(record.disabled, "Observation accepted before evidence check");
    const options = scale ? Array.from({length:Math.round((+scale.max- +scale.min)/ +scale.step)+1},(_,n)=> +scale.min+n* +scale.step) : choices;
    insist(options.length <= 500, "Invalid estimate slider");
    for (const option of options) {
      if (scale) input(scale, +option.toPrecision(10)); else click(option);
      if (!record.disabled) break;
    }
    insist(!record.disabled && q(".study-verdict.is-solved"), "No reachable evidence answer");
    row.gates++;
  }
  async function explore(id, options) {
    const book = () => get("pl-path-explore-"+id);
    stage("Open guided exploration");
    click(".path-explore-entry");
    await wait(()=> primary()?.dataset.simId===id && q("#sim-root.is-exploring .explore-panel"),"exploration panel");
    await frames();
    const total = all(".explore-track button").length;
    insist(total>=2,"No guided stages");
    row.stages = total;row.gates=0;
    const existing = book();
    insist(!existing?.rows?.length, "Exploration already recorded. Use a new nonpersistent data store.");
    for (let i=0; i<total; i++) {
      stage("Explore " + (i+1));
      const steps = all(".explore-track button");
      insist(steps[i].hasAttribute("aria-current") && steps.slice(i+1).every(b=>b.disabled), "Stage gate is open early");
      const picks = visibleInputs(".explore-actions .explore-pick");
      const record = q(".explore-record");
      insist(record?.disabled, "Can record an unseen condition");
      if (picks.length>1 && !i) {
        click(picks.at(-1));
        insist(record.disabled, "A different condition could be recorded");
      }
      click(picks.length>1?picks[i]:picks[0],"condition");
      const peaks = all(".explore-peak");
      if (peaks.length > 1 && !peaks.some(b=>b.getAttribute("aria-pressed")==="true")) {
        const middle = Math.floor(peaks.length/2);
        click(peaks[middle]);insist(record.disabled,"Single fringe accepted as distance");
        click(peaks[middle+1]);insist(q(".explore-bracket")?.getAttribute("d"),"Fringe bracket missing");
      }
      if (!row.pair && options.pairs !== false) await compareFrames();
      stage("Record " + (i+1));
      answerCheckpoint(record);
      click(record,"save observation");
      const saved = book();
      insist(saved?.rows?.length === i+1 && saved.rows[i].cells?.length &&
        q(".explore-thought input") && q(".explore-table tbody tr"), "Observation not saved and shown");
      click(".explore-next");
      await frames();
    }
    stage("Transfer question and feedback");
    const [question,right,wrong,hint] = window.PhysicsLab.exploreChecks[id];
    const answers = all(".explore-check button");
    insist(answers.length===2 && txt(q(".explore-panel .path-title"))===question,"Wrong follow-up question");
    click(answers.find(n=>txt(n)===wrong),"distractor");
    insist(txt(q(".explore-status"))===hint && !book().solved && !q(".explore-success"),"Incorrect feedback or premature pass");
    click(answers.find(n=>txt(n)===right),"correct response");
    insist(book()?.solved && shown(q(".explore-success")),"Exploration completion not saved");
    const link = q("a.explore-exit");
    insist(link?.hash === "#"+id && link.pathname.endsWith("/duo/index.html"),"Missing onward challenge");
    row.solved = true;
    fit();
  }
  async function student(id,options) {
    await openIndex(id,"student");
    await tryIt();
    await explore(id,options);
  }

  async function model(id) {
    await openIndex(id,"model");
    stage("Render 3D scene");
    const root = primary();
    const dedicated = !!window.PhysicsLabScenes?.[id];
    const c = await wait(()=>q(dedicated ? ".lab3d-canvas" : '.board-volume[data-ready=true] .viewport canvas',root),"3D canvas",4600);
    await frames(2);renderable(c,"3D");
    row.engine = c.dataset.engine;
    row.size = size(c);row.type = dedicated ? "scene" : "board";
    insist(row.engine, "Rendering engine missing");
    if (row.engine==="cpu") row.frame=painted(c,"3D CPU image");
    // WebGL's default framebuffer is not guaranteed to survive presentation.
    // Validate the renderer, geometry and projected controls instead of reading
    // a possibly cleared buffer as a false negative.
    const segment = all(".view3d-seg button",root);
    insist(segment[1].getAttribute("aria-pressed")==="true","View switch is not on 3D");
    const label = q(".view3d-parts",root);
    if (shown(label) && label.getAttribute("aria-pressed") !== "true") click(label);
    await frames();
    const marks = () => all("button[data-axis]",root).filter(n=>!n.disabled&&shown(n));
    stage("Find a projected instrument");
    let candidates = marks();
    const camera = (name) => {
      const target = q('[data-view="'+name+'"],[data-action="camera-'+name+'"]',root) ||
        q('.view3d-cams [data-view]:not(.is-on)',root);
      const menu = q(".view3d-menu",root);
      if (!shown(target) && shown(menu)) click(menu);
      click(target,"camera " + name);
      if (shown(menu) && menu.getAttribute("aria-expanded")==="true") click(menu);
    };
    if (!candidates.length) {
      camera("front");
      await frames(3);
      candidates=marks();
    }
    row.adjustable = candidates.length;
    const prior = controls(root);
    if (candidates.length) {
      const b = candidates[0]; row.axis=b.dataset.axis;
      stage("Fine adjustment " + row.axis);
      click(b);
      const dialog = await wait(()=>q("dialog.lesson-adjust[open]"),"instrument adjustment");
      const old = txt(q("output",dialog));
      const range = q("input",dialog);
      if (range) {
        input(range,(+range.value - +range.min < +range.max - +range.value) ? range.max : range.min);
      } else click(q('.axis-options [aria-pressed=false]',dialog),"alternate option");
      insist(txt(q("output",dialog))!==old,"Draft value did not change");
      insist(same(controls(root),prior),"Draft applied before confirmation");
      click(act("apply",dialog));
      await frames(2);
      insist(!dialog.open && (!same(controls(root),prior) || !b.isConnected || !b.title.includes(old)), "Instrument change not committed");
      row.committed = true;
    }
    stage("Change camera and return to 2D");
    const changed = controls(root);
    camera("side");
    await frames();
    insist(same(changed,controls(root)), "Camera altered settings");
    click(segment[0]);
    await wait(()=>!root._lab3d?.on && !q(".lab3d-canvas,.board-volume .viewport canvas",root),"close 3D view");
    await frames();
    row.flat = painted(q("canvas.sim-canvas",root),"2D after 3D");
    insist(same(controls(root),changed),"Lost instrument settings on switching back");
    fit();
  }
function keyOn(element, key, shiftKey=false) {
    element.dispatchEvent(new KeyboardEvent("keydown",{key,shiftKey,bubbles:true,cancelable:true}));
    row.keys=(row.keys||0)+1;
  }
  function nudgePath(button, ctrl, target) {
    click(button);
    const pos = [Math.round(ctrl.x),Math.round(ctrl.y)];
    for (let j=1; j<target.length; j+=2) {
      for (let d=0;d<2;d++) {
        const dest = target[j+d];
        while(pos[d]!==dest) {
          const shift = Math.abs(dest-pos[d])>=10;
          const direction = dest>pos[d]?1:-1;
          keyOn(button,(d===0 ? ["ArrowLeft","ArrowRight"] : ["ArrowUp","ArrowDown"])[direction===1?1:0],shift);
          pos[d]+=direction*(shift?10:1);
        }
      }
      if(ctrl.trace && j+2<target.length)keyOn(button," ");
    }
    keyOn(button,"Enter");
  }
  function operateStudio(board, button, ctrl, action, view, expected) {
    if (ctrl.kind!=="drag") {
      click(button,action[0]);
      return;
    }
    const S=window.ProbeLab.studio;
    const r=board.getBoundingClientRect();
    insist(shown(board) && r.width>=140,"Collapsed apparatus");
    const pointerId=901;
    const points=[];
    function pointer(name,x,y) {
      const e = new PointerEvent("pointer"+name,{
        pointerId,pointerType:"touch",isPrimary:true,bubbles:true,cancelable:true,button:0,buttons:name==="up"?0:1,
        clientX:r.x+x*r.width/480,clientY:r.y+y*r.height/240
      });
      // Detect WebKit integer pointer coordinates before choosing a drag.
      const offset=Number.isInteger(e.clientX)&&Number.isInteger(e.clientY)?.5:0;
      if(name==="move")points.push(...S.pointer(ctrl,[(e.clientX+offset-r.x)*480/r.width,(e.clientY+offset-r.y)*240/r.height]));
      return e;
    }
    const sequence = [pointer("down",ctrl.x,ctrl.y)];
    for(let j=1;j<action.length;j+=2)sequence.push(pointer("move",action[j],action[j+1]));
    sequence.push(pointer("up",action.at(-2),action.at(-1)));
    const actual = S.act(view,[ctrl.key,...points]);
    if(!actual || !S.same(actual,expected) || !sequence[0].isPrimary) {
      nudgePath(button,ctrl,action);
      return;
    }
    // A script-created pointer has no hardware capture session. Only suppress
    // capture for this id on this element for the synchronous dispatch sequence.
    // No simulation, persistence or grading function is replaced.
    const own = Object.getOwnPropertyDescriptor(board,"setPointerCapture");
    const native = board.setPointerCapture;
    try {
      board.setPointerCapture=function(id){if(id!==pointerId)return native.call(this,id);};
      for(const e of sequence)board.dispatchEvent(e);
    } finally {
      if(own)Object.defineProperty(board,"setPointerCapture",own);
      else delete board.setPointerCapture;
    }
    row.drags=(row.drags||0)+1;
  }
  // Use the measurements just earned through the student UI as the oracle.
  // Only the two cue buttons change the route. Projection is local to the
  // current node, leaving room for the original timeline checks in a 12-lab class.
  async function studioPair(spec, saved, markers, previous) {
    const S=window.ProbeLab.studio, data=spec.evidence, timeline=S.timeline(spec);
    stage("Predict from the first observation");
    insist(textOK(data?.ask) && txt(q(".observation>p"))===data.ask,"Missing prediction question");
    const pair=[data.first,data.second].map(token=>{
      const {chapter,index,changed}=timeline.seek(token);
      const entry=saved.steps[index];
      insist(chapter && !changed && entry && !entry.earlier && timeline.token(index)===token,"Invalid observation "+token);
      const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
      const view=S.frame(spec,entry.state,svg);
      insist(!view.archive && textOK(view.reading) && svg.childElementCount,"No current observation "+token);
      return {index,reading:view.reading,drawing:svg.innerHTML};
    });
    const [a,b]=pair;
    insist(a.index<b.index && a.reading!==b.reading,"Expected two distinct observations in order");
    // Keep the original spacing, including an empty route before the first move.
    const selected=v=>markers[v.index]?.getAttribute("aria-pressed")==="true" && q("#studio-reading")?.textContent===v.reading;
    click(act("predict-node"));
    await wait(()=>shown(q(".observation-baseline")) && selected(a),"first measurement");
    insist(shown(q(".observation>p")) && q(".observation-reading")?.textContent===a.reading,"Wrong prediction evidence");
    insist(q(".maker .brief")?.hidden && !q(".maker.solved,.observation .paired,.paired[open],.pair-expand,.pair-open,.pair-projector"),
      "Prediction exposed the goal or comparison");
    insist(q("#live")?.textContent===a.reading+" · "+data.ask,"Unexpected prediction announcement");
    stage("Compare both measured frames");
    click(act("compare-nodes"));
    await wait(()=>selected(b) && shown(act("enlarge-0")) && q(".observation .paired[open]"),"paired measurements");
    const cells=all(".observation .pair-grid>div");
    insist(cells.length===2 && pair.every((v,i)=>shown(cells[i]) && q(".pair-reading",cells[i])?.textContent===v.reading &&
      q("svg",cells[i])?.innerHTML===v.drawing),"Wrong comparison image or value");
    stage("Enlarge, switch and close the comparison");
    const address=location.href, opener=click(act("enlarge-0"));
    const panel=await wait(()=>q(".pair-projector[open]"),"enlarged observations");
    const cards=all(".projection-grid>section",panel);
    insist(cards.length===2 && txt(q(".projection-body>p",panel))===data.ask,"Wrong enlarged comparison");
    function inspect(i) {
      const card=cards[i], image=q("svg",card);
      insist(shown(image) && !shown(cards[1-i]) && act("project-"+i,panel)?.getAttribute("aria-pressed")==="true",
        "Wrong projected frame "+i);
      insist(image.innerHTML===pair[i].drawing && q(".projection-reading",card)?.textContent===pair[i].reading &&
        txt(q("h3",card))===String(i+1)+txt(q("strong",cells[i])),"Changed observation on enlargement");
      const r=image.getBoundingClientRect();
      insist(r.width>size(q("svg",cells[i]))[0] && Math.abs(r.width-2*r.height)<2 && card.scrollWidth<=card.clientWidth+1,
        "Clipped or undersized enlarged observation");
      return r;
    }
    const first=inspect(0);
    click(act("project-1",panel));
    const second=inspect(1);
    insist(["x","y","width","height"].every(k=>Math.abs(first[k]-second[k])<1),"A/B projection moved");
    keyOn(act("project-1",panel),"ArrowLeft");
    inspect(0);
    click(act("close-projection",panel));
    await wait(()=>!q(".pair-projector") && document.activeElement===opener,"projection close and focus return");
    insist(location.href===address && selected(b) && q(".observation .paired[open]"),"Projection changed the teacher node");
    insist(S.raw(spec.id)===previous && same(S.load(spec).proof,saved.proof),"Observation altered the student's proof");
    row.pair=[a.index,b.index];
    row.projection=[Math.round(first.width),Math.round(first.height)];
  }
  async function studio(id, options) {
    const S=window.ProbeLab.studio, spec=S.labs.get(id);
    stage("Open makerspace");
    insist(spec?.example?.length,"Missing reference demonstration");
    await route(id+"/studio",()=>q(".maker:not(.demo-mode) #studio-plane") && txt(q(".maker h1"))===spec.title);
    const board=q(".maker .apparatus"), svg=q("#studio-plane");
    if(shown(act("volume-close")))click(act("volume-close"));
    await frames();
    insist(shown(board)&&svg.childElementCount>0,"No apparatus drawing");
    row.size=size(board);row.phases=spec.stages.length;
    const load=()=>S.load(spec);
    insist(load().steps.length===1 && !load().proof && !q(".maker.solved"), "Use an empty studio record");
    insist(!q(".observation,.observation-invite,.pair-projector,.pair-expand"),"Early demonstration in student mode");
    const hint=act("hint");
    click(hint);insist(hint.getAttribute("aria-pressed")==="true","Hint did not open");clean(q("#studio-reason"),"hint");
    click(hint);
    if(options.studio3d!==false) {
      stage("Inspect studio model");
      click(act("volume"));
      const c=await wait(()=>q('.volume[data-ready="true"] .viewport canvas'),"studio instrument",3800);
      await frames();
      renderable(c,"3D workshop");
      row.engine=c.dataset.engine;
      row.labels=all(".volume button.instrument-mark").filter(shown).length;
      insist(row.labels>0,"No workshop part labels");
      click(act("volume-close"));
      await wait(()=>shown(board),"return to workshop");
    }
    let state=spec.initial, phase=0;
    const example=spec.example;
    for (let index=0;index<example.length;index++) {
      const a=example[index];
      stage("Studio action "+(index+1)+"/"+example.length+" "+a[0]);
      const view=S.frame(spec,state), control=view.controls.get(a[0]);
      const button=item(".maker .tool","tool",a[0]);
      insist(control?.apply && shown(button)&&!button.disabled,"Reference tool is unavailable");
      const expected=S.act(view,a);
      insist(expected,"Invalid example action");
      operateStudio(board,button,control,a,view,expected);
      const observed=load();
      insist(observed.steps.length===index+2 && S.same(expected,observed.steps.at(-1).state),
        "Recorded action differs from the physical example ("+control.kind+")");
      insist(index===example.length-1 || !observed.proof,"Early pass during exploration");
      state=expected;
      clean(q("#studio-reading"),"apparatus reading");
      if (a[0]==="@next") {
        phase++;
        insist(txt(q(".maker .brief"))===spec.stages[phase].goal,"Wrong goal after checkpoint");
        insist(txt(q(".pair-reading"))===view.reading && !q(".paired")?.hidden,"Checkpoint did not preserve evidence");
        insist(!q(".advance"),"Checkpoint can be skipped");
        await frames();
      }
    }
    const saved=load(),proof=saved.proof;
    row.actions=example.length;
    insist(phase+1===row.phases && proof?.length===example.length && q(".maker.solved") && svg.childElementCount,"No verified hands-on result");
    insist(q(".field-onward")?.hash==="#"+id+"/transfer","Missing next scenario");
    fit();
    const previous=S.raw(id);
    if (options.demo!==false) {
      stage("Open studio teacher timeline");
      await route(id+"/demo",()=>q(".maker.demo-mode .node-switch"));
      const markers=all(".maker [data-node]");
      row.demoNodes=markers.length;
      insist(markers.length===example.length+1 && all(".maker .phase-jump").length===row.phases,"Incomplete demo timeline");
      await studioPair(spec,saved,markers,previous);
      stage("Open studio teacher timeline");
      click(act("choose-node"));
      const dialog=q(".demo-map[open]");
      insist(all(".cue-steps button",dialog).length===markers.length,"Incomplete demo map");
      click(act("jump-"+example.length,dialog));
      insist(q(".maker.solved") && act("next-node")?.disabled && markers.at(-1).getAttribute("aria-pressed")==="true","Cannot reveal final demo");
      click(act("previous-node"));
      insist(!q(".maker.solved") && markers.at(-2).getAttribute("aria-pressed")==="true","Cannot return to pre-reveal step");
      click(act("next-node"));
      insist(q(".maker.solved") && q(".field-onward")?.hash==="#"+id+"/teach-field/1/start","Teacher next step incorrect");
      insist(S.raw(id)===previous,"Demonstration altered the student's record");
    }
    row.solved=true;
  }
function proposal(B,plan) {
    // The oracle only chooses values using the selected sample's own plan.
    // It never assigns the lesson's state. Submit through the real controls.
    const answer=B.start(plan);
    insist(!plan.judge(answer.slice()).ok,"Untouched drawing passed");
    const size=plan.axes.reduce((s,k)=>s*(k.last+1),1);
    insist(size<=2500000,"Unbounded verification search");
    for(let n=0;n<size;n++) {
      if (!(n%4096) && now()>deadline) throw Error("Verification search timeout");
      let k=n;
      for(let i=0;i<answer.length;i++) {
        const levels=plan.axes[i].last+1;
        answer[i]=k%levels; k=Math.floor(k/levels);
      }
      if (plan.judge(answer.slice()).ok) return answer.slice();
    }
    throw Error("No accepted answer for shown readings");
  }
  // Revisit the same meter as a teacher and as a pupil. The sample is
  // genuine and has passed the first rubric. Solve the new problem using
  // only the visible controls. No answer goes into the initial record.
  async function application(id) {
    const K=window.ProbeLab,B=K.inquiry,C=K.consequence,m=K.cases.get(id);
    const key=K.storeKey(m,false),record=()=>get(key);
    const [title,...names]=window.PhysicsApplicationIndex.get(id);
    stage("Take measurements for the new instrument");
    await route(id+"/challenge",()=>act("measure") && q(".application-goal"));
    const s=record(),sample=C.demo(m,s.round,s.v);
    insist(!s.rows.length && !s.done && act("verify").disabled,"Use a fresh meter record");
    // Read the selected peak last. Pair selections follow the recorded order.
    const keys=m.kind==="E"?[sample.cursor-1,sample.cursor+1,sample.cursor]:sample.rows;
    for(const k of keys){
      const r=K.read(m,s.v,k);
      click(act("axis-x-"+r.i));
      if(K.two(m))click(act("axis-z-"+r.j));
      click(act("measure"));
      insist(act("measure").disabled,"Repeated measurement accepted");
    }
    if(m.kind==="B")click(act("axis-candidate-"+s.v));
    click(act("verify"));
    insist(record().certified && !record().done && K.grade(m,record())==="apply","Meter bypassed the application");
    const original=localStorage.getItem(key);
    const faces=new Set();
    for(let r=0;r<3;r++){
      stage("Classroom instrument "+(r+1));
      const link="#"+id+"/teach/apply/"+(r+1);
      await route(link.slice(1),()=>q('.application-nodes [aria-current="step"]')?.hash===link && act("inquiry-check"));
      insist(txt(q("h1"))===title && txt(q('.application-nodes [aria-current="step"]')).includes(names[r]),"Classroom scene");
      clean(q("#inquiry-task"),"application brief");
      const svg=q(".inquiry-frame>svg");
      insist(shown(svg)&&size(svg)[0]>=160 && all(".inquiry-sources li").length>=2,"Missing example readings");
      faces.add(txt(q("#inquiry-task"))+" "+txt(q("#inquiry-current"))+" "+txt(q("#inquiry-ink")));
      click(act("inquiry-check"));
      insist(shown(q(".inquiry-result.warning")),"Unchanged apparatus passed");
      insist(localStorage.getItem(key)===original,"Projection wrote a pupil record");
    }
    insist(faces.size===3,"Repeated example");
    row.stations=faces.size;
    stage("Resume the pupil's application");
    await route(id+"/challenge",()=>act("inquiry-check") && !q(".application-nodes"));
    const plan=C.open(m,record()).plan,answer=proposal(B,plan),start=B.start(plan);
    insist(same(record().answer,start) && !record().tried,"Retained teacher drawing");
    click(act("inquiry-check"));
    insist(!record().done && same(record().tried,start) && shown(q(".inquiry-result.warning")),"First attempt accepted");
    if (!q(".inquiry-fine").open) click(act("inquiry-fine"));
    answer.forEach((v,i)=>{
      if(v===start[i])return;
      const control=act("inquiry-axis-"+i);
      input(control,v);
      insist(control.getAttribute("aria-valuetext")===String(plan.axes[i].label(v)),"Axis label disagrees with selection");
    });
    insist(!record().done && same(record().answer,answer),"Answer lost or marked complete too early");
    click(act("inquiry-back"));
    insist(shown(q(".meter-face")),"Cannot review original meter");
    click(act("inquiry-open"));
    click(act("inquiry-check"));
    const proof=K.restore(m,record());
    insist(proof.done && proof.certified && same(proof.earlier,start) && K.grade(m,proof)==="won","Result lost on restore");
    clean(q(".inquiry-result"),"application explanation");
    fit();
    row.solved=true;
  }
  async function inquiry(id, options) {
    const kit=window.ProbeLab, B=kit.inquiry, m=kit.cases.get(id);
    const store=B.key(m), record=()=>get(store);
    const other = ()=>[true,false].map(free=>localStorage.getItem(kit.storeKey(m,free)));
    const initial=other();
    stage("Open measurement challenge");
    await route(id+"/challenge/board",()=>B.jobs.has(id) && q(".mission .inquiry-intro") && (act("measure") || act("inquiry-check")));
    insist(!record()?.rows?.length,"Measurement already present. Use a fresh data store.");
    const digits=()=>all(".readings .meter:not(.target) .digit").map(txt);
    const blind=()=>insist(digits().length===m.y.length && digits().every(s=>s==="—"),"Result revealed before measuring");
    insist(!act("inquiry-open") && !act("inquiry-check") && q(".inquiry-guide[data-phase=setup]"),"Can draw before collecting readings");
    const v=record().v;
    const keys=B.example(m,v);
    insist(keys?.length>=2,"No suitable measurement pair");
    row.variant=v; row.measured=0;
    const ready=()=>q('.meter-space [data-ready="true"] .viewport canvas');
    if (act("apparatus")?.getAttribute("aria-pressed")!=="true")click(act("apparatus"));
    const canvas=await wait(ready,"3D meter",4200);
    await frames(2);
    renderable(canvas,"3D instrument");
    row.engine=canvas.dataset.engine;
    const mark=()=>q('.meter-space button[data-tool="read"]');
    await wait(()=>shown(mark()),"3D reading control");
    blind();
    for (let i=0;i<keys.length;i++) {
      stage("Measurement " + (i+1));
      const data=kit.read(m,v,keys[i]);
      click(act("axis-x-"+data.i));
      if(kit.two(m))click(act("axis-z-"+data.j));
      blind();
      if(!i) {
        await frames();
        click(mark(),"instrument readout");
      } else click(act("measure"),"measure");
      row.measured++;
      const saved=record();
      insist(same(saved.rows,keys.slice(0,i+1)) && act("measure")?.disabled,"Reading not recorded exactly once");
      insist(same(digits(),data.values),"Wrong meter values");
      if (!i) {
        click(act("diagram"));
        await frames();
        insist(shown(q(".display svg")) && q(".display svg").childElementCount>0,"Missing measured projection");
        insist(same(digits(),data.values),"2D changed the saved reading");
        click(act("pin"));
        insist(shown(q(".reference-reading")),"No reference to compare");
      }
    }
    click(act("chart"));
    await frames();
    insist(q(".plot")?.childElementCount && same(record().rows,keys),"No measurement chart");
    stage("Open evidence board");
    const {plan}=B.open(m,v,keys);
    const start=B.start(plan), answer=proposal(B,plan);
    click(act("inquiry-open"));
    const svg=q(".inquiry-frame>svg");
    insist(shown(svg)&&size(svg)[0]>=160 && svg.childElementCount>0 && all(".inquiry-sources li").length===plan.keys.length,
      "Incomplete evidence board");
    row.size=size(svg);row.axes=plan.axes.length;
    clean(q("#inquiry-task"),"drawing prompt");
    click(act("inquiry-hint"));
    clean(q(".inquiry-board .hint"),"drawing hint");click(act("inquiry-hint"));
    stage("Reject an untested drawing");
    click(act("inquiry-check"));
    insist(!record().done && same(record().tried,start) && shown(q(".inquiry-result.warning")),"First attempt accepted");
    const fine=q(".inquiry-fine");
    if (!fine.open)click(act("inquiry-fine"));
    function set(i,value) {
      const range=act("inquiry-axis-"+i);
      input(range,value);
      insist(range.getAttribute("aria-valuetext")===String(plan.axes[i].label(value)),"Axis label disagrees with selection");
    }
    const slot=start.findIndex((v,i)=>v!==answer[i]);
    set(slot,answer[slot]);
    click(act("inquiry-undo"));
    insist(same(record().answer,start),"Undo did not restore original");
    stage("Revise with recorded evidence");
    answer.forEach((k,i)=>{if(start[i]!==k)set(i,k);});
    insist(!record().done && same(record().answer,answer),"Premature pass or lost setting");
    click(act("inquiry-back"));
    insist(shown(q(".meter-face")),"Lost instrument on return");
    click(act("inquiry-open"));
    insist(same(record().answer,answer),"Drawing lost after viewing instrument");
    click(act("inquiry-check"));
    const solved=B.restore(m,record());
    insist(solved?.done && same(solved.earlier,start) && q(".field-onward")?.hash==="#"+id+"/transfer","Proof did not survive regrading");
    clean(q(".inquiry-result"),"drawing explanation");
    if(options.paper!==false) {
      stage("Open evidence journal");
      click(act("inquiry-paper"));
      const paper=q(".inquiry-paper[open]");
      insist(paper?.querySelector("textarea") && all("figure",paper).length===2,"Missing evidence or prior attempt");
      insist(paper.scrollWidth <= paper.clientWidth+2,"Cropped journal");
      click(act("journal-close"));
      row.paper=true;
    }
    insist(same(other(),initial),"Overwrote practice or original challenge");
    row.solved=true;
    fit();
  }
// These 11 authored challenges are not scalar-target tasks. Wait for the
  // actual observations (and the current run's UI) instead of sleeping an
  // assumed physics duration or assigning any scene state.
  async function playObservation(id,task,lab,doc,settle) {
    const controls=".sim-controls ";
    const press = async (label) => {
      const b = visibleInputs(controls+"button",doc).find(el=>label.test(txt(el)));
      click(b,String(label));
      await settle();
    };
    const set = async (label,x) => {
      const node=visibleInputs(controls+'input[type="range"]',doc).find(el=>label.test(el.getAttribute("aria-label")));
      insist(node,"Missing setting " + String(label));
      input(node,x);
      insist(Math.abs(+node.value-x)<1e-7,"Control range for "+label+" changed");
      await settle();
    };
    const data=()=>all(".trial-observations td").map(txt).filter(x=>x && x!=="—");
    const sample=async n=>{
      stage("Observation "+n);
      await wait(()=>data().length>=n,"evidence row " + n,4800);
      if (n<2)insist(q("#btn-check")?.disabled,"A single sample bypassed the comparison");
    };
    const play=async()=>{
      const b=q(".sim-transport-play",doc);
      if(b?.getAttribute("aria-pressed")!=="true")click(b,"run simulation");
      await settle();
    };
    const speed=q(".sim-speed-btn[data-speed='2']",doc);
    if (shown(speed))click(speed);
    const fire=/^(發射|発射)$/;
    const send=/^(施力|加える力)$/;
    const evidenceColumn=x=>Number.parseFloat(x.replace(/−/g,"-"));
    switch (id) {
      case "measurement-error":
        await press(/未校零|ゼロ点未校正/);
        await press(/一次補滿到建議次數|すすめる回数まで一度に測る/);
        await sample(1);
        await press(/揭曉真值|本当の値を見る/);
        await sample(2);
        break;
      case "inertia":
        await set(/摩擦係[數数]/,0);
        await press(/^(推一下|押す)$/);
        await sample(2);
        insist(data().every(s=>evidenceColumn(s)===8),"Frictionless speed changed");
        break;
      case "collision2d":
        await press(fire);await sample(1);
        await set(/瞄準參數|衝突パラメータ/,0.6);
        await press(fire);await sample(2);
        await set(/質量比/,2);await press(fire);await sample(3);
        insist(data().slice(0,2).every(v=>evidenceColumn(v)===90) && Math.abs(evidenceColumn(data()[2])-90)>3,
          "Scattering angles not distinguished");
        break;
      case "recoil":
        await press(fire);await sample(1);
        await set(/砲身質量|砲身の質量/,30);
        await press(fire);await sample(2);
        insist(same(data().map(evidenceColumn),[1.5,0.8]),"Wrong recoil samples");
        break;
      case "ballistic-pendulum":
        await press(fire);await sample(1);
        await set(/子彈質量|弾丸の質量/,0.02);await press(fire);await sample(2);
        insist(data().map(evidenceColumn).every((x,i)=>Math.abs(x-[.5,.99][i])<.015),"Energy fraction changed");
        break;
      case "work-energy":
        await press(/阻力設為\s*0|抵抗を\s*0\s*にする/);
        await set(/施力 F|加える力 F/,20);await press(send);await sample(1);
        await set(/施力 F|加える力 F/,5);
        insist(q("#btn-check")?.disabled,"A changed force counted as a second run");
        await press(send);await sample(2);
        insist(same(data().map(evidenceColumn),[8.94,17.89]),"Incorrect velocities after 16 m");
        break;
      case "heat-engine-principle": {
        await set(/酒精燈加熱功率|アルコールランプの加熱の強さ/,100);
        await play();await sample(2);
        const [before,after]=data().map(evidenceColumn);
        insist(before>after && after>0,"No energy lost at release");
        break;
      }
      case "lens-displacement":
        await set(/x\s*\/\s*D/,.21);await press(/記錄清晰像位置|はっきりした像の位置を記録/);await sample(1);
        await set(/x\s*\/\s*D/,.79);await press(/記錄清晰像位置|はっきりした像の位置を記録/);await sample(2);
        insist(same(data().map(evidenceColumn),[50.4,189.6]),"Object and image distances are not reciprocal");
        break;
      case "lenz": {
        const [pole,direction]=all(controls+"select",doc);
        await play();await sample(1);
        input(direction,"leave");await settle(); await play();await sample(2);
        input(pole,"S");await settle();await play();await sample(3);
        input(direction,"approach");await settle();await play();await sample(4);
        insist(data().map(s=>s[0]).join("")==="NSSN","Incorrect induced poles");
        break;
      }
      case "em-spectrum":
        await press(/100\s*MHz/);await sample(1);
        await press(/550\s*nm/);await sample(2);
        await press(/0\.05\s*nm/);await sample(3);
        insist(evidenceColumn(data()[1])===2.26 && evidenceColumn(data()[2])>24000,"Incorrect photon energy");
        break;
      case "geiger-statistics":
        await press(/連續計數\s*8|続けて\s*8/);await sample(1);
        await set(/每次量測時間窗|1\s*回の測定時間/,60);
        await press(/連續計數\s*8|続けて\s*8/);await sample(2);
        break;
      default: {
        insist(!task.ask, "Unknown authored observation");
        const nodes=visibleInputs(controls+".ctrl-slider input[type=range]",doc);
        if(!task.need)changeField(q("#sim-root",doc));
        else for(const dial of nodes){
          input(dial,+dial.value===+dial.max?dial.min:dial.max);await settle();
          if (!q("#btn-check").disabled)break;
        }
      }
    }
    await settle();
  }

  async function duo(id, options) {
    const debug=window.DuoDebug, frame=q("#lab-frame");
    const phase=()=>debug?.phase, current=()=>debug?.current;
    const lesson=()=>frame?.contentDocument;
    const api=()=>frame?.contentWindow?.DuoLab;
    const isReady=()=>phase()==="answer" && current() && api()?.summary?.id===id;
    const button=()=>q("#btn-check");
    const advance=async()=>{
      await wait(()=>shown(button()) && !button().disabled,"advance from feedback");
      click(button());
      await wait(()=>phase()==="done" || phase()==="answer" && current(),"next question");
    };
    stage("Open level through the map");
    if (shown(q("#find-level")) && !document.body.classList.contains("in-lesson")) {
      input(q("#find-level"),id);
      const match = () => all("#matched .found-level").find(b=>b.id?.endsWith("-"+id) || b.dataset?.id===id);
      const button=match();
      if (button) {
        click(button);
        row.map=true;
      }
    }
    if (!row.map) await route(id,isReady,4500);
    else await wait(isReady,"level experiment",4500);
    insist(location.hash==="#"+id && api().summary.id===id,"Wrong level");
    insist(lesson().querySelector("#sim-root")?.dataset.simId===id,"Level embedded a different animation");
    const answer=async (question, wrong=false)=>{
      insist(phase()==="answer" && current()===question,"Question changed unexpectedly");
      if (question.numeric) {
        input(q(".num-input"),String(question.answer));
        row.numeric=(row.numeric||0)+1;
      } else {
        const choices=all(".choice");
        insist(choices.length===question.options?.length && question.correct>=0,"Missing answer controls");
        const selected=wrong ? (question.correct+1)%choices.length : question.correct;
        click(choices[selected],"quiz choice");
        insist(choices[selected].getAttribute("aria-checked")==="true","Selection was lost");
      }
      click(button(),"check");
      await wait(()=>phase()==="result","answer feedback");
      clean(q("#feedback"),"feedback");
      if(!question.noPenalty)insist(!!q("#lesson-foot.bad")===wrong,"Wrong scoring or response feedback");
    };
    if (current().kind==="predict") {
      stage("Check prediction");
      const forecast=current();
      insist(forecast.noPenalty && !q(".q-scenario"),"Prediction should be open before evidence");
      await answer(forecast,true);
      row.predicted=true;
      await advance();
    }
    stage("Open level instrument");
    const task=current(), lab=api(), doc=lesson(), main=q("#sim-root",doc);
    insist(task?.kind==="lab" && lab && main,"Level did not open the lab");
    row.mode=task.mode;
    await frames();
    const canvas=q("canvas.sim-canvas",main);
    row.frame=painted(canvas,"embedded instrument");
    const baseline=lab.interactions();
    const settle=async()=>wait(()=>!lab.pending()&&!lab.adjusting(),"settled instrument");
    if(task.rel || task.flat) {
      const axis=task.rel || task.flat;
      if (shown(q(".trial-toggle"))) {
        click(".trial-toggle");
        const tests=all(".trial-sample");
        if (task.rel && tests.length) {
          click(tests[0]);
          await wait(()=>tests[0].classList.contains("measured"),"trial sample");
          insist(phase()==="answer" && lab.fixed(axis.s),"A demonstration bypassed the trial");
          clean(q("strong",tests[0]),"sample reading");
          row.sample=true;
        }
        if (shown(q(".trial-find"))) click(".trial-find");
        else click(".trial-toggle");
      }
      const target=task.rel ? task.targetX : axis.xs.find(n=>n!==lab.slider(axis.s));
      const range=q(".duo-aim input[type=range]",doc);
      if(range)input(range,target);
      else {
        const buttons=all(".duo-aim .stepper-btn",doc);
        insist(buttons.length===2,"Missing highlighted control");
        for(let n=0;n<160 && Math.abs(lab.slider(axis.s)-target)>1e-7;n++) {
          click(buttons[lab.slider(axis.s)<target ? 1:0],"stepper");
        }
      }
      await settle();
      if(task.rel) {
        insist(lab.fixed(axis.s) && task.test(lab.read(axis.r)), "Meter did not respond at the tested setting");
        await wait(()=>phase()==="result","physical target");
      }
    } else {
      await playObservation(id,task,lab,doc,settle);
    }
    if (task.mode==="explore") {
      await wait(()=>shown(button()) && !button().disabled,"observation criterion");
      click(button());
      await wait(()=>phase()==="result","observation result");
    }
    insist(lab.interactions()>baseline && q("#lesson-foot.good"),"Lab did not confirm the student's action");
    row.evidence=all(".trial-evidence tbody tr").length;
    if(task.rel || task.ask || task.flat)insist(row.evidence>=2,"No level evidence table");
    await advance();
    row.quiz=0;
    while (phase()!=="done" && row.quiz<18) {
      stage("Practice " + (row.quiz+1));
      const question=current();
      insist(question?.numeric || question?.options, "Question is neither a choice nor a value");
      await answer(question);
      row.quiz++;
      await advance();
    }
    stage("Level score");
    insist(phase()==="done" && row.quiz>0,"Level did not finish");
    insist(debug.state.done?.[id]?.stars>=1 && q(".result-cell.acc"),"No stored stars or final score");
    row.solved=true;fit();
  }
const entries = {
    student:"index.html", teacher:"index.html", model:"index.html",
    studio:"missions.html", inquiry:"missions.html", application:"missions.html", duo:"duo/index.html"
  };
  const known = () => ({student,teacher,model,studio,inquiry,application,duo});
  const shortError = (e) => ({id:row?.id||"", at:step, hash:location.hash.slice(0,120),
    message:String(e?.message||e).slice(0,250),
    source:String(e?.stack||"").split("\n").slice(0,4).map(line=>line.split("/").at(-1)).join(" | ").slice(0,240)});
  const encodeError = (command,message) => JSON.stringify({ok:false,command,rows:[],count:0,elapsedMs:0,errors:[{message}]});
  async function run(command,options={}) {
    if (active) return encodeError(command,"A probe is already running in this document");
    const t = now();
    const result = {ok:false,command,from:1,count:0,rows:[],errors:[],elapsedMs:0,
      version:PROTOCOL,page:here(),lang:document.documentElement.lang,protocol:location.protocol,
      width:innerWidth,height:innerHeight};
    const {rows, errors} = result;
    active = true;row=null;step="Load";
    try {
      options ||= {};
      deadline = now() + Math.max(1000,Math.min(30000,Number(options.timeoutMs)||8500));
      insist(location.protocol==="file:", "Use loadFileURL for this offline test");
      insist(command==="catalog" || Object.hasOwn(entries,command),"Unknown command");
      if (command !== "catalog") insist(entries[command]===here(),"Load "+entries[command]+" before "+command);
      let ids = await wait(()=>series().length && series(),"curriculum");
      insist(ids.length===226 && new Set(ids).size===226 && ids.every(id=>/^[a-z0-9-]+$/.test(id)),"Expected 226 unique experiments");
      if(command==="application"){
        const names=window.PhysicsApplicationIndex;
        const K=window.ProbeLab;
        ids=ids.filter(id=>K.consequence.has(K.cases.get(id)));
        insist(same(ids,[...names.keys()]) && ids.length===K.consequence.jobs.size,"Incomplete application directory");
      }
      result.total = ids.length;
      result.build = window.PhysicsLabSite?.build || "";
      if (command==="catalog") {
        result.ids = ids;
        result.count = ids.length;
        const groups = window.PhysicsLabCurriculum?.modules;
        if (groups) {
          insist(groups.length===12,"Expected 12 units");
          result.units = groups.map(x=>({id:x.id,count:x.experiments.length}));
        }
        if (here()==="index.html") {
          insist(ids.every(id=>window.PhysicsLabExperimentFiles?.[id] &&
            (window.PhysicsLabBoards?.[id] || window.PhysicsLabScenes?.[id])),"Incomplete animation index");
          insist(shown(q("#search-open")) || shown(q("#sim-root")),"No home or simulation view");
        }
        if (here()==="missions.html") insist(ids.every(id=>window.ProbeLab?.studio?.labs.has(id) &&
          window.ProbeLab?.cases?.has(id) && window.ProbeLab?.inquiry?.index?.has(id)),"Incomplete challenge index");
      } else {
        const start = options.from ?? 1, n = options.count ?? 1;
        insist(Number.isInteger(start) && start>0 && Number.isInteger(n) && n>0, "Use positive one-based from and count");
        const list = options.ids ?? ids.slice(start-1,start-1+n);
        insist(Array.isArray(list) && list.length && (options.ids || list.length===n) &&
          list.every(id=>ids.includes(id)) && list.length===new Set(list).size, "Invalid, duplicate or out-of-range experiment IDs");
        result.from = ids.indexOf(list[0])+1;
        result.count = list.length;
        for (const id of list) {
          const begin=now();
          row = {id,no:ids.indexOf(id)+1,ok:false,clicks:0,inputs:0};
          rows.push(row);
          try {
            stage("Start");
            await known()[command](id,options);
            if (problems.length) throw Error(problems.splice(0).join(" | "));
            row.ok=true;
          } catch(e) {
            const err=shortError(e);
            if (problems.length) err.pageErrors = problems.splice(0);
            errors.push(err);
          } finally { row.ms=Math.round(now()-begin); }
          if (now()>deadline || (!row.ok && options.stopOnError)) break;
        }
      }
      result.ok = errors.length===0 && (command==="catalog" || rows.length===result.count);
    } catch(e) {errors.push(shortError(e));}
    finally {row=null;active=false; result.elapsedMs=Math.round(now()-t);}
    return JSON.stringify(result);
  }
  // evaluateJavaScript cannot return JS promises. A caller can start a run,
  // then poll its serializable envelope without using a native script handler.
  const pending = new Map();
  function start(token,command,options) {
    if (active || typeof token!=="string" || !token || pending.has(token)) return false;
    if (pending.size>=16) pending.delete(pending.keys().next().value);
    pending.set(token,null);
    run(command,options).then(json=>pending.set(token,json),error=>pending.set(token,encodeError(command,String(error))));
    return true;
  }
  function read(token) {
    if (!pending.has(token)) return JSON.stringify({done:true,ok:false,errors:[{message:"Unknown token"}]});
    const value=pending.get(token);
    return value ? JSON.stringify({done:true,...JSON.parse(value)}) : '{"done":false}';
  }
  Object.defineProperty(window,"SiteProbe",{configurable:true,value:Object.freeze({version:PROTOCOL,run,start,read})});
  return true;
})();
