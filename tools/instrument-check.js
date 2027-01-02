// node tools/instrument-check.js <site root> [chromium|webkit|firefox] [--touch] [--width=320] [--cpu] [--all] [--cancel-all] [--only=pendulum,doppler]
// Visit every student instrument in disposable browser storage. Derive a stroke
// from the same physical calibration students can see, then use browser input.
// No transcript writes. The only non-instrument click in a full run is Next.
"use strict";
const playwright=require("playwright"),assert=require("node:assert/strict");
const options=process.argv.slice(2);
const engine=options[1]&&!options[1].startsWith("--")?options[1]:"chromium";
const url=new URL("missions.html?view=3d",options[0]||"http://127.0.0.1:49455/");
const touch=options.includes("--touch"),all=options.includes("--all"),cpu=options.includes("--cpu");
const only=options.find(a=>a.startsWith("--only="))?.slice(7).split(",");
const width=Number(options.find(a=>a.startsWith("--width="))?.slice(8))||(touch?375:1320);

// Convert a calibrated point on the measuring diagram to the corresponding
// physical point on a rail or a planar instrument. Also handle curved scales
// stored as a series of segments. This is the inverse of spatial.guide().
function locate([id,action]){
  const [key]=action,S=ProbeLab.studio,B=ProbeLab.spatial,spec=S.labs.get(id);
  const state=S.load(spec).steps.at(-1).state,v=S.frame(spec,state),model=B.build(id,v);
  const p=model.parts.find(a=>a.key===key);
  const nodes=document.querySelectorAll(".volume .instrument-mark");
  const node=nodes[model.parts.indexOf(p)];
  const surface=document.querySelector(".volume .viewport").getBoundingClientRect();
  const panel=document.querySelector(".volume").getBoundingClientRect();
  if(surface.width>panel.width+1)throw Error("viewport clipped by panel "+id);
  for(const mark of nodes){
    if(mark.hidden||mark.disabled)continue;
    const r=mark.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    if(hit!==mark)throw Error("hidden target "+mark.textContent+" under "+hit?.textContent?.slice(0,28));
  }
  for(const b of document.querySelectorAll(".volume .cameras button")){
    if(b.scrollWidth>b.clientWidth+1)throw Error("camera text overflow "+b.textContent);
  }
  if(!p||!node||node.hidden||node.disabled)throw Error("inactive "+id+" "+key);
  const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  if(document.elementFromPoint(x,y)!==node)throw Error("obscured "+id+" "+key);
  const trace=!!v.controls.get(key).trace;
  if(!p.kind)return {x,y};
  const vp=document.querySelector(".volume .viewport"),display=B.create();
  const g=B.guide(p,display.project,vp.clientWidth,vp.clientHeight);
  if(!g)throw Error("edge-on "+id+" "+key);
  const verts=p.points;
  function solve(tx,ty){
    let best,err=Infinity;
    function test(pts,weights){
      const a=pts[0].map((_,i)=>weights.reduce((sum,w,j)=>sum+pts[j][i]*w,0));
      const e=Math.hypot(a[3]-tx,a[4]-ty);
      if(e<err){best=a;err=e;}
    }
    if(g.pad)for(const [a,b,c] of [[verts[0],verts[1],verts[2]],[verts[0],verts[2],verts[3]]]){
      const bx=b[3]-a[3],by=b[4]-a[4],cx=c[3]-a[3],cy=c[4]-a[4],area=bx*cy-by*cx;
      const u=((tx-a[3])*cy-(ty-a[4])*cx)/area,w=((ty-a[4])*bx-(tx-a[3])*by)/area;
      if(u>=0&&w>=0&&u+w<=1)test([a,b,c],[1-u-w,u,w]);
    }
    for(let i=1;i<verts.length+(g.pad?1:0);i++){
      const a=verts[i-1],b=verts[i%verts.length],u=b[3]-a[3],w=b[4]-a[4];
      const s=Math.min(1,Math.max(0,((tx-a[3])*u+(ty-a[4])*w)/(u*u+w*w||1)));
      test([a,b],[1-s,s]);
    }
    const [sx,sy]=display.project(best);
    return [g.gain*(sx*vp.clientWidth-g.start.x),g.gain*(sy*vp.clientHeight-g.start.y)];
  }
  const ds=[];
  for(let i=1;i<action.length;i+=2)ds.push(solve(action[i],action[i+1]));
  const [dx,dy]=ds[0];
  // A student may choose a point very near the current setting. Move away
  // and back before releasing it when the stroke needs to clear touch slop.
  if(!trace){
    let d=[dx*.6,dy*.6];
    if(Math.hypot(dx,dy)<14){
      d=g.track.map(q=>[q[0]-g.start.x,q[1]-g.start.y])
        .sort((a,b)=>Math.hypot(...b)-Math.hypot(...a))[0];
      const k=Math.min(1,16/Math.hypot(...d));d=d.map(n=>n*k);
    }
    ds.unshift(d);
  }
  return {x,y,ds,trace,kind:p.kind};
}

async function run(browser){
  const context=await browser.newContext({serviceWorkers:"block",reducedMotion:"reduce",
    viewport:{width,height:touch?826:896},
    hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1});
  if(cpu&&engine!=="chromium")await context.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      return kind.startsWith("webgl")?null:get.call(this,kind,...args);
    };
  });
  if(url.protocol==="file:")await context.setOffline(true);
  const page=await context.newPage(),errors=[],failed=[];
  const session=touch?await context.newCDPSession(page):null;
  const send=(type,x,y)=>session.send("Input.dispatchTouchEvent",{
    type,touchPoints:x==null?[]:[{x,y,id:1,radiusX:6,radiusY:6}]
  });
  const down=async(x,y)=>{
    if(touch)return send("touchStart",x,y);
    await page.mouse.move(x,y);await page.mouse.down();
  };
  const move=(x,y)=>touch?send("touchMove",x,y):page.mouse.move(x,y);
  const up=()=>touch?send("touchEnd"):page.mouse.up();
  const paint=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const state=id=>page.evaluate(id=>{
    const S=ProbeLab.studio,log=S.load(S.labs.get(id));
    return {n:log.steps.length-1,action:log.steps.at(-1).action,won:!!log.proof};
  },id);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error"||m.text().startsWith("3D "))errors.push(m.text().slice(0,220));});
  page.setDefaultTimeout(11000);
  await page.goto(url.href,{waitUntil:"domcontentloaded",timeout:60000});
  await page.evaluate(()=>ProbeLab.prepareCatalogue());
  const labs=await page.evaluate(()=>Array.from(ProbeLab.studio.labs.values(),m=>[m.id,m.example]));
  assert.equal(labs.length,226);
  if(only){
    const known=new Set(labs.map(([id])=>id));
    assert.deepEqual(only.filter(id=>!known.has(id)),[],"Unknown experiment in --only");
    assert.equal(new Set(only).size,only.length,"Repeated experiment in --only");
  }
  let passed=0,dragged=0,tapped=0,turns=0,traces=0,cancelled=0;
  for(const [id,example] of labs){
    if(only&&!only.includes(id))continue;
    let n=0,key;
    try{
      await page.goto(url.href+"#"+id+"/studio");
      const viewport=page.locator('.volume[data-ready="true"] .viewport');
      await viewport.waitFor();
      for(const action of example){
        key=action[0];
        if(key==="@next"){
          const btn=page.locator('.tool[data-tool="@next"]');
          if(touch)await btn.tap();else await btn.click();
          turns++;
        }else{
          await viewport.evaluate(v=>v.scrollIntoView({block:"center",behavior:"instant"}));
          await paint();
          const {x,y,ds,trace}=await page.evaluate(locate,[id,action]);
          if(ds){
            // Validate cancellation and rollback on the first part and on a trace.
            if(touch&&(options.includes("--cancel-all")||!cancelled||cancelled===1&&trace)){
              await down(x,y);await move(x+ds[0][0],y+ds[0][1]);await send("touchCancel");
              await paint();assert.equal((await state(id)).n,n,"cancel changed the record");cancelled++;
              const back=await page.evaluate(locate,[id,action]);
              assert.ok(Math.hypot(x-back.x,y-back.y)<2,`cancel moved the control (${x},${y}) → (${back.x},${back.y})`);
            }
            await down(x,y);
            for(const [dx,dy] of ds)await move(x+dx,y+dy);
            assert.equal((await state(id)).n,n,"preview changed the record");
            await up();
            dragged++;if(trace)traces++;
          }else{
            if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
            tapped++;
          }
        }
        const s=await state(id);
        if(s.n!==++n||s.action?.[0]!==key)throw Error("unexpected record "+JSON.stringify(s).slice(0,125));
        if(!all)break;
        assert.equal(s.won,n===example.length,"unexpected progress "+JSON.stringify(s.action).slice(0,130));
      }
      passed++;
    }catch(e){
      const issue=[id,n,key,e.message.slice(0,175)];
      console.error(issue.join(" "));failed.push(issue);
    }
  }
  console.log({site:url.href,engine,touch,cpu,all,passed,dragged,tapped,turns,traces,cancelled,failed:failed.map(a=>a[0])});
  await context.close();
  assert.deepEqual(errors,[]);
  assert.equal(failed.length,0);
  assert.equal(passed,only?only.length:226);
}
module.exports={locate};
if(require.main===module)(async()=>{
  assert(["chromium","webkit","firefox"].includes(engine),"Unknown browser "+engine);
  assert(!touch||engine==="chromium","--touch needs Chromium's native touch input. Omit it to use a pointer.");
  const browser=await playwright[engine].launch(engine==="chromium"?{args:[cpu?"--disable-webgl":"--enable-unsafe-swiftshader"]}:{});
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
