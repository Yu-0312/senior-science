/* node tools/tests/lab3d-scale-test.js
 * Compare actual 2D pen strokes and 3D meshes, including the signs and the wiring.
 * The harness replaces the GPU, not the scene, controls, physics or Canvas drawing code. */
"use strict";
const assert = require("node:assert/strict");
require("./harness.js");
const PL = window.PhysicsLab;
window.PhysicsLabNoProbe = true; // This test drives the chosen samples itself.
document.documentElement.getAttribute = () => "light";
const { T, defs } = require("./_lib.js").loadScenes();
const { P, M } = PL.lab3d.kit, V = (...a) => new T.Vector3(...a);
const close = (actual, expected, name, eps = 1e-7) =>
  assert(Math.abs(actual - expected) <= eps, name + " expected " + expected + ", got " + actual);
const find = (root, predicate) => { const rows = []; root.traverse(o => { if (predicate(o)) rows.push(o); }); return rows; };
const vector = o => o.tip.clone().sub(o.position);
const data = {};
let context, step, capture, frames = 0, meters = 0, ends = 0, ticks = 0;
PL._hooks.onBuilt(c => { context = c; });
const loop = PL.loop;
PL.loop = (f, ...args) => { step = f; return loop(f, ...args); };
function lesson(id) {
  const root = document.createElement("div"); root.dataset = { simId: id };
  const api = PL.get(id).build(root), { states, canvases } = context;
  const cv = canvases.find(c => c.isStage);
  assert(cv && cv.state, id + " did not publish its physics");
  return { states, cv, step, stop: () => api.stop() };
}

// Capture just the most recent drawing of each dial texture.
const create = document.createElement.bind(document);
document.createElement = tag => {
  const el = create(tag);
  if (tag === "canvas" && capture) {
    const x = el.getContext("2d");
    const reset = () => { el.trace = { arc: [], moveTo: [], lineTo: [], fillText: [] }; };
    reset();
    for (const op of [...Object.keys(el.trace), "clearRect"]) {
      const orig = x[op];
      x[op] = function (...args) {
        if (op === "clearRect") reset(); else el.trace[op].push(args);
        return orig.apply(this, args);
      };
    }
  }
  return el;
};
for (const name of ["meter", "bulb", "power", "compass", "rail"]) {
  const make = P[name];
  P[name] = (...args) => { const o = make(...args); (data[name] ||= []).push(o); return o; };
}
function scene(id, s) {
  for (const key in data) data[key] = [];
  capture = true;
  const st = PL.lab3d.createStage(document.createElement("div"), defs[id], { title: id, points: [], color: "#2f6f5b" });
  capture = false;
  st.push(s); st.still("main"); return st;
}
function draw(st, s) { st.push(s); st.still("main"); frames++; }

// Read the physical needle in the dial's own coordinates, after all parent rotations.
function dial(g) {
  const face = g.children.find(o => o.material?.map?.image?.trace?.arc.length);
  const pane = g.children.find(o => o.material === M.pane());
  const shaft = find(g, o => o.material === M.red() && o.geometry.type === "BoxGeometry")[0];
  const texture = face.material.map, {width, height, trace} = texture.image;
  const [cx, cy, radius, from, to] = trace.arc[0], { width: w, height: h } = face.geometry.parameters;
  const pixel = (x, y) => V((x / width - .5) * w, (.5 - y / height) * h, 0).add(face.position);
  const p = pixel(cx, cy), q = shaft.parent.position;
  close(p.x, q.x, "pivot x"); close(p.y, q.y, "pivot y");
  const span = (to - from) / 2, values = trace.fillText.slice(0, -1).map(row => +row[0]);
  const unit = trace.fillText.at(-1)[0], lo = values[0], hi = values.at(-1);
  close((to + from) / 2, -Math.PI / 2, "vertical middle");
  assert(hi > lo && span > 0 && span < Math.PI / 2);
  if (lo < 0) {
    assert(trace.fillText[0][0].startsWith("-") && trace.fillText.at(-2)[0].startsWith("+"));
    assert(values.includes(0));
  }
  trace.fillText.slice(0, -1).forEach(([v, x, y]) => {
    close(Math.atan2(x - cx, cy - y), span * (2 * (+v - lo) / (hi - lo) - 1), "label " + v);
  });
  function read() {
    g.updateWorldMatrix(true, true);
    const tip = g.worldToLocal(shaft.localToWorld(V(0, shaft.geometry.parameters.height / 2, 0)));
    const d = tip.clone().sub(q);
    return lo + (hi - lo) * (.5 + .5 * Math.atan2(d.x, d.y) / span);
  }
  function sweep() {
    // Independent of implementation angles. Project the tip onto each *painted* tick.
    pane.geometry.computeBoundingBox();
    const bounds = pane.geometry.boundingBox.clone().translate(pane.position);
    assert(trace.moveTo.length >= 11 && trace.moveTo.length === trace.lineTo.length);
    trace.moveTo.forEach(([x,y],i) => {
      const f = i / (trace.moveTo.length - 1);
      g.set(lo < 0 ? 2 * f - 1 : f);
      close(read(), lo + (hi - lo) * f, "tick " + i);
      const edge = pixel(x,y).sub(p), inner = pixel(...trace.lineTo[i]).sub(p);
      const tip = g.worldToLocal(shaft.localToWorld(V(0, shaft.geometry.parameters.height / 2, 0))).sub(q);
      close(tip.angleTo(edge), 0, "physical tick alignment", .0007); // subpixel texture rounding
      assert(tip.length() <= edge.length() && tip.length() >= inner.length());
      for (const o of shaft.parent.children) {
        const pos = o.geometry.attributes.position;
        for (let j = 0; j < pos.count; j++) {
          const v = g.worldToLocal(o.localToWorld(V().fromBufferAttribute(pos, j)));
          assert(v.x >= bounds.min.x && v.x <= bounds.max.x && v.y >= bounds.min.y && v.y <= bounds.max.y,
            "needle leaves glass at tick " + i);
          assert(v.z > face.position.z && v.z < bounds.min.z, "needle hits the dial or glass");
        }
      }
      ticks++;
    });
  }
  meters++;
  return { lo, hi, unit, read, sweep, texture };
}

// Look through the default camera, and trace the actual tube endpoints to the brass contacts.
function wiring(st, branches) {
  const pins = find(st.world, o => o.material === M.brass() && o.geometry.parameters.radiusTop === .2);
  const wires = find(st.world, o => o.geometry?.type === "TubeGeometry" &&
    ["b3382e", "2b2f36"].includes(o.material.color.getHexString()));
  assert.equal(pins.length, branches === 2 ? 6 : 4, "terminal count");
  assert.equal(wires.length, branches * 2, "two wires per parallel branch");
  const bodies = find(st.world, o => o.isMesh && o.visible && !o.material.transparent && !wires.includes(o));
  const graph = new Map(pins.map(pin => [pin, new Set()]));
  const red = pin => pin.parent.children.some(o => o.material === M.red());
  for (const [width,height] of [[684,380],[320,300]]) {
    st.box.getBoundingClientRect = () => ({width,height,top:0,left:0,right:width,bottom:height});
    st.resize(); st.still("main");
    for (const pin of pins) {
      const p = pin.getWorldPosition(V()), q = p.clone().project(st.camera), eye = st.camera.position;
      assert(Math.abs(q.x) < .95 && Math.abs(q.y) < .95 && Math.abs(q.z) < 1, "terminal out of frame");
      const ray = new T.Raycaster(eye, p.clone().sub(eye).normalize(), 0, eye.distanceTo(p) - .02);
      const unconnected = wires.filter(o => [0,1].every(t =>
        o.localToWorld(o.geometry.parameters.path.getPoint(t)).distanceTo(p) > .01));
      const hits = ray.intersectObjects([...bodies.filter(o => o.parent !== pin.parent), ...unconnected], false);
      assert.equal(hits.length, 0, "terminal occluded at " + p.toArray());
    }
  }
  const tracks = [];
  for (const w of wires) {
    const { path, radius } = w.geometry.parameters;
    const pts = path.getPoints(192).map(p => w.localToWorld(p));
    const isRed = w.material.color.getHexString() === "b3382e";
    const pair = [pts[0], pts.at(-1)].map(p => {
      const pin = pins.find(o => o.getWorldPosition(V()).distanceTo(p) < .01);
      assert(pin, "unseated lead " + p.toArray()); assert.equal(red(pin), isRed, "crossed polarity");
      ends++; return pin;
    });
    assert(pair[0] !== pair[1]); graph.get(pair[0]).add(pair[1]); graph.get(pair[1]).add(pair[0]);
    for (const pt of pts) {
      assert(pt.y > radius, "lead under tabletop");
      for (const t of tracks) if (t.isRed !== isRed) {
        for (const other of t.pts) assert(pt.distanceToSquared(other) > (radius + t.radius) ** 2, "leads intersect");
      }
    }
    tracks.push({ pts, radius, isRed });
  }
  for (const sign of [true, false]) {
    const poles = pins.filter(o => red(o) === sign);
    assert.equal(poles.length, branches + 1);
    const brush = poles.find(o => graph.get(o).size === branches);
    assert(brush, "missing parallel junction");
    if (branches === 2) {
      assert.equal(brush.getWorldPosition(V()).x > 0, sign, "brush polarity");
      for (const device of [data.meter[0], data.bulb[0]]) {
        assert([...graph.get(brush)].some(p => p.parent.parent === device), "meter and lamp must share both brush nodes");
      }
    }
  }
}

// Intercept the 2D drawing calls, including the actual red endpoint, not a text-only readout.
let pen = {};
function watch(obj, name, call) {
  const orig = obj[name];
  obj[name] = function (...args) { return call(orig.bind(this), ...args); };
}
watch(PL.draw, "text", (orig, ctx, label, ...rest) => {
  if (/^±[\d.]+ V$/.test(label)) pen.range = parseFloat(label.slice(1));
  return orig(ctx,label,...rest);
});
watch(PL.apparatus, "wire", (orig, ctx, pts, color, ...r) => {
  if (pen.wires) pen.wires.push({pts,color}); return orig(ctx,pts,color,...r);
});
watch(PL.apparatus, "bulb", (orig, ctx, x, y, r, b) => {
  pen.lamp = {x,y,r,b}; return orig(ctx,x,y,r,b);
});
watch(PL.apparatus, "meter", (orig, ctx, x, y, r, frac, unit, opt) => {
  const old = ctx.lineTo;
  ctx.lineTo = function (a,b) {
    if (Math.abs(Math.hypot(a-x,b-y) - r * .8) < 1e-6) pen.deflection = Math.atan2(a-x,y-b) / (.44*Math.PI);
    return old.call(this,a,b);
  };
  try { pen.meter = {x,y,r,unit,marks:opt?.marks}; return orig(ctx,x,y,r,frac,unit,opt); }
  finally { ctx.lineTo = old; }
});
function parallel2D() {
  const { x, y, r, unit, marks } = pen.meter;
  assert.equal(unit,"V"); assert.deepEqual(marks,["−","0","+"]);
  const wires = pen.wires.slice(-4);
  assert.equal(wires.length,4);
  [-1,1].forEach((sign,i) => {
    const feed = wires[i], load = wires[i+2];
    assert.equal(feed.color, load.color);
    assert.deepEqual(feed.pts[1], load.pts[0], "2D lamp branches at meter node");
    const a=feed.pts.at(-1), b=load.pts.at(-1);
    close(a.x,x+sign*r*.72,"2D meter terminal"); close(a.y,y+r*1.12+5,"terminal height");
    assert(Math.sign(b.x-pen.lamp.x) === sign && Math.abs(b.x-pen.lamp.x) < .55*pen.lamp.r);
    assert(b.y-pen.lamp.y > .55*pen.lamp.r && b.y-pen.lamp.y <= 1.45*pen.lamp.r);
  });
}
function ac() {
  const exp = lesson("ac-generator"), { states, cv, step } = exp;
  let st = scene("ac-generator",cv.state);
  rotor(st,5);
  const trials = [[10,.1,.5,.1],[10,.1,5,.1],[10,.5,5,.5],[10,1,5,1],[50,.5,3,2],
    [50,1,5,5],[100,1,5,10],[200,1,5,20],[200,2,6,50],[200,2,8,100]];
  for (const [n,B,w,range] of trials) {
    [n,B,w,10].forEach((v,i) => states[i].set(v));
    const peak=n*B*.02*w;
    for (const [dt,sign] of [[0,0],[Math.PI/(6*w),.5],[Math.PI/(3*w),1],[Math.PI/(2*w),0],[Math.PI/(2*w),-1]]) {
      pen = { wires: [] }; step(dt); const s=cv.state;
      close(s.E0,peak,"peak"); close(s.e,peak*sign,"Faraday sign");
      close(pen.range,range,"2D range"); parallel2D();
      close(pen.deflection*range,s.e,"2D drawn volts");
      draw(st,s); if (sign) sign3D(st,s); const d = dial(data.meter[0]);
      assert.equal(d.unit,"V"); close(d.lo,-range,"left mark"); close(d.hi,range,"right mark");
      close(d.read(),s.e,"3D physical volts"); close(st.api.hero(s).value,s.e,"hero");
      const v=d.texture.version;
      draw(st,s); assert.equal(d.texture.version,v,"static scale reuploaded");
      if (sign === -1 && range === 2) {
        st.destroy(); st = scene("ac-generator",s);
        close(dial(data.meter[0]).read(),s.e,"negative sign after reopening");
      }
    }
  }
  // Change only R. A parallel high-impedance voltmeter still sees the same emf.
  let previous2D = 0, previous3D = 0;
  for (const R of [100,10,1]) {
    [50,.5,3,R].forEach((v,i)=>states[i].set(v));
    pen = {wires:[]}; step(Math.PI/6);
    draw(st,cv.state); parallel2D();
    close(cv.state.i,1.5/R,"load current"); close(pen.deflection*pen.range,1.5,"load-independent 2D meter");
    close(dial(data.meter[0]).read(),1.5,"load-independent 3D meter");
    const glow = data.bulb[0].children.find(o => o.isSprite).material.opacity;
    assert(pen.lamp.b > previous2D && glow > previous3D,"lamp must brighten as resistance falls");
    previous2D = pen.lamp.b; previous3D = glow;
  }
  wiring(st,2); dial(data.meter[0]).sweep();
  st.destroy(); exp.stop();
}

// One open winding, both lead ends, the shaft and the two isolated rings.
function rotor(st, turns) {
  const tubes = find(st.world, o => o.geometry?.type === "TubeGeometry" && o.material === M.copper());
  const coil = tubes.find(o => o.geometry.parameters.tubularSegments >= 100);
  const { path, radius, closed } = coil.geometry.parameters;
  assert(!closed && !path.closed && !path.getPoint(0).equals(path.getPoint(1)), "winding shorted at front");
  const points = path.getSpacedPoints(960);
  const crossings = points.slice(1).filter((p,i) => p.z >= 0 && points[i].z < 0 && p.y > 0);
  assert.equal(crossings.length, turns, "positive winding direction and count");
  // Centreline area of the drawn rounded rectangle. The simulation uses its
  // own nominal 0.02 m² and N, not a measurement of the illustration.
  const outline=path.getPoints(turns*2000);
  const area=outline.reduce((sum,p,i)=>{
    const q=outline[(i+1)%outline.length]; return sum+p.y*q.z-p.z*q.y;
  },0)/(2*turns);
  close(area,4*5.6*7.2-(4-Math.PI)*.9**2,"unchanged projected area",.002);
  for(const p of outline) {
    assert(Math.hypot(p.x,p.y)+radius < 7.1, "rotor enters a pole");
    if(Math.abs(p.y)<3.5) {
      close(Math.abs(p.z),7.2,"straight end face",.001);
      // Each end segment belongs to one fixed lane, including the two open ends.
      const u=(Math.abs(p.x)-.98)/.38;
      close(u,Math.round(u),"wavy vertical run",.001);
    }
  }
  for (let i=0;i<points.length;i++) {
    const p=points[i];
    assert(Math.hypot(p.x,p.y) > .42+radius+.08, "turn touches shaft");
    for (let j=i+10;j<points.length;j++) assert(p.distanceToSquared(points[j]) > (2*radius+.05)**2, "adjacent turns touch");
  }
  const leads = tubes.filter(o => o !== coil);
  assert.equal(leads.length,2);
  for (const sign of [1,-1]) {
    const end=path.getPoint(sign > 0 ? 1 : 0);
    const lead = leads.find(o => o.geometry.parameters.path.getPoint(0).distanceTo(end) < .001);
    assert(lead, "open terminal " + sign);
    const {path: wire, radius: r} = lead.geometry.parameters;
    const tip = wire.getPoint(1);
    assert(tip.y*sign > 0);
    for (const p of wire.getPoints(120)) {
      const d=Math.hypot(p.x,p.y);
      assert(d > .42+r+.05, "lead hits axle");
      if (turns === 5 && sign < 0 && Math.abs(p.z-11.4) < .65+r) {
        assert(d+r < 1.1, "return touches the first slip ring");
      }
    }
    if (turns === 5) {
      const z = sign > 0 ? 11.4 : 14.2;
      const ring = coil.parent.children.find(o => o.material===M.brass() && o.geometry.type==="LatheGeometry" && Math.abs(o.position.z-z)<.001);
      assert(ring && Math.abs(tip.z-z) < .65 && Math.abs(tip.y)>1.1 && Math.abs(tip.y)<1.75);
      const pad = find(st.world, o => o.material === M.black() && o.geometry.type==="RoundedBoxGeometry" &&
        Math.abs(o.position.z-z)<.01 && o.position.x*sign>0)[0];
      assert(pad); pad.geometry.computeBoundingBox();
      assert(Math.abs(pad.position.x)-pad.geometry.boundingBox.max.x <= 1.75, "brush gap");
    } else assert(tip.z >= 9.6 && tip.z <= 12.6 && Math.abs(tip.y)>1.2 && Math.abs(tip.y)<2.1);
  }
}
function arrows(st, hex) {
  return find(st.world,o => o.tip && o.visible && o.children[0]?.material?.color.getHex() === hex);
}
function sign3D(st, s) {
  const speed = arrows(st, 0xffffff)[0], B = arrows(st,0x3f86e0)[0];
  const z = vector(speed).cross(vector(B)).z;
  assert(Math.sign(z) === Math.sign(s.e), "v × B at the side connected to the red slip ring");
}
function motor() {
  const exp=lesson("dc-motor"), s=exp.cv.state;
  const st=scene("dc-motor",s);
  wiring(st,1); rotor(st,4);
  const speed=Math.min(s.v/60 * 2*Math.PI,9)*.25;
  for(const a of [Math.PI/2, Math.PI, 3*Math.PI/2]) {
    draw(st,{...s,t:(a-1.05)/speed});
    const B=vector(arrows(st,0x3f86e0)[0]), currents=arrows(st,0xffc93a), forces=arrows(st,0xe0483a);
    assert.equal(currents.length,a===Math.PI ? 0 : 2);
    assert.equal(forces.length,currents.length);
    for (const current of currents) {
      const f = forces.find(o=>Math.abs(o.position.x-current.position.x)<.01);
      const direction = vector(current).cross(B).normalize();
      close(direction.dot(vector(f).normalize()),1,"motor I × B");
      assert(f.position.x * vector(f).y < 0,"commutator reversed torque");
    }
  }
  st.destroy(); exp.stop();
}
function polarizer() {
  const exp=lesson("em-polarization"), st=scene("em-polarization",exp.cv.state);
  wiring(st,1);
  const d=dial(data.meter[0]);
  assert.equal(d.unit, "E"); close(d.lo,0,"dark"); close(d.hi,10,"bright");
  for (const [a,b] of [[0,10],[32,5],[60,10],[90,1]]) {
    exp.states[0].set(a); exp.states[1].set(b);
    const s=exp.cv.state;
    draw(st,s);
    const expected = b*Math.cos(a*Math.PI/180);
    close(s.v,expected,"E₀ cos θ"); close(d.read(),expected,"receiver reading");
  }
  d.sweep(); st.destroy(); exp.stop();
}
function compasses() {
  const exp=lesson("solenoid-field"), st=scene("solenoid-field",exp.cv.state);
  assert.equal(data.compass.length,3);
  for(const direction of ["f","r"]) {
    exp.states[4].set(direction);
    const s=exp.cv.state;
    assert.equal(s.dir,direction==="f"?1:-1);
    draw(st,s);
    data.compass.forEach((c,i)=>{
      const center=c.getWorldPosition(V()), [x,z]=s.at(center.x,center.z);
      const B=V(s.dir*x,0,s.dir*z).normalize();
      if (i===1) close(B.x,-s.dir,"return field");
      const dial=c.children[1], glass=c.children.find(o => o.material===M.pane());
      dial.geometry.computeBoundingBox(); glass.geometry.computeBoundingBox();
      const floor=dial.position.y+dial.geometry.boundingBox.max.y, ceiling=glass.position.y+glass.geometry.boundingBox.min.y;
      const halves = find(c,o=>o.geometry?.type==="ConeGeometry");
      assert.equal(halves.length,2);
      for(const h of halves) {
        const p=h.localToWorld(V(0,h.geometry.parameters.height/2,0)).sub(center); p.y=0;
        close(p.normalize().dot(B), h.material.color.getHex()===0xc8352b ? 1 : -1, "red north, white south");
        const pos=h.geometry.attributes.position;
        for(let j=0;j<pos.count;j++) {
          const v=c.worldToLocal(h.localToWorld(V().fromBufferAttribute(pos,j)));
          assert(v.y>floor && v.y<ceiling && Math.hypot(v.x,v.z)<glass.geometry.parameters.radiusTop);
        }
      }
    });
  }
  const last=data.compass.map(o=>o.children[2].rotation.y);
  exp.states[0].set(0); draw(st,exp.cv.state);
  data.compass.forEach((o,i)=>close(o.children[2].rotation.y,last[i],"zero current keeps previous angle"));
  st.destroy(); exp.stop();
}
function bench() {
  const exp=lesson("lens"),st=scene("lens",exp.cv.state);
  const scale=data.rail[0].children.find(o=>o.material?.map?.image?.trace?.moveTo.length);
  const img=scale.material.map.image;
  assert.equal(img.trace.fillText.length,13);
  img.trace.fillText.forEach(([value,px])=>{
    const local=(px/img.width-.5)*scale.geometry.parameters.width;
    close(local,(Number(value)-60)*.5,"lens rail "+value);
  });
  st.destroy(); exp.stop();
  const at=lesson("atwood"), ast=scene("atwood",at.cv.state);
  const rule=find(ast.world,o=>o.material?.map?.image?.trace?.fillText.length===11)[0];
  const canvas=rule.material.map.image;
  assert.equal(canvas.trace.fillText.at(-1)[0],"100");
  for (const [value,x] of canvas.trace.fillText) {
    const margin=canvas.getContext("2d").measureText(value).width/2;
    assert(x>margin && x<canvas.width-margin,"ruler clips "+value);
  }
  ast.destroy(); at.stop();
}

ac(); polarizer(); motor(); compasses(); bench();
console.log("lab3d scale OK", { meters,frames,ticks,ends });
