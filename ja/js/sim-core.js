/*
 * sim-core.js — 模擬引擎
 * 提供：實驗註冊、響應式高解析 canvas、滑桿／按鈕／下拉／讀數等控制項、
 * 動畫迴圈、向量與圖形繪製助手、以及可重複使用的 Graph 座標系。
 * 所有互動實驗都以 PhysicsLab.register(id, { build(root) }) 註冊。
 */
(function () {
  "use strict";

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* -------------------------------------------------------------------------
     主題色讀取
     getComputedStyle 會強制樣式重算，而 col() 在每個影格會被呼叫數十次。
     以「主題 + 模組色」為鍵做快取，切換時自動失效。
     ------------------------------------------------------------------------- */
  const themeCache = { key: "", values: new Map() };

  function themeName() {
    return document.documentElement.getAttribute("data-theme") || "dark";
  }

  function cacheKey() {
    // 讀 inline style 不會觸發重算，比 getComputedStyle 便宜得多。
    return themeName() + "|" + document.documentElement.style.getPropertyValue("--m-color");
  }

  /* -------------------------------------------------------------------------
     「主題衍生色」登記簿

     墨色層存在的理由是搶救**實驗檔裡寫死的顏色**——例如某個實驗直接寫 #fff
     畫一個標記點，深色台上很清楚，切到淺色主題就整片消失。

     但 col()、theme.pale()、theme.shade() 回傳的顏色**本身就已經隨主題變化**，
     它們是「刻意選好的表面色」，不需要也不可以被墨色層再改一次。
     圖表底板就是最好的例子：淺色主題下它本來就該是淺的（#f3f7fc），
     墨色層卻把它當成「淺色畫在淺背景上」翻成近黑色，
     189 個實驗的圖表因此變成一塊黑洞。

     這裡把這些顏色登記起來，讓 ink() 在「用作填色面」時直接放行。
     文字與線條不放行——col("text") 的深色字疊在深色物件上還是會看不見，
     那種情況仍然需要墨色層介入。
     ------------------------------------------------------------------------- */
  const themeSurfaces = { key: "", set: new Set() };
  function markThemeColor(v) {
    const key = cacheKey();
    if (themeSurfaces.key !== key) { themeSurfaces.key = key; themeSurfaces.set.clear(); }
    themeSurfaces.set.add(v);
    return v;
  }
  function isThemeSurface(v) {
    return themeSurfaces.key === cacheKey() && themeSurfaces.set.has(v);
  }

  // 讀取目前主題色（隨深／淺色切換即時更新）
  function col(name, fallback) {
    const key = cacheKey();
    if (themeCache.key !== key) { themeCache.key = key; themeCache.values.clear(); }
    let v = themeCache.values.get(name);
    if (v === undefined) {
      v = getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim();
      themeCache.values.set(name, v);
    }
    return markThemeColor(v || fallback || "#34d3c4");
  }

  /* -------------------------------------------------------------------------
     主題感知墨色（Adaptive ink）

     84 個實驗檔裡有大量寫死的白色系顏色（#fff、#e6edf3、rgba(255,255,255,α)…），
     在深色實驗台上很清楚，切到淺色主題就整片消失。逐一改寫 250 多處既易漏又難維護，
     因此改在繪圖層做「依背景自動選墨色」：

       1. D.bg() 會重置一張粗網格（每格 12px），記錄該處背景的相對亮度。
       2. D.disc / D.rect / D.ring 等有填色的圖形，會把覆蓋到的格子更新成填色亮度。
       3. 畫線與文字時，若要求的顏色屬於「淺色系」而底下的格子也是淺的，
          就換成等透明度的深色墨水；若底下是彩色圓點或深色方塊，白字原樣保留。

     全部用算術完成，不做 getImageData 回讀，因此不影響 45fps 的模擬效能。
     ------------------------------------------------------------------------- */
  const INK_CELL = 12;                 // 粗網格邊長（邏輯 px）
  const LIGHT_INK = [22, 32, 46];      // 淺色主題的深墨水 #16202e
  const DARK_INK = [238, 243, 250];    // 深色主題的亮墨水 #eef3fa
  const colorCache = new Map();

  // 把 #rgb / #rrggbb / rgb() / rgba() 解析成 [r, g, b, a]；認不得就回傳 null。
  function parseColor(input) {
    if (typeof input !== "string") return null;
    const raw = input.trim();
    if (!raw) return null;
    if (colorCache.has(raw)) return colorCache.get(raw);
    let out = null;
    if (raw[0] === "#") {
      const hex = raw.slice(1);
      if (hex.length === 3 || hex.length === 4) {
        out = [parseInt(hex[0] + hex[0], 16), parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16),
          hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1];
      } else if (hex.length === 6 || hex.length === 8) {
        out = [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16),
          hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1];
      }
    } else if (/^rgba?\(/i.test(raw)) {
      const parts = raw.slice(raw.indexOf("(") + 1, raw.lastIndexOf(")")).split(/[,/\s]+/).filter(Boolean);
      if (parts.length >= 3) {
        const channel = s => s.indexOf("%") >= 0 ? Math.round(parseFloat(s) * 2.55) : parseFloat(s);
        out = [channel(parts[0]), channel(parts[1]), channel(parts[2]),
          parts.length > 3 ? (parts[3].indexOf("%") >= 0 ? parseFloat(parts[3]) / 100 : parseFloat(parts[3])) : 1];
      }
    }
    if (out && out.some(v => !isFinite(v))) out = null;
    if (colorCache.size < 512) colorCache.set(raw, out);
    return out;
  }

  // 相對亮度（sRGB luminance，0 = 純黑、1 = 純白）
  function luminance(rgb) {
    const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
  }

  // 飽和度低＋亮度高的顏色，才算「為了深色背景而寫死的白色系」。
  function isPaleNeutral(rgb) {
    const max = Math.max(rgb[0], rgb[1], rgb[2]), min = Math.min(rgb[0], rgb[1], rgb[2]);
    if (max === 0) return false;
    const chroma = (max - min) / 255;
    return chroma <= 0.16 && luminance(rgb) >= 0.42;
  }

  function rgba(rgb, alpha) {
    return "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + (alpha == null ? 1 : Math.min(1, alpha)) + ")";
  }

  // 每個 canvas context 掛一張亮度網格
  function inkMap(ctx) {
    let map = ctx._labInkMap;
    if (!map) { map = ctx._labInkMap = { cols: 0, rows: 0, cells: null, base: 0.04 }; }
    return map;
  }

  function resetInkMap(ctx, W, H, baseLum) {
    const map = inkMap(ctx);
    const cols = Math.max(1, Math.ceil(W / INK_CELL)), rows = Math.max(1, Math.ceil(H / INK_CELL));
    if (map.cols !== cols || map.rows !== rows || !map.cells) {
      map.cols = cols; map.rows = rows; map.cells = new Float32Array(cols * rows);
    }
    map.base = baseLum;
    map.cells.fill(baseLum);
    map.w = W; map.h = H; map.labels = []; map.boxes = []; map.cards = [];
  }

  // 把 ctx 目前的變換套到邏輯座標上，取得畫布上的實際位置。
  function toDevice(ctx, x, y) {
    let m = null;
    try { m = ctx.getTransform(); } catch (e) { return null; }
    if (!m) return null;
    const dpr = ctx._labDpr || 1;
    return { x: (m.a * x + m.c * y + m.e) / dpr, y: (m.b * x + m.d * y + m.f) / dpr };
  }

  // 亮度 ↔ 同亮度的灰階值（半透明的面疊上去之後是什麼亮度，要在灰階值上混）
  const grayOf = L => L <= 0.0031308 ? L * 12.92 : 1.055 * Math.pow(L, 1 / 2.4) - 0.055;
  const lumOf = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);

  // 記錄一塊填色覆蓋的區域亮度（供之後判斷文字要用什麼墨色）。plain：只記亮度，不當成一個框
  function noteFill(ctx, color, x, y, w, h, plain, opacity) {
    const map = ctx._labInkMap;
    if (!map || !map.cells) return;
    const rgb = parseColor(color), alpha = rgb ? rgb[3] * (opacity || 1) * (ctx.globalAlpha == null ? 1 : ctx.globalAlpha) : 0;
    if (alpha < 0.3) return;                              // 太透明就不算遮蔽
    const a = toDevice(ctx, x, y), b = toDevice(ctx, x + w, y + h);
    if (!a || !b) return;
    const own = luminance(rgb), xa = Math.min(a.x, b.x), xb = Math.max(a.x, b.x), ya = Math.min(a.y, b.y), yb = Math.max(a.y, b.y);
    // 同一塊面上的底色大多連續相同。沿用上一格的混色結果，避免每一格都重算三次冪。
    const solid = alpha > 0.97, top = solid ? 0 : grayOf(own) * alpha;
    const blend = under => solid ? own : lumOf(grayOf(under) * (1 - alpha) + top);
    // 半透明的卡片：先看它蓋住的地方原本多亮，再算疊上去之後的亮度
    const cell = (px, py) => map.cells[Math.max(0, Math.min(map.rows - 1, Math.floor(py / INK_CELL))) * map.cols + Math.max(0, Math.min(map.cols - 1, Math.floor(px / INK_CELL)))];
    let previous = cell((xa + xb) / 2, (ya + yb) / 2);
    const lum = blend(previous);
    let mixed = lum;
    // 格子中心被蓋到才算；只沾到邊就改掉整格的話，框外面緊鄰的標籤會選錯顏色
    const x0 = Math.max(0, Math.ceil(xa / INK_CELL - 0.5)), x1 = Math.min(map.cols - 1, Math.floor(xb / INK_CELL - 0.5));
    const y0 = Math.max(0, Math.ceil(ya / INK_CELL - 0.5)), y1 = Math.min(map.rows - 1, Math.floor(yb / INK_CELL - 0.5));
    for (let gy = y0; x0 <= x1 && gy <= y1; gy++) {
      const row = gy * map.cols;
      if (solid) { map.cells.fill(own, row + x0, row + x1 + 1); continue; }
      for (let i = row + x0; i <= row + x1; i++) {
        const under = map.cells[i];
        if (under !== previous) { previous = under; mixed = blend(under); }
        map.cells[i] = mixed;
      }
    }
    if (!plain) noteBox(map, xa, ya, xb, yb, lum);
  }

  /*
   * 實驗自己用 ctx 畫的底色也要算進去。
   * 說明卡、螢幕、黑板常常是 rrPath() 或 fillRect() 直接填的，沒有經過 PL.draw，
   * 亮度網格不知道那裡變暗了，寫在上面的淺色字就被換成深色。只看純色的填色；漸層由畫的人自己登記。
   */
  function watchFills(ctx) {
    if (typeof CanvasRenderingContext2D === "undefined" || !(ctx instanceof CanvasRenderingContext2D)) return;
    const begin = ctx.beginPath, fill = ctx.fill, rect = ctx.fillRect;
    ctx.beginPath = function () { ctx._labRR = null; begin.call(ctx); };
    ctx.fill = function (path) {
      fill.apply(ctx, arguments);                          // 參數原封不動：fill()、fill("evenodd")、fill(Path2D) 都有人用
      const r = path && typeof path === "object" ? null : ctx._labRR;
      if (r && typeof ctx.fillStyle === "string" && r[2] >= 24 && r[3] >= 10) noteFill(ctx, ctx.fillStyle, r[0], r[1], r[2], r[3]);
    };
    ctx.fillRect = function (x, y, w, h) {
      rect.call(ctx, x, y, w, h);
      if (w >= 24 && h >= 10 && typeof ctx.fillStyle === "string") noteFill(ctx, ctx.fillStyle, x, y, w, h, true);
    };
  }

  /*
   * 標籤讓位
   * --------
   * 兩百多個實驗的標註都是各自算座標畫上去的，參數拉到某些值就會疊在一起，或有一截跑出畫布。
   * 所以每一格都記下「已經寫了哪些字、畫了哪些底框」，寫下一個標籤之前先看它會不會壓到前面的字：
   * 會的話往上或往下挪一點，被邊界切掉一小截的往裡面推；要移太遠才挪得開就照原位寫，不硬擠。
   * 只處理水平的字。寫在小框（砝碼、膠囊標籤、顯示窗）裡的字一律不動。
   */
  function noteBox(map, x0, y0, x1, y1, lum) {
    if (!map.labels) return;
    // 後來畫上去的底框會蓋掉底下的字，那些字不必再讓
    if (map.labels.length) map.labels = map.labels.filter(b => { const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; return !(cx > x0 && cx < x1 && cy > y0 && cy < y1); });
    const n = map.count = (map.count || 0) + 1;              // 第幾個畫的：同一個位置有好幾層時，以最上面那層為準
    if (y1 - y0 < 64) { map.boxes.push([x0, y0, x1, y1, lum, n]); if (map.boxes.length > 60) map.boxes.shift(); }
    // 卡片：裡面的字以卡片底色為準，不會被旁邊的長條圖帶偏
    if (y1 - y0 >= 40 && x1 - x0 >= 80 && (x1 - x0) * (y1 - y0) < map.w * map.h * 0.5) { map.cards.push([x0, y0, x1, y1, lum, n]); if (map.cards.length > 12) map.cards.shift(); }
  }
  const widthMemo = new Map();
  function textWidth(ctx, s) {
    const k = ctx.font + "|" + s;
    let w = widthMemo.get(k);
    if (w === undefined) {
      const m = ctx.measureText(s); w = m && m.width || 0;
      if (widthMemo.size > 4000) widthMemo.clear();
      widthMemo.set(k, w);
    }
    return w;
  }
  /* 器材層直接寫在砝碼、量尺上的字不經過 D.text：登記位置，後面的標籤才知道要閃開 */
  function noteLabel(ctx, s, x, y, size, align, base) {
    const map = ctx._labInkMap;
    if (!map || !map.labels || !s) return;
    let t = null;
    try { t = ctx.getTransform(); } catch (e) { return; }
    if (!t) return;
    const dpr = ctx._labDpr || 1, w = textWidth(ctx, String(s));
    const x0 = x - (align === "center" ? w / 2 : align === "right" ? w : 0), y0 = y - size * (base === "middle" ? 0.5 : 0.82);
    // 轉過角度的字（斜面上的木塊）取外接矩形
    const xs = [], ys = [];
    [[x0, y0], [x0 + w, y0], [x0, y0 + size], [x0 + w, y0 + size]].forEach(q => { xs.push((t.a * q[0] + t.c * q[1] + t.e) / dpr); ys.push((t.b * q[0] + t.d * q[1] + t.f) / dpr); });
    map.labels.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), String(s)]);
  }
  const MIN_TEXT = 11.5;
  const AS_IS = { x: 0, y: 0, grow: 1 };
  // 螢幕上不到 9 px 的字最多放大 1.25 倍
  const enlarge = px => px > 3 && px < FINE_PRINT - 0.05 ? Math.min(1.25, FINE_PRINT / px) : 1;
  // 這個點落在哪一張卡片上（最晚畫的優先）；不在卡片上就是 null
  function cardAt(map, x, y) {
    for (let i = map.cards.length - 1; i >= 0; i--) { const c = map.cards[i]; if (x > c[0] && x < c[2] && y > c[1] && y < c[3]) return c; }
    return null;
  }
  // 整行字都在裡面的那個框（最晚畫的優先）：深色儀表上的淺色錶面、卡片裡的反白列都算
  function boxAround(map, x0, y0, x1, y1) {
    let best = null;
    for (const list of [map.boxes, map.cards]) for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      if (x0 > b[0] - 2 && x1 < b[2] + 2 && y0 > b[1] - 2 && y1 < b[3] + 2) { if (!best || b[5] > best[5]) best = b; break; }
    }
    return best;
  }
  /* 這行字底下的亮度：先看字自己那一列的左中右；三點不一致，再加上下兩列取中位數，
     不會被旁邊一小條長條圖、一顆圓點帶偏 */
  function lumUnder(map, b) {
    const at = (x, y) => map.cells[Math.max(0, Math.min(map.rows - 1, Math.floor(y / INK_CELL))) * map.cols + Math.max(0, Math.min(map.cols - 1, Math.floor(x / INK_CELL)))];
    const xs = [b[0] + 1, (b[0] + b[2]) / 2, b[2] - 1], num = (p, q) => p - q;
    const row = xs.map(x => at(x, (b[1] + b[3]) / 2)).sort(num);
    if (row[2] - row[0] < 0.15) return row[1];
    return row.concat(xs.map(x => at(x, b[1] - 5)), xs.map(x => at(x, b[3] + 5))).sort(num)[4];
  }
  function placeLabel(ctx, s, x, y, size, align, base, maxWidth) {
    const map = ctx._labInkMap;
    if (!map || !map.labels || !s) return AS_IS;
    let t = null;
    try { t = ctx.getTransform(); } catch (e) { return AS_IS; }
    if (!t) return AS_IS;
    // 轉過角度的字不挪位置，只看要不要放大
    if (Math.abs(t.b) > 1e-3 || Math.abs(t.c) > 1e-3 || !(t.a > 0)) return { x: 0, y: 0, grow: enlarge(size * Math.hypot(t.a, t.b) / (ctx._labPx || 1)) };
    const dpr = ctx._labDpr || 1, k = t.a / dpr, L = map.labels, W = map.w, H = map.h;
    let w = textWidth(ctx, s) * k, h = size * k;
    if (!(w > 0)) return AS_IS;
    const ax = (t.a * x + t.e) / dpr, ay = (t.d * y + t.f) / dpr;
    const left = q => ax - (align === "center" ? q / 2 : align === "right" || align === "end" ? q : 0);
    const top = q => ay - q * (base === "middle" ? 0.5 : base === "top" || base === "hanging" ? 0.05 : base === "bottom" ? 0.98 : 0.82);
    const mx = left(w) + w / 2, my = top(h) + h / 2;
    let pill = null;
    for (let i = map.boxes.length - 1; i >= 0 && !pill; i--) {
      const b = map.boxes[i];
      // 框要裝得下這行字才算「寫在框裡」；字底下剛好有一顆小圓點不算
      if (mx > b[0] && mx < b[2] && my > b[1] && my < b[3] && b[3] - b[1] < h * 2.9 && b[2] - b[0] < w * 2.4 + 30 && b[2] - b[0] > w * 0.75) pill = b;
    }
    // 太小的字放大到看得清楚；寫在框裡的最多撐滿那個框
    const z = (ctx._labDpr || 1) / (ctx._labPx || 1);        // 手機上整台縮小時，字要補回來
    const want = Math.max(map.w < 470 ? 10.7 : MIN_TEXT, z < 1 ? 10.3 / z : 0);
    let grow = h < want ? Math.min(1.35, want / h) : 1;
    if (pill && grow > 1) grow = Math.max(1, Math.min(grow, (pill[2] - pill[0] - 5) / w));
    // 從卡片裡開始寫、卻會衝出卡片右緣的句子：縮小一點塞回去（最多縮到 0.8 倍）
    if (!pill && grow === 1 && (align == null || align === "left" || align === "start")) {
      const c = cardAt(map, ax + 1, my);
      if (c && ax - c[0] < (c[2] - c[0]) * 0.6 && ax + w > c[2] - 5) grow = Math.max(0.8, Math.min(1, (c[2] - 5 - ax) / w));
    }
    // A label assigned a narrow column can grow up to its own gutter,
    // independently of the larger canvas and the adjacent instrument.
    if (maxWidth > 0) grow = Math.min(grow, maxWidth * k / w);
    w *= grow; h *= grow;
    const x0 = left(w), y0 = top(h), x1 = x0 + w, y1 = y0 + h;
    let dx = 0, dy = 0;
    // 寫在讀數框、卡片裡的字：再擠也留在框裡，不能閃到框外面去
    const home = pill || boxAround(map, x0, y0, x1, y1);
    if (!pill) {
      if (w < W - 8) {
        if (x0 < 3 && x0 > -w * 0.75) dx = 3 - x0; else if (x1 > W - 3 && x1 < W + w * 0.75) dx = W - 3 - x1;
      }
      if (y0 < 2 && y0 > -h * 0.9) dy = 2 - y0; else if (y1 > H - 2 && y1 < H + h * 0.9) dy = H - 2 - y1;
      const hit = d => {
        for (let i = 0; i < L.length; i++) {
          const b = L[i], ox = Math.min(x1 + dx, b[2]) - Math.max(x0 + dx, b[0]), oy = Math.min(y1 + d, b[3]) - Math.max(y0 + d, b[1]);
          if (ox > 1.5 && oy > 1.5 && ox * oy > 0.07 * Math.min(w * h, (b[2] - b[0]) * (b[3] - b[1]))) return b;
        }
        return null;
      };
      const first = hit(dy);
      // 同一句話在同一個位置寫兩次是描邊或加粗，不是重疊
      if (first && !(first[4] === s && Math.abs(first[0] - x0) < 4 && Math.abs(first[1] - y0) < 4)) {
        const up = y0 + dy + h / 2 < (first[1] + first[3]) / 2 ? -1 : 1;
        for (const dir of [up, -up]) {
          let d = dy, b = first, n = 0;
          while (b && n++ < 4) { d = dir < 0 ? b[1] - 1 - y1 : b[3] + 1 - y0; b = hit(d); }
          if (!b && Math.abs(d - dy) <= h * 1.9 && y0 + d >= 1 && y1 + d <= H - 1 && (!home || y0 + d > home[1] - 1 && y1 + d < home[3] + 1)) { dy = d; break; }
        }
      }
    }
    const at = [x0 + dx, y0 + dy, x1 + dx, y1 + dy, s];
    L.push(at);
    const on = pill || boxAround(map, ...at) || cardAt(map, (at[0] + at[2]) / 2, (at[1] + at[3]) / 2);
    return { x: dx / k, y: dy / (t.d / dpr || 1), grow, pill: !!pill, lum: on && on[4] != null ? on[4] : lumUnder(map, at) };
  }

  // 查詢某點底下的背景亮度
  function backdropLum(ctx, x, y) {
    const map = ctx._labInkMap;
    if (!map || !map.cells) return themeName() === "light" ? 0.92 : 0.04;
    const p = toDevice(ctx, x, y);
    if (!p) return map.base;
    const gx = Math.max(0, Math.min(map.cols - 1, Math.floor(p.x / INK_CELL)));
    const gy = Math.max(0, Math.min(map.rows - 1, Math.floor(p.y / INK_CELL)));
    return map.cells[gy * map.cols + gx];
  }

  const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

  /*
   * 把顏色壓暗到指定亮度，但完全保留色相與飽和度比例。
   * 在「線性光」空間等比例縮放三個通道，紅還是紅、綠還是綠，只是變深。
   */
  function toLuminance(rgb, target, least) {
    const toLinear = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const toSrgb = c => Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055));
    const current = luminance(rgb);
    if (current <= 0.001) return rgb;
    const k = Math.max(least || 0.05, target / current);
    return [0, 1, 2].map(i => Math.max(0, Math.min(255, toSrgb(Math.min(1, toLinear(rgb[i]) * k))))).concat([rgb[3]]);
  }

  /*
   * 儀表刻度、軸上的數字是實驗自己用 ctx.fillText 寫的，畫布縮到五百多像素寬時只剩 6～8 px。
   * 在螢幕上不到 10 px 就放大一點（最多 1.25 倍，免得擠出它的格子）；畫面夠大時完全不動。
   */
  const FINE_PRINT = 10;
  function keepLegible(ctx) {
    if (typeof CanvasRenderingContext2D === "undefined" || !(ctx instanceof CanvasRenderingContext2D) || !ctx.getTransform) return;
    const raw = ctx.fillText, sizes = new Map();
    ctx.fillText = function (s, x, y, maxW) {
      const f = ctx.font;
      let px = sizes.get(f);
      if (px == null) { const m = /(\d+(?:\.\d+)?)px/.exec(f); px = m ? Number(m[1]) : 0; if (sizes.size < 400) sizes.set(f, px); }
      if (px > 0 && px < 12 && !ctx._labExact) {
        const t = ctx.getTransform(), k = enlarge(px * Math.hypot(t.a, t.b) / (ctx._labPx || 1));
        if (k > 1) {
          ctx.font = f.replace(/\d+(?:\.\d+)?px/, (px * k).toFixed(2) + "px");
          if (maxW === undefined) raw.call(ctx, s, x, y); else raw.call(ctx, s, x, y, maxW);
          ctx.font = f;
          return;
        }
      }
      if (maxW === undefined) raw.call(ctx, s, x, y); else raw.call(ctx, s, x, y, maxW);
    };
  }

  /*
   * ink(ctx, color, x, y)
   * 傳入原始顏色與參考點，回傳在目前主題下真正該用的顏色。三種情況：
   *   1. 白色系畫在淺背景上 → 換成深墨（最主要的修正）
   *   2. 深色系畫在深背景上 → 換成亮墨
   *   3. 飽和但偏亮的顏色（淺黃、淺橘、粉藍…）在淺背景上對比不足
   *      → 保留色相壓暗，讓能量曲線、磁力線這些「有物理意義的顏色」不會消失
   */
  /*
   * 同一種顏色、同一種背景亮度，算出來的結果一定一樣，
   * 但一個影格裡同樣的組合會出現上千次（例如打點計時器的每一個點）。
   * 半透明那條規則要做二分逼近，不快取的話成本會很明顯。
   * 主題一換，登記簿與色票都變了，整份快取跟著作廢。
   */
  const inkMemo = { key: "", map: new Map() };

  function ink(ctx, color, x, y, kind, over) {
    /*
     * 漸層／圖樣物件直接放行。
     * 下面的快取鍵是 color + "|" …，物件轉字串一律是 "[object CanvasGradient]"，
     * 所有漸層會共用同一格快取——第一個被畫的漸層會被後面每一個漸層拿去用
     * （木塊的木紋漸層跑到小車車身上）。器材本來就是固定色，不需要墨色調整。
     */
    if (typeof color !== "string") return color;
    const bg = over == null ? backdropLum(ctx, x, y) : over;
    const key = cacheKey();
    if (inkMemo.key !== key) { inkMemo.key = key; inkMemo.map.clear(); }
    // 背景亮度分到 40 個級距就夠了：再細也看不出差別，但快取命中率差很多
    const mk = color + "|" + (kind || "") + "|" + Math.round(bg * 40);
    const hit = inkMemo.map.get(mk);
    if (hit !== undefined) return hit;
    const res = inkCompute(color, bg, kind);
    if (inkMemo.map.size < 5000) inkMemo.map.set(mk, res);
    return res;
  }

  /*
   * 字：對比至少 4.5（WCAG AA）。
   * 線條與圖形只要看得到就好，字要讀得到；而且實驗台、草地、木頭櫃這些中間調的底色，
   * 白字和彩色字都不夠清楚，原本那幾條規則（只處理很淺或很深的底）管不到。
   * 先決定往深還是往淺，再保留色相把亮度推到對比夠的地方；半透明的字最後補不透明度。
   */
  const TEXT_CONTRAST = 4.5, MID_LUM = 0.2;
  function mixWhite(rgb, target) {
    let lo = 0, hi = 1, out = rgb;
    for (let i = 0; i < 12; i++) {
      const m = (lo + hi) / 2;
      out = [0, 1, 2].map(k => Math.round(rgb[k] + (255 - rgb[k]) * m)).concat([rgb[3]]);
      if (luminance(out) < target) lo = m; else hi = m;
    }
    return out;
  }
  function inkText(color, rgb, lum, bg, pale, dark) {
    const a = rgb[3], darken = bg > MID_LUM;
    let out = rgb;
    if (pale && darken) out = parseColor(rgba(LIGHT_INK, a < 1 ? Math.min(1, a * 1.25) : 1));
    else if (dark && !darken) out = parseColor(rgba(DARK_INK, a < 1 ? Math.min(1, a * 1.25) : 1));
    if (contrast(luminance(out), bg) < TEXT_CONTRAST) {
      out = darken ? toLuminance(out, Math.max(0.006, (bg + 0.05) / TEXT_CONTRAST - 0.05), 0.004)
                   : mixWhite(out, Math.min(0.98, (bg + 0.05) * TEXT_CONTRAST - 0.05));
    }
    if (out[3] < 1 && out[3] > 0) {
      const v = 255 * (bg <= 0.0031308 ? bg * 12.92 : 1.055 * Math.pow(Math.min(1, bg), 1 / 2.4) - 0.055);
      const seen = q => contrast(luminance([0, 1, 2].map(k => out[k] * q + v * (1 - q))), bg);
      // 本來就刻意畫得很淡的字（浮水印、淡出中的提示）不搶回來，只補一般的次要說明
      if (out[3] >= 0.4) {
        let q = out[3];
        while (q < 1 && seen(q) < 4) q = Math.min(1, q + 0.05);
        if (q !== out[3]) out = out.slice(0, 3).concat([q]);
      }
    }
    return out === rgb ? color : rgba(out, out[3]);
  }

  function inkCompute(color, bg, kind) {
    const rgb = parseColor(color);
    if (!rgb) return color;
    const lum = luminance(rgb);
    const chroma = (Math.max(rgb[0], rgb[1], rgb[2]) - Math.min(rgb[0], rgb[1], rgb[2])) / 255;
    const pale = isPaleNeutral(rgb);
    const dark = lum <= 0.12 && chroma <= 0.16;
    if (kind === "text") return inkText(color, rgb, lum, bg, pale, dark);

    /*
     * 主題衍生色用作填色面時直接放行（見上方登記簿的說明）。
     * 這一條必須排在所有規則之前：它表達的是「這個顏色已經是對的，別碰」。
     */
    if (kind === "fill" && isThemeSurface(color)) return color;

    /*
     * 淺色系畫在淺色背景上 → 換成深墨。
     *
     * 這條是為了搶救實驗檔裡寫死的白色（例如打點計時器紙帶上的 1667 個 #e6edf3 點，
     * 在淺色主題下會白到看不見）。經過上面那道放行之後，
     * 圖表底板這類「本來就該是淺色」的表面不會再被誤傷。
     */
    if (pale && bg > 0.34) {
      // 半透明裝飾線稍微加一點不透明度才看得出來。
      return rgba(LIGHT_INK, rgb[3] < 1 ? Math.min(1, rgb[3] * 1.25) : 1);
    }
    /*
     * 深色系畫在深色背景上 → 換成亮墨。
     *
     * 這條規則只適用於文字與線條：深色的字寫在深色實驗台上會看不見。
     * 但填色面（kind === "fill"）必須排除，否則會出大事——
     * 圖表底板本來就是用 sim-bg-1（#070b11）填的，套用這條規則之後
     * 整塊底板會被翻成近白色，深色主題的畫面中間就出現兩個刺眼的白方塊。
     * 用深色填一塊面本來就是合理的（那是面板，不是要被看見的線條）。
     */
    if (dark && bg <= 0.16 && kind !== "fill") {
      return rgba(DARK_INK, rgb[3] < 1 ? Math.min(1, rgb[3] * 1.25) : 1);
    }
    // 只在真的看不清楚時才動，避免無謂地改變配色。
    // 門檻取 WCAG 對非文字圖形要求的 3:1；中間調的灰也一併處理。
    /*
     * 這一條和下一條要能接力，所以不再直接 return：
     * 先把顏色壓到對比夠的亮度，再交給下面的半透明檢查。
     * 早期版本這裡是直接回傳的，於是 v–t 圖那塊 14% 的陰影被壓深了一點點就收工，
     * 合成到底板上依然看不見——「先修一半就離開」比沒修更難察覺。
     */
    let out = rgb;
    if (!pale && !dark && bg > 0.5 && contrast(lum, bg) < 3.0) {
      const target = (bg + 0.05) / 3.2 - 0.05;
      out = toLuminance(rgb, Math.max(0.02, target));
    }

    /*
     * 半透明色要看「合成之後」的樣子。
     *
     * 上面每一條規則都把顏色當成不透明來算對比，這對線條大致夠用，
     * 但對大面積的淡色陰影就完全失準：v–t 圖裡「曲線下的面積＝位移」
     * 那塊 rgba(77,140,221,0.14)，本色與淺色底板的對比是 3.06——
     * 剛好高過上一條的門檻 3.0 而被放行——可是只有 14% 不透明度疊上去，
     * 眼睛看到的對比是 1.07，那塊陰影等於不存在。
     * 而「面積代表位移」正是這張圖唯一要教的事。
     *
     * 做法是先加不透明度（最不更動原本配色意圖），仍然不夠才把色彩本身推開，
     * 推開之後再解一次不透明度。
     */
    if (out[3] < 1 && out[3] > 0 && !isThemeSurface(color)) {
      const MIN = 1.5, CAP = 0.55, HARD_CAP = 0.82;
      /*
       * 合成必須在 sRGB 通道空間做，不能對「相對亮度」做線性內插。
       * canvas 是逐通道混色的，而亮度到通道之間隔著 gamma；
       * 用線性內插估出來的對比會偏樂觀——實測同一個藍色陰影，
       * 內插法算出 1.50，真正合成後只有 1.27。差的這 0.23 就是「看得見」與否。
       * 背景只知道亮度，因此用同亮度的中性灰代表，對可見度判斷夠用。
       */
      const bgGrey = (() => {
        const L = Math.max(0, Math.min(1, bg));
        const v = 255 * (L <= 0.0031308 ? L * 12.92 : 1.055 * Math.pow(L, 1 / 2.4) - 0.055);
        return [v, v, v];
      })();
      const seen = (c, a) => luminance([
        c[0] * a + bgGrey[0] * (1 - a),
        c[1] * a + bgGrey[1] * (1 - a),
        c[2] * a + bgGrey[2] * (1 - a)
      ]);
      // seen(a) 對 a 單調，但經過 gamma 之後沒有簡單反函數，直接二分逼近
      const solve = (c, cap) => {
        if (contrast(seen(c, cap), bg) < MIN) return cap;
        let lo = out[3], hi = cap;
        for (let i = 0; i < 18; i++) {
          const mid = (lo + hi) / 2;
          if (contrast(seen(c, mid), bg) >= MIN) hi = mid; else lo = mid;
        }
        return hi;
      };
      if (contrast(seen(out, out[3]), bg) < MIN) {
        const a = solve(out, CAP);
        if (contrast(seen(out, a), bg) >= MIN) return rgba(out, a);
        // 提高不透明度還是不夠：本色太貼近背景，把色彩往背景的反方向推
        const L = luminance(out);
        const want = L < bg ? Math.max(0.02, (bg + 0.05) / (MIN * 2.2) - 0.05)
                            : Math.min(1, (bg + 0.05) * MIN * 2.2 - 0.05);
        out = toLuminance(out, want);
        return rgba(out, solve(out, HARD_CAP));
      }
    }
    return out === rgb ? color : rgba(out, out[3]);
  }

  /* 科學記號寫成課本的樣子：4.80×10⁻¹⁹，不是程式的 4.80e-19 */
  const sci = (n, d) => n.toExponential(d).replace(/e\+?(-?\d+)$/, (m, p) => "×10" + p.replace(/[-\d]/g, c => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]));
  function fmt(n, d) {
    if (!isFinite(n)) return "—";
    d = d == null ? 2 : d;
    const a = Math.abs(n);
    if (a !== 0 && (a >= 1e5 || a < 1e-3)) return sci(n, 2);
    return n.toFixed(d).replace(/\.?0+$/, m => (m.indexOf(".") >= 0 ? "" : m));
  }

  /* 負號寫「−」不寫連字號「-」：連字號短一截、位置又低，「-6」看起來像前面多了一撇。只換數字前面的，5-10、p-n 不動 */
  const minus = s => (s.indexOf("-") < 0 ? s : s.replace(/(^|[\s(（[=＝:：,，、~≈<>≤≥×+/|→「])-(?=\.?\d)/g, "$1−"));
  /* 數字後面的單位：5 m/s 要空一格，52.8° 和 60% 不空 */
  const unitText = u => (!u ? "" : /^[°%]$/.test(u) ? u : " " + u);

  /* 角度直接用「度」：cos 90° 就是 0。用弧度算會得到 6e-17，讀數就寫成 2.70e-31，投影出來很難解釋 */
  const tidy = v => (Math.abs(v) < 1e-12 ? 0 : v);
  const sind = d => tidy(Math.sin(d * Math.PI / 180)), cosd = d => tidy(Math.cos(d * Math.PI / 180));

  const el = (tag, cls, parent) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  };

  // 每個課程模組有自己的儀器語言；所有實驗由註冊表自動帶入，不必在 84 個檔案裡重複設定。
  const STAGE_BY_MODULE = {
    kinematics: { family: "mechanics", stage: "運動の測定台", code: "KIN" },
    newton: { family: "mechanics", stage: "力の分析台", code: "FOR" },
    momentum: { family: "mechanics", stage: "運動量の測定台", code: "MOM" },
    energy: { family: "mechanics", stage: "エネルギー変換台", code: "ENG" },
    gravity: { family: "orbital", stage: "軌道の観測台", code: "ORB" },
    shm: { family: "mechanics", stage: "振動の測定台", code: "OSC" },
    thermal: { family: "thermal", stage: "熱の測定台", code: "THM" },
    waves: { family: "waves", stage: "波形の測定台", code: "WAV" },
    optics: { family: "optics", stage: "光の測定台", code: "OPT" },
    electric: { family: "circuit", stage: "回路の測定台", code: "ELC" },
    magnetism: { family: "magnetism", stage: "電磁気の観測台", code: "MAG" },
    modern: { family: "modern", stage: "ミクロの観測台", code: "QNT" }
  };

  /*
   * 實驗方法類：不確定度、最小平方、量綱、變因控制…
   * 這些放在運動學／近代模組裡，但畫面語彙不該是「運動量測台」。
   */
  const METHODS_PROFILE = { family: "methods", stage: "実験方法の台", code: "LAB" };
  const METHOD_IDS = new Set([
    "measurement-error", "geiger-statistics"
  ]);

  /*
   * 課程條目查詢
   *
   * 每個實驗在課程地圖裡本來就寫好了 concept（這在教什麼）與 points（學習重點），
   * 但模板實驗完全沒有用到，控制面板上印的是
   * 「調整參數後，同步比較裝置中的現象、量測讀數與下方關係圖」——
   * 142 個實驗全都一樣，等於什麼都沒說。
   * 有現成的教學內容卻不顯示，是這批實驗「看不懂在教什麼」的直接原因之一。
   */
  function lesson(id) {
    const C = window.PhysicsLabCurriculum;
    if (!C || !C.modules) return null;
    for (const m of C.modules) {
      const e = (m.experiments || []).find(x => x.id === id);
      if (e) return e;
    }
    return null;
  }

  /*
   * 模板實驗的操作指引
   * 由設定本身生成，因此 142 個實驗各自講的是自己的變數名稱，
   * 而不是共用一句通用句型。
   */
  function templateGuide(id, cfg) {
    const info = lesson(id);
    const out = [];
    if (info && info.concept) out.push("このページで学ぶこと：" + info.concept);
    const sweepB = cfg.sweep === "b";
    const main = (sweepB ? cfg.b : cfg.a)[0];
    const held = (sweepB ? cfg.a : cfg.b)[0];
    out.push("操作のしかた：まず「" + held + "」は固定、動かすのは「" + main + "」、" +
      "「" + cfg.output + "」がどちらに動くかを見ます。次に「" + held + "」の値を変えてもう一度動かし、" +
      "下の関係グラフの 2 本の点線の高さを比べます。その差が「" + held + "」による影響です。");
    if (info && Array.isArray(info.points) && info.points.length) {
      out.push("見てほしいポイント：" + info.points.slice(0, 3).join("。") + "。");
    }
    return out.join("\n");
  }

  function profileFor(id) {
    const modules = window.PhysicsLabCurriculum && window.PhysicsLabCurriculum.modules;
    const module = modules && modules.find(m => m.experiments.some(e => e.id === id));
    const stage = METHOD_IDS.has(id)
      ? METHODS_PROFILE
      : (STAGE_BY_MODULE[module && module.id] || { family: "general", stage: "測定台", code: "PHY" });
    return Object.assign({ id: id || "", moduleId: module && module.id, moduleNo: module && module.no, moduleTitle: module && module.title }, stage);
  }

  function experimentFor(profile) {
    const modules = window.PhysicsLabCurriculum && window.PhysicsLabCurriculum.modules || [];
    for (const module of modules) {
      const experiment = module.experiments.find(item => item.id === profile.id);
      if (experiment) return experiment;
    }
    return null;
  }

  function actionFor(profile) {
    const actions = {
      methods: "先に条件を決めてから 1 回ずつ記録します。スライダーを動かしただけで測定したことにはしません。",
      mechanics: "はじめの条件か外力を 1 つ調整してから、モデルを動かします。変える条件は一度に 1 つです。",
      orbital: "速さか距離を決めてから、軌道と中心向きの量を比べます。",
      thermal: "系の範囲を決めてから、状態量を 1 つだけ変え、熱量と温度を追いかけます。",
      waves: "媒質の条件を固定してから、振動数・振幅・位相を変え、観測点を 1 つに決めて見ます。",
      optics: "光源と器具の位置を固定してから、幾何の量を 1 つ変え、光の道すじやしま模様と見比べます。",
      circuit: "回路のつなぎ方を確かめてから、部品か電源の値を 1 つ変え、電圧と電流を同時に読みます。",
      magnetism: "先に向きを予想してから、電流・磁場・動く向きを切り替え、ベクトルとメーターで確かめます。",
      modern: "ミクロな条件を 1 つ変えてから、しきい値、とびとびの値、確率の分布から規則を見つけます。"
    };
    return actions[profile.family] || "パラメータを 1 つ動かし、変化を見てから公式に戻って読み解きます。";
  }

  function learningBriefFor(profile) {
    const experiment = experimentFor(profile);
    const points = experiment && Array.isArray(experiment.points) ? experiment.points : [];
    return {
      goal: experiment && experiment.concept || "条件を自分で変えて測定値をその場で見ながら、現象と物理モデルの関係をつかみます。",
      action: actionFor(profile),
      observe: points[0] || "画面の現象と、下の測定値を一緒に見ます。",
      conclude: points[1] || "測定値やグラフの変化から、どの物理量が違いを生んでいるかを説明します。"
    };
  }

  /* -------------------------------------------------------------------------
     建置情境（Build context）

     245 個實驗共用 layout() / loop() / 控制項工廠這三個入口，因此只要在這裡
     記錄「這一次建置產生了哪些迴圈與控制項」，就能一次替全部實驗加上
     時間控制、一鍵歸零與量測工具，不必逐檔改寫。

     buildContext 只在 register().build() 執行期間有值。
     ------------------------------------------------------------------------- */
  let buildContext = null;
  const canvasHooks = [];
  const builtHooks = [];

  function currentBuild() { return buildContext; }

  // 讓控制項在「一鍵歸零」時可以回到初始狀態
  function registerControl(reset) {
    if (buildContext && typeof reset === "function") buildContext.controls.push(reset);
  }
  /*
   * 可以存進分享連結的狀態（sim-share.js）：每個控制項登記「讀」與「寫」。
   * 寫入走和學生親手操作同一條路（派發事件），實驗不必知道值是從網址來的。
   */
  function registerState(kind, get, set, extra) {
    // 保留滑桿的 min／max getter，換量具後要按新量程還原。
    if (buildContext) buildContext.states.push(Object.assign(extra || {}, { kind, get, set, initial: get() }));
  }
  /* 分享連結與記錄表都從這裡還原。values 是「控制項 → 值」，少了的選項維持原狀。 */
  function restoreStates(states, values) {
    const choices = [], numbers = [];
    let applied = false;
    states.forEach(s => {
      const v = values.get(s);
      if (s.kind === "number") {
        if (Number.isFinite(v)) numbers.push([s, v]);
        return;
      }
      const valid = typeof v === "string" && (s.multi
        ? v === "" || v.split(" ").every(n => s.options.includes(n))
        : s.options.includes(v));
      choices.push([s, valid ? v : s.get()]);
      if (valid) applied = true;
    });
    if (!applied && !numbers.length) return false;
    // 切換量具會重設數字，先選量具再調滑桿。衛星、水波槽則會隨滑桿切換情境，
    // 最後再核對一次選項。只寫有變的值，免得觸發實驗本身的清空或重設。
    const put = (s, v) => { if (s.get() !== v) s.set(v); };
    const select = () => choices.forEach(([s, v]) => put(s, v));
    select();
    numbers.forEach(([s, v]) => put(s, clamp(v, s.min, s.max)));
    select();
    return true;
  }
  const fire = (node, type) => { try { node.dispatchEvent(new Event(type, { bubbles: true })); } catch (e) {} };
  /*
   * mode：這個選項一換，同一根滑桿帶出來的規律就不一樣（凸透鏡／凹透鏡、接著電池／拔掉）。
   * 標了之後 sim-insight.js 會重新量、記錄表會多一欄。選單和核取方塊寫 true（用自己的標題），晶片沒有標題，寫上名稱。
   */
  const modeName = o => (o.mode === true ? o.label : o.mode || "");

  function downloadText(filename, text, type) {
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([text], { type: type || "text/plain;charset=utf-8" }));
    link.href = url; link.download = filename; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  /* ----------------------------- 版面 -----------------------------
   * layout(root, opts) 允許個別實驗宣告自己需要哪些區塊。
   * 不需要的區塊直接不建立 DOM，而不是先塞滿再用 CSS 藏起來——
   * 學生畫面上就不會出現空白面板或空標題。
   *
   * opts:
   *   brief: false          不要任務導讀
   *   instrument: false     不要畫布底部的儀器識別條
   *   controls: "side"|"bottom"|"none"
   *     side   預設：參數在右側
   *     bottom 參數整列移到畫布下方（適合需要寬畫面的實驗）
   *     none   完全不建參數面板（實驗自行把控制項放到其他容器）
   *   readouts: "panel"|"none"  是否建立量測讀數面板
   *   chrome: "full"|"quiet"    full 保留 LIVE MODEL 等儀器語彙；quiet 只留標題
   */
  function layout(root, opts) {
    opts = opts || {};
    root.innerHTML = "";
    root.classList.add("lab-sim");
    const profile = root._labProfile || profileFor(root.dataset && root.dataset.simId);
    root._labProfile = profile;
    if (root.dataset) { root.dataset.labFamily = profile.family; root.dataset.labCode = profile.code; }
    root._labReadouts = [];
    const brief = learningBriefFor(profile);
    const wantBrief = opts.brief !== false;
    const wantInstrument = opts.instrument !== false;
    const controlsMode = opts.controls === "bottom" || opts.controls === "none" ? opts.controls : "side";
    const wantReadouts = opts.readouts !== "none";
    const quietChrome = opts.chrome === "quiet";
    root.dataset.labLayout = controlsMode;
    // 同一個 root 重建時，上一次留下的旗標要清掉（以前只會設、不會收）
    if (!wantBrief) root.dataset.labNoBrief = "1"; else delete root.dataset.labNoBrief;
    root.classList.remove("show-wiggle", "is-ambient", "is-touring", "is-3d");
    const commandBar = el("div", "sim-command-bar", root);
    const commandTitle = el("div", "sim-command-title", commandBar);
    const stageLabel = el("span", "sim-command-stage", commandTitle); stageLabel.textContent = profile.stage;
    const stageMeta = el("span", "sim-command-meta", commandTitle); stageMeta.textContent = "操作 · 測定 · 確認";
    const commandTools = el("div", "sim-command-tools", commandBar);
    /*
     * 演示模式（給老師上台用）：預設維持完整教學版；按下後把鷹架（任務導讀、
     * 判讀、衍生量、因果、右側概念卡…）收起，只留畫布、控制項、
     * 讀數、播放與圖表——回到 PhET 那種「打開就能拖、拖了就有現象」的直覺。
     * 選擇記在 localStorage，切了就一直維持，不必每個實驗重按。
     */
    /*
     * 指令列只留「各自做不同事」的按鈕（2026-10 整理）：
     *   · 演示模式 → 拿掉按鈕。首頁的「教師演示版」已經是同一件事的唯一入口，
     *     兩個地方都能切換時，老師常常不知道自己現在在哪一種模式。狀態仍讀 localStorage。
     *   · 實驗指南＋分步演示 → 「帶我做一遍」（sim-tour.js）：照這個實驗自己的滑桿與讀數一步一步走。
     *   · 專注模式 → 拿掉。它和全螢幕、收合目錄做的是同一件事（把畫面讓給實驗台）。
     */
    const demoBtn = el("button", "sim-command sim-command-demo", commandTools); demoBtn.type = "button"; demoBtn.setAttribute("aria-pressed", "false");
    demoBtn.hidden = true;
    // 導覽外掛載好、而且這個實驗排得出步驟時才會顯示
    const guideBtn = el("button", "sim-command sim-command-tour", commandTools); guideBtn.type = "button"; guideBtn.textContent = "いっしょにやってみる"; guideBtn.setAttribute("aria-pressed", "false"); guideBtn.hidden = true;
    root._labTourBtn = guideBtn;
    const shareBtn = el("button", "sim-command", commandTools); shareBtn.type = "button"; shareBtn.textContent = "実験の設定を共有"; shareBtn.hidden = true;
    root._labShareBtn = shareBtn;
    const exportBtn = el("button", "sim-command", commandTools); exportBtn.type = "button"; exportBtn.textContent = "測定値を書き出す";
    const screenBtn = el("button", "sim-command", commandTools); screenBtn.type = "button"; screenBtn.textContent = "画面を保存";
    const fullBtn = el("button", "sim-command sim-command-full", commandTools); fullBtn.type = "button"; fullBtn.textContent = "全画面";

    const learningBrief = wantBrief ? el("section", "sim-learning-brief", root) : null;
    if (learningBrief) {
      const briefHead = el("div", "sim-learning-brief-head", learningBrief);
      const briefKicker = el("span", "sim-learning-brief-kicker", briefHead); briefKicker.textContent = "このページの課題";
      const briefTitle = el("span", "sim-learning-brief-title", briefHead); briefTitle.textContent = "何を見るかを先に知ってから操作します";
      const goal = el("p", "sim-learning-goal", learningBrief); goal.textContent = brief.goal;
      const briefSteps = el("dl", "sim-learning-steps", learningBrief);
      [["やること", brief.action], ["見るところ", brief.observe], ["終わったら言えること", brief.conclude]].forEach(([label, text]) => {
        const item = el("div", "sim-learning-step", briefSteps);
        const term = el("dt", null, item); term.textContent = label;
        const desc = el("dd", null, item); desc.textContent = text;
      });
    }

    function applyDemoMode(on, persist) {
      document.body.classList.toggle("demo-mode", on);
      demoBtn.textContent = on ? "フル表示" : "演示モード";
      demoBtn.title = on
        ? "フル表示に戻す：課題や読み取りのヒントなどを表示します"
        : "演示モード：キャンバス、操作、再生だけを残します。授業での提示向け";
      demoBtn.setAttribute("aria-pressed", String(on));
      // 只有使用者主動切換才寫回 localStorage；建置時套用狀態不寫，
      // 否則嵌入頁（關卡挑戰版）會把主站的模式偷偷改掉。
      if (persist) { try { localStorage.setItem("pl-demo-mode", on ? "1" : "0"); } catch (e) {} }
    }
    demoBtn.addEventListener("click", () => applyDemoMode(!document.body.classList.contains("demo-mode"), true));
    (function () {
      let on = false;
      try { on = localStorage.getItem("pl-demo-mode") === "1"; } catch (e) {}
      // 嵌入頁（data-embed-lab）一律是只留實驗台的精簡版
      if (document.documentElement.hasAttribute("data-embed-lab")) on = true;
      applyDemoMode(on);
    })();
    exportBtn.addEventListener("click", () => {
      const rows = [["実験", profile.id], ["実験台", profile.stage], ["書き出した時刻", new Date().toLocaleString("ja-JP")]];
      root._labReadouts.forEach(item => rows.push([item.label, item.value + (item.unit ? " " + item.unit : "")]));
      downloadText("physics-lab-" + profile.id + "-readings.csv", rows.map(row => row.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(",")).join("\n"), "text/csv;charset=utf-8");
    });
    screenBtn.addEventListener("click", () => {
      const canvas = root.querySelector(".sim-visual-panel canvas");
      if (!canvas) return;
      const link = document.createElement("a"); link.href = canvas.toDataURL("image/png"); link.download = "physics-lab-" + profile.id + ".png"; link.click();
    });
    fullBtn.addEventListener("click", () => { if (root.requestFullscreen) root.requestFullscreen().catch(() => {}); });

    /* ---------------------------------------------------------------------
       時間控制列
       PhET 的訪談結論：「學生不會自己找到播放／暫停鍵，但一旦看到就會用。」
       因此這裡不是把它藏進工具選單，而是直接放在實驗台正上方、給明確中文標籤。
       單步與慢動作是碰撞、波相位這類瞬間現象唯一看得清楚的方式。
       建置結束後若發現這個實驗沒有動畫迴圈，整列會自動隱藏。
       --------------------------------------------------------------------- */
    const transport = el("div", "sim-transport", root);
    transport.hidden = true;
    const playBtn = el("button", "sim-transport-play", transport);
    playBtn.type = "button";
    playBtn.setAttribute("aria-label", "シミュレーションを再生／一時停止");
    const stepBtnT = el("button", "sim-transport-btn", transport);
    stepBtnT.type = "button"; stepBtnT.textContent = "コマ送り"; stepBtnT.title = "1/60 秒進めて止めます。1 コマずつ見られます";
    const speedWrap = el("div", "sim-speed", transport);
    const speedLabel = el("span", "sim-speed-label", speedWrap); speedLabel.textContent = "速さ";
    const speedBtns = [];
    [[0.25, "0.25×"], [0.5, "0.5×"], [1, "1×"], [2, "2×"]].forEach(([value, label]) => {
      const b = el("button", "sim-speed-btn", speedWrap);
      b.type = "button"; b.textContent = label; b.dataset.speed = String(value);
      speedBtns.push(b);
    });
    const transportSpacer = el("div", "sim-transport-spacer", transport);
    const timeLabel = el("span", "sim-transport-time", transport);
    timeLabel.title = "シミュレーションの時間";
    const resetBtn = el("button", "sim-transport-reset", transport);
    resetBtn.type = "button"; resetBtn.textContent = "すべてリセット";
    resetBtn.title = "パラメータ、データ、時間をすべて最初に戻します";
    /*
     * 沒有播放鍵時，原本放播放鍵的位置改成一句「怎麼開始」。
     * 學生第一眼會看傳輸列最左側——那裡空著或只剩「全部重設」時，
     * 他們會以為實驗壞掉。提示固定放在同一個位置。
     */
    const playHint = el("p", "sim-transport-hint", transport);
    playHint.hidden = true;

    // 建置結束後由 finishBuild() 接上實際的迴圈
    root._labTransport = { transport, playBtn, stepBtnT, speedBtns, timeLabel, resetBtn, transportSpacer, playHint };

    const stage = el("div", "sim-stage", root);
    const visual = el("section", "sim-visual-panel", stage);
    const visualHead = el("div", "sim-panel-head", visual);
    const visualTitle = el("span", "sim-panel-title", visualHead); visualTitle.textContent = profile.stage;
    if (!quietChrome) {
      const visualState = el("span", "sim-live", visualHead); visualState.textContent = "LIVE MODEL";
    }
    const canvasWrap = el("div", "sim-canvas-wrap", visual);
    canvasWrap._labProfile = profile;
    const instrumentStrip = wantInstrument ? el("div", "sim-instrument-strip", visual) : null;
    if (instrumentStrip) {
      const instrumentCode = el("span", "sim-instrument-code", instrumentStrip); instrumentCode.textContent = profile.code + " · " + (profile.moduleNo ? "単元" + profile.moduleNo : "物理モデル");
      const instrumentMode = el("span", "sim-instrument-mode", instrumentStrip); instrumentMode.textContent = "リアルタイム測定 / パラメータ調整可";
    }

    const controlDeck = controlsMode !== "none" ? el("section", "sim-control-deck", stage) : null;
    let controls = null;
    if (controlDeck) {
      const controlHead = el("div", "sim-panel-head", controlDeck);
      const controlTitle = el("span", "sim-panel-title", controlHead); controlTitle.textContent = "実験のパラメータ";
      const controlHint = el("span", "sim-panel-hint", controlHead); controlHint.textContent = "その場で調整できます";
      controls = el("div", "sim-controls", controlDeck);
    }

    const readoutPanel = wantReadouts ? el("section", "sim-readout-panel", root) : null;
    let readouts = null;
    if (readoutPanel) {
      const readoutHead = el("div", "sim-readout-head", readoutPanel);
      const readoutTitle = el("span", "sim-panel-title", readoutHead); readoutTitle.textContent = "測定値";
      const readoutHint = el("span", "sim-panel-hint", readoutHead); readoutHint.textContent = "モデルで計算";
      readouts = el("div", "sim-readouts", readoutPanel);
    }
    return { root, profile, brief, learningBrief, commandBar, stage, visual, canvasWrap, instrumentStrip, controlDeck, controls, readoutPanel, readouts, options: opts };
  }

  /* --------------------------- 響應式畫布 --------------------------- */
  /*
   * 整台放大（2026-12）
   *
   * 實驗是照「畫布約 640–770 px 寬」畫的（自學版在筆電上就是這個寬度），
   * 器材大小、線寬、字級都寫成固定的 px。教師演示版把同一張畫布拉到 980–1,500 px，
   * 固定的 px 卻不會跟著變大：砝碼縮成一小顆、軸上的數字只有 9.5 px，
   * 投影出來後排完全看不到，中間則空出一大片牆。
   *
   * 所以把「畫布在網頁上佔多大」和「實驗用什麼座標畫」分開：
   * 畫布比設計寬度大的時候，cv.W／cv.H 仍回報接近設計時的尺寸，
   * 多出來的部分由 ctx 的縮放一次放大，器材、箭頭、字一起變大，比例和自學版相同。
   *
   * 放大倍率同時受寬與高限制（取小的那個）：教師版的高度常被視窗壓矮，
   * 只看寬度放大的話，直的方向會比設計時還擠。手機反過來整台縮一點，見 stageZoom。
   * 量測工具、把手與指標事件都用 cv.W 與實際寬度的比例換算，不必知道這件事。
   */
  const STAGE_REF_W = 680, STAGE_MIN_W = 460, STAGE_MIN_ZOOM = 0.78;
  function stageZoom(w, h, aspect, minH, stage) {
    const z = Math.min(w / STAGE_REF_W, h / (STAGE_REF_W * aspect));
    if (z > 1.04) return z;
    /*
     * 反過來，太窄或太矮的時候整台縮一點（最多縮到 0.78 倍，字由 D.text 補回來）：
     *   · 手機：實驗台的畫布只有 360 px 上下，而器材之間的間距多半是固定的 px，硬塞會疊在一起、跑出畫布
     *   · 上半是器材、下半是圖表的實驗：不夠高時圖表會被壓成一條線（實驗自己用 opts.minH 說明要多高）
     */
    return Math.max(STAGE_MIN_ZOOM, Math.min(1, stage ? w / STAGE_MIN_W : 1, minH ? h / minH : 1));
  }

  /* opts.minH：這個實驗的版面至少要這麼高才排得下（座標 px）。窄螢幕先整台縮到 0.78 倍，還不夠就讓畫布高一點 */
  function createCanvas(wrap, aspect, maxW, opts) {
    aspect = aspect || 0.6;
    const minH = opts && opts.minH || 0;
    /*
     * 寬度上限
     *
     * 這個數字（預設 780，另有 22 個實驗自己指定 820～960）是為舊的三欄版面挑的：
     * 當時畫布最多也只有 470px 寬，上限根本碰不到，寫多少都無所謂。
     * 版面改成實驗台獨佔整列之後，容器變成一千多像素，這些上限反而變成主要的限制——
     * 畫布卡在 780px，右邊留一大片空白，看起來像是版面壞掉而不是刻意留白。
     *
     * 因此把個別實驗的設定當成「設計參考寬度」，實際上限統一放寬。
     * 留一個上限而不是完全不限，是因為超寬螢幕上把單一畫布拉到兩千多像素，
     * 反而讓兩端的元件遠到無法同時觀察。
     */
    maxW = Math.max(maxW || 780, 1500);
    const canvas = el("canvas", "sim-canvas", wrap);
    const ctx = canvas.getContext("2d");
    keepLegible(ctx); watchFills(ctx);
    const cv = { canvas, ctx, W: 640, H: 400, cssW: 0, cssH: 0, zoom: 1, dpr: 1, _resizeCbs: [], profile: wrap._labProfile || profileFor() };
    canvas._labCv = cv;
    /*
     * 狀態出口（立體器材用，見 sim-3d.js）：實驗在 draw() 裡寫 cv.state = {...}，
     * 有人在聽（正在看立體畫面）就通知一聲。沒有人聽時只是存著，不花什麼時間。
     */
    let state = null;
    Object.defineProperty(cv, "state", { get: () => state, set(v) { state = v; if (cv.onState) cv.onState(v); } });
    // 弱參照：畫布只在「尺寸變了要重畫」時才需要找回它的實驗；不該因此把整個實驗留在記憶體裡
    const ownerRef = buildContext && typeof WeakRef === "function" ? new WeakRef(buildContext) : null;

    function fit() {
      const rect = wrap.getBoundingClientRect();
      /*
       * 可用寬度要扣掉容器的左右內距。
       * getBoundingClientRect() 量到的是含內距的外框寬，.sim-canvas-wrap 左右各有 12px 內距，
       * 畫布照外框寬畫就會往右凸出 24px，被 .sim-visual-panel 的 overflow:hidden 切掉右緣約 12px——
       * 貼在右上角的讀數卡、右側的器材因此一直少了一截。
       */
      let avail = rect.width || maxW;
      try {
        const cs = window.getComputedStyle ? window.getComputedStyle(wrap) : null;
        if (cs && rect.width) avail -= (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      } catch (e) { /* 測試環境沒有 getComputedStyle */ }
      let w = Math.max(240, Math.min(avail, maxW));
      /*
       * 高度上限
       *
       * 這條規則原本是為橫向手機寫的：可視高度只剩約 380px，照長寬比算出來的
       * 畫布會比整個螢幕還高，使用者看不到下方的讀數。當時註解寫「桌機上幾乎不會生效」，
       * 因為畫布最寬只有 470px，算出來的高度遠低於門檻。
       *
       * 版面加寬之後這句話不再成立：畫布一千多像素寬時，0.68 倍視窗高會反過來
       * 成為主要限制，把長寬比整個壓扁——而且是無聲的，畫面只會看起來比例怪怪的。
       * 所以改成只在「本來就矮」的視窗套用嚴格上限，一般桌機視窗放寬到 0.9，
       * 讓畫布照原比例長高。
       *
       * 不用 CSS 的 max-height 是因為那只會把已經畫好的內容壓扁；
       * 在這裡改尺寸，實驗的繪圖程式會依新的 W／H 重新排版。
       */
      const vh = typeof window !== "undefined" && window.innerHeight ? window.innerHeight : 0;
      let viewportCap = vh ? Math.max(200, vh * (vh < 620 ? 0.68 : 0.9)) : Infinity;
      /*
       * 教師演示版是一頁式：畫布高度＝視窗高扣掉演示列（54px）與上下留白。
       * 只用 0.9 倍視窗高的話，1366×768 投影時畫面會多出一截要捲動。
       */
      const landscape = typeof window === "undefined" || !window.innerWidth || window.innerWidth > 900 && window.innerWidth >= vh;
      if (vh && landscape && typeof document !== "undefined" && document.body && document.body.classList &&
          document.body.classList.contains("stage-only")) {
        viewportCap = Math.max(220, vh - 104);
        // app.js 的 fitStage() 量過實際空間後寫入的上限
        if (wrap._stageMaxH > 0) viewportCap = Math.max(wrap._stageMinH || 90, Math.min(viewportCap, wrap._stageMaxH));
      }
      /*
       * 嵌入頁（關卡挑戰版）的 iframe 高度跟著內容長，用 iframe 自己的視窗高算上限會
       * 「畫布變高 → iframe 變高 → 上限再變高」一路長下去。外層會傳入它的可用高度。
       */
      const embedCap = typeof window !== "undefined" ? Number(window.PhysicsLabCanvasMaxH) : 0;
      if (embedCap > 0) viewportCap = Math.min(vh ? Math.max(200, vh * 0.9) : Infinity, embedCap);
      // 結果圖整列寬時照 0.6 比例會比實驗畫布還高（1440 寬約 1000×600），限高；教師版右欄由 _stageMaxH 控制
      if (!wrap._stageMaxH && wrap.classList && wrap.classList.contains("sim-chart")) {
        viewportCap = Math.min(viewportCap, Math.max(200, Math.min(340, vh ? vh * 0.42 : 340)));
      }
      const h = Math.round(Math.min(Math.max(w * aspect, minH * STAGE_MIN_ZOOM), viewportCap));
      // Fixed-coordinate experiments draw a complete bench and chart in
      // one frame. An unusually wide projector must retain the bottom edge,
      // including the grips. Keep the backing store and pointer space equal.
      if (opts?.minAspect > 0) {
        w = Math.min(w, Math.floor(h / opts.minAspect));
        canvas.style.marginInline = "auto";
      }
      // 2x 已足夠清晰，避免高 DPI 手機以 3x / 4x 重繪每個即時圖表。
      // Teacher snapshots can be magnified on the projector even when
      // prepared on a 1x display. Keep live and student canvases adaptive.
      const px = wrap.closest?.('[data-preview="teacher"]') ? 2 :
        Math.min(2, Math.max(w<520 ? 1.5 : 1, window.devicePixelRatio || 1));
      const zoom = stageZoom(w, h, aspect, minH, !!(wrap.classList && wrap.classList.contains("sim-canvas-wrap")));
      const lw = w / zoom, lh = h / zoom, dpr = px * zoom;
      // 尺寸沒變就不重設：canvas.width 一指定就清空，只畫一次的結果圖會因版面第一次量測而永遠空白
      if (cv.cssW === w && cv.cssH === h && cv.dpr === dpr && canvas.width === Math.round(w * px) && canvas.height === Math.round(h * px)) return;
      cv.W = lw; cv.H = lh; cv.dpr = dpr;
      cv.cssW = w; cv.cssH = h; cv.zoom = zoom;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      canvas.width = Math.round(w * px);
      canvas.height = Math.round(h * px);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx._labDpr = dpr; ctx._labPx = px;
      // 尺寸變了就重建亮度網格，否則墨色判斷會沿用舊格線。
      resetInkMap(ctx, lw, lh, themeName() === "light" ? 0.92 : 0.04);
    }
    cv.fit = fit;
    cv.onResize = fn => cv._resizeCbs.push(fn);
    cv.clear = c => {
      ctx.save();
      ctx.setTransform(cv.dpr, 0, 0, cv.dpr, 0, 0);
      if (c) { ctx.fillStyle = c; ctx.fillRect(0, 0, cv.W, cv.H); }
      else ctx.clearRect(0, 0, cv.W, cv.H);
      ctx.restore();
      // 清空畫面等於背景重設，亮度網格要跟著回到底色。
      const base = c ? luminance(parseColor(c) || [10, 15, 22, 1])
        : (themeName() === "light" ? 0.92 : 0.04);
      resetInkMap(ctx, cv.W, cv.H, base);
    };

    /*
     * 比例尺校準
     * 螢幕上的尺只能量像素，除非實驗告訴我們「幾個像素等於一公尺」。
     * 有呼叫 calibrate() 的實驗才會提供可拖曳的尺，沒校準的就不提供，
     * 以免給出一把讀數沒有物理意義的尺。
     */
    cv.calibrate = (pxPerUnit, unit) => {
      const k = Number(pxPerUnit);
      if (isFinite(k) && k > 0) { cv.pxPerUnit = k; cv.unit = unit || "m"; }
      return cv;
    };

    fit();
    /*
     * 尺寸變了才重設畫布。canvas.width 一被指定（即使數值相同）整張畫布就會被清空；
     * 暫停中的實驗沒有下一個影格會把它畫回來，於是改了視窗大小、或畫布補高之後，
     * 實驗台變成一片空白。尺寸有變就重設，並在暫停時主動重畫一格。
     */
    cv.refit = () => {
      const pw = cv.cssW, ph = cv.cssH;
      fit();
      const moved = opts?.minAspect && canvas.offsetLeft !== cv.frameOffset;
      if (opts?.minAspect) cv.frameOffset = canvas.offsetLeft;
      if (!moved && cv.cssW === pw && cv.cssH === ph && canvas.width === Math.round(cv.W * cv.dpr)) {
        // 尺寸沒變：fit() 不會清畫布，暫停中照樣補畫一格即可，不必通知其他依賴尺寸的元件
      } else cv._resizeCbs.forEach(f => f());
      repaintOwner();
    };
    function repaintOwner() {
      const c = ownerRef && ownerRef.deref();
      if (!c || !c.loops) return;
      if (c.loops.some(l => l.running)) return;
      if (c.loops.length) c.loops.forEach(l => { try { l.render(); } catch (e) {} });
      else if (c.api && typeof c.api.rerender === "function") { try { c.api.rerender(); } catch (e) {} }
    }
    /*
     * 收起來的圖表不畫：自學版只有「看懂」這一步看得到圖表，「動手」時它們是藏起來的，
     * 以前照樣每一格重畫一次（電池的電動勢與內電阻：兩張看不到的圖占了三成的時間）。
     * 記在 ctx._hidden，D.*、graph 和 relationChart 看到就直接返回；一露出來，下面的 refit 會補畫。
     */
    const chart = !!(wrap.classList && wrap.classList.contains("sim-chart"));
    const unseen = v => { if (chart) ctx._hidden = v; };
    let raf = 0, lastBox = "";
    if (chart) requestAnimationFrame(() => { if (wrap.isConnected) unseen(wrap.getBoundingClientRect().width < 1); });      // 一開始就藏著的，ResizeObserver 不會通知
    cv.sync = () => {                                     // 自學版換步驟時直接叫一次，圖表和那一步的文字同時出現，不必等下一格
      // 只看寬度：畫布高度是我們自己設的，高度變化不該再回頭觸發重設
      const box = String(Math.round(wrap.getBoundingClientRect().width));
      unseen(box === "0");
      if (box === lastBox) return;
      lastBox = box;
      cv.refit();
    };
    const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(cv.sync); });
    ro.observe(wrap);
    cv.destroy = () => ro.disconnect();
    // 只有主視覺畫布（canvasWrap 帶有 _labProfile）需要疊上量測工具，
    // 附屬圖表不需要。
    if (buildContext) {
      buildContext.canvases.push(cv);
      if (wrap._labProfile) {
        cv.isStage = true;
        canvasHooks.forEach(fn => { try { fn(cv, wrap, buildContext); } catch (e) { console.warn("キャンバスのフック処理に失敗", e); } });
      }
    }
    return cv;
  }

  /* --------------------------- 動畫迴圈 ---------------------------
     除了原本的播放／暫停，另外提供三件市面模擬器的標準能力：

       · setSpeed()  慢動作。碰撞、波的相位這類「一瞬間」的現象，
                     用 0.25 倍速才看得清楚發生順序。
       · stepOnce()  單步前進一個固定時距，可以逐格檢查。
       · 延後自動播放。PhET 的訪談結論是「模擬啟動時應該幾乎不動」，
                     否則學生會停在觀看而不是動手。因此在建置期間呼叫的
                     start() 只會先畫一格靜止畫面，真正的播放交給使用者按下。
                     建置結束後（例如按鈕觸發的 start()）行為完全不變。
     ---------------------------------------------------------------- */
  const STEP_DT = 1 / 60;
  /* 進場就播放的穩態動畫實驗名單放在延遲載入的 sim-apparatus.js（PL.ambientIds），不佔首次載入 */
  const AMBIENT_IDS = { has: id => !!(window.PhysicsLab && window.PhysicsLab.ambientIds && window.PhysicsLab.ambientIds.has(id)) };
  function noAutoplay() {
    if (typeof window === "undefined") return true;
    if (window.PhysicsLabNoAutoplay) return true;   // 自動化測試要從 t = 0 量起
    try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
    catch (e) { return false; }
  }

  function loop(step, maxFps, opts) {
    // 第二個參數可直接給選項物件：loop(step, { fps, ambient })
    if (maxFps && typeof maxFps === "object") { opts = maxFps; maxFps = opts.fps; }
    opts = opts || {};
    const frameMs = 1000 / clamp(Number(maxFps) || 45, 15, 60);
    let raf = null, running = false, listening = false, last = 0, t = 0;
    let speed = 1;
    let armed = false;               // 建置期要求過自動播放，但被延後了
    let everStarted = false;
    const owner = buildContext;      // 這個迴圈屬於哪一次建置

    function onVisibilityChange() {
      if (!document.hidden && running && !raf && onScreen) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    }
    /*
     * 畫面外暫停（2026-11）
     *
     * 一半以上的實驗進場就自動播放，學生往下捲去讀概念、作答時，畫布早就不在視窗裡，
     * 迴圈卻照樣每秒畫 45 影格（實測每秒 1,500 多個繪圖指令），手機就這樣一直耗電發燙。
     * 現在用 IntersectionObserver 看整個實驗區（畫布＋讀數＋圖表）：完全離開視窗就停在當下，
     * 捲回來再從同一個時間點繼續。時間是凍結而不是偷偷往前跑，觀察點也不會在看不到的時候錯過。
     * 只有在實驗區整個看不見時才停；圖表還在視窗裡就照常更新。
     */
    let onScreen = true, io = null;
    function watchVisibility() {
      if (io || typeof IntersectionObserver !== "function" || !owner || !owner.root || !owner.root.isConnected) return;
      io = new IntersectionObserver(entries => {
        const e = entries[entries.length - 1];
        onScreen = !e || e.isIntersecting;
        if (onScreen && running && !raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
      }, { rootMargin: "120px 0px" });
      io.observe(owner.root);
    }
    function unwatchVisibility() {
      if (io) { io.disconnect(); io = null; }
      onScreen = true;
    }
    function advance(dt) {
      t += dt;
      step(dt, t);
      if (owner && owner.onTick) owner.onTick(dt, t);
    }
    function frame(now) {
      if (!running) return;
      if (document.hidden || !onScreen) { raf = null; last = 0; return; }
      if (!last) {
        last = now;
        step(0, t);
        raf = requestAnimationFrame(frame);
        return;
      }
      if (now - last < frameMs) { raf = requestAnimationFrame(frame); return; }
      const real = Math.min(0.05, (now - last) / 1000);
      last = now;
      advance(real * speed);
      raf = requestAnimationFrame(frame);
    }
    const ctrl = {
      start() {
        // 建置期間的第一次 start()：只畫一格，等使用者自己按播放。
        if (buildContext && buildContext === owner && !everStarted) {
          armed = true; everStarted = true;
          step(0, t);
          return;
        }
        everStarted = true;
        if (running) return;
        running = true; last = 0; armed = false;
        if (!listening) { document.addEventListener("visibilitychange", onVisibilityChange); listening = true; }
        watchVisibility();
        if (!document.hidden && onScreen) raf = requestAnimationFrame(frame);
      },
      stop() {
        running = false; armed = false;
        if (raf) cancelAnimationFrame(raf);
        raf = null;
        if (listening) { document.removeEventListener("visibilitychange", onVisibilityChange); listening = false; }
        unwatchVisibility();
      },
      toggle() { running ? ctrl.stop() : ctrl.start(); },
      render() { step(0, t); },
      reset() { t = 0; last = 0; },
      /* 倒帶（PL.motion.replay）：把模擬時間設回某一刻，傳輸列的時間顯示才會跟著回去 */
      seek(v) { t = Math.max(0, Number(v) || 0); last = 0; },
      /* 單步：暫停狀態下前進一個固定時距，方便逐格觀察。 */
      stepOnce(dt) {
        if (running) ctrl.stop();
        advance(dt || STEP_DT);
      },
      setSpeed(k) { speed = clamp(Number(k) || 1, 0.1, 4); },
      get speed() { return speed; },
      get t() { return t; },
      get running() { return running; },
      /* 建置期要求過自動播放：時間控制列據此決定要不要顯示播放鍵。 */
      get armed() { return armed; },
      /* 穩態動畫（光在走、電流在流、指針在擺）：進場就播放，見 finishBuild */
      ambient: !!opts.ambient
    };
    if (buildContext) buildContext.loops.push(ctrl);
    return ctrl;
  }

  /* --------------------------- 控制項 --------------------------- */
  /*
   * 滑桿的一格要踩得到預設值和兩端，角度還要停得在 30°、45°、60°。
   *
   * 有 48 個實驗的 86 根滑桿把一格寫成「量程 ÷ 100」：0～90° 的一格是 0.9°，
   * 預設的 38° 會被瀏覽器修成 37.8°，老師想停在 60° 只停得到 60.3°，3 kg 會變成 2.98 kg。
   * 踩不到的改用不比原本粗的 1、2、5 × 10ⁿ；本來就踩得到的，維持實驗自己的設定。
   */
  function niceStep(o) {
    const raw = o.step == null ? 1 : Number(o.step), min = Number(o.min), max = Number(o.max);
    if (!(raw > 0) || o.fmt) return raw;
    const marks = [max, Number(o.value)].concat(o.unit === "°" ? [30, 45, 60, 90].filter(v => v > min && v < max) : []);
    const on = s => marks.every(v => Math.abs((v - min) / s - Math.round((v - min) / s)) < 1e-6);
    if (on(raw)) return raw;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    return [10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05].map(k => +(k * p).toPrecision(2)).find(s => s <= raw * 1.25 && on(s)) || raw;
  }

  function slider(parent, o) {
    const step = niceStep(o), digits = Math.max(o.digits == null ? 1 : o.digits, step === o.step ? 0 : -Math.floor(Math.log10(step) + 1e-9));
    const wrap = el("div", "ctrl-slider", parent);
    const head = el("div", "ctrl-head", wrap);
    const lab = el("span", "ctrl-label", head); lab.textContent = o.label;
    const val = el("span", "ctrl-value", head);
    const input = el("input", null, wrap);
    input.type = "range";
    input.setAttribute("aria-label", o.ariaLabel || o.label || "数値スライダー");
    input.min = o.min; input.max = o.max; input.step = step;
    input.value = o.value;
    const f = o.fmt || (v => fmt(v, digits));
    const display = v => minus(String(f(v))) + unitText(o.unit);
    const show = v => {
      val.textContent = display(v);
      input.setAttribute("aria-valuetext", val.textContent);
    };
    show(+input.value);
    input.addEventListener("input", () => { show(+input.value); o.onInput && o.onInput(+input.value); });
    // 一鍵歸零時回到初始值，並觸發實驗自己的 onInput（多半會順便清掉歷史資料）
    /*
     * 「全部重設」走 onReset。多數實驗不必設定，沿用 onInput 即可；
     * 但「播放中可即時調整」的滑桿，onInput 只會更新畫面、不能把運動狀態清掉，
     * 這時要另外給 onReset 讓全部重設仍然能把物體放回起點。
     */
    registerControl(() => {
      input.value = o.value; show(+input.value);
      const fn = o.onReset || o.onInput;
      fn && fn(+input.value);
    });
    /*
     * 登記給自動探測引擎
     * 探測引擎會掃描這些滑桿、量出「調整它會讓哪個讀數怎麼變」，
     * 因此每個實驗都能自動得知自己的物理關係，不必逐檔撰寫。
     */
    registerState("number", () => +input.value, v => { input.value = String(v); fire(input, "input"); }, { get min() { return Number(input.min); }, get max() { return Number(input.max); } });
    let meta = null;
    if (buildContext) {
      buildContext.sliders.push(meta = {
        el: input, display,
        label: o.label || o.ariaLabel || "パラメータ",
        unit: o.unit || "",
        min: Number(o.min), max: Number(o.max),
        initial: Number(o.value),
        digits, step, from0: Number(o.min),      // 停得到的值：from0 加上整數個 step
        named: !!o.fmt,                      // 刻度是名稱（原子核、波段…）而不是數值：導覽不說「從 0 拉到 16」
        read: () => +input.value,
        write(v) {
          input.value = String(v);
          show(+input.value);
          if (o.onInput) o.onInput(+input.value);
        }
      });
    }
    return {
      el: input, get: () => +input.value, set: v => { input.value = v; show(v); },
      /*
       * 動態改變量程。
       * 需要它的情境：同一支滑桿服務兩種量具（游標卡尺 0–150 mm、
       * 螺旋測微器 0–25 mm），切換時量程必須跟著換，否則滑桿的手感
       * 與可達範圍都會錯。探測引擎讀的是登記在 buildContext 的 min/max，
       * 因此那一份也要同步更新。
       */
      setRange(min, max, step) {
        input.min = String(min); input.max = String(max);
        if (step != null) input.step = String(step);
        const v = clamp(+input.value, min, max);
        input.value = String(v); show(v);
        if (meta) {
          meta.min = meta.from0 = Number(min); meta.max = Number(max);
          if (step != null) meta.step = Number(step);
        }
      },
      /* 這個選項用不到的滑桿收起來（等溫過程的溫度）：off 的滑桿不量、不出題、不進記錄表 */
      show(on) { wrap.hidden = !on; if (meta) meta.off = !on; },
      label: lab, valueEl: val, showUnit: show, display: () => val.textContent
    };
  }

  function select(parent, o) {
    const wrap = el("div", "ctrl-select", parent);
    if (o.label) { const l = el("div", "ctrl-label", wrap); l.textContent = o.label; }
    const sel = el("select", null, wrap);
    if (o.label) sel.setAttribute("aria-label", o.ariaLabel || o.label);
    o.options.forEach(op => {
      const oe = el("option", null, sel);
      oe.value = op.value; oe.textContent = op.label;
    });
    if (o.value != null) sel.value = o.value;
    sel.addEventListener("change", () => { o.onChange && o.onChange(sel.value); });
    const initial = sel.value;
    registerControl(() => { sel.value = initial; o.onChange && o.onChange(sel.value); });
    const values = o.options.map(op => String(op.value));
    registerState("text", () => String(sel.value), v => { if (values.includes(v) && String(sel.value) !== v) { sel.value = v; fire(sel, "change"); fire(sel, "input"); } }, { el: sel, options: values, mode: modeName(o), labels: o.options.map(op => op.label) });
    return { el: sel, get: () => sel.value, set: v => sel.value = v };
  }

  function checkbox(parent, o) {
    const wrap = el("label", "ctrl-check", parent);
    const input = el("input", null, wrap); input.type = "checkbox"; input.checked = !!o.checked;
    const span = el("span", null, wrap); span.textContent = o.label;
    input.addEventListener("change", () => { o.onChange && o.onChange(input.checked); });
    registerControl(() => { input.checked = !!o.checked; o.onChange && o.onChange(input.checked); });
    registerState("text", () => input.checked ? "1" : "0", v => { if ((v === "1") !== input.checked) { input.checked = v === "1"; fire(input, "change"); fire(input, "input"); } }, { el: input, options: ["0", "1"], mode: modeName(o) });
    return { el: input, get: () => input.checked, set: v => input.checked = v };
  }

  function buttonRow(parent) { return el("div", "btn-row", parent); }
  function button(row, label, onClick, o) {
    o = o || {};
    const b = el("button", "btn" + (o.primary ? " btn-primary" : ""), row);
    b.type = "button"; b.textContent = label;
    /*
     * 參數區的「重設」和傳輸列的「全部重設」是兩顆做同一件事的按鈕（使用者回報的重複按鍵）。
     * 登記起來，建置收尾時把它藏掉，並讓「全部重設」順便執行它——
     * 有些實驗的「重設」還會清掉自己的紀錄，合併後不會少掉這一步。
     */
    if (label === "リセット" && buildContext && buildContext.resetButtons) buildContext.resetButtons.push(b);

    /*
     * trigger 鈕 = 這支實驗自己的「開始這一次」（發射、釋放、開始…）。
     *
     * 使用者回報：頂部傳輸列有「播放」，實驗又有「發射」，看起來是兩顆重複的開始鍵。
     * 兩件事一起處理：
     *   1. 按下時順便啟動主迴圈。以前有幾支（拋體、衛星…）只設了自己的旗標卻沒有
     *      start()，等於「傳輸列的播放」和「發射」兩個開關要同時打開才會動——
     *      傳輸列按了沒反應時學生完全看不出原因。呼叫 start() 是等冪的，
     *      本來就有 start() 的觸發鈕再呼叫一次也無妨。
     *   2. 標記這次建置有自己的觸發鈕，finishBuild 會據此把傳輸列的播放/暫停藏起來，
     *      只留下單步、速度與全部重設。這樣畫面上就只有一顆「開始」（發射）。
     *
     * 這裡抓的是 context 物件本身而不是全域 buildContext——onClick 是之後才觸發的，
     * 那時 buildContext 早已被重設；但 context.loops 是同一個陣列，建置結束時已填好。
     */
    if (o.trigger && buildContext) {
      buildContext.hasTrigger = true;
      b.dataset.trigger = "1";         // 空白鍵在這支實驗就是按它
      // 記住觸發鈕的文字（發射／釋放…），供傳輸列提示「從這裡開始」
      if (!buildContext.triggerLabel) buildContext.triggerLabel = label;
      const ctx = buildContext;
      b.addEventListener("click", () => {
        onClick();
        const primary = ctx.loops && ctx.loops[0];
        if (primary) { try { primary.start(); } catch (e) {} }
      });
      return b;
    }

    b.addEventListener("click", () => onClick());
    return b;
  }

  // In a prediction the equation often gives away the relationship.
  // Retain the full label for saved readings and for the explanation.
  function quantity(label) {
    return label.replace(/\s*[=＝∝].+$/, "").replace(/\s+\|[^|]+[−\/+\-][^|]+\|$/, "").trim() || label;
  }
  function readout(parent, o) {
    const box = el("div", "readout", parent);
    const v = el("div", "readout-value", box); v.textContent = "—";
    // The notebook key remains stable when a visible caption needs to
    // distinguish magnitude from sign, or prediction from measurement.
    const text = o.displayLabel || o.label || "";
    const l = el("div", "readout-label", box), name = quantity(text);
    l.textContent = name;
    if (name !== text) {
      el("span", "readout-law", l).textContent = text.slice(name.length);
    }
    /*
     * 單位不一定是固定的：同一個讀值欄位換了量具，單位也要跟著換。
     * setUnit 讓實驗在切換時同步改單位，也一併更新 record.unit，測試與無障礙朗讀才讀得到正確的單位。
     */
    let unit = o.unit || "";
    const record = { label: o.label, unit, value: "—", number: null, second: !!o.second };      // second：陪襯的第二個物理量，不拿來當主角
    // A converted control value can be recorded but is not an outcome.
    if (o.setting) record.setting = true;
    if (o.displayLabel) record.displayLabel = o.displayLabel;
    if (o.allowMissing) record.allowMissing = true;
    const simRoot = parent.closest && parent.closest(".lab-sim");
    if (simRoot && simRoot._labReadouts) simRoot._labReadouts.push(record);
    if (buildContext) buildContext.readouts.push(record);
    /*
     * 單位只掛在數字後面：沒有值（「—」）或文字狀態（「不適用」「至少 2 筆」「資料累積中」）時，
     * 掛上單位會變成「不適用 °」「至少 2 筆 m/s²」，讀起來像壞掉的數字。
     */
    const paint = () => { v.textContent = minus(String(record.value)) + (unit && /^[-−+≈~<>≤≥]?\s?\.?\d/.test(String(record.value)) ? unitText(unit) : ""); if (String(record.value).indexOf("_") >= 0) subscripts(v); };
    return {
      set: (val, digits) => {
        // 沒有值（null／undefined）或算不出來（NaN、∞）一律顯示「—」，不要把 null、NaN 原樣印給學生看
        const missing = val == null || (typeof val === "number" && !isFinite(val));
        record.value = missing ? "—" : typeof val === "number" ? fmt(val, digits) : val;
        // 保留未經格式化的原始數值：探測引擎若讀四捨五入後的字串，
        // 小數值的相對誤差會很大，冪次律會被算歪（P ∝ V² 會變成 V^1.93）。
        record.number = typeof val === "number" && isFinite(val) ? val : null;
        paint();
        // 長句讀數改整列寬、小字級（否則斷成四行或被截成「…」）
        const long = typeof val !== "number" && String(record.value).length > 9;
        if (box.classList.contains("is-text") !== long) box.classList.toggle("is-text", long);
      },
      setUnit: u => { unit = u || ""; record.unit = unit; paint(); },
      raw: v, box
    };
  }

  /* =======================================================================
     教學元件組

     這一組元件的來源是一份對照：把本站的實驗和市面上做得最細的中學物理
     模擬並排看，差距不在物理算得對不對（我們的物理是對的），
     而在「學生看完知不知道自己看到了什麼」。對方多出來的東西可以歸納成七類，
     而且每一類都是通用的，做進引擎就能用在全部 245 個實驗上：

       verdict    判定徽章    「順利通過圓環」「已導通」——結果先講，不要讓學生自己猜
       derived    衍生量卡    把中間量攤開（環頂動能／臨界動能／裕度），而不是只給最終答案
       presets    情境預設    一鍵切到有意義的設定（設為臨界值、升壓 1:2），省去盲目亂拉
       chartTabs  圖表分頁    同一組資料的多種看法（x-t／v-t／Δx-t）
       magnifier  放大窗      有些東西整體看根本看不出來（游標卡尺 0.02mm 不到半個像素）
       causality  因果面板    「誰決定誰」——學生最常錯的不是算式，是因果方向
       procedure  步驟教學    編號步驟＋鐵律警示，把操作流程寫成可照做的清單

     這些都是純 DOM，不進 canvas，因此不影響繪圖效能，也能被螢幕報讀器讀到。
     ======================================================================= */

  /*
   * 判定徽章：把「現在這組設定的結果是什麼」直接講出來。
   * tone 決定顏色語意：ok 成功／warn 臨界／bad 失敗／info 中性。
   */
  function verdict(parent, o) {
    o = o || {};
    const box = el("div", "sim-verdict", parent);
    const dot = el("span", "sim-verdict-dot", box);
    const text = el("span", "sim-verdict-text", box);
    const meter = o.meter ? el("span", "sim-verdict-meter", box) : null;
    const bar = meter ? el("i", "", meter) : null;
    box.setAttribute("role", "status");
    box.setAttribute("aria-live", "polite");
    function set(label, tone, progress) {
      box.dataset.tone = tone || "info";
      if (text._raw === label) { if (bar) bar.style.width = Math.round(clamp(progress == null ? 0 : progress, 0, 1) * 100) + "%"; return; }
      text._raw = label; text.textContent = label; if (/_|-/.test(String(label))) subscripts(text);
      if (bar) bar.style.width = Math.round(clamp(progress == null ? 0 : progress, 0, 1) * 100) + "%";
    }
    set(o.label || "—", o.tone, o.progress);
    return { set, box, dot };
  }

  /*
   * 衍生量卡：介於「操作參數」與「最終讀數」之間的中間量。
   * 學生卡住的地方通常不是最後一步，而是中間某個量算不出來；
   * 把中間量攤在畫面上，等於把解題過程可視化。
   */
  function derived(parent, items) {
    const row = el("div", "sim-derived", parent);
    const cells = (items || []).map(it => {
      const cell = el("div", "sim-derived-cell", row);
      const lab = el("div", "sim-derived-label", cell);
      lab.innerHTML = it.label;
      const val = el("div", "sim-derived-value", cell); val.textContent = "—";
      if (it.hint) { const h = el("div", "sim-derived-hint", cell); h.textContent = it.hint; }
      return { val, unit: it.unit || "", cell };
    });
    return {
      set(i, value, digits) {
        const c = cells[i];
        if (!c) return;
        c.val.textContent = (typeof value === "number" ? fmt(value, digits) : value) +
          (c.unit ? " " + c.unit : "");
      },
      tone(i, t) { if (cells[i]) cells[i].cell.dataset.tone = t || ""; },
      row
    };
  }

  /*
   * 情境預設：一鍵跳到有教學意義的設定。
   * 沒有這個的話，學生只能盲目拉滑桿，很難自己找到「剛好臨界」這種關鍵點。
   */
  function presets(parent, o) {
    o = o || {};
    const wrap = el("div", "sim-presets", parent);
    if (o.label) { const l = el("span", "sim-presets-label", wrap); l.textContent = o.label; }
    (o.options || []).forEach(opt => {
      const b = el("button", "sim-preset", wrap);
      b.type = "button";
      b.textContent = opt.label;
      if (opt.hint) b.title = opt.hint;
      b.addEventListener("click", () => {
        try { opt.apply && opt.apply(); } catch (e) { console.warn("プリセットの適用に失敗", e); }
        Array.prototype.forEach.call(wrap.querySelectorAll(".sim-preset"),
          n => n.classList.remove("is-active"));
        b.classList.add("is-active");
      });
    });
    return wrap;
  }

  /*
   * 圖表分頁：同一組資料換個看法。
   * 追及問題最典型——x-t 看交點、v-t 看面積、Δx-t 看極值，
   * 三張圖講的是同一件事，但學生要三張都看過才會真的懂。
   */
  function chartTabs(container, o) {
    o = o || {};
    const wrap = el("div", "sim-chart", container);
    const head = el("div", "sim-chart-head", wrap);
    if (o.title) { const t = el("div", "chart-title", head); t.textContent = o.title; }
    const tabs = el("div", "sim-chart-tabs", head);
    tabs.setAttribute("role", "tablist");
    const c = createCanvas(wrap, o.aspect || 0.6);
    const cap = el("div", "cap", wrap);
    let active = 0;
    const defs = o.views || [];
    const btns = defs.map((v, i) => {
      const b = el("button", "sim-chart-tab", tabs);
      b.type = "button"; b.textContent = v.label;
      b.setAttribute("role", "tab");
      b.addEventListener("click", () => { select(i); });
      return b;
    });
    function select(i) {
      active = i;
      btns.forEach((b, k) => {
        b.classList.toggle("is-active", k === i);
        b.setAttribute("aria-selected", k === i ? "true" : "false");
      });
      if (defs[i] && defs[i].cap) { cap.textContent = defs[i].cap; subscripts(cap); }
      draw();
    }
    function draw() {
      const v = defs[active];
      if (!v || typeof v.draw !== "function") return;
      c.clear();
      try { v.draw(c); } catch (e) { console.warn("グラフの描画に失敗", e); }
    }
    c.onResize(draw);
    select(0);
    return { canvas: c, render: draw, select, wrap };
  }

  /*
   * 放大窗：有些量在整體視圖裡根本看不出來。
   * 游標卡尺 50 分度的一格錯位是 0.02 mm，在整支尺的比例下不到半個像素——
   * 真的卡尺也要湊近瞇眼看，所以模擬也該提供這扇窗，而不是假裝看得到。
   */
  function magnifier(parent, o) {
    o = o || {};
    const wrap = el("div", "sim-magnifier", parent);
    const head = el("div", "sim-magnifier-head", wrap);
    const t = el("span", "sim-magnifier-title", head); t.textContent = o.title || "拡大表示";
    const mode = el("span", "sim-magnifier-mode", head); mode.textContent = o.mode || "";
    if (o.note) { const n = el("p", "sim-magnifier-note", wrap); n.textContent = o.note; }
    const c = createCanvas(wrap, o.aspect || 0.26, undefined, { minH: o.minH });
    return { canvas: c, wrap, setMode(txt) { mode.textContent = txt; } };
  }

  /*
   * 因果面板：「誰決定誰」。
   * 變壓器是最好的例子——電壓是原邊決定副邊，電流卻是副邊決定原邊。
   * 學生會背 V₁/V₂ = n₁/n₂，但問「負載變重時原線圈電流怎麼變」就答不出來，
   * 因為課本沒把因果方向講清楚。這個面板專門講這件事。
   */
  function causality(parent, o) {
    o = o || {};
    const wrap = el("div", "sim-causality", parent);
    const h = el("div", "sim-causality-title", wrap);
    h.textContent = o.title || "何が何を決めるか";
    const rows = (o.rows || []).map(r => {
      const row = el("div", "sim-causality-row", wrap);
      row.dataset.tone = r.tone || "";
      const name = el("div", "sim-causality-name", row); name.innerHTML = r.name;
      const flow = el("div", "sim-causality-flow is-empty", row); flow.textContent = "—";
      const note = el("div", "sim-causality-note", row); note.innerHTML = r.note || "";       // 說明裡有 <strong>，和名稱一樣當 HTML 放
      return { flow };
    });
    return {
      set(i, text) { if (rows[i]) { rows[i].flow.innerHTML = text; rows[i].flow.classList.toggle("is-empty", !text); } },
      wrap
    };
  }

  /*
   * 步驟教學：編號步驟 ＋「鐵律」警示框。
   * 量具讀數這類題目，學生錯的往往不是概念而是流程（多寫一位、少寫一位）。
   * 把流程寫成可以照做的清單，並把最常見的致命錯誤單獨框出來。
   */
  function procedure(parent, o) {
    o = o || {};
    const wrap = el("div", "sim-procedure-card", parent);
    const h = el("div", "sim-procedure-card-title", wrap);
    h.textContent = o.title || "手順";
    const ol = el("ol", "sim-steps", wrap);
    (o.steps || []).forEach(s => {
      const li = el("li", "sim-step", ol);
      li.innerHTML = s;
    });
    if (o.rule) {
      const box = el("div", "sim-rule", wrap);
      const tag = el("span", "sim-rule-tag", box); tag.textContent = o.ruleTag || "注意";
      const txt = el("span", "sim-rule-text", box); txt.innerHTML = o.rule;
    }
    return wrap;
  }

  /*
   * 控制面板的說明
   * PhET 的訪談結論是「學生只會讀貼在控制項上的文字」「一到三個字最有效」，
   * 整段說明放在面板裡會被跳過，還會把真正的控制項擠到看不見的地方。
   * 因此長度超過一行的說明改成預設收合，需要的人再展開；短提示維持原樣。
   */
  function note(parent, text) {
    const plain = String(text == null ? "" : text).replace(/<[^>]*>/g, "");
    if (plain.length <= 34) {
      const n = el("div", "ctrl-note", parent);
      n.innerHTML = text;
      return n;
    }
    const details = el("details", "ctrl-note ctrl-note-collapsible", parent);
    const summary = el("summary", null, details);
    summary.textContent = "説明";
    const body = el("div", "ctrl-note-body", details);
    body.innerHTML = text;
    return details;
  }

  /*
   * 畫面下方的說明列
   * 同一份設計文件也指出「play area 裡的文字是干擾」。純解說性的長句改用
   * 這個 DOM 說明列呈現，畫布上只留 L =、v =、θ = 這類標示物理量的短標籤。
   */
  function caption(cv, text) {
    const wrap = cv && cv.canvas && cv.canvas.parentNode;
    if (!wrap) return null;
    let node = wrap._labCaption;
    if (!node) {
      node = el("p", "sim-caption");
      wrap.appendChild(node);
      wrap._labCaption = node;
    }
    node.textContent = text;
    return node;
  }

  function section(parent, text) {
    const s = el("div", "ctrl-section", parent); s.textContent = text; return s;
  }

  function stepper(parent, o) {
    const wrap = el("div", "ctrl-stepper", parent);
    if (o.label) { const l = el("div", "ctrl-label", wrap); l.innerHTML = o.label; }
    const box = el("div", "stepper-box", wrap);
    const dec = el("button", "stepper-btn", box); dec.type = "button"; dec.textContent = "−";
    const val = el("span", "stepper-val", box);
    if (o.unit) { const u = el("span", "stepper-unit", box); u.textContent = o.unit; }
    const inc = el("button", "stepper-btn", box); inc.type = "button"; inc.textContent = "+";
    const name = o.ariaLabel || o.label || "数値";
    dec.setAttribute("aria-label", name + " を減らす");
    inc.setAttribute("aria-label", name + " を増やす");
    const step = o.step == null ? 1 : o.step, dg = o.digits == null ? 0 : o.digits;
    let v = o.value;
    const format = n => typeof o.format === "function" ? o.format(n) : (+n).toFixed(dg);
    const show = () => { val.textContent = format(v); };
    /*
     * 步進器是按鈕，不會產生 input 事件——引擎的「暫停時重繪」聽不到它，
     * 於是暫停狀態下按 + / − 只有數字變，畫面與讀數全部不動（16 個步進器如此）。
     * 數值改變時補發一個會冒泡的 input 事件，走和滑桿完全相同的重繪路徑。
     * 另外有實驗把回呼寫成 onChange（和 chipGroup 的命名一樣），這裡一併接受。
     */
    const callback = o.onInput || o.onChange;
    const set = (nv, fire) => {
      const prev = v;
      v = clamp(Math.round(nv / step) * step, o.min, o.max); show();
      if (fire === false) return;
      if (callback) callback(v);
      if (v !== prev) { try { box.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {} }
    };
    dec.addEventListener("click", () => set(v - step));
    inc.addEventListener("click", () => set(v + step));
    show();
    registerControl(() => set(o.value));
    registerState("number", () => v, nv => set(nv), { min: Number(o.min), max: Number(o.max) });
    /*
     * 步進器和滑桿一樣是「有範圍的數值輸入」，同樣要登記給自動探測引擎。
     * 少了這一步，只用步進器的實驗（拋體、雙狹縫、光電效應…）就完全探測不到。
     */
    if (buildContext) {
      buildContext.sliders.push({
        el: box, display: n => format(n) + unitText(o.unit),
        label: (o.label || o.ariaLabel || "パラメータ").replace(/<[^>]*>/g, ""),
        unit: o.unit || "",
        min: Number(o.min), max: Number(o.max),
        initial: Number(o.value),
        digits: dg, step, from0: 0,
        read: () => v,
        write(nv) { set(nv); }
      });
    }
    // Share bounds and step with on-canvas grips so all inputs stay in sync.
    const range = { min: o.min, max: o.max, step, get value() { return v; }, write: nv => set(nv) };
    return { get: () => v, set: nv => set(nv, false), el: box, range, display: () => val.textContent + unitText(o.unit) };
  }

  function chipGroup(parent, o) {
    const row = el("div", "chip-row", parent);
    const label = modeName(o) || o.label;
    if (label) {
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", String(label).replace(/<[^>]*>/g, ""));
    }
    const multi = !!o.multi;
    let value = multi ? new Set(o.value || []) : o.value;
    const chips = [];
    o.options.forEach(op => {
      const c = el("button", "chip", row); c.type = "button"; c.innerHTML = op.label;
      if (op.color) c.style.setProperty("--chip", op.color);
      const isOn = () => multi ? value.has(op.value) : value === op.value;
      const paint = () => {
        const active = isOn();
        c.classList.toggle("active", active);
        c.setAttribute("aria-pressed", String(active));
      };
      c.addEventListener("click", () => {
        if (multi) { value.has(op.value) ? value.delete(op.value) : value.add(op.value); }
        else value = op.value;
        chips.forEach(x => x.paint());
        if (o.onChange) o.onChange(multi ? [...value] : value, op.value);
        // 和步進器同理：選項晶片是按鈕，補發 input 讓暫停時也會重繪
        try { row.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
      });
      chips.push({ paint }); paint();
    });
    const initial = multi ? [...(o.value || [])] : o.value;
    const names = o.options.map(op => String(op.value));
    registerState("text", () => multi ? names.filter(n => [...value].map(String).includes(n)).join(" ") : String(value == null ? "" : value), t => {
      const pick = multi ? t.split(" ").filter(n => names.includes(n)) : names.includes(t) ? [t] : null;
      if (!pick) return;
      const real = pick.map(n => o.options[names.indexOf(n)].value);
      value = multi ? new Set(real) : real[0];
      chips.forEach(x => x.paint());
      if (o.onChange) o.onChange(multi ? [...value] : value);
      fire(row, "input");
    }, { el: row, options: names, multi, mode: modeName(o), viewOnly: o.viewOnly ?? (multi && !o.mode),
      labels: o.options.map(op => String(op.label).replace(/<[^>]*>/g, "")) });
    registerControl(() => {
      value = multi ? new Set(initial) : initial;
      chips.forEach(x => x.paint());
      if (o.onChange) o.onChange(multi ? [...value] : value);
    });
    return { get: () => multi ? [...value] : value, has: v => multi && value.has(v), set: v => { value = multi ? new Set(v) : v; chips.forEach(x => x.paint()); } };
  }

  function charts(parent) { return el("div", "sim-charts", parent); }
  function chart(container, o) {
    o = o || {};
    const w = el("div", "sim-chart", container);
    if (o.title) { const t = el("div", "chart-title", w); t.textContent = o.title; }
    const c = createCanvas(w, o.aspect || 0.6);
    const p = el("div", "cap", w);
    if (o.cap) p.textContent = o.cap;
    // 讓關係圖可以在每次重繪時改寫說明，把「這條曲線在說什麼」講成具體的話
    let shown = o.cap || "";
    c.setCap = function (text) { if (text && text !== shown) { shown = p.textContent = text; subscripts(p); } };
    return c;
  }

  /* =======================================================================
     關係圖（模板實驗共用）

     背景：全站 245 個實驗裡有 142 個由「兩根滑桿 + 一個讀數」的模板產生，
     原本的關係圖只畫一條曲線加一個亮點，第二根滑桿完全看不出作用，
     使用者的原話是「不知道實驗要表達什麼」。

     這裡做三件事：

     1. 曲線一律由 calc() 導出。
        原本另外傳一個 chart() 函式重寫一次同樣的公式，兩邊可能算出不同答案
        （regression-lab 就是這樣：讀數 1.878、曲線同點 1.170，亮點浮在曲線外）。
        改成單一真相來源之後，「讀數與曲線對不上」這類錯誤在結構上就不可能發生。

     2. 同時畫出第二個參數在最小值與最大值時的曲線（淡色）。
        學生一眼就看得到「改變第二個參數會把整條關係往上／往下搬」，
        而不是只看到一條孤零零的線。

     3. 自動判讀曲線形狀，用中文講出來寫進圖說。
        不再是「曲線固定第二項參數；亮點顯示目前操作條件」這種每個實驗都一樣、
        等於沒說的句子。
     ======================================================================= */
  function relationChart(cc, o) {
    if (cc.ctx && cc.ctx._hidden === true) return "";      // 圖說留著原來的，露出來的時候再算
    const sweepB = o.sweep === "b";
    const axis = sweepB ? o.b : o.a;          // 掃描軸（關係圖的 x）
    const other = sweepB ? o.a : o.b;         // 固定軸（畫三條曲線比較）
    const axisVal = sweepB ? o.bv : o.av;
    const otherVal = sweepB ? o.av : o.bv;
    const at = (x, ov) => sweepB ? o.calc(ov, x) : o.calc(x, ov);

    const N = 120;
    const series = [];
    [[other[1], "min"], [otherVal, "cur"], [other[2], "max"]].forEach(([ov, tag]) => {
      const pts = [];
      for (let i = 0; i <= N; i++) {
        const x = lerp(axis[1], axis[2], i / N);
        const y = at(x, ov);
        if (isFinite(y)) pts.push([x, y]);
      }
      if (pts.length > 1) series.push({ ov, tag, pts });
    });
    if (!series.length) return "";

    const ys = series.reduce((s, g) => s.concat(g.pts.map(p => p[1])), []);
    let lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
    if (hi - lo <= Math.abs(hi) * 1e-3) { lo -= Math.abs(lo) * 0.1 || 1; hi += Math.abs(hi) * 0.1 || 1; }   // 水平線
    const cur = series.find(s => s.tag === "cur"), result = at(axisVal, otherVal);
    [lo, hi] = relationRange(cc, [axis[0], other[0], o.output].join("|"), lo, hi, cur ? cur.pts.map(p => p[1]) : [], result);
    const pad = (hi - lo) * 0.08;
    // 留白不跨過零（全正的量不該出現「−8」刻度），再擴到整齊刻度上。多一格刻度如果比較省空間（±108 擴成 ±150 而不是 ±200）就用多一格的
    const ranged = n => niceTicks(lo < 0 ? lo - pad : Math.max(0, lo - pad), hi > 0 ? hi + pad : Math.min(0, hi + pad), n, true), tall = t => t[t.length - 1] - t[0];
    const few = ranged(cc.H < 150 ? 3 : 4), more = ranged(cc.H < 150 ? 4 : 5), yticks = tall(more) < tall(few) * 0.85 ? more : few;
    const xticks = niceTicks(axis[1], axis[2], cc.W < 360 ? 3 : cc.W < 640 ? 4 : 6);
    lo = yticks[0]; hi = yticks[yticks.length - 1];

    cc.clear();
    const g = graph(cc, { x: 52, y: 18, w: cc.W - 68, h: cc.H - 48 },
      { x0: axis[1], x1: axis[2], y0: lo, y1: hi });
    g.frame({ xticks, yticks });
    g.grid(xticks, yticks);
    // 軸名稱放框外：框內左上／右下正是曲線常經過的地方
    const ink2 = col("text-dim", col("text-faint")), B = g.box;
    D.text(cc.ctx, axis[0] + (axis[4] ? " (" + axis[4] + ")" : ""), B.x + B.w, B.y + B.h + 27, { color: ink2, size: 10.5, align: "right" });
    D.text(cc.ctx, o.output, B.x, B.y - 6, { color: ink2, size: 10.5 });

    const main = col("m-color", "#35e0cf");
    series.forEach(s => {
      if (s.tag === "cur") return;
      g.curve(s.pts, { color: col("text-faint"), width: 1.4, dash: [5, 4] });
    });
    if (cur) g.curve(cur.pts, { color: main, width: 2.4 });
    if (isFinite(result)) g.dot(axisVal, result, { color: col("accent-2"), glow: col("accent-2") });

    paleLabels(cc, g, series.filter(s => s.tag !== "cur"), cur, other);
    relationHover(cc, o, g, axis, x => at(x, otherVal));

    return describeRelation(axis, other, at, otherVal, o.output);
  }

  /*
   * 縱軸範圍：目前這一條（粗線）要看得出形狀。
   *
   * 以前三條線一起決定範圍。另一根滑桿拉到底的那條虛線如果高出幾十倍，目前這條就被壓成貼著橫軸的平線：
   * 105 張關係圖有 36 張是這樣（電功率、接觸面積與壓力、距離與照度…），學生要看的偏偏就是那一條。
   * 現在虛線太高就讓它衝出上緣，在衝出去的地方標名字。
   * 像 1/r² 這種在一端衝很高的，以目前的操作點為準；中間有尖峰的（共振）尖峰要留著。
   * 拉滑桿時範圍盡量不動，粗線才看得出變高變低；快要看不見或衝出去了才重新取。
   */
  function relationRange(cc, key, lo, hi, ys, now) {
    const n = ys.length; if (n < 3) return [lo, hi];
    let a = Math.min.apply(null, ys), b = Math.max.apply(null, ys), steep = false;
    const mid = ys.slice().sort((p, q) => p - q)[n >> 1], typical = Math.max(mid, isFinite(now) ? now : mid);
    if (lo >= 0 && (b === ys[0] || b === ys[n - 1]) && typical - lo < (b - lo) * 0.12) { b = lo + (typical - lo) * 8; steep = true; }
    const span = b - a, last = cc._relY, probing = cc.ctx && cc.ctx._muted === true;      // 進場探測時滑桿來回拉，那時的範圍不算
    if (!(span > 0) || probing) return [lo, hi];
    if (last && last.key === key && a >= last.lo - 1e-9 && b <= last.hi * (1 + 1e-9) && span >= (last.hi - last.lo) * 0.2) return [last.lo, last.hi];
    if (span < (hi - lo) * 0.3 || steep) {
      if (hi > 0) hi = Math.min(hi, b + (steep ? 0 : span * 0.9));
      if (lo < 0) lo = Math.max(lo, a - span * 0.5);
    }
    cc._relY = { key, lo, hi };
    return [lo, hi];
  }

  /*
   * 兩條淡曲線的名字。位置要同時：不壓到任何一條線、貼著自己那一條、離別條夠遠（不然看不出是誰的名字）。
   * 先試右端，再試衝出上緣的地方、左端、曲線中段的旁邊；都沒有就不標：圖說已經講了虛線是什麼，標錯邊比沒標還糟。
   */
  function paleLabels(cc, g, pale, cur, other) {
    if (!pale.length) return;
    const B = g.box, ctx = cc.ctx, fs = cc.W < 480 ? 9.5 : 10, R = B.x + B.w - 6, L = B.x + 6, top = B.y + 12, bottom = B.y + B.h - 5;
    const inside = p => p[1] >= B.y - 1 && p[1] <= B.y + B.h + 1;
    // 像素座標；陡的地方補點，量距離才準
    const px = s => {
      const out = [], y = v => Math.max(B.y - 40, Math.min(B.y + B.h + 40, v));
      s.pts.forEach((p, i) => {
        const q = [g.X(p[0]), y(g.Y(p[1]))], last = out[out.length - 1];
        const n = i ? Math.min(30, Math.floor(Math.abs(q[1] - last[1]) / 6)) : 0;
        for (let k = 1; k <= n; k++) out.push([last[0] + (q[0] - last[0]) * k / (n + 1), last[1] + (q[1] - last[1]) * k / (n + 1)]);
        out.push(q);
      });
      return out;
    };
    // 兩端的值要分得出來：0.0157 和 0.024 都寫 0.02、0.001 寫成 0，就多給幾位
    let digits = 2; const val = v => fmt(v, digits);
    while (digits < 6 && pale.some((s, i) => (s.ov !== 0 && Number(val(s.ov)) === 0) || pale.some((q, j) => j > i && q.ov !== s.ov && val(q.ov) === val(s.ov)))) digits += 1;
    const lines = pale.concat(cur ? [cur] : []).map(px), taken = [];
    const rows = pale.map((s, k) => {
      const text = (cc.W < 480 ? String(other[0]).split(/\s+/).pop() : other[0]) + " = " + val(s.ov) + unitText(other[4]);
      ctx.save(); ctx.font = fs + "px sans-serif";
      const wide = ((ctx.measureText(text) || {}).width || text.length * fs * 0.7) * 1.06 + 4; ctx.restore();
      return { text, wide, P: lines[k], mean: lines[k].reduce((t, p) => t + p[1], 0) / lines[k].length };
    }).sort((p, q) => p.mean - q.mean);      // 上面那條排前面
    const gap = (x0, y, wide, P) => {      // 標籤的框到一條線的距離；0 就是壓到了
      let d = 1e9; const x1 = x0 + wide, y0 = y - fs, y1 = y + 3;
      for (const p of P) { const dx = Math.max(x0 - p[0], 0, p[0] - x1), dy = Math.max(y0 - p[1], 0, p[1] - y1); d = Math.min(d, dx * dx + dy * dy); }
      return Math.sqrt(d);
    };
    rows.forEach((t, k) => {
      const low = k === rows.length - 1 && rows.length > 1, P = t.P, tries = [], end = P[P.length - 1];
      const beside = x0 => {
        const y = P.filter(p => p[0] >= x0 - 2 && p[0] <= x0 + t.wide + 2).map(p => p[1]); if (!y.length) return;
        const up = [x0, Math.max(top, Math.min.apply(null, y) - 5)], down = [x0, Math.min(bottom, Math.max.apply(null, y) + 13)];
        low ? tries.push(down, up) : tries.push(up, down);
      };
      const off = !P.some(inside);
      if (off) { t.text += " ↑"; t.wide += fs; tries.push([R - t.wide, top]); }      // 整條都在圖的上方
      if (inside(end)) beside(R - t.wide);
      for (let i = P.length - 1; i > 0; i--) if (inside(P[i]) !== inside(P[i - 1]) && Math.min(P[i][1], P[i - 1][1]) < B.y) { tries.push([P[i][0] + 8, top], [P[i][0] - 8 - t.wide, top]); break; }
      if (inside(P[0])) beside(L);
      [0.12, 0.2, 0.35, 0.5, 0.65, 0.8].forEach(f => { const p = P[Math.round((P.length - 1) * f)]; if (inside(p)) { tries.push([p[0] + 8, p[1] + 3], [p[0] - 8 - t.wide, p[1] + 3]); beside(p[0] - t.wide / 2); } });
      const others = lines.filter(Q => Q !== P);
      const same = cur && P.every((p, i) => i % 7 || gap(p[0], p[1], 0, lines[lines.length - 1]) < 6);      // 和粗線重疊：這個量沒有影響，兩個名字疊在一起標
      const spot = tries.find(c => {
        const x0 = c[0], y = c[1];
        if (x0 < B.x + 3 || x0 + t.wide > B.x + B.w - 3 || y - fs < B.y + 1 || y + 3 > B.y + B.h - 1) return false;
        if (taken.some(b => x0 < b[2] && x0 + t.wide > b[0] && y - fs < b[3] + 1 && y + 3 > b[1] - 1)) return false;
        const own = gap(x0, y, t.wide, P), rest = Math.min.apply(null, others.map(Q => gap(x0, y, t.wide, Q)).concat(1e9));
        return own >= 1.5 && rest >= 1.5 && (off || (own <= 14 && (same || rest >= own + 5)));
      });
      if (!spot) return;
      taken.push([spot[0], spot[1] - fs, spot[0] + t.wide, spot[1] + 3]);
      D.text(ctx, t.text, spot[0], spot[1], { color: col("text-faint"), size: fs });
    });
  }

  /*
   * 關係圖的游標讀值：滑鼠移過（或手指按住）時，在曲線上標出該點與數值。
   * 學生常問「那 m = 3 時 v 是多少？」——不必再去拉滑桿，指一下就讀得到。
   */
  function relationHover(cc, o, g, axis, f) {
    const cvs = cc.canvas;
    if (!cvs || !cvs.addEventListener) return;
    cc._relDraw = () => relationChart(cc, o);
    if (!cc._relHooked) {
      cc._relHooked = true;
      const at = e => { const r = cvs.getBoundingClientRect(); cc._relPx = (e.clientX - r.left) * (cc.W / (r.width || cc.W)); cc._relDraw(); };
      cvs.addEventListener("pointermove", at);
      cvs.addEventListener("pointerdown", at);
      cvs.addEventListener("pointerleave", () => { cc._relPx = null; cc._relDraw(); });
    }
    const px = cc._relPx, B = g.box;
    if (px == null || px < B.x || px > B.x + B.w) return;
    const x = axis[1] + (px - B.x) / B.w * (axis[2] - axis[1]), y = f(x);
    if (!isFinite(y)) return;
    const ctx = cc.ctx, py = g.Y(y), c = col("accent-2");
    D.line(ctx, px, B.y, px, B.y + B.h, col("text-faint"), 1, [3, 3]);
    if (py >= B.y && py <= B.y + B.h) D.disc(ctx, px, py, 4, { fill: col("m-color", c) });
    /*
     * 讀值框要放得進圖框：先試完整名稱一行；太寬就只用符號（「m = 4.05 kg → vₜ = 13.2 m/s」）；
     * 再太寬（教師版右欄、手機）就拆成兩行。
     */
    const sym = t => String(t).split(/\s+/).pop();
    const xs = (n, u) => n + " = " + fmt(x, 2) + unitText(u), ys = n => n + " = " + fmt(y, Math.abs(y) >= 100 ? 1 : 3) + unitText(o.unit);
    const fs = B.w < 360 ? 10.5 : 11.5;
    ctx.save(); ctx.font = "700 " + fs + "px sans-serif";
    const wide = t => ctx.measureText(t).width + 16;
    let lines = [xs(axis[0], axis[4]) + "　→　" + ys(o.output)];
    if (wide(lines[0]) > B.w - 8) lines = [xs(sym(axis[0]), axis[4]) + " → " + ys(sym(o.output))];
    if (wide(lines[0]) > B.w - 8) lines = [xs(sym(axis[0]), axis[4]), "→ " + ys(sym(o.output))];
    const w = Math.min(B.w - 8, Math.max.apply(null, lines.map(wide)));
    ctx.restore();
    const lh = fs + 5, bh = lines.length * lh + 7;
    const bx = Math.max(B.x + 4, Math.min(B.x + B.w - w - 4, px - w / 2)), by = B.y + 6;
    D.rect(ctx, bx, by, w, bh, { fill: col("panel-solid", "#fff"), stroke: c, width: 1, r: 5 });
    lines.forEach((t, i) => D.text(ctx, t, bx + w / 2, by + 4 + lh * (i + 1) - 4, { color: col("text"), size: fs, weight: "700", align: "center" }));
  }

  /* 取樣曲線，判斷形狀與第二個參數的作用，翻成一句中文 */
  function describeRelation(axis, other, at, otherVal, output) {
    const sample = ov => {
      const out = [];
      for (let i = 0; i <= 8; i++) {
        const x = lerp(axis[1], axis[2], i / 8);
        out.push(at(x, ov));
      }
      return out.filter(isFinite);
    };
    const ys = sample(otherVal);
    if (ys.length < 3) return "";
    const y0 = ys[0], y1 = ys[ys.length - 1];
    const range = Math.max.apply(null, ys) - Math.min.apply(null, ys);
    const scale = Math.max(1e-9, Math.max(Math.abs(y0), Math.abs(y1)));

    let shape;
    if (range / scale < 0.01) {
      shape = "「" + output + "」は「" + axis[0] + "」を変えてもほとんど変わりません。この 2 つの量には関係がありません。";
    } else {
      const rising = y1 > y0;
      // 用中點與兩端的連線比較，判斷是直線、還是往上／往下彎
      const mid = ys[Math.floor(ys.length / 2)];
      const chordMid = (y0 + y1) / 2;
      const bend = (mid - chordMid) / (range || 1);
      const curve = Math.abs(bend) < 0.06 ? "ほぼ直線"
        : bend > 0 ? (rising ? "上に凸（増え方がだんだんゆるやか）" : "上に凸（減り方がだんだん急）")
        : (rising ? "下に凸（増え方がだんだん急）" : "下に凸（減り方がだんだんゆるやか）");
      shape = "「" + axis[0] + "」を大きくすると「" + output + "」" + (rising ? "は大きくなる" : "は逆に小さくなる") +
        "。グラフの形は" + curve + "。";
    }

    // 第二個參數的作用：比較它在最小與最大時，曲線整體高度差多少
    const loS = sample(other[1]), hiS = sample(other[2]);
    let effect = "";
    if (loS.length && hiS.length) {
      const avg = arr => arr.reduce((s, v) => s + v, 0) / arr.length;
      const d = avg(hiS) - avg(loS);
      const rel = Math.abs(d) / Math.max(1e-9, Math.abs(avg(loS)));
      if (rel < 0.01) effect = "もう 1 本のスライダー「" + other[0] + "」はこの関係に影響しません。";
      else effect = "点線は「" + other[0] + "」を両端にしたときの同じ関係です。" +
        "大きくすると、曲線全体が" + (d > 0 ? "上" : "下") + "に動きます。";
    }
    return shape + effect;
  }

  /*
   * 下標：Unicode 沒有下標的 y、g、c、A、B…，所以標籤裡原本只好寫成 v_y、W_g、m_A，
   * 學生看到的就是一條底線。畫布上把底線後面那一段縮小、往下移；網頁文字換成 <sub>（subscripts）。
   */
  const SUB = /([A-Za-z\u0370-\u03ff₀-₉])_(\([^()]{1,8}\)|[A-Za-z0-9ᵢ]{1,3}|[\u03b1-\u03c9\u4e00-\u9fff])/g;
  const subParts = str => {
    const out = []; let at = 0, m; SUB.lastIndex = 0;
    while ((m = SUB.exec(str))) { out.push([str.slice(at, m.index + 1), false], [m[2].replace(/^\(|\)$/g, ""), true]); at = m.index + m[0].length; }
    if (at < str.length) out.push([str.slice(at), false]);
    return out;
  };
  function write(ctx, how, str, x, y, size, align, font) {
    str = minus(String(str));
    SUB.lastIndex = 0;
    if (str.indexOf("_") < 0 || !SUB.test(str)) { ctx[how](str, x, y); return; }
    const parts = subParts(str), f0 = ctx.font, f1 = font(+(size * 0.74).toFixed(2));
    const wide = q => { ctx.font = q[1] ? f1 : f0; const m = ctx.measureText(q[0]); return m && m.width || 0; };
    const w = parts.map(wide), all = w.reduce((a, b) => a + b, 0), al = ctx.textAlign;
    let px = x - (align === "center" ? all / 2 : align === "right" || align === "end" ? all : 0);
    ctx.textAlign = "left";
    parts.forEach((q, i) => { ctx.font = q[1] ? f1 : f0; ctx[how](q[0], px, q[1] ? y + size * 0.2 : y); px += w[i]; });
    ctx.font = f0; ctx.textAlign = al;
  }
  function subscripts(node) {
    if (!node || !document.createTreeWalker || typeof NodeFilter === "undefined") return;
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null), hits = [];
    while (w.nextNode()) { const t = w.currentNode; SUB.lastIndex = 0; if (t.data.indexOf("\\(") >= 0) continue; const m = minus(t.data); if (m !== t.data) t.data = m; if (m.indexOf("_") >= 0 && SUB.test(m)) hits.push(t); }      // 還沒排版的公式不能拆
    hits.forEach(t => {
      const f = document.createDocumentFragment();
      subParts(t.data).forEach(q => { if (q[1]) { const s = document.createElement("sub"); s.textContent = q[0]; f.appendChild(s); } else f.appendChild(document.createTextNode(q[0])); });
      t.parentNode.replaceChild(f, t);
    });
  }

  const FONT_STACK = "'Segoe UI','Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic UI','Meiryo',system-ui,sans-serif";
  /* 圖表標題常常剛好壓在桌緣上（一半木頭、一半方格紙）：底下深淺不一時，先墊一塊淡淡的底再寫 */
  function plate(ctx, str, x, y, o) {
    const map = ctx._labInkMap;
    if (map && map.cells && ctx.roundRect) {
      ctx.save();
      ctx.font = " " + o.size + "px " + FONT_STACK;
      const w = textWidth(ctx, String(str)) + 16, h = o.size + 7, x0 = x - w / 2, y0 = y - o.size - 1;
      let lo = 1, hi = 0;
      for (let i = 0; i <= 4; i++) for (let j = 0; j <= 2; j++) { const v = backdropLum(ctx, x0 + w * i / 4, y0 + h * j / 2); lo = Math.min(lo, v); hi = Math.max(hi, v); }
      if (hi - lo > 0.2) {
        const c = themeName() === "light" ? "rgba(255,255,255,0.9)" : "rgba(18,24,34,0.9)";
        ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 5); ctx.fill();
        noteFill(ctx, c, x0, y0, w, h);
      }
      ctx.restore();
    }
    D.text(ctx, str, x, y, o);
  }

  /* --------------------------- 繪圖助手 --------------------------- */
  const D = {
    // Readout cards are drawn before their labels. Measure using exactly
    // the same fallback fonts as text(), including minimum legible size.
    labelWidth(ctx, str, size, weight) {
      ctx.save();
      const zoom=(ctx._labDpr||1)/(ctx._labPx||1);
      const px=Math.max(size,MIN_TEXT,Math.min(size*1.35,10.3/zoom));
      ctx.font=(weight||(size<13?"500":""))+" "+px+"px "+FONT_STACK;
      const w=textWidth(ctx,String(str));
      ctx.restore();return w;
    },
    grid(ctx, x, y, w, h, step, color) {
      ctx.save();
      ctx.strokeStyle = ink(ctx, color || "rgba(255,255,255,0.05)", x + w / 2, y + h / 2);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = x; gx <= x + w + 0.5; gx += step) { ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); }
      for (let gy = y; gy <= y + h + 0.5; gy += step) { ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); }
      ctx.stroke(); ctx.restore();
    },
    line(ctx, x1, y1, x2, y2, color, width, dash) {
      ctx.save();
      ctx.strokeStyle = ink(ctx, color, (x1 + x2) / 2, (y1 + y2) / 2);
      ctx.lineWidth = width || 1.5;
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
    },
    arrow(ctx, x1, y1, x2, y2, o) {
      o = o || {};
      const color = ink(ctx, o.color || "#fff", (x1 + x2) / 2, (y1 + y2) / 2), w = o.width || 2, head = o.head || 9;
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const len = Math.hypot(x2 - x1, y2 - y1);
      if (len < 0.5) return;
      ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w;
      // 桿子只畫到箭頭底部，尖端才是尖的；短箭頭只剩三角形。以前桿子一路畫到尖端，
      // 幾像素長的箭頭看起來是反的：浮力像往下、重力像往上。
      const hs = Math.min(head, len * 1.6), shaft = len - hs * 0.86;
      if (shaft > 0) {
        if (o.dash) ctx.setLineDash(o.dash);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + shaft * Math.cos(ang), y1 + shaft * Math.sin(ang)); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - hs * Math.cos(ang - 0.42), y2 - hs * Math.sin(ang - 0.42));
      ctx.lineTo(x2 - hs * Math.cos(ang + 0.42), y2 - hs * Math.sin(ang + 0.42));
      ctx.closePath(); ctx.fill();
      if (o.label) { D.text(ctx, o.label, x2 + (o.lx || 6), y2 + (o.ly || -6), { color, size: o.lsize || 12 }); }
      ctx.restore();
    },
    disc(ctx, x, y, r, o) {
      o = o || {};
      ctx.save();
      if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowSize || 16; }
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
      if (o.fill) {
        const fill = ink(ctx, o.fill, x, y, "fill");
        ctx.fillStyle = fill; ctx.fill();
        // 圓內接正方形，避免把角落誤標成被覆蓋
        const s = r * 1.414;
        noteFill(ctx, fill, x - s / 2, y - s / 2, s, s);
      }
      ctx.shadowBlur = 0;
      if (o.stroke) { ctx.lineWidth = o.width || 2; ctx.strokeStyle = ink(ctx, o.stroke, x, y - r); ctx.stroke(); }
      ctx.restore();
    },
    ring(ctx, x, y, r, color, width, dash) {
      ctx.save(); ctx.strokeStyle = ink(ctx, color, x, y - r); ctx.lineWidth = width || 1.5;
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.restore();
    },
    rect(ctx, x, y, w, h, o) {
      o = o || {}; const r = o.r || 0;
      ctx.save();
      ctx.beginPath();
      if (r > 0) {
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
      } else ctx.rect(x, y, w, h);
      ctx.closePath();
      if (o.fill) {
        const fill = ink(ctx, o.fill, x + w / 2, y + h / 2, "fill");
        ctx.fillStyle = fill; ctx.fill();
        noteFill(ctx, fill, x, y, w, h);
      }
      if (o.stroke) { ctx.lineWidth = o.width || 1.5; ctx.strokeStyle = ink(ctx, o.stroke, x + w / 2, y); ctx.stroke(); }
      ctx.restore();
    },
    text(ctx, str, x, y, o) {
      o = o || {};
      const size = o.size || 13;
      ctx.save();
      // 取字身中段當取樣點，比基線更貼近文字實際覆蓋的位置。
      const font = q => (o.weight || (size<13?"500":"")) + " " + q + "px " + FONT_STACK;
      ctx.font = font(size);
      ctx.textAlign = o.align || "left";
      ctx.textBaseline = o.baseline || "alphabetic";
      const p = placeLabel(ctx, String(str), x, y, size, o.align, o.baseline, o.maxWidth);
      if (p.grow !== 1) ctx.font = font(+(size * p.grow).toFixed(2));
      const paint = ink(ctx, o.color || "#e6edf3", x + p.x, y + p.y - size * 0.32, "text", p.lum);
      /*
       * 字的外圈描一層淡淡的底色（地圖標註的做法）：深色字描淺邊、淺色字描深邊。平坦的背景上看不出來，
       * 但標籤壓在木塊、磁鐵、電阻這些有花紋的器材上時，字的邊緣就不會糊進去。
       * 寫在小框裡的字本來就有底色，不必描。
       */
      ctx._labExact = true;           // 大小在這裡就決定好了：描邊和字、主字和下標要一樣大，不讓 keepLegible 只放大其中一個
      if (!p.pill && o.halo !== false && ctx.strokeText) {
        const c = parseColor(paint);
        if (c && c[3] > 0.45) {
          const bg = p.lum == null ? backdropLum(ctx, x, y - size * 0.32) : p.lum;
          ctx.strokeStyle = luminance(c) > bg ? "rgba(8,12,18,0.46)" : "rgba(255,255,255,0.7)";
          ctx.lineWidth = Math.max(1.7, size * p.grow * 0.19); ctx.lineJoin = "round";
          write(ctx, "strokeText", str, x + p.x, y + p.y, size * p.grow, o.align, font);
        }
      }
      ctx.fillStyle = paint;
      write(ctx, "fillText", str, x + p.x, y + p.y, size * p.grow, o.align, font);
      ctx._labExact = false;
      ctx.restore();
    },
    /*
     * 螺旋彈簧。舊版是三角波鋸齒，看起來像折線圖不像彈簧；
     * 改成真的繞線：簧絲沿軸正弦纏繞，分背面／正面兩層上色做出前後深度，
     * 正面再疊一道左上光源的高光，兩端留直的簧圈頭。
     * 色階全部從主題解析後的墨色推出，深淺主題都成立。
     */
    spring(ctx, x1, y1, x2, y2, coils, w, color) {
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
      if (!isFinite(len) || len < 0.001) return;
      const ux = dx / len, uy = dy / len, px = -uy, py = ux;
      const R = Math.abs(w || 8);
      const turns = Math.max(2, coils || 10);
      const pad = 0.10;                       // 兩端直簧頭佔整段的比例
      const wire = Math.max(1.6, Math.min(5, R * 0.34));
      const midX = (x1 + x2) / 2, midY = (y1 + y2) / 2;
      const base = parseColor(ink(ctx, color || "#9aa8b8", midX, midY)) || [154, 168, 184];
      const dark = base.map((c, i) => i < 3 ? Math.round(c * 0.52) : c);
      const lite = base.map((c, i) => i < 3 ? Math.round(c + (255 - c) * 0.62) : c);
      const shadowC = "rgba(" + (themeName() === "light" ? "40,58,92" : "0,0,0") + ",0.20)";

      // 一個採樣步長取 0.4 rad，一整圈約 16 點，接縫看不出來
      const step = 0.4, total = turns * TAU;
      const pt = phi => {
        const f = pad + (1 - 2 * pad) * (phi / total);
        const s = R * Math.sin(phi);
        return [x1 + dx * f + px * s, y1 + dy * f + py * s, Math.cos(phi)];
      };
      // runs：把連續同層的取樣段包成一條 path。front=true 畫正面。
      const runs = front => {
        const paths = [];
        let cur = null;
        for (let phi = 0; phi <= total + 1e-9; phi += step) {
          const p = pt(Math.min(phi, total));
          const isFront = p[2] >= 0;
          if (isFront === front) {
            if (!cur) cur = [p]; else cur.push(p);
          } else {
            if (cur && cur.length > 1) paths.push(cur);
            cur = null;
          }
        }
        if (cur && cur.length > 1) paths.push(cur);
        return paths;
      };
      const strokeRuns = (paths, style, width, ox, oy) => {
        ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
        for (const run of paths) {
          ctx.beginPath();
          ctx.moveTo(run[0][0] + ox, run[0][1] + oy);
          for (let i = 1; i < run.length; i++) ctx.lineTo(run[i][0] + ox, run[i][1] + oy);
          ctx.stroke();
        }
      };
      ctx.save();
      const back = runs(false), front = runs(true);
      // 落在背景上的整體投影，先畫才會被彈簧本體蓋住
      ctx.save(); ctx.globalAlpha = 1; ctx.translate(2.5, 3.5);
      strokeRuns(back, shadowC, wire * 0.9, 0, 0);
      strokeRuns(front, shadowC, wire * 0.9, 0, 0);
      ctx.restore();
      // 直簧頭（兩端接點前的直線段）
      const p0 = pt(0), p1 = pt(total);
      ctx.strokeStyle = rgba(base, base[3]); ctx.lineWidth = wire; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(p0[0], p0[1]); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(x2, y2); ctx.stroke();
      // 背面（暗）→ 正面（本色）→ 正面高光（往左上偏一點）
      strokeRuns(back, rgba(dark, 0.9), wire * 0.92, 0, 0);
      strokeRuns(front, rgba(base, base[3]), wire * 1.02, 0, 0);
      strokeRuns(front, rgba(lite, 0.85), Math.max(1, wire * 0.30), -wire * 0.18, -wire * 0.22);
      ctx.restore();
    },
    // 陰影漸層、儀器格線與內框，讓所有模擬共享實驗台的質感。
    bg(cv) {
      const ctx = cv.ctx, W = cv.W, H = cv.H;
      const top = col("sim-bg-1", "#0a0f16"), bottom = col("sim-bg-2", "#0c1219");
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, top);
      g.addColorStop(1, bottom);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // 每一影格由這裡重設亮度網格：底色是什麼，白色系顏色就會據此決定要不要翻墨。
      resetInkMap(ctx, W, H, luminance(parseColor(bottom) || [10, 15, 22, 1]));
      const light = themeName() === "light";
      const rg = ctx.createRadialGradient(W / 2, H * 0.42, Math.min(W, H) * 0.15, W / 2, H * 0.5, Math.max(W, H) * 0.72);
      rg.addColorStop(0, "rgba(0,0,0,0)");
      rg.addColorStop(1, light ? "rgba(30,50,90,0.05)" : "rgba(0,0,0,0.30)");
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      const step = Math.max(24, Math.round(Math.min(W, H) / 11));
      ctx.save();
      ctx.strokeStyle = light ? "rgba(30,50,90,0.055)" : "rgba(255,255,255,0.035)";
      ctx.lineWidth = 1; ctx.beginPath();
      for (let x = step; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      for (let y = step; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke();
      ctx.strokeStyle = light ? "rgba(30,50,90,0.14)" : "rgba(255,255,255,0.075)";
      ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
      ctx.strokeStyle = col("m-color", col("accent")); ctx.globalAlpha = 0.55; ctx.lineWidth = 1.4;
      const mark = 10;
      [[8, 8, 1, 1], [W - 8, 8, -1, 1], [8, H - 8, 1, -1], [W - 8, H - 8, -1, -1]].forEach(p => {
        ctx.beginPath(); ctx.moveTo(p[0], p[1] + p[3] * mark); ctx.lineTo(p[0], p[1]); ctx.lineTo(p[0] + p[2] * mark, p[1]); ctx.stroke();
      });
      ctx.restore();
    }
  };
  /* 探測規律時畫布是靜音的（sim-insight 的 muteCanvases），只要讀數：排標籤、算對比、畫彈簧都跳過。開一個實驗約省一半時間 */
  Object.keys(D).forEach(k => {
    if (k === "labelWidth") return;
    const draw = D[k];
    D[k] = function (at) {
      if (at && (at._muted === true || at._hidden === true || (at.ctx && (at.ctx._muted === true || at.ctx._hidden === true)))) return;
      return draw.apply(D, arguments);
    };
  });

  /* ---------------------- 可重複使用的 Graph 座標系 ---------------------- */
  // 整齊刻度：步距 1、2、2.5、5 × 10ⁿ；pad 時範圍向外擴到刻度上。回傳陣列附 digits（標示用小數位）
  function niceTicks(lo, hi, count, pad) {
    const raw = Math.max(1e-12, (hi - lo) / count), e = Math.floor(Math.log10(raw)), m = raw / Math.pow(10, e);
    const k = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10, step = k * Math.pow(10, e);
    const a = Math[pad ? "floor" : "ceil"](lo / step - (pad ? -1e-9 : 1e-9)), b = Math[pad ? "ceil" : "floor"](hi / step + (pad ? -1e-9 : 1e-9));
    const out = [];
    for (let i = a; i <= Math.max(b, a + (pad ? 1 : 0)) && out.length < 40; i++) out.push(+(i * step).toPrecision(12));
    out.digits = Math.max(0, (k === 2.5 ? 1 : 0) - (k === 10 ? e + 1 : e));
    return out;
  }

  /*
   * 座標軸的刻度：整齊的數字，最多 most 個，而且數字排得下（橫軸看字有多長）。
   * 以前把範圍切成四等分，而範圍通常是「最大值再多一點」，於是印成 0、5.3、10.6、15.9、21.2，沒辦法從圖上讀數；
   * 1/f 那種很小的量還會印成五個 0。角度用 15、30、45 這種步距。
   */
  function axisTicks(lo, hi, px, most, across, deg) {
    const span = hi - lo, e0 = Math.floor(Math.log10(span > 0 ? span : 1)) - 2; let out = [lo, hi]; out.digits = 1;
    const list = deg && span > 20 ? [[5, 0], [10, 0], [15, 0], [30, 0], [45, 0], [90, 0], [180, 0]]
      : [0, 1, 2, 3].flatMap(i => [1, 2, 2.5, 5].map(k => [k * Math.pow(10, e0 + i), Math.max(0, (k === 2.5 ? 1 : 0) - e0 - i)]));
    list.some(([step, digits]) => {
      const a = Math.ceil(lo / step - 1e-9), b = Math.floor(hi / step + 1e-9);
      if (b - a + 1 > most) return false;
      const t = Array.from({ length: b - a + 1 }, (_, i) => +((a + i) * step).toPrecision(12)), each = across ? 9 + 5.6 * Math.max(...t.map(v => fmt(v, digits).length)) : 22;
      if (t.length > 2 && each * (t.length - 1) > px) return false;
      out = t; out.digits = digits; return true;
    });
    return out;
  }

  function graph(cv, box, dom) {
    const ctx = cv.ctx;
    let marks = null;                                                 // frame() 標了哪些刻度，格線就畫在哪裡
    const X = dx => box.x + (dx - dom.x0) / (dom.x1 - dom.x0) * box.w;
    const Y = dy => box.y + box.h - (dy - dom.y0) / (dom.y1 - dom.y0) * box.h;
    const g = {
      X, Y, box, dom,
      frame(o) {
        o = o || {};
        const light = themeName() === "light";
        D.rect(ctx, box.x, box.y, box.w, box.h, { fill: col("sim-bg-1", "#101b2a"), stroke: light?"#9cafbf":"#50647a",width:1,r:6 });
        // 零軸
        if (dom.y0 < 0 && dom.y1 > 0) D.line(ctx, box.x, Y(0), box.x + box.w, Y(0), col("text-faint", "#62707f"), 1);
        if (dom.x0 < 0 && dom.x1 > 0) D.line(ctx, X(0), box.y, X(0), box.y + box.h, col("text-faint", "#62707f"), 1);
        if (o.ticks !== false) {
          const c = col("text-dim"), most = o.tickCount ? o.tickCount + 2 : 7, angle = /[(（]°[)）]/;
          const ux = o.xunit || 1;                                    // 橫軸寫成「×10⁶」時，刻度印除過的數字
          const xs = o.xticks || axisTicks(dom.x0 / ux, dom.x1 / ux, box.w, most, true, angle.test(o.xlabel)), ys = o.yticks || axisTicks(dom.y0, dom.y1, box.h, most, false, angle.test(o.ylabel));
          marks = { x: xs.map(v => v * ux), y: ys };
          xs.forEach(v => D.text(ctx, fmt(v, xs.digits), X(v * ux), box.y + box.h + 13, { color:c,size:10.5,axisTick:true,align:"center" }));
          ys.forEach(v => D.text(ctx, fmt(v, ys.digits), box.x - 5, Y(v) + 3, { color:c,size:10.5,axisTick:true,align:"right" }));
        }
        if (o.xlabel) D.text(ctx, o.xlabel, box.x + box.w - 4, box.y + box.h - 6, { color: col("text-faint"), size: 11, align: "right" });
        if (o.ylabel) D.text(ctx, o.ylabel, box.x + 6, box.y + 12, { color: col("text-faint"), size: 11 });
        if (o.title) plate(ctx, o.title, box.x + box.w / 2, box.y - 6, { color: col("text"), size:12,weight:"650",align:"center" });
      },
      grid(nx, ny) {
        if (ctx._hidden === true) return;
        const light = themeName() === "light";
        // 格線對齊刻度（框線上的略過）；沒有標刻度的圖才照 nx／ny 等分
        if (marks) { nx = Array.isArray(nx) ? nx : marks.x; ny = Array.isArray(ny) ? ny : marks.y; }
        const at = (v, a, b) => Array.isArray(v) ? v.map(t => (t - a) / (b - a)).filter(f => f > 1e-6 && f < 1 - 1e-6)
          : Array.from({ length: Math.max(0, v - 1) }, (_, i) => (i + 1) / v);
        ctx.save();ctx.strokeStyle=light?"rgba(48,90,132,0.135)":"rgba(172,210,242,0.14)";ctx.lineWidth=1;ctx.beginPath();
        at(nx, dom.x0, dom.x1).forEach(f => { const gx = box.x + box.w * f; ctx.moveTo(gx, box.y); ctx.lineTo(gx, box.y + box.h); });
        at(ny, dom.y0, dom.y1).forEach(f => { const gy = box.y + box.h * (1 - f); ctx.moveTo(box.x, gy); ctx.lineTo(box.x + box.w, gy); });
        ctx.stroke(); ctx.restore();
      },
      /*
       * 曲線與面積是圖表裡唯二自己設定 strokeStyle／fillStyle 的地方，
       * 其餘（dot、vline、hline、label）都轉呼叫 D.* 而享有墨色調整。
       *
       * 這個漏洞的代價：等加速度運動的 x–t 參考曲線寫死成 rgba(255,255,255,0.18)，
       * 在淺色主題下白線畫在近白的圖表底板上，整張 x–t 圖看起來完全是空的——
       * 學生會以為位置沒有變化，而這正是這個實驗要教的東西。
       *
       * 取樣點用圖框中心：frame() 已經用 sim-bg-1 把整塊底板填滿並登記進墨色圖，
       * 所以框內任一點的背景亮度都一樣，中心是有代表性的。
       */
      curve(pts, o) {
        o = o || {}; if (pts.length < 2 || ctx._hidden === true) return;
        ctx.save(); ctx.beginPath();
        ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
        ctx.strokeStyle = ink(ctx, o.color || col("accent"), box.x + box.w / 2, box.y + box.h / 2);
        ctx.lineWidth = o.width || 2;
        ctx.lineJoin="round";ctx.lineCap="round";
        if (o.dash) ctx.setLineDash(o.dash);
        ctx.beginPath();
        pts.forEach((p, i) => { const px = X(p[0]), py = Y(p[1]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
        ctx.stroke(); ctx.restore();
      },
      fn(f, o) {
        if (ctx._hidden === true) return;
        o = o || {}; const n = o.samples || 160, pts = [];
        for (let i = 0; i <= n; i++) { const x = lerp(dom.x0, dom.x1, i / n); pts.push([x, f(x)]); }
        g.curve(pts, o);
      },
      area(pts, o) {
        o = o || {}; if (pts.length < 2 || ctx._hidden === true) return;
        ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
        ctx.beginPath();
        ctx.moveTo(X(pts[0][0]), Y(0));
        pts.forEach(p => ctx.lineTo(X(p[0]), Y(p[1])));
        ctx.lineTo(X(pts[pts.length - 1][0]), Y(0));
        ctx.closePath();
        ctx.fillStyle = ink(ctx, o.fill || "rgba(52,211,196,0.15)", box.x + box.w / 2, box.y + box.h / 2, "fill");
        ctx.fill(); ctx.restore();
      },
      dot(x, y, o) { o = o || {}; D.disc(ctx, X(x), Y(y), o.r || 4, { fill: o.color || col("accent-2"), glow: o.glow }); },
      vline(x, o) { o = o || {}; D.line(ctx, X(x), box.y, X(x), box.y + box.h, o.color || col("accent-2"), o.width || 1.5, o.dash); },
      hline(y, o) { o = o || {}; D.line(ctx, box.x, Y(y), box.x + box.w, Y(y), o.color || col("accent-2"), o.width || 1.5, o.dash); },
      label(x, y, str, o) { o = o || {}; D.text(ctx, str, X(x) + (o.dx || 0), Y(y) + (o.dy || 0), o); },
      /* 還沒有資料：說一聲在等什麼，不要留一張空白的圖 */
      wait(str) { D.text(ctx, str || "再生すると、ここに曲線が描かれる", box.x + box.w / 2, box.y + box.h * 0.46, { color: col("text-dim"), size: 11.5, align: "center" }); }
    };
    return g;
  }

  /* -------------------------------------------------------------------------
     建置收尾：把時間控制列、一鍵歸零與量測工具接到這一次建置的產物上。
     ------------------------------------------------------------------------- */
  function finishBuild(context, api) {
    const root = context.root;
    const ui = root._labTransport;
    if (!ui) return;

    const loops = context.loops;
    // 沒有動畫迴圈的實驗（純靜態圖解）不需要播放控制，只留重設。
    const animated = loops.length > 0;
    /*
     * 哪些傳輸列控制項要出現
     *   · 播放／暫停：只有「連續動畫、且沒有自己的觸發鈕」才需要。
     *     自帶發射／釋放的實驗，開始鍵在參數區；再放一顆播放是重複開關。
     *     純靜態實驗調整滑桿就會重畫，也沒有播放可言。
     *   · 單步／速度／時間：有動畫迴圈才需要。
     *   · 全部重設：幾乎永遠有用，保留。
     *   · 沒有播放鍵時，播放鍵的位置改成一句「怎麼開始」的提示。
     */
    const selfTriggered = !!(animated && context.hasTrigger);
    const showPlay = animated && !selfTriggered;
    ui.transport.hidden = false;
    ui.playBtn.hidden = !showPlay;
    ui.stepBtnT.hidden = !animated;
    ui.timeLabel.hidden = !animated;
    Array.from(ui.transport.querySelectorAll(".sim-speed")).forEach(node => { node.hidden = !animated; });

    /* 沒有播放鍵 → 在同一個位置告訴學生怎麼開始 */
    if (ui.playHint) {
      if (showPlay) {
        ui.playHint.hidden = true;
        ui.playHint.textContent = "";
      } else {
        const trigger = context.triggerLabel || "スタート";
        let text;
        if (selfTriggered) {
          text = "ここから始めます：パラメータの欄の「" + trigger + "」";
          if (animated) text += " · 「コマ送り」で 1 コマずつ見られます";
        } else if (!animated) {
          // 靜態但有主操作鈕（量測一點／記錄一筆…）時，提示不能只寫「調滑桿」
          const primaryBtn = Array.from(root.querySelectorAll(".sim-controls .btn-primary, .sim-controls .btn"))
            .map(b => (b.textContent || "").trim())
            .find(t => t && t !== "リセット" && t !== "データを消す" && t !== "記録を消す" && t.length <= 12);
          if (primaryBtn) {
            text = "ここから始めます：パラメータの欄の「" + primaryBtn + "」";
          } else {
            text = "パラメータを変えると、画面と測定値がすぐ更新されます";
          }
          const hasReset = !!ui.resetBtn && !ui.resetBtn.hidden;
          if (hasReset) text += " · わからなくなったら「すべてリセット」";
        } else {
          text = "パラメータの欄のボタンを押して、この実験を始めます";
        }
        ui.playHint.textContent = text;
        ui.playHint.hidden = false;
      }
    }

    /* -----------------------------------------------------------------
       建置後清掉這次實驗用不到的區塊
       layout() 已可依 opts 不建立面板；這裡再掃一次實際產物，
       把「有容器但內容為空」的殘影收掉，避免空白面板佔位。
       ----------------------------------------------------------------- */
    const stage = root.querySelector(".sim-stage");
    const controlDeck = root.querySelector(".sim-control-deck");
    const readoutPanel = root.querySelector(".sim-readout-panel");
    const controlsEl = root.querySelector(".sim-controls");
    if (controlsEl && controlDeck && !controlsEl.children.length) {
      controlDeck.hidden = true;
      if (stage) stage.classList.add("is-solo");
    }
    if (readoutPanel) {
      const readoutGrid = readoutPanel.querySelector(".sim-readouts");
      if (!readoutGrid || !readoutGrid.children.length) readoutPanel.hidden = true;
    }
    // 命令列：這支實驗用不到的指令直接不顯示
    const commandButtons = Array.from(root.querySelectorAll(".sim-command-tools .sim-command"));
    const hideCommand = (text) => {
      const node = commandButtons.find(b => b.textContent === text);
      if (node) node.hidden = true;
    };
    if (!root._labReadouts || !root._labReadouts.length) hideCommand("測定値を書き出す");
    // 沒有畫布（理論上不該發生）就不要提供截圖
    if (!root.querySelector(".sim-visual-panel canvas")) hideCommand("画面を保存");

    const primary = loops[0] || null;
    const anyRunning = () => loops.some(l => l.running);

    // wiggle-me 只要使用者開始操作就收起來（PhET：引起注意，但不要一直干擾）
    function stopWiggle() {
      ui.playBtn.classList.remove("wiggle");
      root.classList.remove("show-wiggle");
    }

    function paint() {
      const running = anyRunning();
      ui.playBtn.textContent = running ? "一時停止" : "再生";
      ui.playBtn.classList.toggle("is-playing", running);
      ui.playBtn.setAttribute("aria-pressed", String(running));
      ui.stepBtnT.disabled = running;
      if (primary) ui.timeLabel.textContent = "t = " + primary.t.toFixed(2) + " s";
      const speed = primary ? primary.speed : 1;
      ui.speedBtns.forEach(b => b.classList.toggle("active", Number(b.dataset.speed) === speed));
    }

    /*
     * 實驗自己停下來（落地、跑到終點）或被觸發鈕啟動時，傳輸列也要立刻跟著變。
     * 以前只靠播放中每 0.25 s 的 onTick 更新——迴圈一停就沒有下一次，
     * 播放鍵會一直顯示「暫停」，按下去反而什麼事都沒發生。
     */
    loops.forEach(l => {
      const stop0 = l.stop, start0 = l.start;
      l.stop = function () { const r = stop0.apply(this, arguments); paint(); return r; };
      l.start = function () { const r = start0.apply(this, arguments); paint(); return r; };
    });

    ui.playBtn.addEventListener("click", () => {
      if (anyRunning()) loops.forEach(l => l.stop());
      else loops.forEach(l => l.start());
      paint();
      stopWiggle();
    });
    ui.stepBtnT.addEventListener("click", () => {
      loops.forEach(l => l.stepOnce());
      paint();
      stopWiggle();
    });
    ui.speedBtns.forEach(b => b.addEventListener("click", () => {
      loops.forEach(l => l.setSpeed(Number(b.dataset.speed)));
      paint();
    }));
    const mergedResets = (context.resetButtons || []).filter(b => !ui.resetBtn.hidden);
    mergedResets.forEach(b => {
      b.hidden = true;
      // 整列只剩這顆時，連同空的按鈕列一起收起來
      const row = b.parentElement;
      if (row && row.classList.contains("btn-row") && !Array.from(row.children).some(c => !c.hidden)) row.hidden = true;
    });
    ui.resetBtn.addEventListener("click", () => {
      mergedResets.forEach(b => { try { b.click(); } catch (e) {} });
      loops.forEach(l => { l.stop(); l.reset(); });
      // 逐一還原控制項；它們各自的 onInput 多半也會清掉實驗內部的歷史資料。
      context.controls.forEach(reset => { try { reset(); } catch (e) { console.warn("操作のリセットに失敗", e); } });
      if (context.tools && context.tools.reset) context.tools.reset();
      if (api && typeof api.rerender === "function") { try { api.rerender(); } catch (e) {} }
      loops.forEach(l => l.render());
      paint();
    });

    // 模擬時間每半秒更新一次即可，不必每個影格都改 DOM。
    context.onTick = (function () {
      let acc = 0;
      return dt => {
        acc += dt;
        if (acc >= 0.25) { acc = 0; paint(); }
        if (context.tools && context.tools.tick) context.tools.tick(dt);
      };
    })();

    /*
     * 進場不自動播放（依 PhET 訪談結論）。
     * 只有「真的顯示播放鍵」的實驗才 wiggle；自帶觸發鈕或靜態實驗
     * 已經在旁邊寫了怎麼開始，不需要抖一顆看不見的按鈕。
     */
    /*
     * 穩態動畫進場就播放（2026-10）：光在走、電流在流這類畫面沒有可被破梗的結局，
     * 停在第一格反而像靜態圖。拋射、碰撞、釋放等一次性事件仍等學生開始（PhET 的先預測再觀察）。
     * 系統設定「減少動態」時不自動播放。
     */
    const ambient = showPlay && loops.length && !noAutoplay() &&
      (AMBIENT_IDS.has(context.id) || loops.some(l => l.ambient));
    if (ambient) {
      loops.forEach(l => l.start());
      root.classList.add("is-ambient");
      paint();
    } else if (showPlay && loops.some(l => l.armed)) {
      root.classList.add("show-wiggle");
      ui.playBtn.classList.add("wiggle");
      setTimeout(stopWiggle, 6000);
      root.addEventListener("pointerdown", stopWiggle, context.signal ? { once: true, signal: context.signal } : { once: true });
    }

    /*
     * 暫停時拉滑桿也要重畫。
     *
     * 這個洞是這樣開的：許多實驗把重繪整個放在動畫迴圈裡，滑桿因此不必接
     * onInput——反正每個影格都會重畫。但迴圈停下來的時候 step() 一次都不會被呼叫，
     * 於是暫停狀態下拉滑桿，只有滑桿旁邊那個數字會變，畫面與讀數全部不動。
     *
     * 而實驗進場預設就是暫停的（不自動播放）。也就是說學生打開槓桿，
     * 把四個滑桿從頭拉到尾，什麼事都不會發生——看起來就是壞掉的。
     * 盤點下來有 41 個實驗踩到這件事。
     *
     * 修在引擎層而不是逐檔補 onInput：一來 41 個檔案容易漏，
     * 二來以後新增的實驗會自動享有這個保證，不必記得這條規則。
     *
     * loop.render() 是「時間不前進、只重畫一格」，所以拉滑桿不會偷偷推進模擬時間。
     */
    let repaintPending = false;
    function repaintIfPaused() {
      if (anyRunning() || repaintPending) return;
      repaintPending = true;
      // 拖曳滑桿會連續觸發 input，用一個影格把它們併成一次重畫。
      requestAnimationFrame(() => {
        repaintPending = false;
        if (anyRunning()) return;
        // 有迴圈就讓迴圈自己重畫（step(0) 走的是實驗真正的繪圖路徑）；
        // 沒有迴圈的靜態實驗才退回 api.rerender，避免同一格畫兩次。
        if (loops.length) loops.forEach(l => { try { l.render(); } catch (e) {} });
        else if (api && typeof api.rerender === "function") { try { api.rerender(); } catch (e) {} }
        paint();
      });
    }
    // 掛在這次建置的 signal 上：下次在同一個 root 重建，或離開實驗時，監聽器就一併卸掉
    const lopt = context.signal ? { signal: context.signal } : false;
    root.addEventListener("input", repaintIfPaused, lopt);
    root.addEventListener("change", repaintIfPaused, lopt);

    paint();
    context.api = api;
    builtHooks.forEach(fn => { try { fn(context, api); } catch (e) { console.warn("ビルド時のフック処理に失敗", e); } });
    // 掛鉤（因果面板、衍生量）都插好之後再排版
    try { arrangeStage(context); } catch (e) { console.warn("レイアウトの調整に失敗", e); }
  }

  /* --------------------------- 版面平衡 ---------------------------
   * 寬版實驗台是左畫布、右檢視欄。兩件事讓它常常不好看：
   *
   *  1. 因果面板（「誰決定落體的快慢」）是好幾段說明文字，被塞進右欄的讀數卡裡，
   *     沒有內距、貼著卡片邊緣，又把右欄拉得比畫布長一大截，左邊空出一塊。
   *     → 一律移到實驗台正下方，整列橫排成幾張卡。
   *
   *  2. 右欄還是比畫布長一大截時，把「量測讀數」搬到畫布正下方（橫排成一列），
   *     兩欄的高度差變小就留著，沒有變好就搬回去。
   *
   * 試過讓畫布往下長高去填空白：實驗的繪圖多半把場景錨在底部，長高只是在上面多出
   * 一片空天空、空牆面，整個畫面重心跑掉。所以畫布永遠維持原比例，只搬面板。
   * ---------------------------------------------------------------- */
  function arrangeStage(context) {
    const root = context.root;
    if (!root || !root.classList || !root.classList.contains("lab-sim") || typeof document === "undefined") return;
    const moveNotes = () => {
      // 因果面板：不論插在哪一欄都搬；標準流程卡：只搬右欄的（它在右欄會把參數擠成一長條）
      const blocks = Array.from(root.querySelectorAll(".sim-causality")).filter(n =>
        !n.closest(".sim-insight-block") && !n.closest(".sim-notes") && n.closest(".lab-sim") === root)
        .concat(Array.from(root.querySelectorAll(".sim-control-deck .sim-procedure-card, :scope > .sim-readout-panel .sim-procedure-card")));
      if (!blocks.length) return;
      let notes = root.querySelector(":scope > .sim-notes");
      if (!notes) {
        notes = el("section", "sim-notes");
        notes.setAttribute("aria-label", "原因と結果の説明");
        const after = root.querySelector(":scope > .sim-readout-panel") || root.querySelector(":scope > .sim-stage");
        if (after && after.parentNode === root) root.insertBefore(notes, after.nextSibling);
        else root.appendChild(notes);
      }
      blocks.forEach(b => notes.appendChild(b));
    };
    const safe = fn => () => { try { fn(); } catch (e) { /* 測試替身沒有完整的版面 API */ } };
    safe(moveNotes)();
    // 沒掛在頁面上（測試替身、離線建置）就沒有版面可以量，也不要留計時器抓著整個實驗
    if (!root.isConnected) return;
    // 部分掛鉤晚一拍才插入
    const expired = () => !root.isConnected || !!(context.signal && context.signal.aborted);
    setTimeout(safe(() => { if (!expired()) { moveNotes(); lastW = 0; balance(); } }), 0);

    let pending = 0, lastW = 0;
    const gapNow = () => {
      const visual = root.querySelector(".sim-visual-panel");
      if (!visual) return null;
      const cols = Array.from(root.children).filter(n => n.offsetParent !== null && !n.classList.contains("sim-stage"))
        .concat(Array.from(root.querySelectorAll(":scope > .sim-stage > *")).filter(n => n.offsetParent !== null));
      let right = 0;
      cols.forEach(n => { if (getComputedStyle(n).gridColumnStart === "2") right = Math.max(right, n.getBoundingClientRect().bottom); });
      return right ? right - visual.getBoundingClientRect().bottom : null;
    };
    /*
     * 可以搬進左欄（畫布卡底部）的區塊：量測讀數、因果說明列、動手前先預測、任務導讀。
     * 搬家是真的移動 DOM（放進 .sim-visual-panel 裡），而不是調 grid 的列位置——
     * 左欄只有畫布卡一個格子，放到下一列會落在右欄最底下，反而在畫布下面留一個洞。
     * 每次寬度改變都先全部歸位、再重新決定，窄版（單欄）一律維持原位。
     */
    const KEYS = { readouts: ".sim-readout-panel", notes: ".sim-notes", predict: ".sim-predict", brief: ".sim-learning-brief" };
    const ORDER = ["readouts", "brief", "predict", "notes"];
    const movable = () => {
      const m = {};
      ORDER.forEach(k => {
        const n = root.querySelector(":scope > " + KEYS[k]) || root.querySelector(".sim-visual-panel > " + KEYS[k]);
        if (n && (n.parentNode !== root || getComputedStyle(n).display !== "none")) m[k] = n;
      });
      return m;
    };
    const homeAll = m => ORDER.slice().reverse().forEach(k => home(m[k]));
    const putLeft = (m, plan) => ORDER.forEach(k => { if (plan.indexOf(k) >= 0) toLeft(m[k]); });   // 依固定順序排進畫布卡
    function toLeft(node) {
      const visual = root.querySelector(".sim-visual-panel");
      if (!node || !visual || node.parentNode === visual) return;
      node._labHome = { parent: node.parentNode, next: node.nextSibling };
      visual.appendChild(node);
    }
    function home(node) {
      const h = node && node._labHome;
      if (!h) return;
      if (h.next && h.next.parentNode === h.parent) h.parent.insertBefore(node, h.next);
      else h.parent.appendChild(node);
      node._labHome = null;
    }
    function balance() {
      if (expired()) return;
      const body = document.body;
      const off = body && body.classList && (body.classList.contains("stage-only") || body.classList.contains("demo-mode"));
      const w = Math.round(root.getBoundingClientRect().width);
      if (w === lastW) return;            // 只在寬度改變時重新決定，避免搬來搬去
      lastW = w;
      const m = movable();
      homeAll(m);
      if (off || getComputedStyle(root).display !== "grid") return;
      const g0 = gapNow();
      if (g0 == null || g0 < 80) return;
      // 所有組合都試一次（最多 15 種），留下兩欄高度差最小的那一種；同分時搬得少的優先
      const keys = ORDER.filter(k => m[k]);
      let best = { plan: [], gap: g0 };
      for (let mask = 1; mask < (1 << keys.length); mask++) {
        const plan = keys.filter((k, i) => mask & (1 << i));
        putLeft(m, plan);
        const g = gapNow();
        if (g != null && (Math.abs(g) < Math.abs(best.gap) - 8 || (Math.abs(g) <= Math.abs(best.gap) + 8 && plan.length < best.plan.length && best.plan.length))) best = { plan, gap: g };
        homeAll(m);
      }
      if (window.PhysicsLabDebugBalance) console.log("balance", context.id, w, Math.round(g0), best.plan.join("+"), Math.round(best.gap));
      // 至少要改善 40px 才值得動
      if (!best.plan.length || Math.abs(g0) - Math.abs(best.gap) < 40) return;
      putLeft(m, best.plan);
    }
    if (typeof window.getComputedStyle !== "function" || typeof requestAnimationFrame !== "function") return;
    const schedule = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(safe(balance)); };
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(schedule);
      ro.observe(root);
      if (context.dispose) context.dispose(() => { try { ro.disconnect(); } catch (e) {} cancelAnimationFrame(pending); });
    }
    // 第一次排版由上面的 setTimeout 負責（它會先搬因果面板再平衡）
  }

  /* --------------------------- 註冊表 --------------------------- */
  const registry = {};
  const PhysicsLab = {
    _registry: registry,
    register(id, def) {
      registry[id] = Object.assign({}, def, {
        build(root) {
          const profile = profileFor(id);
          root._labProfile = profile;
          if (root.dataset) root.dataset.simId = id;
          const previous = buildContext;
          /*
           * 每次建置一個 AbortController，掛在 root 上。
           * 掛在 root 上的監聽器、ResizeObserver、輪詢計時器以前都假設「root 被丟掉就自然消失」，
           * 但同一個 root 可能被重建（載入失敗後重試、嵌入頁），也可能整棵還被計時器的閉包抓著放不掉：
           * 實測連開 30 個實驗，每一輪多留 8,800 個節點與 1,900 個監聽器，舊實驗的輪詢也還在跑。
           * 現在重建時先 abort 上一次的，離開實驗（api.stop）時也 abort。
           * 所有跟著實驗生命週期的登記都走 context.signal（監聽器）或 context.dispose（其他）。
           */
          if (root._plAbort) { try { root._plAbort.abort(); } catch (e) {} }
          const ac = typeof AbortController === "function" ? new AbortController() : null;
          root._plAbort = ac;
          const context = { root, id, profile, loops: [], controls: [], canvases: [], sliders: [], states: [], readouts: [], resetButtons: [], tools: null, onTick: null,
            signal: ac ? ac.signal : undefined,
            dispose(fn) { if (ac) ac.signal.addEventListener("abort", () => { try { fn(); } catch (e) {} }, { once: true }); } };
          // 畫布各自有一個看容器寬度的 ResizeObserver，以前沒有人呼叫 destroy()；迴圈也在這裡補停一次
          context.dispose(() => {
            context.loops.forEach(l => { try { l.stop(); } catch (e) {} });
            context.canvases.forEach(cv => { try { if (cv && cv.destroy) cv.destroy(); } catch (e) {} });
          });
          buildContext = context;
          let api;
          try {
            api = def.build(root);
          } finally {
            buildContext = previous;
          }
          try { finishBuild(context, api); } catch (e) { console.warn("ビルドの仕上げに失敗：" + id, e); }
          try { subscripts(root); } catch (e) {}
          // 把停止流程接上，離開實驗時一併清掉工具層與計時器。
          if (api && typeof api.stop === "function") {
            const originalStop = api.stop;
            api.stop = function () {
              try { if (context.tools && context.tools.destroy) context.tools.destroy(); } catch (e) {}
              try { if (ac) ac.abort(); } catch (e) {}
              return originalStop.apply(this, arguments);
            };
          }
          return api;
        }
      });
    },
    get(id) { return registry[id]; },
    has(id) { return !!registry[id]; },
    ids() { return Object.keys(registry); },
    // 對外助手
    ui: {
      layout, slider, select, checkbox, buttonRow, button, readout, note, caption,
      section, stepper, chipGroup, charts, chart, relationChart,
      /* 教學元件組（見上方說明） */
      verdict, derived, presets, chartTabs, magnifier, causality, procedure
    },
    canvas: { create: createCanvas },
    draw: D,
    graph,
    loop,
    col, fmt, sci, sind, cosd, clamp, lerp, TAU, el,
    lesson, templateGuide, subscripts, unitText, minus, quantity,
    /* 給工具層（sim-tools.js）用的內部掛鉤 */
    _hooks: {
      onStageCanvas(fn) { canvasHooks.push(fn); },
      onBuilt(fn) { builtHooks.push(fn); },
      restoreStates,
      current: currentBuild
    },
    // 主題工具：新寫的實驗可直接用，不必再自己判斷深淺色。
    theme: {
      name: themeName,
      isLight: () => themeName() === "light",
      ink, luminance, parseColor,
      /*
       * 場景層（天空、牆面、桌面、草地）是用 ctx 漸層直接畫的，墨色層看不到。
       * 畫完之後用這個把「這一塊大致是什麼亮度」登記進去，
       * 之後疊在上面的標註文字才會選對墨色。
       */
      note: noteFill,
      noteLabel,
      /* 供稽核工具判斷某個顏色是否為主題衍生（已隨主題調整、不該再被墨色層改動） */
      isThemeSurface,
      /* 畫在實驗台背景上的中性裝飾線／面。深色主題是半透明白，淺色主題自動換成半透明深墨。 */
      pale(alpha) {
        const a = alpha == null ? 0.12 : alpha;
        return markThemeColor(themeName() === "light"
          ? rgba(LIGHT_INK, Math.min(0.9, a * 1.7)) : rgba([255, 255, 255], a));
      },
      /* 需要「比背景更暗一階」的襯底面（例如嵌在畫面裡的小圖表底板）。 */
      shade(alpha) {
        const a = alpha == null ? 0.5 : alpha;
        return markThemeColor(themeName() === "light"
          ? "rgba(226,233,243," + Math.min(1, a + 0.4) + ")" : "rgba(8,13,20," + a + ")");
      }
    }
  };
  window.PhysicsLab = PhysicsLab;
})();
