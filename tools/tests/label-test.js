/*
 * label-test.js — 畫布上的標籤讀得到、不打架
 *
 * 實驗的標註（數值、名稱、力的符號）都經過 PL.draw.text。它負責四件事，這裡逐一鎖住：
 *   1. 底色是什麼都讀得到：對比至少 4.5（WCAG AA）。
 *   2. 兩個標籤撞在一起，後寫的會讓開；快被畫布切掉的會拉回來；寫在卡片裡的不會跑出去。
 *   3. v_max、T_AB 這種寫法畫成真的下標。
 *   4. 畫布變大時整台放大，手機上或太矮時整台縮小（版面是固定座標的實驗用 minH）。
 */
require("./harness.js");
const { reporter } = require("./_lib.js");
const PL = window.PhysicsLab, D = PL.draw;
const R = reporter();
let theme = "light"; document.documentElement.getAttribute = () => theme;
const list = a => a.slice(0, 5).join("、") + (a.length > 5 ? "…共 " + a.length + " 個" : "");

function canvas(w, h, aspect, opts, cls) {
  const wrap = document.createElement("div"); if (cls) wrap.className = cls; wrap.getBoundingClientRect = () => ({ left: 0, top: 0, right: w, bottom: h, width: w, height: h });
  const cv = PL.canvas.create(wrap, aspect || h / w, 780, opts); cv.clear();
  const out = []; cv.ctx.fillText = (s, x, y) => out.push({ s: String(s), x, y, size: parseFloat(/([\d.]+)px/.exec(cv.ctx.font)[1]) });
  return { cv, ctx: cv.ctx, out };
}

R.section("字在任何底色上都讀得到");
{
  const toLin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const lum = css => { const c = PL.theme.parseColor(css); return 0.2126 * toLin(c[0]) + 0.7152 * toLin(c[1]) + 0.0722 * toLin(c[2]); };
  const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const inks = ["#ffffff", "#e6edf3", "#16202e", "#000000", "#4bae9b", "#1f5fc4", "#d9463b", "#f0b429", "#8a5cf6", "#ff9d3c", "#7fd0ff", "#2e9d5c", "#808080", "rgb(255,90,130)", "rgba(230,237,243,0.72)", "rgba(30,40,60,0.6)"];
  const bad = []; let n = 0;
  ["light", "dark"].forEach(t => {
    theme = t; const { ctx } = canvas(640, 400);
    inks.forEach(c => { for (let bg = 0.02; bg <= 1; bg += 0.035) {
      const out = PL.theme.ink(ctx, c, 10, 10, "text", bg), a = (PL.theme.parseColor(out) || [0, 0, 0, 1])[3];
      n += 1;
      // 半透明的字疊上底色之後才是眼睛看到的顏色
      const g = 255 * (bg <= 0.0031308 ? bg * 12.92 : 1.055 * Math.pow(bg, 1 / 2.4) - 0.055), p = PL.theme.parseColor(out).slice(0, 3).map(v => v * a + g * (1 - a));
      const r = ratio(lum("rgb(" + p.map(Math.round).join(",") + ")"), bg);
      // 亮度 0.18 附近的中間灰，白字和黑字最多都只有 4.6，留一點餘裕給取整
      if (r < (a < 1 ? 3.8 : 4.15)) bad.push(t + " " + c + " 在亮度 " + bg.toFixed(2) + " 上只有 " + r.toFixed(2));
    } });
  });
  theme = "light";
  R.ok(!bad.length, "16 種顏色 × 各種底色，對比都夠", bad.length ? list(bad) : n + " 組");
  const { ctx } = canvas(640, 400), keep = PL.theme.ink(ctx, "#1f5fc4", 10, 10, "text", 0.95);
  R.ok(keep === "#1f5fc4", "本來就清楚的顏色不改", keep);
}

R.section("標籤不打架");
{
  const { ctx, out } = canvas(640, 400), box = (q, w) => [q.x, q.y - q.size * 0.82, q.x + w, q.y + q.size * 0.18];
  D.text(ctx, "張力 T", 100, 100, { size: 12 }); D.text(ctx, "重力 mg", 104, 103, { size: 12 });
  const [a, b] = out.map(q => box(q, q.s.length * 6)), over = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  R.ok(over <= 1.6, "後寫的那一個讓開", "重疊 " + over.toFixed(1) + " px");
  out.length = 0; D.text(ctx, "同一句", 300, 200, { size: 12 }); D.text(ctx, "同一句", 300, 200, { size: 12 });
  R.ok(out[0].y === out[1].y, "同一句話在同一個位置寫兩次（描邊、加粗）不算打架");
  out.length = 0; D.text(ctx, "靠右邊的長標籤", 625, 300, { size: 12 }); D.text(ctx, "靠上邊", 40, 4, { size: 12 });
  R.ok(out[0].x + 7 * 6 <= 640 && out[1].y - 12 * 0.82 >= 0, "超出畫布邊緣的拉回來", "x " + out[0].x.toFixed(0) + "，y " + out[1].y.toFixed(0));
  out.length = 0; D.text(ctx, "已經滑出畫面的標籤", 900, 300, { size: 12 });
  R.ok(out[0].x === 900, "整個在畫面外的（跟著物體跑出去）不硬拉回來");
}
{
  const { ctx, out } = canvas(640, 400);
  D.rect(ctx, 20, 20, 150, 46, { fill: "#ffffff", r: 8 });
  D.text(ctx, "等效焦距", 30, 38, { size: 11 }); D.text(ctx, "60 cm", 30, 44, { size: 13 }); D.text(ctx, "凸透鏡 f = 40 cm", 60, 58, { size: 12 });
  R.ok(out.slice(0, 2).every(q => q.y > 20 && q.y < 67), "寫在卡片裡的字留在卡片裡", out.map(q => q.y.toFixed(0)).join("、"));
}
{
  const { ctx, out } = canvas(640, 400);
  D.text(ctx, "小字", 200, 200, { size: 7 });
  R.ok(out[0].size >= 9.4, "太小的字放大到讀得到", out[0].size + " px");
}

R.section("下標");
{
  const { ctx, out } = canvas(640, 400), show = s => { out.length = 0; D.text(ctx, s, 50, 150, { size: 14 }); return out.map(q => (q.size < 13 ? "<" + q.s + ">" : q.s)).join("|"); };
  [["v_max = 3 m/s", "v|<max>| = 3 m/s"], ["T_(AB) 與 T_(BC)", "T|<AB>| 與 T|<BC>"], ["656 nm H_α", "656 nm H|<α>"], ["E_高 − E_低", "E|<高>| − E|<低>"], ["檔名 a-b", "檔名 a-b"]].forEach(([s, want]) => R.ok(show(s) === want, s, show(s)));
  out.length = 0; D.text(ctx, "v_max", 300, 150, { size: 14, align: "center" });
  const l = out[0].x, r = out[1].x + 3 * 6; R.ok(Math.abs((l + r) / 2 - 300) < 1, "置中的標籤連下標一起算寬度");
}

/*
 * 引擎在真的畫布上包了兩層：太小的字放大一點、實驗自己填的底色也登記。
 * Node 的假畫布不會經過這兩層，所以這裡做一個「和瀏覽器一樣挑剔」的替身：參數不對就丟例外。
 * 由來：fill("evenodd") 被多傳了一個 undefined，瀏覽器直接拒收，五個實驗只剩背景。
 */
R.section("包在畫布外面的那一層");
{
  const stub = document.createElement("canvas").getContext("2d"), calls = [];
  class Path2D {}
  class Ctx {
    fill(...a) { if (a.length > 2 || (a.length && !(a[0] instanceof Path2D) && !["nonzero", "evenodd"].includes(a[0])) || (a.length === 2 && !["nonzero", "evenodd"].includes(a[1]))) throw new TypeError("fill 的參數不對"); if (a.length === 2 && !(a[0] instanceof Path2D)) throw new TypeError("parameter 1 is not of type 'Path2D'"); calls.push(["fill", a]); }
    fillText(...a) { if (a.length < 3 || a.length > 4 || (a.length === 4 && a[3] === undefined)) throw new TypeError("fillText 的參數不對"); calls.push(["fillText", a, this.font]); }
    fillRect(...a) { if (a.length !== 4) throw new TypeError("fillRect 的參數不對"); calls.push(["fillRect", a]); }
    beginPath(...a) { if (a.length) throw new TypeError("beginPath 不收參數"); }
  }
  Object.keys(stub).forEach(k => { if (typeof stub[k] === "function" && !(k in Ctx.prototype)) Ctx.prototype[k] = stub[k]; });
  const had = globalThis.CanvasRenderingContext2D; globalThis.CanvasRenderingContext2D = Ctx;
  const wrap = document.createElement("div"); wrap.getBoundingClientRect = () => ({ left: 0, top: 0, right: 552, bottom: 330, width: 552, height: 330 });
  const real = new Ctx(); Object.assign(real, { canvas: null, fillStyle: "#000", font: "10px sans-serif", textAlign: "start", textBaseline: "alphabetic", globalAlpha: 1 });
  const made = document.createElement; document.createElement = t => { const e = made.call(document, t); if (t === "canvas") e.getContext = () => real; return e; };
  const cv = PL.canvas.create(wrap, 0.6), ctx = cv.ctx; document.createElement = made; cv.clear();
  let err = ""; const p = new Path2D();
  try { ctx.beginPath(); ctx.fill(); ctx.fill("evenodd"); ctx.fill(p); ctx.fill(p, "evenodd"); ctx.fillRect(10, 10, 200, 60); ctx.fillText("12", 5, 6); ctx.fillText("12", 5, 6, 40); } catch (e) { err = e.message; }
  R.ok(!err, "fill、fillRect、fillText 的各種寫法都原封不動傳下去", err || calls.filter(c => c[0] === "fill").map(c => "(" + c[1].map(a => (typeof a === "string" ? a : "Path2D")).join(", ") + ")").join(" "));
  // 說明卡用 rrPath + fill 畫：上面的淺色字不會被換成深色
  ctx.fillStyle = "rgba(10,30,40,0.8)"; PL.apparatus.rrPath(ctx, 20, 100, 260, 62, 7); ctx.fill();
  const at = calls.length; D.text(ctx, "寫在深色卡片上", 34, 126, { color: "#fff6d0", size: 12 });
  R.ok(PL.theme.luminance(PL.theme.parseColor(ctx.fillStyle)) > 0.5, "自己畫的深色卡片，上面的字維持淺色", ctx.fillStyle);
  ctx.font = "6.5px sans-serif"; ctx.fillText("刻度", 50, 200); const f = calls[calls.length - 1][2];
  R.ok(parseFloat(f) > 7.9 && ctx.font === "6.5px sans-serif", "實驗自己寫的小字放大一點，寫完字級還原", f);
  R.ok(calls.length > at, "字有真的寫出去");
  globalThis.CanvasRenderingContext2D = had;
}

R.section("畫布大小");
{
  const big = canvas(1200, 740, 0.6).cv, mid = canvas(640, 400, 0.6).cv;
  R.ok(big.zoom > 1.5 && Math.abs(big.W - 680) < 60 && Math.abs(big.W * big.zoom - big.cssW) < 1, "投影機上整台放大，座標還是設計時的大小", "放大 " + big.zoom.toFixed(2) + " 倍，W = " + big.W.toFixed(0));
  R.ok(mid.zoom === 1 && mid.W === 640, "一般寬度維持原樣");
  const low = canvas(552, 400, 0.6, { minH: 420 }).cv, phone = canvas(340, 400, 0.6, { minH: 420 }).cv;
  R.ok(low.zoom < 1 && low.H >= 419, "版面需要一定高度的實驗，窄畫面整台縮小", "縮成 " + low.zoom.toFixed(2) + " 倍，H = " + low.H.toFixed(0));
  R.ok(phone.zoom >= 0.77 && phone.H >= 419, "手機上縮到 0.78 倍為止，不夠的部分讓畫布高一點", "H = " + phone.H.toFixed(0));
  // 手機：只有實驗台的畫布整台縮一點；圖表、放大窗維持原樣
  const lab = canvas(358, 400, 0.6, null, "sim-canvas-wrap").cv, chart = canvas(358, 400, 0.6, null, "sim-chart").cv;
  R.ok(Math.abs(lab.W - 459) < 2 && Math.abs(lab.cssW - 358) < 1, "手機上的實驗台用 460 px 寬的座標畫，器材之間不擠", "縮成 " + lab.zoom.toFixed(2) + " 倍，W = " + lab.W.toFixed(0));
  R.ok(chart.zoom === 1, "手機上的圖表不縮");
  // 縮小的畫布上，字補回到看得清楚，描邊和字一樣大
  const { ctx } = canvas(358, 400, 0.6, null, "sim-canvas-wrap"), sizes = [];
  ctx.getTransform = () => ({ a: lab.dpr, b: 0, c: 0, d: lab.dpr, e: 0, f: 0 });      // 替身的 getTransform 固定回傳 1 倍，這裡要真的縮小
  ctx.strokeText = function () { sizes.push(["stroke", this.font]); }; ctx.fillText = function () { sizes.push(["fill", this.font]); };
  D.text(ctx, "張力 T", 200, 120, { size: 10 });
  const px = sizes.map(q => parseFloat(/([\d.]+)px/.exec(q[1])[1]));
  R.ok(px.length === 2 && px[0] === px[1] && px[0] * lab.zoom > 9.2, "手機上的標籤在螢幕上不小於 9.2 px，描邊和字一樣大", px.map(v => (v * lab.zoom).toFixed(1)).join(" / ") + " px");
}
R.done();
