// From the source root: node qa/calorimeter-test.js
// Compare the true rise of each fresh sample to all three thermometers,
// the difference indicator, the measured-energy totals and the verdict.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const document={createElementNS:(_,localName)=>({localName,setAttribute(k,v){this[k]=String(v)},getAttribute(k){return this[k]}})};
const c=vm.createContext({window:{},document});
for(const f of ['engine','scene','studio','spatial','wave-studio','wave-solids'])
 vm.runInContext(fs.readFileSync('js/missions/'+f+'.js','utf8'),c);
const {studio:S,spatial:B,art}=c.window.ProbeLab,id='metal-specific-heat',spec=S.labs.get(id),color=art.tools;
const at=(state,svg)=>S.frame(spec,state,svg);
const initial=S.history(spec,spec.example).find(s=>s.state.prior.length===1).state;
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,x+' ≠ '+y);
const setup=(pulses,order)=>{
 let state=initial;
 for(const i of order){
  const n=pulses[i];if(!n)continue;
  const q=Math.PI*(n-1)/7,press=['contact',Math.round(116+239*i-68*Math.cos(q)),Math.round(150+68*Math.sin(q))];
  state=S.act(at(state),press);assert(state);assert.equal(state.base[1+i],n);
 }
 return state;
};
const successes=[],seen=new Set();let count=0;
for(let a=0;a<=8;a++)for(let b=0;b<=8;b++){
 const q=setup([a,b],[0,1]);assert(S.same(q,setup([a,b],[1,0])));
 const svg={children:[],append(e){this.children.push(e)}},v=at(q,svg),model=B.build(id,v);
 const find=(type,key)=>svg.children.filter(o=>o.localName===type&&key(o));
 const bars=(x)=>find('rect',e=>+e.x===x&&+e.width===11);
 const delta=[a*225/(.1*450),b*225/(.1*900)],complete=!!(a&&b),diff=Math.abs(delta[0]-delta[1]);
 const hit=complete&&diff===0&&delta[0]>=10&&delta[0]<=20;
 assert.equal(v.won,false);assert.equal(at(S.act(v,["compare"])).won,hit);if(hit)successes.push([a,b]);
 const form=model.forms,typed=(kind,match)=>form.filter(g=>g.kind===kind&&match(g));
 const fd=find('text',e=>e.textContent.includes('|A − B|'));
 assert.equal(fd.length,Number(complete));assert.equal(v.reading.includes('|A − B|'),complete);
 if(complete){
   assert.equal(fd[0].textContent,'|A − B| '+diff+' K');
   assert(v.reading.endsWith('|A − B| '+diff+' K'));
 }
 const labels=delta.map(t=>t||'—').join(' / ');
 assert(v.reading.includes('ΔT '+labels+' K'));
 const air=find('rect',e=>e.fill===color.red&&+e.x===233);
 const red=typed('box',o=>o.mat==='laser'&&o.at[0]===232);
 const green=typed('rod',o=>o.mat==='glow'&&o.a[0]===214&&o.b[0]===250);
 assert.equal(air.length,+!!(complete&&diff));assert.equal(red.length,+!!(complete&&diff));
 assert.equal(green.length,+!!(complete&&!diff));
 assert.equal(find('circle',o=>+o.cx===236&&o.fill===color.mint).length,+!!(complete&&!diff));
 if(air.length){
  near(+air[0].height,diff*1.6);near(+air[0].y,96-Math.max(...delta)*1.6);
  near(red[0].h,2*diff);near(red[0].at[1],112-(delta[0]+delta[1]));
 }
 for(const [i,pulses]of [a,b].entries()){
  const strip=bars(i?245:216),probe=i?293:171;
  const boxes=typed('box',o=>o.at[0]===(i?246:218)&&o.mat===(i?'sun':'ray')&&o.at[2]===26);
  const marker=typed('rod',o=>['ray','sun'].includes(o.mat)&&o.a[0]===(i?233:214)&&o.a[2]===28);
  const temp=typed('rod',o=>o.a[0]===probe&&o.mat==='laser');
  const arms=find('line',e=>+e.x1===(i?328:143)&&e.stroke===color.red);
  const ticks=typed('beam',o=>o.a[0]===probe+(i?-4:4));
  const ruler=find('line',e=>+e.x1===(i?320:151)&&+e.y2===+e.y1);
  assert.equal(ruler.length,9);
  for(let j=0;j<=8;j++){
    near(+ruler[j].y1,95-46*j/8);near(+ruler[j].x2-(+ruler[j].x1),(i?-1:1)*(j%2?5:10));
  }
  const label=find('text',e=>e.textContent===(i?'B':'A')+' · 100 g');
  assert.equal(label.length,1);assert(+label[0].y<=21);
  assert.equal(boxes.length,pulses);assert.equal(ticks.length,9);
  for(let j=0;j<=8;j++)near(ticks[j].a[1],159-14.5*j);
  for(const list of [temp,arms,marker,strip])assert.equal(list.length,+!!pulses);
  if(!pulses)continue;
  near(+strip[0].height,1.6*delta[i]);near(+strip[0].y,96-1.6*delta[i]);
  near(marker[0].a[1],112-2*delta[i]);near(arms[0].y2,95-1.15*delta[i]);
  near(temp[0].b[1],159-116*delta[i]/40);
 }
 assert.equal(model.parts.filter(p=>p.key==='contact').length,1);
 assert(S.same(q,S.act(v,['contact',236,60])),'meter is a readout, not a heater');
 seen.add(JSON.stringify([a,b]));count++;
}
assert.deepEqual(successes,[[2,4],[3,6],[4,8]]);
assert.equal(seen.size,81);
assert.equal(setup([8,1],[0,1]).base[1],8);
console.log({states:count,bothOrders:count*2,successes});
