/* Regenerate after changing a classroom prompt with
   node tools/tests/apparatus-guide-test.js --write */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../.."),base=path.join(root,"js/missions");
const win={};
const load=name=>Function("window",fs.readFileSync(path.join(base,name+".js"),"utf8"))(win);
for(const file of ["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio","instruments","mech","wave","em","measure","field","field-index"])load(file);
for(const file of fs.readdirSync(base).sort()){
  if(/^field-.*-guide\.js$/.test(file))load(file.slice(0,-3));
}
const K=win.ProbeLab,special=require("../apparatus-notes.json");
const units=Array.from(new Set(K.catalog.map(row=>row[2])));
const names=new Set(K.catalog.map(row=>row[0]));
const activities=["studio","field","measure"];
const count=new Set(),links=new Set();
for(const [id,group] of Object.entries(special)){
  assert(names.has(id),id);
  for(const [mode,note] of Object.entries(group)){
    assert(activities.includes(mode),id+" "+mode);
    assert(typeof note==="string"&&note.trim()&&!count.has(note),id);
    count.add(note);
  }
}
const routes={studio:["demo/chapter-1","studio"],field:["teach-field/1/start","transfer"],measure:["teach/board/1","try"]};
const headings=["實作台","情境應用","量測器材"];
const prompts=new Set();
const file=path.join(root,"docs/apparatus.md");
const lines=[
 "# 立體器材備課表",
 "",
 "以器材編號、名稱或單元查找。每題有三種入口，可以只選其中一種。",
 "",
 "- **實作台**從一項可動部件開始。請學生先預測，再交給他們控制，最後用觀察結果解釋。",
 "- **情境應用**的提問對應第一個情境。老師從預測開始，學生可接續自己的進度。若要一起試，請學生選情境一。",
 "- **量測器材**的老師畫面先放一筆示範讀數。學生進入自由探索，自己決定下一筆要量什麼。",
 "",
 "實作台另有「兩幕示範」。先停在第一幕，請學生預測。選「看對照」才會顯示第二幕，兩張平面圖可放大檢查。",
 "",
 "表內每列的「示範」開啟老師畫面，「自己試」開啟學生畫面。進入實驗後可轉動視角，也可切換為平面圖核對刻度。",
 "",
 units.map((unit,i)=>"["+unit+"](#"+unit+")").join(" · ")
];
let last;
for(const [i,[id,name,unit]] of K.catalog.entries()){
  if(unit!==last){
    last=unit;
    lines.push("","## "+unit,"","| 編號與器材 | 觀察與提問 | 進入實驗 |","| --- | --- | --- |");
  }
  const s=K.studio.labs.get(id),m=K.cases.get(id),f=K.fieldwork.guides.get(id)(0);
  const fallback={studio:s.method+"。",field:win.PhysicsFieldIndex.get(id).title+"。",measure:m.story};
  const ask={studio:s.question,field:f.ask[0],measure:m.goal};
  const number=String(i+1).padStart(3,"0");
  const start="https://senior-science.vercel.app/missions.html?view=3d#"+id+"/";
  for(const [a,mode] of activities.entries()){
    const [teacher,student]=routes[mode].map(r=>start+r);
    links.add(teacher);
    links.add(student);
    const intro=special[id]?.[mode]||fallback[mode];
    const note=intro+" "+ask[mode];
    assert(!/[|\n<>]/.test(note)&&!note.includes("undefined")&&!prompts.has(note),id+" "+mode);
    prompts.add(note);
    const title=a===0?"**"+number+" "+name+"**<br>":number+" · ";
    let pair="";
    if(mode==="studio"){
      const demo=start.replace("view=3d","view=2d")+"demo/"+s.evidence.first;
      links.add(demo);pair="[兩幕示範]("+demo+")<br>";
    }
    lines.push("| "+title+headings[a]+" | "+note+" | "+pair+"[示範]("+teacher+")<br>[自己試]("+student+") |");
  }
}
const text=lines.join("\n")+"\n";
assert.equal(links.size,names.size*7);
assert.equal(prompts.size,names.size*3);
if(process.argv.includes("--write"))fs.writeFileSync(file,text);
assert(fs.readFileSync(file,"utf8")===text,"Refresh docs/apparatus.md with node tools/tests/apparatus-guide-test.js --write");
console.log(names.size+" experiments, "+count.size+" apparatus notes, "+prompts.size+" prompts, "+links.size+" destinations");
