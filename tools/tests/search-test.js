/*
 * search-test.js — 搜尋（js/search.js）：學生會打的說法，要找得到對的實驗
 *
 * 2026-12 拿 223 個常見的說法去試，有 51 個什麼都找不到：e=mc2、1/2mv^2、平拋、多普勒、牛二、玻璃磚、第一宇宙速度…
 * 這裡記著「打什麼 → 第一個應該是哪個實驗」。改了標題、用詞或排序，這裡會先叫。
 */
require("./harness.js");
const path = require("path");
const { reporter } = require("./_lib.js");
const R = reporter();
const S = require(path.join(process.cwd(), "js/search.js"));
const { plain } = require(path.join(process.cwd(), "js/formula.js"));

const C = window.PhysicsLabCurriculum, items = [];
C.modules.forEach(m => m.experiments.forEach(e => items.push({ f: e, id: e.id, title: e.title, mod: m.title + " 模組" + m.no,
  body: e.concept + " " + (e.points || []).join(" ") + " " + plain(e.formula) })));
const index = S.build(items), ids = new Set(items.map(i => i.id));
const find = q => S.search(index, q).hits.map(e => e.id);

R.section("對照表");
const stray = Object.keys(S.WORDS).filter(id => !ids.has(id));
R.ok(!stray.length, "別的說法（WORDS）都掛在真的有的實驗上（" + Object.keys(S.WORDS).length + " 個實驗）", stray.join("、"));
const text = items.map(i => S.fold(i.title + "|" + i.body + "|" + (S.WORDS[i.id] || ""))).join("|");
const dead = S.SPELL.filter(p => !p.from || !p.to || text.indexOf(p.to) < 0);
R.ok(!dead.length, "別的寫法（SPELL）換過去的詞，頁面上真的有在用（" + S.SPELL.length + " 組）", dead.map(p => p.from + " → " + p.to).join("、"));

R.section("每個實驗用自己的標題都排第一");
const lost = items.filter(i => find(i.title)[0] !== i.id);
R.ok(!lost.length, "226 個標題整句打進去，第一個就是它", lost.map(i => i.title + " → " + find(i.title)[0]).join("、"));

R.section("打什麼，第一個是哪個實驗");
const FIRST = {
  "e=mc2": "mass-energy", "E=mc²": "mass-energy", "e=mc^2": "mass-energy", "F=ma": "newton2", "f = ma": "newton2", "PV = nRT": "gas", "v=ir": "ohms", "λ=h/p": "matter-wave",
  "f=kx": "hookes-law", "t=2pi sqrt(l/g)": "pendulum", "T=2π√(L/g)": "pendulum", "1/f=1/p+1/q": "mirror", "E=hf": "photoelectric",
  "牛一": "inertia", "牛二": "newton2", "牛三": "newton3", "平拋": "projectile", "斜拋": "projectile", "g值": "freefall", "重力加速度": "pendulum-measure-g",
  "多普勒": "doppler", "庫倫": "coulomb", "楞次": "lenz", "冷次定律是什麼": "lenz", "伯努利": "bernoulli", "柏努利": "bernoulli", "折射定律": "snell", "斯涅爾": "snell", "胡克": "hookes-law",
  "開普勒": "kepler-orbits", "卡文迪許": "cavendish-balance", "盧瑟福": "rutherford", "玻爾": "bohr-hydrogen", "惠斯通": "wheatstone", "基爾霍夫": "kirchhoff", "洛倫茲力": "lorentz", "馬呂斯": "malus-law",
  "勻加速": "uniform-accel", "勻速圓周": "circular", "機械能守恆": "loop-track", "動能定理": "work-energy", "電動機": "dc-motor", "回旋加速器": "cyclotron-frequency", "諧振": "resonance", "壓強": "contact-pressure",
  "核能": "mass-energy", "波粒二象性": "photoelectric", "X光": "em-spectrum", "x-ray": "x-ray-tube", "游標尺": "vernier-micrometer", "分厘卡": "vernier-micrometer", "追趕": "chase-and-meet",
  "第一宇宙速度": "satellite-orbit", "玻璃磚": "refraction-slab", "牛頓環": "thin-film", "近視": "human-eye", "彩虹": "dispersion", "電費": "electric-heating", "電磁爐": "eddy-current", "過山車": "energy-track", "車禍": "crumple-zone",
  "單擺的週期": "pendulum", "單擺 周期": "pendulum", "楊氏雙狹縫": "double-slit", "虎克定律的公式": "hookes-law", "光電效應截止電壓": "photoelectric", "聲音的三要素": "sound-properties",
  "pendulum": "pendulum", "doppler": "doppler"
};
const wrong = Object.keys(FIRST).filter(q => find(q)[0] !== FIRST[q]);
R.ok(!wrong.length, Object.keys(FIRST).length + " 個常見說法", wrong.map(q => q + " → " + (find(q)[0] || "找不到") + "（應該是 " + FIRST[q] + "）").join("\n      "));

R.section("說明用了哪一個寫法、標起來的位置");
R.ok(S.search(index, "楞次").shown === "冷次" && S.search(index, "冷次").shown === null, "打楞次會說「顯示「冷次」的結果」，打冷次不用說");
const mark = (t, q) => S.marks(t, S.search(index, q).terms).map(r => t.slice(r[0], r[1])).join("/");
R.ok(mark("單擺測重力加速度 g", "重力加速度") === "重力加速度" && mark("牛頓第二運動定律 F = ma", "f=ma") === "F = ma" && mark("冷次定律", "楞次") === "冷次", "標起來的是標題裡對得上的那幾個字（打 f=ma 標 F = ma）");
R.ok(!find("").length && !find("   ").length && !find("，").length && !find("<img src=x onerror=alert(1)>").length && !find("沒有這種東西啦").length, "空白、標點、亂打不會列出一堆");

R.done();
