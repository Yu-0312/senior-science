/* lab3d/stage.js — 立體器材的攝影棚
 *
 * 為什麼要有立體版
 * ----------------
 * 磁場垂直於紙面、線圈一邊轉一邊切割磁力線、偏振片一片一片轉——這些題目的難處
 * 不在公式，在於學生要先從一張平面圖想像出空間。平面圖仍然保留（考卷就是平面圖），
 * 立體器材負責回答「它本來長什麼樣子、從別的方向看又是什麼」。
 *
 * 和原本的實驗怎麼分工
 * --------------------
 * 物理只算一次。實驗檔照舊在自己的 draw() 裡算，算完寫一行 cv.state = {...}；
 * 立體場景只讀這份狀態來擺器材，不另外算一套。所以滑桿、播放／單步／慢動作、讀數、圖表、
 * 觀察題全部共用，兩種畫面的數字不可能對不起來。
 *
 * 只在需要時才畫
 * --------------
 * 狀態變了、鏡頭在動、器材正在長出來，才排下一格；停下來就完全不畫。
 * 教室的筆電一整節課開著也不會一直吃電。
 *
 * 單位：1 = 1 公分，y 朝上。實驗台桌面是 y = 0。
 */
(function () {
  "use strict";
  const T = window.THREE, PL = window.PhysicsLab;
  if (!T || !PL) return;

  const RAD = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
  const easeIO = u => { u = clamp(u, 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  const easeBack = u => { u = clamp(u, 0, 1); const c = 1.25; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
  const reduced = () => { try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };
  const isLight = () => PL.theme.isLight();
  const el = PL.el;

  /* ---------------------------------------------------------------
     繪圖器：整個網站只開一個 WebGL context，換實驗時搬到新的實驗台上。
     一個實驗開一個的話，瀏覽器大約開到第 16 個就會把最早的收掉。
     --------------------------------------------------------------- */
  let shared = null;
  function getRenderer() {
    if (shared && !shared.lost) return shared;
    const canvas = document.createElement("canvas");
    canvas.className = "lab3d-canvas";
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = true;
    const env = window.PhysicsLabLights?.classroom?.create(T)?.texture || studioEnvironment(renderer);
    shared = { canvas, renderer, env, lost: false };
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); shared.lost = true; if (shared.onLost) shared.onLost(); });
    return shared;
  }

  /* 攝影棚的環境反光：一個大柔光箱在頭頂、兩側各一條燈，地面微微反光。金屬與玻璃靠它才有質感。 */
  function studioEnvironment(renderer) {
    const s = new T.Scene();
    const add = (w, h, color, k, pos, look) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), side: T.DoubleSide }));
      m.position.set(pos[0], pos[1], pos[2]); m.lookAt(look[0], look[1], look[2]); s.add(m);
    };
    const room = new T.Mesh(new T.SphereGeometry(50, 24, 16), new T.MeshBasicMaterial({ color: 0x828a94, side: T.BackSide }));
    s.add(room);
    // Seen from above, upright metal mirrors the table: a black one turns brass olive.
    add(100, 100, 0xe9e0d0, 0.7, [0, -14, 0], [0, 0, 0]);
    // Small overhead box: crisp highlight without flooding paper and case tops.
    add(24, 18, 0xfffaf2, 4.4, [-6, 30, 10], [0, 0, 0]);
    // Side strips reach the table so highlights run the full length of vertical rods.
    add(10, 34, 0xfff2dc, 3.4, [-34, 3, 6], [0, 4, 0]);
    add(9, 32, 0xdce8ff, 3.0, [34, 3, -8], [0, 4, 0]);
    // Lit wall behind, for flat metal tops to reflect.
    add(48, 16, 0xf4f7fb, 1.15, [0, 18, -36], [0, 4, 0]);
    const pm = new T.PMREMGenerator(renderer);
    const tex = pm.fromScene(s, 0.035).texture;
    pm.dispose();
    s.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    return tex;
  }

  /* ---------------------------------------------------------------
     桌上那張學習單
     器材是從學習單「長出來」的：標題、要回答的問題、重點與作圖方格都是這個實驗自己的內容，
     和網站提供列印的學習單同一套資料。畫在 canvas 上當貼圖，不另外下載圖片。
     --------------------------------------------------------------- */
  function sheetTexture(info, light) {
    const W = 1400, H = 990, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d");
    const ink = "#2b3138", soft = "#65707b", line = "#aeb5b0", accent = info.color || "#1f7a5a";
    x.fillStyle = "#faf7ef"; x.fillRect(0, 0, W, H);
    // 對頁：左邊文字、右邊作圖方格
    x.fillStyle = "rgba(60,48,30,0.05)"; x.fillRect(W / 2 - 26, 0, 52, H);
    x.fillStyle = "rgba(60,48,30,0.10)"; x.fillRect(W / 2 - 1.5, 0, 3, H);
    const serif = "'Noto Serif TC','Songti TC','PMingLiU',serif", sans = "'Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic UI','Meiryo','Noto Sans TC',system-ui,sans-serif";
    const text = (s, px, py, size, o) => {
      o = o || {}; x.fillStyle = o.color || ink; x.font = (o.weight || 400) + " " + size + "px " + (o.serif ? serif : sans);
      x.textAlign = o.align || "left"; x.fillText(s, px, py);
    };
    const wrap = (s, px, py, max, size, lh, o) => {
      x.font = ((o && o.weight) || 400) + " " + size + "px " + (o && o.serif ? serif : sans);
      let row = "", y = py;
      for (const ch of Array.from(String(s || ""))) {
        if (x.measureText(row + ch).width > max) { text(row, px, y, size, o); row = ch; y += lh; } else row += ch;
      }
      if (row) { text(row, px, y, size, o); y += lh; }
      return y;
    };
    x.fillStyle = accent; x.fillRect(64, 62, 8, 34);
    text(info.kicker || "物理実験室 · ワークシート", 84, 88, 24, { color: soft, weight: 600 });
    let y = wrap(info.title || "", 64, 160, W / 2 - 128, 46, 58, { weight: 900, serif: true });
    if (info.question) {
      y += 6;
      x.fillStyle = "rgba(31,122,90,0.09)"; x.fillRect(64, y - 30, W / 2 - 128, 96);
      x.fillStyle = accent; x.fillRect(64, y - 30, 5, 96);
      wrap(info.question, 88, y + 6, W / 2 - 176, 26, 38, { weight: 600 });
      y += 104;
    }
    (info.points || []).slice(0, 4).forEach((p, i) => {
      x.beginPath(); x.arc(78, y - 8, 13, 0, Math.PI * 2); x.strokeStyle = accent; x.lineWidth = 2; x.stroke();
      text(String(i + 1), 78, y - 1, 18, { align: "center", color: accent, weight: 700 });
      y = wrap(p, 104, y, W / 2 - 172, 23, 34, { color: "#48515a" }) + 12;
    });
    // 記錄表
    const ty = Math.min(H - 230, Math.max(y + 20, 640)), tw = W / 2 - 128;
    x.strokeStyle = line; x.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(64, ty + i * 42); x.lineTo(64 + tw, ty + i * 42); x.stroke(); }
    for (let i = 0; i <= 5; i++) { x.beginPath(); x.moveTo(64 + tw * i / 5, ty); x.lineTo(64 + tw * i / 5, ty + 168); x.stroke(); }
    ["回", "1", "2", "3", "4"].forEach((s, i) => text(s, 64 + tw * (i + 0.5) / 5, ty + 29, 20, { align: "center", color: soft, weight: 600 }));
    // 右頁作圖方格
    const gx = W / 2 + 76, gy = 120, gs = 36, nx = 15, ny = 20;
    text("グラフをかく所", gx, 92, 24, { color: soft, weight: 600 });
    for (let i = 0; i <= nx; i++) { x.strokeStyle = i % 5 ? "#d2d7cf" : "#aab3aa"; x.lineWidth = i % 5 ? 1.5 : 2.2; x.beginPath(); x.moveTo(gx + i * gs, gy); x.lineTo(gx + i * gs, gy + ny * gs); x.stroke(); }
    for (let i = 0; i <= ny; i++) { x.strokeStyle = i % 5 ? "#d2d7cf" : "#aab3aa"; x.lineWidth = i % 5 ? 1.5 : 2.2; x.beginPath(); x.moveTo(gx, gy + i * gs); x.lineTo(gx + nx * gs, gy + i * gs); x.stroke(); }
    if (info.no) text(info.no, W - 70, H - 46, 22, { align: "right", color: soft });
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    return tex;
  }

  /* ===============================================================
     一座實驗台
     host   要蓋上去的容器（.sim-canvas-wrap）
     def    場景定義：views、build(kit) → { update, caption, hero }
     info   學習單要印的內容
     =============================================================== */
  // Work directly in the camera of each of the sixteen animated scenes.
  // Interpolate along a projected path in world units. The displayed
  // experiment only changes once, on release.
  function sceneInput(axes,box,canvas,camera,tags,read,redraw){
    const B=window.ProbeLab?.spatial;
    if(!axes||!B?.guide)return;
    const ns="http://www.w3.org/2000/svg",meter=el("div","model-reading",box);
    const sheet=document.createElementNS(ns,"svg"),line=document.createElementNS(ns,"path"),cursor=document.createElementNS(ns,"circle");
    sheet.setAttribute("class","grip-guide");
    sheet.setAttribute("aria-hidden","true");
    meter.setAttribute("aria-hidden","true");
    cursor.setAttribute("r","7");
    sheet.append(line,cursor);box.append(sheet);
    const V=new T.Vector3();
    let hand;
    // Escape or window blur may return capture to the original marker.
    // Its synthetic click must not open a dialog after the draft was lost.
    let cancelled=false;
    box.addEventListener("click",e=>{
      if(cancelled&&e.detail){
        e.preventDefault();e.stopImmediatePropagation();
      }
    },true);
    function project(p){
      V.set(p[0],p[1],p[2]).applyMatrix4(camera.matrixWorldInverse);
      const projection=camera.projectionMatrix,m=projection.elements;
      const w=m[3]*V.x+m[7]*V.y+m[11]*V.z+m[15];
      V.applyMatrix4(projection);
      return [.5+.5*V.x,.5-.5*V.y,V.z,w];
    }
    function instrument(t){
      const [index,path,count=16]=t.axis,key="p"+index,c=axes.controls.get(key);
      const part={key,label:c?.label||t.node.textContent,lessonAxis:index};
      if(!c?.m||!path)return part;
      const {min,max}=c.m,v=c.s.get(),s=read();
      const values=new Set([v]);
      for(let j=0;j<=count;j++)values.add(min+(max-min)*j/count);
      const at=q=>path(q,s,t.world,v);
      part.kind="slide";
      part.at=at(v);
      part.points=Array.from(values).sort((a,b)=>a-b).map(q=>[...at(q),q,0]);
      return part;
    }
    function open(t){
      const p=instrument(t);
      axes.open(axes.controls.get(p.key),p,t.node);
    }
    function draw([x,y]){
      cursor.setAttribute("cx",x);cursor.setAttribute("cy",y);
    }
    function down(e){
      if(hand){e.stopPropagation();return;}
      cancelled=false;
      if(axes.locked()||!e.isPrimary||e.button!==0)return;
      let t=tags.find(tag=>tag.axis&&tag.node===e.target&&!tag.node.disabled);
      if(!t&&e.target===canvas){
        const r=box.getBoundingClientRect();
        let best=e.pointerType==="touch"?21:12;
        for(const q of tags){
          if(!q.axis||!q.shown||q.node.disabled)continue;
          const d=Math.hypot(q.ax+r.left-e.clientX,q.ay+r.top-e.clientY);
          if(d<best){best=d;t=q;}
        }
      }
      if(!t||!t.world)return;
      const part=instrument(t);
      const guide=B.guide(part,project,box.clientWidth,box.clientHeight);
      if(!guide)return;
      const op=axes.grab(part,meter);
      if(!op)return;
      e.stopPropagation();e.preventDefault();
      hand={id:e.pointerId,x:e.clientX,y:e.clientY,t,op,guide,moved:false};
      box.setPointerCapture(e.pointerId);
      line.setAttribute("d","M"+guide.track.map(p=>p.join(",")).join(" L"));
      draw([guide.start.x,guide.start.y]);
      box.classList.add("holding-part","was-used");
      op.locate?.(sheet,guide,e.clientY-box.getBoundingClientRect().top);
      window.addEventListener("blur",cancelGrip);
    }
    function trace(e){
      if(!hand||hand.id!==e.pointerId)return;
      const dx=e.clientX-hand.x,dy=e.clientY-hand.y;
      if(!hand.moved&&Math.hypot(dx,dy)<3)return;
      hand.moved=true;
      const p=hand.guide.read(dx,dy);
      draw(p.point);hand.op.preview(p.value);
      return p.value;
    }
    function cancelGrip(){end();}
    function end(e){
      if(!hand||e&&hand.id!==e.pointerId)return;
      const saved=e?.type==="pointerup"&&!axes.locked(),v=saved&&trace(e);
      const h=hand;hand=null;
      cancelled=!saved;
      if(box.hasPointerCapture(h.id))box.releasePointerCapture(h.id);
      window.removeEventListener("blur",cancelGrip);
      box.classList.remove("holding-part");
      if(v)h.op.commit(v);
      else{h.op.cancel();if(saved)open(h.t);}
      redraw();
    }
    function escape(e){
      if(hand&&e.key==="Escape"){
        e.stopImmediatePropagation();e.preventDefault();end();
      }
    }
    box.addEventListener("pointerdown",down,true);
    box.addEventListener("pointermove",trace);
    for(const name of ["pointerup","pointercancel","lostpointercapture"])box.addEventListener(name,end);
    document.addEventListener("keydown",escape,true);
    return {
      open,
      update(t,locked){
        const key="p"+t.axis[0],c=axes.controls.get(key);
        const active=!!c?.apply&&!locked;
        if(t.node.disabled===active){t.node.disabled=!active;t.w=0;}
        // Print the setting on the apparatus itself, so the side panel is
        // not needed to read it. Labels that already carry a number stay.
        const text=t.node.textContent,value=active?c.show(c.s.get()):"";
        let print="";
        if(value&&!/\d/.test(text)){
          const symbol=(c.label.match(/\s([A-Za-zΑ-Ωα-ω][₀-₉]?)$/)||[])[1],last=text.trim().split(/\s+/).pop();
          print=!symbol?value:last[0]===symbol[0]?"= "+value:symbol+" = "+value;
        }
        if((t.node.dataset.value||"")!==print){
          if(print)t.node.dataset.value=print;else delete t.node.dataset.value;
          t.w=0;
        }
        axes.describe(t.node,{key,label:c?.label||t.node.textContent});
        if(locked&&hand)end();
      },
      dispose(){
        document.removeEventListener("keydown",escape,true);
        end();axes.close();
      }
    };
  }

  function createStage(host, def, info) {
    const sh = getRenderer(), renderer = sh.renderer;
    const box = el("div", "lab3d", host);
    box.appendChild(sh.canvas);
    const canvas = sh.canvas;
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", (info.title || "") + "の立体装置。ドラッグで回転、ホイールか 2 本指で拡大できます。");
    const lines = el("div", "lab3d-leaders", box);
    const labels = el("div", "lab3d-labels", box);

    const scene = new T.Scene();
    scene.environment = sh.env;
    const camera = new T.PerspectiveCamera(30, 1, 1, 900);
    const world = new T.Group(); scene.add(world);        // 器材
    const deck = new T.Group(); scene.add(deck);          // 學習單與地面

    // 燈：主光（有影子）、補光、天光
    const key = new T.DirectionalLight(0xffffff, 2.4);
    key.castShadow = true;
    // A static light-space depth map is independent of the student's camera.
    // Refresh on a new observation, moving parts, paper or a lesson reveal.
    key.shadow.autoUpdate = false;
    key.shadow.needsUpdate = true;
    const R = def.radius || 26;
    key.position.set(-R * 0.9, R * 2.1, R * 1.25);
    key.target.position.set(0, 0, 0);
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera, sr = R * 1.55;
    sc.left = -sr; sc.right = sr; sc.top = sr; sc.bottom = -sr; sc.near = 1; sc.far = R * 6;
    key.shadow.bias = -0.0006; key.shadow.normalBias = 0.06; key.shadow.radius = 5;
    scene.add(key, key.target);
    const rim = new T.DirectionalLight(0xbfd4ff, 0.9); rim.position.set(R * 1.4, R * 1.1, -R * 1.6); scene.add(rim);
    const sky = new T.HemisphereLight(0xffffff, 0xb9a98f, 0.5); scene.add(sky);

    // 地面只收影子，底色由 CSS 的漸層給，換主題不必重畫場景。
    // 預設不畫書本（def.sheet === true 才畫），沒有書本也沒有低於 y = 0 底座（def.sheet === false）的場景，
    // 接影面貼近桌面 y = -0.08（略低於腳墊 -0.075 與考卷 -0.06），避免器材浮在影子上方。
    const floor = new T.Mesh(new T.PlaneGeometry(R * 14, R * 14), new T.ShadowMaterial({ opacity: 0.22 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = def.floorY != null ? def.floorY : (def.sheet == null ? -0.08 : -0.62);
    floor.receiveShadow = true; deck.add(floor);
    let sheet = null, sheetMat = null;
    if (def.sheet === true) {
      const sw = def.sheetW || R * 2.05, shh = sw * 990 / 1400;
      sheetMat = new T.MeshStandardMaterial({ map: sheetTexture(info), roughness: 0.92, metalness: 0 });
      const cover = new T.MeshStandardMaterial({ color: new T.Color(info.color || "#2f6f5b").multiplyScalar(0.8), roughness: 0.7 });
      const pages = new T.Mesh(new T.BoxGeometry(sw, 0.5, shh), [cover, cover, sheetMat, cover, cover, cover]);
      pages.position.y = -0.25; pages.receiveShadow = true; pages.castShadow = true;
      const back = new T.Mesh(new T.BoxGeometry(sw * 1.018, 0.12, shh * 1.026), cover);
      back.position.y = -0.55; back.castShadow = true; back.receiveShadow = true;
      sheet = new T.Group(); sheet.add(pages, back);
      sheet.position.set(def.sheetX || 0, 0, def.sheetZ || 0); sheet.rotation.y = (def.sheetYaw == null ? -4 : def.sheetYaw) * RAD;
      deck.add(sheet);
    }

    /* ---------------- 主題 ---------------- */
    function applyTheme() {
      const L = isLight();
      box.classList.toggle("is-night", !L);
      renderer.toneMappingExposure = L ? 1.0 : 0.92;
      scene.environmentIntensity = L ? 0.72 : 0.42;
      key.intensity = L ? 2.5 : 2.3; key.color.set(L ? 0xfffaf0 : 0xffe9cc);
      rim.intensity = L ? 0.7 : 1.7; rim.color.set(L ? 0xdbe7ff : 0x8fb4ff);
      sky.intensity = 0.2;      // table bounce now comes from the environment
      floor.material.opacity = L ? 0.24 : 0.5;
      // Keep lit paper below clipping so ink, grid and shadows survive; slightly cool against the cream backdrop.
      if (sheetMat) { if (L) sheetMat.color.setRGB(0.77, 0.79, 0.83); else sheetMat.color.setScalar(0.5); }
      if (api && api.theme) api.theme(L);
      invalidate();
    }

    /* ---------------- 標籤 ----------------
     * 用 HTML 疊在畫面上而不是畫進 3D：字永遠清楚、跟著主題換色、報讀器讀得到。 */
    const tags = [];
    const grips=sceneInput(info.axes,box,canvas,camera,tags,()=>state,invalidate);
    const tmp = new T.Vector3();
    function label(text, at, o) {
      o = o || {};
      const active=grips&&o.axis;
      const node = el(active?"button":"div", "lab3d-tag" + (o.cls ? " " + o.cls : ""), labels);
      node.textContent = text;
      if (o.color) node.style.setProperty("--tag", o.color);
      const rec = {
        node, at, dx: o.dx || 0, dy: o.dy == null ? (o.side ? 0 : -16) : o.dy, side: o.side || 0, part: !!o.part, on: true, w: 0, h: 0, x: 0, y: 0,
        set(s) { if (node.textContent !== s) { node.textContent = s; rec.w = 0; } return rec; },
        show(v) { rec.on = !!v; return rec; },
        move(p) { rec.at = p; return rec; }
      };
      if(active){
        node.type="button";
        rec.axis=o.axis;
        node.addEventListener("click",()=>{if(!node.disabled)grips.open(rec);});
      }
      tags.push(rec);
      return rec;
    }
    // 器材名稱：平常收起來，按「標示器材」才出現
    const part = (name, at, o) => label(name, at, Object.assign({ part: true, cls: "is-part" }, o));
    let showParts = false;
    function placeTags(W, H) {
      const live = [], pins = [];
      const locked=!state||!world.visible||info.axes?.locked();
      tags.forEach(t => {
        const vis = t.on && (!t.part || showParts);
        if(t.axis)grips.update(t,locked||!vis);
        if (!vis) {
          if (t.shown !== false) { t.node.hidden = true; t.shown = false; }
          if (!t.on) return;
        }
        if (t.at.isObject3D) { t.at.getWorldPosition(tmp); if (t.at.userData.tag) tmp.add(t.at.userData.tag); } else tmp.copy(t.at);
        if(t.axis)t.world=[tmp.x,tmp.y,tmp.z];
        tmp.project(camera);
        if (tmp.z > 1 || tmp.z < -1 || Math.abs(tmp.x) > 1.15 || Math.abs(tmp.y) > 1.15) { t.node.hidden = true; t.shown = false; return; }
        t.ax = (tmp.x * 0.5 + 0.5) * W; t.ay = (-tmp.y * 0.5 + 0.5) * H;
        // The bob, motor, etc. need room even when their names are hidden.
        pins.push(t);
        if (!vis) return;
        if (t.shown !== true) { t.node.hidden = false; t.shown = true; }
        if (!t.w) { t.w = t.node.offsetWidth; t.h = t.node.offsetHeight; }
        t.x = t.ax + t.dx + t.side * (t.w / 2 + 8); t.y = t.ay + t.dy;
        live.push(t);
      });
      lines.style.opacity=labels.style.opacity;
      for(const t of tags)if(t.leader&&!t.shown)t.leader.hidden=true;
      if(!live.length)return;
      const arena=box.getBoundingClientRect(), reserved=[];
      for(const node of box.querySelectorAll(".lab3d-tip,.lab3d-hero,.lab3d-cap")){
        const rect=node.getBoundingClientRect();
        if(!rect.width||!rect.height||getComputedStyle(node).visibility==="hidden") continue;
        reserved.push({x:rect.left-arena.left+rect.width/2,y:rect.top-arena.top+rect.height/2,
          w:rect.width,h:rect.height});
      }
      // First exclude other labels and readouts. Favour space outside the
      // experiment, with unobstructed lines back to the actual components.
      const fw=Math.min(W*.20,H*.31,200),fh=Math.min(H*.195,158);
      const gap=Math.max(12,Math.min(28,H*.055));
      for (const t of live.sort((a,b)=>Number(a.part)-Number(b.part)||b.w-a.w)) {
        const X=x=>clamp(x,t.w/2+4,W-t.w/2-4);
        const Y=y=>clamp(y,t.h/2+4,H-t.h/2-4);
        const hx=t.w/2,hy=t.h/2;
        const xs=new Set([X(t.x),X(t.ax),X(t.ax-gap-hx),X(t.ax+gap+hx),X(W/2-fw-hx),X(W/2+fw+hx)]);
        const ys=new Set([Y(t.y),Y(t.ay),Y(t.ay-gap-hy),Y(t.ay+gap+hy),Y(H/2-fh-hy),Y(H/2+fh+hy)]);
        const gapX=r=>(r.w+t.w)/2+5, gapY=r=>(r.h+t.h)/2+4;
        const fits=(x,y)=>!reserved.some(r=>Math.abs(r.x-x)<gapX(r)-0.1 && Math.abs(r.y-y)<gapY(r)-0.1);
        for(const r of reserved){
          xs.add(X(r.x-gapX(r)));xs.add(X(r.x+gapX(r)));
          ys.add(Y(r.y-gapY(r)));ys.add(Y(r.y+gapY(r)));
        }
        let bx=X(t.x),by=Y(t.y),best=Infinity;
        for(const x of xs)for(const y of ys){
          const dx=x-t.ax,dy=y-t.ay;
          let score=.68*(dx*dx+dy*dy)+.32*((x-t.x)**2+(y-t.y)**2);
          if(score>=best||!fits(x,y))continue;
          const cx=Math.max(0,Math.abs(x-W/2)-hx)/fw,cy=Math.max(0,Math.abs(y-H/2)-hy)/fh;
          score+=1.45*fh*fh*Math.max(0,1-cx*cx-cy*cy);
          for(const p of pins){
            const sx=Math.max(0,Math.abs(x-p.ax)-hx),sy=Math.max(0,Math.abs(y-p.ay)-hy);
            score+=Math.max(0,gap*gap-sx*sx-sy*sy)*(t===p?40:16);
            if(sx+sy<3)score+=60000;
          }
          if(score>=best)continue;
          for(const r of reserved){
            // A leader passing through another caption is ambiguous.
            const m=clamp(((r.x-t.ax)*dx+(r.y-t.ay)*dy)/(dx*dx+dy*dy||1),0,1);
            if(Math.abs(t.ax+m*dx-r.x)<r.w/2+2&&Math.abs(t.ay+m*dy-r.y)<r.h/2+2)score+=3600;
          }
          if(t.offsetX!=null)score+=.42*Math.min(4000,(t.offsetX-dx)**2+(t.offsetY-dy)**2);
          if(score<best){bx=x;by=y;best=score;}
        }
        t.offsetX=bx-t.ax;t.offsetY=by-t.ay;
        const moved=t.part||Math.hypot(Math.max(0,Math.abs(t.offsetX)-hx),Math.max(0,Math.abs(t.offsetY)-hy))>7;
        t.x=bx;t.y=by;
        reserved.push(t);
        t.node.style.transform="translate("+(bx-t.w/2).toFixed(1)+"px,"+(by-t.h/2).toFixed(1)+"px)";
        if(moved){
          const line=t.leader||(t.leader=el("span","lab3d-leader",lines));
          line.hidden=false;
          line.style.width=Math.hypot(bx-t.ax,by-t.ay).toFixed(1)+"px";
          line.style.transform="translate("+t.ax.toFixed(1)+"px,"+t.ay.toFixed(1)+"px) rotate("+Math.atan2(by-t.ay,bx-t.ax)+"rad)";
        } else if(t.leader)t.leader.hidden=true;
      }
    }

    /* ---------------- 鏡頭 ----------------
     * 用方位角、仰角、距離三個數描述，鏡位鍵與拖曳共用同一組數，平滑追上目標。 */
    const views = def.views;
    const cam = { az: 0, el: 0, r: 60, x: 0, y: 0, z: 0 };
    const goal = Object.assign({}, cam);
    const lim = Object.assign({ elMin: 3, elMax: 88, rMin: R * 0.7, rMax: R * 5.2 }, def.limits || {});
    let tween = null, viewId = null, aspectK = 1;
    // at 可以是函式：器材會移動的鏡位（跟著擺錘、跟著光屏）用狀態算出要看哪裡
    const fromView = v => { const p = typeof v.at === "function" ? v.at(state || {}) : v.at; return { az: v.az, el: v.el, r: typeof v.r === "function" ? v.r(state || {}) : v.r, x: p[0], y: p[1], z: p[2] }; };
    function setView(id, instant) {
      const v = views.find(q => q.id === id) || views[0];
      viewId = v.id;
      const g = fromView(v);
      // 走最短的方向轉過去
      while (g.az - cam.az > 180) g.az -= 360; while (g.az - cam.az < -180) g.az += 360;
      Object.assign(goal, g);
      if (instant || reduced()) { Object.assign(cam, g); tween = null; }
      else tween = { from: Object.assign({}, cam), to: g, t0: performance.now(), ms: 950 };
      if (api && api.view) api.view(viewId);
      if (ui.onView) ui.onView(viewId);
      invalidate();
    }
    /* 下緣留給解說那一行：畫面中心往上移、鏡頭退後一點，器材就不會被字蓋住 */
    let padB = 0;
    function setPad(px) {
      px = Math.round(px); if (px === padB) return;
      padB = px; W = 0; resize();
    }
    function applyCamera() {
      const a = cam.az * RAD, e = cam.el * RAD, r = cam.r * aspectK;
      camera.position.set(cam.x + r * Math.cos(e) * Math.sin(a), cam.y + r * Math.sin(e), cam.z + r * Math.cos(e) * Math.cos(a));
      camera.lookAt(cam.x, cam.y, cam.z);
    }

    /* ---------------- 指標：拖曳轉、滾輪／雙指拉近 ---------------- */
    const freeView = () => { viewId = null; if (api && api.view) api.view(null); if (ui.onView) ui.onView(null); };
    const ptr = new Map();
    let engaged = false, pinch = 0;
    const onePage = () => document.body.classList.contains("stage-only") || !!document.fullscreenElement;
    function down(e) {
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      engaged = true; tween = null; Object.assign(goal, cam);
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      box.classList.add("is-grab", "was-used");
      if (ptr.size === 2) { const p = Array.from(ptr.values()); pinch = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); }
    }
    function move(e) {
      const p = ptr.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (ptr.size === 2) {
        const q = Array.from(ptr.values()), d = Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y);
        if (pinch > 0 && d > 0) goal.r = clamp(goal.r * pinch / d, lim.rMin, lim.rMax);
        pinch = d; goal.el = clamp(goal.el + dy * 0.12, lim.elMin, lim.elMax); goal.az -= dx * 0.15;
      } else {
        goal.az -= dx * 0.38; goal.el = clamp(goal.el + dy * 0.3, lim.elMin, lim.elMax);
      }
      if (viewId) freeView();
      invalidate();
    }
    function up(e) { ptr.delete(e.pointerId); pinch = 0; if (!ptr.size) box.classList.remove("is-grab"); }
    function wheel(e) {
      // 自學版的頁面很長：還沒碰過實驗台就捲動，應該是要捲頁，不是要拉近
      if (!engaged && !onePage() && !e.ctrlKey) return;
      e.preventDefault(); tween = null;
      goal.r = clamp(goal.r * Math.exp(clamp(e.deltaY, -120, 120) * 0.0016), lim.rMin, lim.rMax);
      if (viewId) freeView();
      invalidate();
    }
    const keyNav = e => {
      const k = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key];
      if (k) { goal.az += k[0]; goal.el = clamp(goal.el + k[1], lim.elMin, lim.elMax); }
      else if (e.key === "+" || e.key === "=") goal.r = clamp(goal.r * 0.9, lim.rMin, lim.rMax);
      else if (e.key === "-") goal.r = clamp(goal.r * 1.1, lim.rMin, lim.rMax);
      else return;
      e.preventDefault(); e.stopPropagation(); tween = null; invalidate();
    };
    const leave = () => { if (!ptr.size) engaged = false; };
    const dbl = () => setView(views[0].id);
    const L2 = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["pointerleave", leave], ["wheel", wheel, { passive: false }], ["keydown", keyNav], ["dblclick", dbl]];
    L2.forEach(a => canvas.addEventListener(a[0], a[1], a[2]));

    /* ---------------- 尺寸 ---------------- */
    let W = 0, H = 0, quality = 1;
    function resize() {
      const r = box.getBoundingClientRect();
      const w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height));
      if (w === W && h === H) return;
      W = w; H = h;
      const detail = W*H < 200000 ? 1.5 : 1;
      renderer.setPixelRatio(Math.min(2, Math.max(detail,window.devicePixelRatio || 1)) * quality);
      for(const t of tags)t.w=0;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      // 鏡位是照 16:10 的畫面調的；畫面比較窄時退後一點，左右才不會被切掉
      const free = Math.max(H * 0.5, H - padB);
      aspectK = Math.max(H / free, 1.5 / camera.aspect);
      if (padB) camera.setViewOffset(W, H, 0, (H - free) / 2, W, H); else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      invalidate();
    }
    // 改畫布大小會把上面的圖清空；等下一格才畫的話，慢的裝置會閃一下白。馬上接著畫一張
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { const w = W, h = H; resize(); if (w && (w !== W || h !== H)) redraw(); }) : null;
    if (ro) ro.observe(box);

    /* ---------------- 器材長出來 ---------------- */
    let grow = null;
    /* 每件器材外面包一層，縮放只動外層：場景自己設定的位置、大小、顯示與否都不會被蓋掉 */
    function wrapWorld() {
      world.children.slice().forEach(k => { const g = new T.Group(); g.userData.free = !!k.userData.free; world.add(g); g.add(k); });
    }
    function startGrow(fromHere) {
      if (reduced()) { if (fromHere === true) { labels.style.opacity = ""; setView(views[0].id); } return; }
      const kids = world.children.filter(k => !k.userData.free), late = world.children.filter(k => k.userData.free), bb = new T.Box3();
      world.updateMatrixWorld(true);
      kids.forEach(k => { bb.setFromObject(k); k.userData.cx = bb.isEmpty() ? 0 : (bb.min.x + bb.max.x) / 2; k.userData.cz = bb.isEmpty() ? 0 : (bb.min.z + bb.max.z) / 2; });
      late.forEach(k => k.traverse(o => o.layers.disable(0)));
      labels.style.opacity = "0";
      grow = { t0: performance.now(), kids, late };
      const v = fromView(views[0]);
      if (fromHere !== true) Object.assign(cam, v, { el: Math.min(86, v.el + 48), r: v.r * 1.18, az: v.az - 34 });
      setView(views[0].id);
      if (tween) tween.ms = fromHere === true ? 2300 : 1700;
    }
    function stepGrow(now) {
      if (!grow) return false;
      let busy = false;
      const n = grow.kids.length, gap = Math.min(90, 700 / Math.max(1, n));
      grow.kids.forEach((k, i) => {
        const u = (now - grow.t0 - 260 - i * gap) / 620, s = u >= 1 ? 1 : Math.max(0.001, easeBack(u));
        if (u < 1) busy = true;
        const h = 0.55 + 0.45 * s;
        k.scale.set(h, s, h); k.position.set(k.userData.cx * (1 - h), 0, k.userData.cz * (1 - h));
        k.visible = u > 0;
      });
      if (!busy) endGrow();
      return busy;
    }
    function endGrow() {
      if (!grow) return;
      key.shadow.needsUpdate = true;
      grow.kids.forEach(k => { k.scale.set(1, 1, 1); k.position.set(0, 0, 0); k.visible = true; });
      grow.late.forEach(k => k.traverse(o => o.layers.enable(0)));
      labels.style.opacity = ""; grow = null;
    }

    /* ---------------- 考卷（sim-exam.js） ----------------
     * 桌上那張紙換成考卷。先從正上方看紙、器材收起來；按下去之後，器材從題目的圖裡長出來。
     * at 是「圖的中心」離紙中央多遠（占紙寬、紙高的比例）：紙要挪過去，器材才會剛好站在圖上。 */
    let paper = null;
    function setPaper(cv, at) {
      key.shadow.needsUpdate = true;
      if (paper) { deck.remove(paper); paper.children[0].material.map.dispose(); paper.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); paper = null; world.visible = true; labels.style.opacity = ""; }
      if (sheet) sheet.visible = !cv;
      if (cv) {
        const h = R * 1.7, w = h * cv.width / cv.height, tex = new T.CanvasTexture(cv);
        tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
        // 紙不吃燈光（字才夠黑，看得清楚），器材的影子由上面那一層透明的面來收
        const face = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
        const shade = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShadowMaterial({ opacity: 0.26 }));
        face.material.color.setScalar(isLight() ? 1 : 0.72); face.position.y = -0.06; shade.position.y = -0.02; shade.receiveShadow = true;
        [face, shade].forEach(m => { m.rotation.x = -Math.PI / 2; });
        paper = new T.Group(); paper.add(face, shade); paper.position.set(-at[0] * w, 0, -at[1] * h);
        deck.add(paper);
        // 正上方、整張紙剛好放進畫面
        world.visible = false; labels.style.opacity = "0"; tween = null; endGrow(); labels.style.opacity = "0";
        Object.assign(cam, { az: 0, el: 89, r: Math.max(h, w / 1.5) / 0.536 * 1.05, x: paper.position.x, y: 0, z: paper.position.z }); Object.assign(goal, cam);
        viewId = null; if (ui.onView) ui.onView(null);
      }
      invalidate();
    }
    /* 從某個鏡位拍一張只有器材的照片（背景透明），考卷上的圖就是用它描出來的。回傳 { canvas, names } */
    function sketch(id, w, h) {
      const keep = Object.assign({}, cam), was = [deck.visible, world.visible], names = [];
      endGrow(); Object.assign(cam, fromView(views.find(q => q.id === id) || views[0]));
      deck.visible = false; world.visible = true;
      if (state && api.update) api.update(state, 0, 0);
      renderer.setPixelRatio(1); renderer.setSize(w, h, false);
      camera.clearViewOffset(); camera.aspect = w / h; camera.updateProjectionMatrix(); aspectK = Math.max(1, 1.5 / camera.aspect);
      key.shadow.needsUpdate = true;
      applyCamera(); renderer.render(scene, camera);
      const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(canvas, 0, 0, w, h);
      tags.forEach(t => {
        if (!t.on || t.part || t.node.textContent.length > 8) return;
        if (t.at.isObject3D) { t.at.getWorldPosition(tmp); if (t.at.userData.tag) tmp.add(t.at.userData.tag); } else tmp.copy(t.at);
        tmp.project(camera);
        if (tmp.z < 1 && Math.abs(tmp.x) < 0.95 && Math.abs(tmp.y) < 0.95) names.push([t.node.textContent, (tmp.x * 0.5 + 0.5) * w + t.dx, (-tmp.y * 0.5 + 0.5) * h + t.dy]);
      });
      Object.assign(cam, keep); deck.visible = was[0]; world.visible = was[1];
      key.shadow.needsUpdate = true;
      W = 0; resize(); frame(performance.now());
      return { canvas: c, names };
    }

    /* ---------------- 畫一格 ---------------- */
    let raf = 0, dead = false, dirty = true, last = 0, slow = 0, frames = 0, run = 0, spent = 0, asked = 0, drop = false;
    let state = null, stateNew = false;
    function invalidate() { dirty = true; if (!raf && !dead) { asked = performance.now(); raf = requestAnimationFrame(frame); } }
    function redraw() { if (raf) { cancelAnimationFrame(raf); raf = 0; } asked = 0; frame(performance.now()); }
    function frame(now) {
      raf = 0;
      if (dead || sh.lost || !canvas.isConnected) return;
      if (drop) { drop = false; quality = Math.max(0.6, quality - 0.2); if (quality <= 0.6) key.castShadow = false; W = 0; resize(); }      // 在畫之前換，這一格才不會是空的
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now;
      let busy = false;
      if (tween) {
        const u = (now - tween.t0) / tween.ms, k = easeIO(u);
        ["az", "el", "r", "x", "y", "z"].forEach(p => { cam[p] = tween.from[p] + (tween.to[p] - tween.from[p]) * k; });
        if (u >= 1) tween = null; else busy = true;
      } else {
        const k = 1 - Math.exp(-dt * 13);
        ["az", "el", "r", "x", "y", "z"].forEach(p => { const d = goal[p] - cam[p]; if (Math.abs(d) > 0.002) { cam[p] += d * k; busy = true; } });
      }
      // 會跟著器材跑的鏡位（例如跟著擺錘一起轉）：每一格重新對準
      const cur = viewId && views.find(q => q.id === viewId);
      if (cur && cur.follow && state) {
        const f = cur.follow(state);
        if (f.az != null) { while (f.az - cam.az > 180) f.az -= 360; while (f.az - cam.az < -180) f.az += 360; }
        if (tween) Object.assign(tween.to, f); else { Object.assign(cam, f); Object.assign(goal, f); }
      }
      if (stateNew || grow) key.shadow.needsUpdate = true;
      if (stepGrow(now)) busy = true;
      if (state && api.update) { api.update(state, stateNew ? dt : 0, now / 1000); stateNew = false; }
      if (api.tick && api.tick(now / 1000, dt)) {
        busy = true;
        key.shadow.needsUpdate = true;
      }
      if (ui.onFrame) ui.onFrame(state);
      applyCamera();
      const t0 = performance.now();
      renderer.render(scene, camera);
      placeTags(W, H);
      /*
       * 太慢就先降解析度，再關影子：寧可糊一點，也不要一格一格跳。降到底還是慢（連續幾秒不到 9 格），告訴外面換成平面圖。
       * 量的是「說要畫」到「輪到我畫」隔了多久：裝置忙不過來才會久，學生自己停下來不動不會被算進去。
       * 以前只在轉鏡頭的時候量兩格的間隔，單擺在擺、行星在轉的時候反而沒有量，舊手機就一直卡著。
       */
      frames++;
      if (frames > 4) {
        const wait = performance.now() - asked;
        if (asked && wait < 1500) { slow = run ? slow * 0.85 + wait * 0.15 : wait; run += 1; spent = slow > 60 ? spent + wait : 0; }      // 超過 1.5 秒多半是分頁被切到背景
        if (run > 5 && spent > 700 && quality > 0.6) { drop = true; slow = run = spent = 0; invalidate(); }
        else if (run > 7 && spent > 4000 && slow > 115 && quality <= 0.6 && !frame.told) { frame.told = true; if (ui.onSlow) ui.onSlow(); }
      }
      asked = 0;
      stage.renderMs = performance.now() - t0;
      dirty = false;
      if (busy) invalidate();
    }

    const ui = {};
    let api = null;
    const stage = {
      box, canvas, scene, camera, world, deck, labels, views, ui, def, info,
      get viewId() { return viewId; },
      // Scene annotations need the angle being drawn, including a sketch or tween, not the destination.
      get viewAzimuth() { return cam.az; },
      setView, setPad, invalidate, label, part, resize, renderMs: 0, grow: startGrow,
      setPaper, sketch, rise() { key.shadow.needsUpdate = true; world.visible = true; labels.style.opacity = ""; startGrow(true); },
      showParts(v) { showParts = !!v; invalidate(); },
      /* 讀寫鏡頭位置（分享連結用）：[方位角, 仰角, 距離, x, y, z] */
      cameraAt(p) {
        if (!p) return [((goal.az % 360) + 540) % 360 - 180, goal.el, goal.r, goal.x, goal.y, goal.z];
        const c = { az: p[0], el: clamp(p[1], lim.elMin, 89), r: clamp(p[2], 4, lim.rMax * 1.5), x: clamp(p[3], -80, 80), y: clamp(p[4], -20, 80), z: clamp(p[5], -80, 80) };
        while (c.az - cam.az > 180) c.az -= 360; while (c.az - cam.az < -180) c.az += 360;
        tween = null; Object.assign(goal, c); if (viewId) freeView(); invalidate();
        return p;
      },
      get hasParts() { return tags.some(t => t.part); },
      push(s) {
        const first = !state; state = s; stateNew = true;
        const v = viewId && views.find(q => q.id === viewId);
        // 鏡位的目標會跟著參數移動（光屏推遠、擺長改變）：第一次直接到位，之後平滑追上
        if (v && (typeof v.at === "function" || typeof v.r === "function")) {
          const g = fromView(v), t = { x: g.x, y: g.y, z: g.z, r: g.r };
          Object.assign(goal, t); if (tween) Object.assign(tween.to, t); else if (first) Object.assign(cam, t);
        }
        invalidate();
      },
      get state() { return state; },
      get api() { return api; },
      /* 測試與截圖用：不等動畫，直接畫一張定格 */
      still(id) { endGrow(); setView(id || views[0].id, true); resize(); last = 0; redraw(); },
      destroy() {
        if (dead) return; dead = true;
        grips?.dispose();
        if (raf) cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        if (themeMo) themeMo.disconnect();
        L2.forEach(a => canvas.removeEventListener(a[0], a[1], a[2]));
        if (api && api.dispose) { try { api.dispose(); } catch (e) {} }
        const seen = new Set();
        scene.traverse(o => {
          // Instance attributes and the light's private shadow target outlive geometry.dispose().
          if (o.isInstancedMesh || (o.isLight && o.shadow)) o.dispose();
          if (o.geometry && !o.geometry.userData.keep && !seen.has(o.geometry)) {
            seen.add(o.geometry); o.geometry.dispose();
          }
          (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
            if (!m || seen.has(m)) return; seen.add(m);
            if (m.userData.keep) return;
            ["map", "emissiveMap", "alphaMap", "roughnessMap", "bumpMap"].forEach(k => { if (m[k] && !m[k].userData.keep) m[k].dispose(); });
            m.dispose();
          });
        });
        renderer.renderLists.dispose();
        if (canvas.parentNode === box) box.removeChild(canvas);
        box.remove();
      }
    };

    // 主題切換：監看 data-theme，不必請每個地方通知
    const themeMo = typeof MutationObserver === "function" ? new MutationObserver(applyTheme) : null;
    if (themeMo) themeMo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    api = def.build(Object.assign({ stage, T, world, label, part, isLight, V: (x, y, z) => new T.Vector3(x, y, z), RAD }, PL.lab3d.kit)) || {};
    world.traverse(o => { if (o.isMesh && o.userData.shadow !== false && !(o.material && o.material.transparent && o.material.opacity < 0.5)) { o.castShadow = true; o.receiveShadow = true; } });
    wrapWorld();
    setView(views[0].id, true);
    resize();
    applyTheme();
    return stage;
  }

  PL.lab3d = Object.assign(PL.lab3d || {}, {
    scenes: {},
    kit: {},
    scene(id, def) { PL.lab3d.scenes[id] = def; },
    createStage,
    supported() {
      if (PL.lab3d._ok != null) return PL.lab3d._ok;
      try { PL.lab3d._ok = !!getRenderer(); } catch (e) { console.warn("この端末では WebGL が使えないため、平面図に切り替えます", e); PL.lab3d._ok = false; }
      return PL.lab3d._ok;
    },
    onLost(fn) { if (shared) shared.onLost = fn; }
  });
})();
