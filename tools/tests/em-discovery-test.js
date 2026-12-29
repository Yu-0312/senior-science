// Regression cases for the six inquiry instruments below. These run from
// source, without a browser, translations, lesson index or stored progress.
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../..");
const ctx=vm.createContext({window:{}});
for(const name of ["engine","catalog","scene","studio","em-studio","spatial","em-solids"]){
  const file=path.join(root,"js/missions",name+".js");
  vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:name});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab;
const next=["@next"];
function workbench(id){
  const spec=S.labs.get(id);
  const replay=actions=>{
    const log=S.history(spec,actions);
    assert.equal(log.length,actions.length+1,id+" rejected "+JSON.stringify(actions[log.length-1]));
    return S.frame(spec,log.at(-1).state);
  };
  const demo=S.history(spec,spec.example);
  assert(replay(spec.example).won,id+" teacher replay");
  for(const {state} of demo){
    const view=S.frame(spec,state),model=B.build(id,view);
    for(const tool of view.controls.values())if(tool.apply&&tool.key!=="@next"){
      const part=model.parts.find(p=>p.key===tool.key);
      assert(part,id+" missing "+tool.key+" on 3D apparatus");
      if(tool.kind==="drag")assert(part.kind==="pad"||part.kind==="slide",tool.key);
    }
  }
  return replay;
}

// A horizontal current ruler at half amplitude is not half power. Either
// half-power crossing can be measured. Lower and upper sideband widths
// require different resistance ranges even with the same resonant frequency.
{
  const read=workbench("rlc-resonance");
  const level=["level",29,72],probe=hz=>["probe",68+(hz-850)/5,213];
  assert(!read([probe(1750)]).met);
  assert(!read([level,probe(1930)]).met);
  for(const [hz,min,max] of [[1750,12,13],[2130,8,9]]){
    const start=[probe(hz),level,next];
    for(let r=2;r<=28;r++){
      const set=["r",44+12*r,213];
      assert(!read([...start,set]).won,"mistuned carrier");
      assert.equal(read([...start,set,["c"]]).won,r>=min&&r<=max,"sideband limits");
    }
  }
}

// E/B selects the reference speed. The same slit width can give different
// purity at the two speeds. Edges include impacts exactly on the jaws.
{
  const read=workbench("mass-spec");
  const e=kVm=>["field",40+38*(kVm-8),149];
  const cup=mm=>["divider",50+3.8*(mm-180),215];
  const slit=w=>["slit",438,112-10*w];
  const jaws=(l,r)=>[["divider",Math.round(38+8.6*(9+r)),168],["left",Math.round(38+8.6*(9+l)),42]];
  assert(!read([e(11),cup(200)]).met);
  assert(!read([e(12),cup(200)]).met);
  const slow=[e(10),cup(200),next],fast=[cup(240),e(12),next];
  assert(!read([...slow,...jaws(5,15)]).won,"overlapping slow beams");
  assert(!read([...slow,slit(3),...jaws(5,15)]).won,"insufficient count");
  assert(read([...slow,slit(4),...jaws(6,14)]).won,"two target ions on the edges");
  assert(!read([...slow,slit(4),...jaws(4,14)]).won,"foreign ion on the left edge");
  assert(read([...fast,...jaws(7,17)]).won,"fast beam can use the full slit");
  assert(!read([...fast,...jaws(7,17),slit(0)]).won,"closed slit");
}

// At a constant 2/3 speed ratio the final flux returns to four cells.
// The earlier excursion to 16/3 cells must still produce induction.
{
  const read=workbench("rail-rods");
  const gear=i=>["gear",60+72*i,195],trip=t=>["trip",114+26*t,64],tow=d=>["tow",114+26*d,126];
  const start=[gear(3),tow(2),next];
  const wrong=read([...start,gear(1),trip(6),tow(6)]);
  assert(!wrong.won,"matching endpoint hides an earlier induced current");
  for(let g=0;g<6;g++)for(let t=0.5;t<=6;t+=0.5){
    const move=[...start,trip(t),gear(g)];
    assert.equal(read([...move,tow(6)]).won,g===0&&t===4,"flux along the whole sweep");
  }
  const move=[...start,gear(0),trip(4)];
  assert(!read([...move,tow(4)]).won);
  assert(read([...move,tow(2),tow(4),tow(5)]).won,"segmented pull");
}

// The missing 6-electron exposure belongs between B and C. The fourth
// actual photograph uses the wider plate gap, so nV alone is insufficient.
{
  const id="millikan",read=workbench(id);
  const start=[["gap",188,148],next,["count",194,185]];
  const film=(x,v)=>["jump",x,237-v],preset=v=>["preset",40+2*(v-60),203];
  assert(!read([...start,film(159,134)]).met,"wrong exposure interval");
  for(let v=100;v<=200;v+=2){
    assert.equal(read([...start,film(320,v)]).met,v>=128&&v<=138);
  }
  const series=[...start,film(320,134),next];
  for(const v of [100,146,147,150,153,154,200]){
    const a=[...series,preset(v)],hidden=read(a);
    assert(!hidden.won&&hidden.reading.endsWith("—"),"blind setting");
    assert(!B.build(id,hidden).forms.some(o=>o.kind==="ball"&&o.at[0]===117),"hidden drop leaked");
    const open=read([...a,["expose"]]);
    assert.equal(open.won,v>=147&&v<=153);
    assert(B.build(id,open).forms.some(o=>o.kind==="ball"&&o.at[0]===117),"missing drop");
    assert(read([...a,["expose"],preset(v+1)]).reading.endsWith("—"),"old drift retained");
  }
}

// Equal leaf angles are not equal signs. In the same probe field, one
// sample closes and the other opens farther. Removing the inducer while
// grounded must undo the transferred charge.
{
  const read=workbench("electrostatic-induction");
  const rod=p=>["rod",66,19+16*p],earth=["earth"],wire=["lead",322,98];
  for(const p of [1,2,3])for(const side of [-1,1]){
    const start=[rod(p),next,["rod",240+114*side,19+16*p],next];
    const swap=side<0?[["swap"]]:[],other=side>0?[["swap"]]:[];
    assert(!read([...start,...swap,rod(p),earth,rod(0),earth,wire]).won);
    assert(!read([...start,...swap,rod(p),earth,earth,wire]).won,"probe still present");
    const wrong=[...start,...other,rod(p),earth,earth,rod(0),wire];
    assert(!read(wrong).won,"charges of the same sign");
    assert(read([...wrong,["fresh"],["swap"],earth,rod(p),earth,rod(0),wire]).won);
    assert(read([...start,...swap,rod(p),earth,earth,rod(0),wire]).won);
  }
}

// Transferring between materials mid-stroke does not count as friction.
// A continuous rub, multiple shorter rubs and a change of direction at
// either end conserve total charge, including when both balls are linked.
{
  const read=workbench("triboelectric");
  const x=["rub",54,166,54,66,54,166],link=["link"];
  assert(!read([["rub",136,166]]).met);
  const first=[["rub",54,166,136,166,136,66],next];
  const positive=[...first,x,link,link,["rub",136,166,136,66,136,166]];
  const negative=[...first,["rub",136,66,136,166,136,66],link,link,["rub",54,66,54,166,54,66,54,166]];
  for(const [steps,sign] of [[positive,1],[negative,-1]]){
    const v=read(steps);
    assert(v.won);
    assert.equal(v.state.base[0],3*sign);
    assert.equal(v.state.base[1],-3*sign);
  }
  const strokes=[["rub",54,166],["rub",54,66],["rub",54,166]];
  assert(S.same(read([...first,x]).state,read([...first,...strokes]).state));
  const a=[...first,link,["rub",136,66,136,166]];
  assert.equal(read(a).state.base[0],1.5,"charge sharing");
  for(const op of [link,["rub",54,166,54,66],link,["rub",136,66,136,166,136,66],link]){
    a.push(op);
    const [u,v,,,,nx,ny]=read(a).state.base;
    assert.equal(u+v+2*nx-3*ny,0);
  }
}
console.log("6 electricity and modern physics workshops passed alternative paths, measurement limits and recovery.");
