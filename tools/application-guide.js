/* Generate a searchable, printable index of real application destinations.
   node tools/application-guide.js [--check] */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.join(__dirname,"..");
const local=f=>path.join(root,f);
const w={ProbeLab:{}};
for(const file of ["catalog","inquiry-index"])
  Function("window",fs.readFileSync(local("js/missions/"+file+".js"),"utf8"))(w);
const index=w.PhysicsApplicationIndex;
const base="https://senior-science.vercel.app/";
const label=str=>str.replaceAll("|","&#124;").replaceAll("[","&#91;").replaceAll("]","&#93;");
const launch=(text,file)=>"["+label(text)+"]("+base+file+")";
const lines=[
  "# 帶著讀數換一台器材",
  "",
  "先請學生說明哪兩筆量測最能排除其他解釋，再讓他們拿這個結果試一件新器材。投影時選表格右邊的任一條件，儀器會帶著可核對的資料開啟，留下要解的問題。各欄可以獨立使用。",
  "",
  "- "+launch("學生的讀數應用館","missions.html#measurements/apply")+"可以依單元和進度篩選。先量測，驗證後再操作第二台器材。答錯可以保留第一次試法，回去核對讀數再修改。",
  "- "+launch("教師情境索引","missions.html#measurements/teach/apply")+"可以搜尋任務名稱、器材和條件。投影的範例不讀取學生的答案，分享時「學生 QR」從獨立量測開始。「備課連結」保留教師選的條件。",
  "- 每列第一欄回到原實驗，選「深度探究」即可進入。第二欄直接開啟學生任務。舊版完成的讀數會保留，學生能沿用它們開始應用。驗證完第二台器材後，讀數應用館才會計入完成。",
  "",
  "## 三個可以先問的問題",
  "",
  "- 自由落體。接樣車提早到，能只改鬆手時刻嗎？如果還要限制碰撞速率，哪一個量得跟著改？",
  "- 量測誤差。四根插銷分別對應四個槽。假如尺的零點沒對準，短插銷和長插銷要扣掉的長度會一樣嗎？",
  "- 光電效應。同一片金屬、同一種入射光，沿法線射出和斜著射出的電子都能通過電網嗎？在較大的反向電壓下再試一次。",
  "",
  "## "+index.size+" 題，"+index.size*3+" 個示範條件"
];
let last,seen=0;
for(const [i,[id,title,unit]] of w.ProbeLab.catalog.entries()){
  if(!index.has(id))continue;
  if(last!==unit){
    lines.push("","### "+unit,"","| 原實驗 | 學生任務 | 教師條件 A | 教師條件 B | 教師條件 C |","| --- | --- | --- | --- | --- |");
    last=unit;
  }
  const [topic,...scenes]=index.get(id);
  assert.equal(new Set(scenes).size,3,id);
  const number=String(i+1).padStart(3,"0");
  const link="missions.html#"+id+"/";
  lines.push("| "+[launch(number+" "+title,"#"+id),launch(topic,link+"challenge"),
    ...scenes.map((name,k)=>launch(name,link+"teach/apply/"+(k+1)))].join(" | ")+" |");
  seen++;
}
assert.equal(index.size,seen);
const out=local("docs/reading-applications.md"),text=lines.join("\n")+"\n";
if(process.argv.includes("--check"))assert(fs.readFileSync(out,"utf8")===text,"Rebuild the classroom guide");
else fs.writeFileSync(out,text);
console.log(seen+" applications, "+seen*3+" classroom links");
