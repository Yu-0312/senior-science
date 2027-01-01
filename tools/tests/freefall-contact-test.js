// The ball is stationary after it lands. A final y coordinate cannot tell
// us which half-second contained first contact. Check the two drawings
// independently against fall times derived from the two tower heights.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
function element(tag){
  return {localName:tag,children:[],attributes:{},
    append(n){this.children.push(n);},
    getAttribute(name){return this.attributes[name];},
    setAttribute(name,val){this.attributes[name]=val;}};
}
const ctx=vm.createContext({window:{},document:{createElementNS:(_,tag)=>element(tag)}});
for(const file of ["engine","scene","studio","mech-studio","spatial","mech-solids"]){
  vm.runInContext(fs.readFileSync("js/missions/"+file+".js","utf8"),ctx,{filename:file});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab, m=S.labs.get("freefall");
function run(actions){
  let v=S.frame(m,m.initial);
  for(const action of actions){
    const state=S.act(v,action);
    assert(state,"unreachable control: "+action);
    v=S.frame(m,state);
  }
  return v;
}
const start=run([["high"],["low"],["step"],["step"],["@next"]]);
function move(view,...action){
  const state=S.act(view,action);
  assert(state,"unreachable camera: "+action);
  return S.frame(m,state);
}
function inspect(state){
  const svg=element("svg"),v=S.frame(m,state,svg);
  const forms=B.build(m.id,v).forms, nodes=(tag,test)=>svg.children.filter(n=>n.localName===tag&&test(n.attributes)).length;
  for(const [i,h] of [19.6,4.9].entries()){
    const clock=state.base[i],x=119+236*i;
    const delta=clock-Math.round(2*Math.sqrt(2*h/9.8));
    const count=(kind,test)=>forms.filter(f=>f.kind===kind&&test(f)).length;
    assert.equal(nodes("circle",a=>+a.cx===x&&+a.r===9&&+a.cy===201),+(delta>=0));
    assert.equal(count("ball",f=>f.at[0]===x&&f.at[1]===201&&f.r===9),+(delta>=0));
    assert.equal(nodes("line",a=>+a.y1===199&&Math.abs(+a.x1-x)===13),delta===0?2:0);
    assert.equal(count("hoop",f=>f.mat==="sun"&&f.at[0]===x&&f.at[1]===201),delta===0?2:0);
    assert.equal(nodes("rect",a=>+a.y===204&&+a.width===11&&Math.abs(+a.x-x)<25),delta>0?2:0);
    assert.equal(count("box",f=>f.mat==="chalk"&&Math.abs(f.at[0]-x)===27&&f.at[1]===211.4),delta>0?2:0);
  }
  return v;
}
const gateHeight=(i,n)=>Math.round(201-7.5*([19.6,4.9][i]-4.9*(n/2)**2));
let shots=0,wins=0;
for(let gate=0;gate<=4;gate++)for(let side=0;side<2;side++)for(let t=0;t<=(side?2:4);t++){
  const a=move(start,"relay",211,gateHeight(0,gate));
  const b=move(a,"shutter",55+236*side,gateHeight(side,t));
  const v=inspect(move(b,"expose").state);
  const end=t+side*gate+1;
  assert.deepEqual(Array.from(v.state.base),[end,Math.max(-1,end-gate),gate,side,t]);
  assert.equal(v.won,end===4&&end-gate===2);
  inspect(move(v,"lift").state);
  wins+=+v.won;shots++;
}
assert.equal(shots,40);
assert.equal(wins,2);
for(const base of [[-1,-1],[2,2],[4,3],[5,2],[5,3],[4,2]])inspect({base,prior:[[2,2]]});
assert(run(m.example).won);
console.log("✓ Dual towers: 40 exposures, two valid trigger choices, 40 resets, six stored positions and the demonstration");
