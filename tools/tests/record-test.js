/*
 * record-test.js — 實驗記錄表（sim-record.js）
 *
 * 「記一行」存下的必須是當下真的看到的參數與讀數；點一列要把滑桿還原回去，
 * 讀數也要跟著回到那一列的值（否則「保存參數」只是把數字搬回滑桿，畫面沒有跟上）。
 * 實驗改版、欄位不同時，舊紀錄必須作廢，不能錯欄顯示。
 *
 * sim-record 不放進 harness 的預設載入清單：它在每次建置後排計時器，
 * meaning-audit 這類要建置上千次的稽核會被拖慢。這裡自己載入。
 */
const { ROOT } = require("./harness.js");
const fs = require("fs"), path = require("path"), vm = require("vm");
const { reporter, allIds } = require("./_lib.js");
const PL = window.PhysicsLab;
const R = reporter();

vm.runInThisContext(fs.readFileSync(path.join(ROOT, "js/sim-record.js"), "utf8"), { filename: "js/sim-record.js" });

let LAST = null;
PL._hooks.onBuilt(c => { LAST = c; });
const wait = ms => new Promise(r => setTimeout(r, ms));
const find = (node, cls) => {
  if (!node) return null;
  if (node.classList && node.classList.contains(cls)) return node;
  for (const k of node.children || []) { const f = find(k, cls); if (f) return f; }
  return null;
};
const all = (node, tag, out = []) => {
  if (!node) return out;
  if (node.tagName === tag) out.push(node);
  (node.children || []).forEach(k => all(k, tag, out));
  return out;
};
const click = b => (b._listeners && b._listeners.click || []).forEach(f => f({ preventDefault() {} }));

async function openTable(id) {
  const root = document.createElement("div");
  root.dataset = { simId: id }; root.isConnected = true;
  const api = PL.get(id).build(root);
  window.flushFrames(2);
  await wait(0);
  const panel = find(root, "sim-record");
  return {
    c: LAST, panel, stop: () => api.stop(),
    rows: () => all(all(panel, "TBODY")[0], "TR"),
    button: label => all(panel, "BUTTON").find(b => b.textContent === label)
  };
}

(async () => {
  // 挑一個有滑桿、也有數值讀數的實驗
  let pick = null;
  for (const id of allIds(PL)) {
    const root = document.createElement("div");
    root.dataset = { simId: id };
    root.isConnected = true;
    PL.get(id).build(root);
    if (window.flushFrames) window.flushFrames(2);
    const c = LAST;
    if (c && c.sliders.length && c.readouts.some(r => r.number != null)) {
      const s = c.sliders[0];
      const before = c.readouts.filter(r => r.number != null).map(r => r.number);
      s.write(s.max); if (window.flushFrames) window.flushFrames(2);
      const after = c.readouts.filter(r => r.number != null).map(r => r.number);
      s.write(s.initial); if (window.flushFrames) window.flushFrames(2);
      if (before.join() !== after.join()) { pick = { id, root, c }; break; }
    }
  }
  R.section("建立記錄表");
  R.ok(!!pick, "找得到可測的實驗（有滑桿、讀數會隨滑桿改變）", pick && pick.id);
  if (!pick) return R.done();
  await wait(50);
  const panel = find(pick.root, "sim-record");
  R.ok(!!panel, pick.id + "：讀數就緒後出現記錄表");
  if (!panel) return R.done();
  const btns = all(panel, "BUTTON");
  const byText = t => btns.find(b => b.textContent === t);
  R.ok(!!(byText("記一行") && byText("刪最後一列") && byText("清空") && byText("CSV")), "有記一行／刪最後一列／清空／CSV 四個按鈕");
  R.ok(byText("CSV").disabled === true, "還沒有資料時 CSV、清空不能按");

  R.section("記一行與套用");
  const c = pick.c, s = c.sliders[0];
  const nums = () => c.readouts.filter(r => r.number != null).map(r => r.number);
  s.write(s.min); window.flushFrames && window.flushFrames(2);
  const rowA = nums().slice(0, 3);
  click(byText("記一行"));
  s.write(s.max); window.flushFrames && window.flushFrames(2);
  click(byText("記一行"));
  const trs = all(panel, "TBODY")[0];
  const rows = all(trs, "TR");
  R.ok(rows.length === 2, "記了兩列", rows.length + " 列");
  R.ok(byText("CSV").disabled === false, "有資料後可以下載 CSV");
  const cells = all(rows[0], "TD").map(td => td.textContent);
  R.ok(cells[0] === "1", "第一欄是列號");
  click(rows[0]);
  window.flushFrames && window.flushFrames(2);
  R.ok(s.read() === s.min, "點第一列：滑桿回到記錄時的值", s.read() + " vs " + s.min);
  R.ok(nums().slice(0, 3).join() === rowA.join(), "點第一列：讀數也回到那一列的值", nums().slice(0, 3).join() + " vs " + rowA.join());

  R.section("讀數算不出來（—）時");
  // isFinite(null) 是 true：以前 null 會被當成數字交給 fmt，整頁報錯
  const numeric = c.readouts.filter(r => r.number != null)[0];
  numeric.number = null;
  let threw = null;
  try { click(byText("記一行")); } catch (e) { threw = e; }
  const lastCells = all(all(all(panel, "TBODY")[0], "TR").slice(-1)[0], "TD").map(td => td.textContent);
  R.ok(!threw, "讀數為 null 時記一行不報錯", threw && threw.message);
  R.ok(lastCells.indexOf("—") >= 0, "算不出來的讀數記成「—」", lastCells.join(" "));
  click(byText("刪最後一列"));

  R.section("保存與欄位變更");
  const key = "pl-record-" + pick.id + ":zh-Hant";
  const saved = JSON.parse(localStorage.getItem(key) || "[]");
  R.ok(saved.length === 2 && saved.every(r => r.sig), "存進 localStorage，每列帶欄位簽章", saved.length + " 列");
  localStorage.setItem(key, JSON.stringify(saved.map(r => Object.assign({}, r, { sig: "舊版欄位" }))));
  const root2 = document.createElement("div"); root2.dataset = { simId: pick.id }; root2.isConnected = true;
  PL.get(pick.id).build(root2); window.flushFrames && window.flushFrames(2);
  await wait(50);
  const panel2 = find(root2, "sim-record");
  R.ok(!!panel2 && all(all(panel2, "TBODY")[0], "TR").length === 0, "欄位簽章不同的舊紀錄被作廢，不會錯欄");
  click(all(panel2, "BUTTON").find(b => b.textContent === "清空"));

  R.section("暫停時還原整組實驗條件");
  const ohms = await openTable("ohms");
  const voltage = ohms.c.states[0], wiring = ohms.c.states.find(x => x.options && x.options.includes("series"));
  const current = () => ohms.c.readouts[0].number;
  const initial = current();
  click(ohms.button("記一行"));
  voltage.set(8); window.flushFrames(2);
  R.ok(current() !== initial, "改變電壓，電表有反應");
  click(ohms.rows()[0]); window.flushFrames(2);
  R.ok(voltage.get() === 6 && current() === initial, "暫停時從 8 V 還原到 6 V，電流也要回到 6/7 A", String(current()));
  wiring.set("series"); window.flushFrames(2);
  click(ohms.rows()[0]); window.flushFrames(2);
  R.ok(wiring.get() === "single" && current() === initial, "沒有標 mode 的接法選項也會還原");
  const ohmRow = JSON.parse(localStorage.getItem("pl-record-ohms:zh-Hant"))[0];
  R.ok(ohmRow.r.length === 4 && ohmRow.r[3] === ohms.c.readouts[3].number, "第四個讀數燈泡分壓也存下來");
  ohms.stop();

  R.section("測量後才出現的讀數");
  const counter = await openTable("geiger-statistics");
  R.ok(!!counter.panel && counter.c.readouts.every(r => r.number === null), "計數前先保留測量欄位");
  click(all(counter.c.root, "BUTTON").find(b => b.textContent === "連續計數 8 次"));
  window.flushFrames(2);
  click(counter.button("記一行"));
  const measured = JSON.parse(localStorage.getItem("pl-record-geiger-statistics:zh-Hant"))[0];
  R.ok(measured.r.length === 5 && measured.r.every(Number.isFinite) && measured.r[0] > 0, "計數後當次、平均、標準差等五欄都已寫入");
  counter.stop();

  R.section("舊紀錄、CSV 與跨語言儲存");
  const legacy = { sig: "R₁|R₂|R₃|檢流計的電流|平衡時 Rₓ", m: [], s: [6, 4, 9], r: [0, 6] };
  const oldKey = "pl-record-wheatstone";
  localStorage.setItem(oldKey, JSON.stringify([legacy, { ...legacy, s: [6, "4", 9] }, { ...legacy, r: [0] }]));
  const bridge = await openTable("wheatstone");
  R.ok(bridge.rows().length === 1 && all(bridge.rows()[0], "TD")[4].textContent === "—", "前三欄的舊檔保留，缺值不臆測，損壞的列不匯入");
  click(bridge.button("記一行"));
  R.ok(!localStorage.getItem(oldKey) && bridge.rows().length === 2, "新表成功寫入後才移除舊檔");
  const rx = bridge.c.states[3];
  rx.set(12); window.flushFrames(2);
  click(bridge.rows()[0]); window.flushFrames(2);
  R.ok(rx.get() === 12, "套用舊檔沒有記下的第四根滑桿，維持原值");
  bridge.rows()[1].dispatch("keydown", { key: "Enter" }); window.flushFrames(2);
  R.ok(rx.get() === 6 && Math.abs(bridge.c.readouts[0].number) < 1e-8, "用鍵盤套用新列，第四根滑桿回到 6 Ω，電橋重新平衡");
  const create = URL.createObjectURL;
  let csv;
  try {
    URL.createObjectURL = blob => { csv = blob; return "blob:record-test"; };
    click(bridge.button("CSV"));
  } finally { URL.createObjectURL = create; }
  const lines = (await csv.text()).split("\n");
  R.ok(lines[0].includes('"Rₓ（未知） (Ω)"') && lines[1].split(",")[4] === '""' && lines[2].split(",")[4] === '"6"', "CSV 有第四個參數，舊列留空，新列有值");
  bridge.stop();
  R.section("光電管記錄區分原表、零電流與沒有讀數");
  const tubeKey = "pl-record-photoelectric:zh-Hant";
  const oldTube = {sig:"入射光頻率 f|光強度|最大動能 Kmax|底限頻率 f₀|截止電壓 Vₛ|功函數 W",
    s:[8,60],r:[1.012,2.3/.414,1.012,2.3],m:[],choices:["2.3"]};
  localStorage.setItem(tubeKey, JSON.stringify([oldTube]));
  const tube = await openTable("photoelectric");
  R.ok(tube.rows().length===1 && all(tube.rows()[0],"TD").slice(-2).every(td=>td.textContent==="—"), "舊表沒有的能量差與飽和電流留空");
  tube.c.states[0].set(5); window.flushFrames(2);
  click(tube.button("記一行"));
  const [earlier, dark] = JSON.parse(localStorage.getItem(tubeKey));
  R.ok(JSON.stringify(earlier)===JSON.stringify(oldTube) && dark.r[0]===null && dark.r[2]===null && dark.r[4]<0 && dark.r[5]===0,
    "原始列未改，門檻下沒有最大動能與截止電壓，電流確實為零");
  tube.stop();
  const zinc = {sig:oldTube.sig,s:[10,40],r:[0,4.3/.414,0,4.3],m:[]};
  const short = {sig:oldTube.sig.split("|").slice(0,-1).join("|"),s:[9,20],r:[.826,2.9/.414,.826],m:[],choices:["2.9"]};
  const unknown = {...short,choices:[]};
  localStorage.setItem(tubeKey,JSON.stringify([earlier,zinc,short,unknown,dark]));
  const mixed = await openTable("photoelectric");
  const metal = mixed.c.states.find(s=>s.mode);
  const metalNames = mixed.rows().map(tr=>all(tr,"TD")[1].textContent);
  R.ok(metalNames.join("|")==="鈉 2.3|鋅 4.3|鈣 2.9|—|鈉 2.3","四欄讀取原功函數，三欄保留原選項，缺值不猜",metalNames.join("|"));
  const replay = i => { click(mixed.rows()[i]); window.flushFrames(2); return metal.get(); };
  R.ok(replay(1)==="4.3" && replay(0)==="2.3" && replay(2)==="2.9" && replay(3)==="2.9" && replay(4)==="2.3",
    "舊表和新表能還原金屬，無原始選項的列不切換金屬");
  try {
    URL.createObjectURL = blob => { csv=blob;return "blob:record-test"; };
    click(mixed.button("CSV"));
  } finally { URL.createObjectURL=create; }
  const tubeCsv = (await csv.text()).split("\n").map(row=>row.split(",").map(v=>v.slice(1,-1)));
  R.ok(tubeCsv[2][1]==="鋅 4.3" && tubeCsv[2].slice(-3).join("|")==="4.3||" &&
    tubeCsv[4][1]==="" && tubeCsv[5].at(-1)==="0","CSV 區分金屬、未曾量測和零電流");
  mixed.stop();
  R.section("讀數名稱更新，舊紀錄仍可追加，CSV 顯示目前物理量");
  for (const [id,sig,s,r,label] of [
    ["newton3","互推力 F|左車質量 m₁|右車質量 m₂|左車 a₁|右車 a₂|受力大小",[12,2,4],[6,3,12],"左車 |a₁|"],
    ["force-time-profile","衝量 J|作用時間 Δt|平均力|0.5 kg 的球，速度變化",[30,1],[30,60],"0.5 kg 小車碰撞前後的 |Δv|"],
    ["friction-thermal","摩擦係數 μ|滑行距離 d|轉化熱量 Q|剛好滑這麼遠的初速",[0.32,8],[25.088,7.08350195877717],"停止時熱量 Q"],
    ["electrostatic-induction","帶電棒電量|距離|葉片張角|感應電量占棒子的",[3.8,8],[30.003622410977016,42.857142857142854],"葉片平衡張角"]
  ]) {
    const k="pl-record-"+id+":zh-Hant";
    localStorage.setItem(k,JSON.stringify([{sig,m:[],s,r}]));
    const rec=await openTable(id);
    click(rec.button("記一行"));
    const entries=JSON.parse(localStorage.getItem(k));
    R.ok(entries.length===2 && entries.every(e=>e.sig===sig) && entries[1].r.every((v,j)=>Math.abs(v-r[j])<1e-8),id+" 讀回原欄位且物理量一致");
    try {
      URL.createObjectURL = blob => { csv=blob; return "blob:record-test"; };
      click(rec.button("CSV"));
    } finally { URL.createObjectURL=create; }
    R.ok((await csv.text()).split("\n")[0].includes(label),id+" 匯出新欄名");
    rec.stop();
  }
  document.documentElement.lang = "ja";
  const ja = await openTable("wheatstone");
  click(ja.button("記一行"));
  R.ok(ja.rows().length === 1, "日文版有自己的表格");
  ja.stop();
  document.documentElement.lang = "zh-Hant";
  const zh = await openTable("wheatstone");
  R.ok(zh.rows().length === 2, "日文版新增資料不會蓋掉中文版原有的兩列");
  const save = localStorage.setItem;
  try {
    localStorage.setItem = () => { throw new Error("quota"); };
    click(zh.button("記一行"));
  } finally { localStorage.setItem = save; }
  const hint = find(zh.panel, "sim-record-hint");
  R.ok(!hint.hidden && hint.textContent.includes("下載 CSV") && !zh.button("CSV").disabled && zh.rows().length === 3, "空間不足時顯示提醒，仍可下載該列");
  click(zh.button("記一行"));
  R.ok(hint.hidden && JSON.parse(localStorage.getItem(oldKey + ":zh-Hant")).length === 4, "空間恢復後，先前沒存進去的資料也能補存");
  zh.stop();
  R.done();
})().catch(e => { console.error(e); process.exit(1); });
