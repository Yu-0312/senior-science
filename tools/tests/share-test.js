/*
 * share-test.js — 分享「現在這個畫面」（js/sim-share.js）
 *
 * 分享連結是別人給的網址，QR code 是印在投影幕上給全班掃的：錯了當場就出糗，而且很難回頭查。
 *   1. 226 個實驗：把每個控制項改掉、做成連結、在重新打開的實驗上套用，狀態要一模一樣。
 *   2. 亂寫的網址不會讓頁面壞掉，數值一律夾在控制項自己的範圍內。
 *   3. QR code 真的掃得出來：這裡另外寫一個解碼器，從黑白格子讀回文字，並核對糾錯碼。
 */
require("./harness.js");
const { reporter, allIds } = require("./_lib.js");
const PL = window.PhysicsLab;
const R = reporter();
document.documentElement.getAttribute = () => "dark";
const list = a => a.slice(0, 5).join("、") + (a.length > 5 ? "…共 " + a.length + " 個" : "");

let ctx = null;
PL._hooks.onBuilt(c => { ctx = c; });
function build(id) {
  ctx = null;
  const root = document.createElement("div"); root.dataset = { simId: id };
  const api = PL.get(id).build(root);
  return { root, ctx, stop() { if (api && api.stop) api.stop(); if (root._plAbort) root._plAbort.abort(); } };
}

R.section("連結存得下、也還原得回來");
{
  const bad = [], long = [], none = [];
  let controls = 0, picks = 0, longest = 0;
  allIds(PL).forEach(id => {
    const a = build(id), sa = a.ctx.states || [];
    if (!sa.length) { none.push(id); a.stop(); return; }
    // 每個數值控制項移到範圍的三分之一（照它自己的刻度取整），選項換成另一個
    sa.forEach(s => {
      try {
        if (s.kind === "number") s.set(s.min + (s.max - s.min) / 3);
        else { const o = (s.options || []).find(v => v !== s.get()); if (o != null) { s.set(o); if (s.get() === o) picks += 1; } }
      } catch (e) {}
    });
    controls += sa.length;
    const hash = PL.share.encode(a.ctx), want = sa.map(s => s.get());
    longest = Math.max(longest, hash.length);
    if (hash.length > 260) long.push(id + "（" + hash.length + "）");
    a.stop();
    const b = build(id), data = PL.share.parse(hash);
    if (data) PL.share.apply(b.ctx, data);
    (b.ctx.states || []).forEach((s, i) => {
      const v = s.get(), w = want[i];
      if (typeof w === "number" ? Math.abs(v - w) > 1e-5 * Math.max(1, Math.abs(w)) : v !== w) bad.push(id + "：第 " + (i + 1) + " 個控制項 " + w + " → " + v);
    });
    b.stop();
  });
  R.ok(!bad.length, "改過的狀態重新打開後一模一樣", bad.length ? list(bad) : controls + " 個控制項");
  R.ok(picks > 40, "選單、選項晶片與勾選框也算在內", picks + " 個");
  R.ok(!long.length, "網址夠短，QR code 不會太密", long.length ? list(long) : "最長 " + longest + " 字元");
  R.ok(none.length < 12, "幾乎每個實驗都有可以分享的狀態", none.length ? "沒有控制項的：" + list(none) : "");
}

R.section("沒有改過就不寫進網址");
{
  const a = build("pendulum");
  R.ok(PL.share.encode(a.ctx) === "#pendulum", "預設狀態的連結就是一般連結", PL.share.encode(a.ctx));
  location.search = "?source=" + "x".repeat(600);
  R.ok(!PL.share.url().includes("source=") && !!window.PhysicsLabQR.matrix(PL.share.url()), "來源網頁的查詢字串不會跟著分享或塞滿 QR code");
  location.search = "";
  a.stop();
}

R.section("相依控制項的還原順序");
{
  const sat = build("satellite-orbit");
  PL.share.apply(sat.ctx, PL.share.parse("#satellite-orbit?s=2~1200"));
  R.ok(sat.ctx.states[0].get() === "cannon" && sat.ctx.states[2].get() === 1200, "改衛星高度後仍保留分享時的牛頓大砲情境");
  sat.stop();
  const gauge = build("vernier-micrometer");
  PL.share.apply(gauge.ctx, PL.share.parse("#vernier-micrometer?s=3~45_0~micrometer"));
  R.ok(gauge.ctx.states[3].get() === 25, "先切換到測微器，再依切換後的 25 mm 量程還原");
  gauge.stop();
}

R.section("亂寫的網址");
{
  const a = build("pendulum"), init = a.ctx.states.map(s => s.get()), nums = a.ctx.states.filter(s => s.kind === "number");
  const evil = ["#pendulum?s=99~5", "#pendulum?s=0~NaN_1~Infinity", "#pendulum?s=x~1_~_~~~", "#pendulum?s=0~%E0%A4%A", "#pendulum?v=3d:<img onerror=alert(1)>", "#pendulum?s=-1~5_1.5~3", "#pendulum?" + "a".repeat(5000), "#%E0%A4%A?s=0~1", "#?s=0~1", "#pendulum?s"];
  const threw = [];
  evil.forEach(h => { try { const d = PL.share.parse(h); if (d) PL.share.apply(a.ctx, d); } catch (e) { threw.push(h.slice(0, 40) + "：" + e.message); } });
  R.ok(!threw.length, "都不會丟例外", list(threw));
  R.ok(a.ctx.states.every((s, i) => s.get() === init[i]), "看不懂的值直接忽略，實驗維持預設");
  const wrong = ["#ohms?s=0~1", "#pendulum?s=0~_1~%20", "#pendulum?s=0~0x2", "#pendulum?s=+0~1"];
  R.ok(wrong.every(h => !PL.share.apply(a.ctx, PL.share.parse(h))) && a.ctx.states.every((s, i) => s.get() === init[i]), "別的實驗、空白、非十進位與無效索引不套用，也不提示成功");
  R.ok(["3d:20,15,,4,5,6", "3d:361,20,30,0,0,0", "3dX"].every(v => !PL.share.parse("#pendulum?v=" + v).view) &&
    ["2d", "3d", "3d:front", "3d:-179.1,20,30,0,0,0"].every(v => PL.share.parse("#pendulum?v=" + v).view === v),
    "只接受可辨識的視角，六個鏡頭參數不可留空，方位角限定一圈內");
  PL.share.apply(a.ctx, PL.share.parse("#pendulum?s=0~1e99_1~-1e99"));
  R.ok(nums.every(s => s.get() >= s.min && s.get() <= s.max), "超出範圍的數值夾回控制項的上下限", nums.map(s => s.get()).join("、"));
  a.stop();
  const ohm = build("ohms");
  const fuse = ohm.ctx.states.findIndex(s => s.kind === "text" && !s.labels && s.get() === "1");
  R.ok(!PL.share.apply(ohm.ctx, PL.share.parse("#ohms?s=" + fuse + "~bad")) && ohm.ctx.states[fuse].get() === "1", "未知選項不會取消勾選保險絲");
  ohm.stop();
  const shot = build("projectile"), i = shot.ctx.states.findIndex(s => s.multi);
  const start = shot.ctx.states[i].get(), prefix = "#projectile?s=" + i + "~";
  PL.share.apply(shot.ctx, PL.share.parse(prefix + "traj%20bad"));
  R.ok(!!start && shot.ctx.states[i].get() === start, "無效的多選值不會改掉原設定");
  PL.share.apply(shot.ctx, PL.share.parse(prefix));
  R.ok(shot.ctx.states[i].get() === "", "多選允許全部取消");
  shot.stop();
}

/* ==================== QR 解碼器 ====================
 * 照 ISO/IEC 18004 反著做一次：格式資訊 → 去遮罩 → 之字形讀碼 → 拆交錯 → 核對糾錯碼 → 讀出位元組。
 * 和 sim-share.js 的編碼器各寫各的，不共用任何表格以外的程式；兩邊都錯成同一個樣子的機會很小。 */
const EXP = [], LOG = []; for (let i = 0, v = 1; i < 255; i++) { EXP[i] = v; LOG[v] = i; v <<= 1; if (v > 255) v ^= 285; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
const BLOCKS = { // 版本 → [每區塊糾錯碼數, [區塊數, 每區塊資料碼數]…]（標準附錄的表 9）
  L: [0, [7, [1, 19]], [10, [1, 34]], [15, [1, 55]], [20, [1, 80]], [26, [1, 108]], [18, [2, 68]], [20, [2, 78]], [24, [2, 97]], [30, [2, 116]], [18, [2, 68], [2, 69]], [20, [4, 81]], [24, [2, 92], [2, 93]], [26, [4, 107]], [30, [3, 115], [1, 116]], [22, [5, 87], [1, 88]]],
  M: [0, [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]], [16, [4, 27]], [18, [4, 31]], [22, [2, 38], [2, 39]]]
};
const ALIGN = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70]];
function decode(M) {
  const n = M.length, ver = (n - 17) / 4, at = (x, y) => (M[y][x] ? 1 : 0);
  // 三個定位方塊
  const finder = (ox, oy) => [0, 1, 2, 3, 4, 5, 6].every(y => [0, 1, 2, 3, 4, 5, 6].every(x => { const d = Math.max(Math.abs(x - 3), Math.abs(y - 3)); return at(ox + x, oy + y) === (d === 2 ? 0 : 1); }));
  if (!finder(0, 0) || !finder(n - 7, 0) || !finder(0, n - 7)) throw new Error("定位方塊不對");
  let f = 0; [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]].forEach(([x, y], i) => { f |= at(x, y) << i; });
  let f2 = 0; for (let i = 0; i < 8; i++) f2 |= at(n - 1 - i, 8) << i; for (let i = 8; i < 15; i++) f2 |= at(8, n - 15 + i) << i;
  if (f !== f2) throw new Error("兩份格式資訊不一致");
  f ^= 0x5412; const level = { 1: "L", 0: "M" }[f >> 13], mask = (f >> 10) & 7; if (!level) throw new Error("容錯等級不對");
  const used = Array.from({ length: n }, () => new Array(n).fill(false)), block = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) used[y][x] = true; };
  block(0, 0, 9, 9); block(n - 8, 0, 8, 9); block(0, n - 8, 9, 8); block(6, 0, 1, n); block(0, 6, n, 1); if (ver > 6) { block(n - 11, 0, 3, 6); block(0, n - 11, 6, 3); }
  const al = ALIGN[ver]; al.forEach(y => al.forEach(x => { if ((x === 6 && (y === 6 || y === al[al.length - 1])) || (y === 6 && x === al[al.length - 1])) return; if (!at(x, y) || at(x + 1, y) || !at(x + 2, y)) throw new Error("校正圖形不對"); block(x - 2, y - 2, 5, 5); }));
  const inv = [(i, j) => (i + j) % 2, i => i % 2, (i, j) => j % 3, (i, j) => (i + j) % 3, (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2, (i, j) => (i * j) % 2 + (i * j) % 3, (i, j) => ((i * j) % 2 + (i * j) % 3) % 2, (i, j) => ((i + j) % 2 + (i * j) % 3) % 2][mask];
  const bits = []; let up = true;
  for (let c = n - 1; c > 0; c -= 2) { if (c === 6) c--; for (let k = 0; k < n; k++) { const y = up ? n - 1 - k : k; for (const x of [c, c - 1]) if (!used[y][x]) bits.push(at(x, y) ^ (inv(y, x) === 0 ? 1 : 0)); } up = !up; }
  const words = []; for (let i = 0; i + 8 <= bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  const [ec, ...groups] = BLOCKS[level][ver], blocks = []; groups.forEach(([c, d]) => { for (let i = 0; i < c; i++) blocks.push({ size: d, data: [], ec: [] }); });
  let p = 0; const most = Math.max(...blocks.map(b => b.size));
  for (let i = 0; i < most; i++) blocks.forEach(b => { if (i < b.size) b.data.push(words[p++]); });
  for (let i = 0; i < ec; i++) blocks.forEach(b => b.ec.push(words[p++]));
  // 糾錯碼要剛好整除：每個伴隨式都是 0
  blocks.forEach(b => { const all = b.data.concat(b.ec); for (let k = 0; k < ec; k++) { let s = 0; all.forEach(w => { s = mul(s, EXP[k]) ^ w; }); if (s) throw new Error("糾錯碼對不上"); } });
  const data = [].concat(...blocks.map(b => b.data)), bin = data.map(w => w.toString(2).padStart(8, "0")).join(""); let q = 0; const take = k => { const v = parseInt(bin.slice(q, q + k), 2); q += k; return v; };
  if (take(4) !== 4) throw new Error("不是位元組模式");
  const len = take(ver < 10 ? 8 : 16), out = []; for (let i = 0; i < len; i++) out.push(take(8));
  return { text: Buffer.from(out).toString("utf8"), ver, level, mask };
}

R.section("QR code 掃得出來");
{
  const base = "https://senior-science.vercel.app/", bad = [], vers = {}, masks = new Set();
  const texts = [base + "#pendulum", base + "ja/#ac-generator?s=0~3.5&v=3d:axis", "A", "物理實驗室：單擺 T = 2π√(L/g)", base + "#lens?s=0~12.5_1~30_2~" + encodeURIComponent("凹透鏡") + "&v=3d:-34.5,12.2,88.1,0,20.5,-3"];
  for (let n = 5; n <= 500; n += 11) texts.push((base + "#kepler-orbits?s=0~0.35_1~12.75_2~3&v=3d&x=" + "abcXYZ0123456789".repeat(40)).slice(0, n));
  texts.forEach(t => {
    try { const M = window.PhysicsLabQR.matrix(t), d = decode(M); vers[d.ver + d.level] = 1; masks.add(d.mask); if (d.text !== t) bad.push("讀到「" + d.text.slice(0, 30) + "」"); }
    catch (e) { bad.push(t.length + " 字元：" + e.message); }
  });
  R.ok(!bad.length, "每一張都讀得回原來的文字，糾錯碼也對", bad.length ? list(bad) : texts.length + " 張");
  R.ok(Object.keys(vers).length >= 12, "各種大小都測到", Object.keys(vers).join(" "));
  R.ok(masks.size >= 4, "遮罩有依內容挑選", [...masks].sort().join(" "));
  R.ok(window.PhysicsLabQR.matrix("x".repeat(600)) === null, "太長的內容回報做不出來，不會畫出掃不到的圖");
  const svg = window.PhysicsLabQR.svg(base + "#pendulum");
  R.ok(/^<svg[^>]*viewBox="0 0 (\d+) \1"/.test(svg) && Number(/viewBox="0 0 (\d+)/.exec(svg)[1]) === window.PhysicsLabQR.matrix(base + "#pendulum").length + 8, "圖的四周留了四格白邊");
}

R.done();
