/*
 * qr.js — 產生 QR code（向量圖），不靠外部服務，離線也能用
 *
 * 三個地方共用：分享連結（sim-share.js）、老師的作業連結（homework.js）、學習單（tools/build-static.js）。
 * 內容是網址，做到第 15 版就很夠；太長的回傳空的，不會畫出掃不到的圖。
 */
(function (root) {
  "use strict";
  // 每個版本（邊長）在容錯 L、M 之下：每區塊的糾錯碼數、區塊數。網址不長，做到第 15 版就很夠
  const EC = { L: [[7, 1], [10, 1], [15, 1], [20, 1], [26, 1], [18, 2], [20, 2], [24, 2], [30, 2], [18, 4], [20, 4], [24, 4], [26, 4], [30, 4], [22, 6]],
    M: [[10, 1], [16, 1], [26, 1], [18, 2], [24, 2], [16, 4], [18, 4], [22, 4], [22, 5], [26, 5], [30, 5], [22, 8], [22, 9], [24, 9], [24, 10]] };
  const rawBits = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v > 6) r -= 36; } return r; };
  const gmul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  function rsDivisor(n) {
    const r = new Array(n - 1).fill(0).concat(1); let root = 1;
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { r[j] = gmul(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; } root = gmul(root, 2); }
    return r;
  }
  function rsRemainder(data, div) {
    const r = new Array(div.length).fill(0);
    data.forEach(b => { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gmul(c, f); }); });
    return r;
  }
  function qr(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let ver = 0, level = "M", cap = 0;
    // 先試容錯較高的 M；放不下（或會變得太密）才用 L
    outer: for (const lv of ["M", "L"]) for (let v = 1; v <= (lv === "M" ? 8 : 15); v++) {
      const [e, b] = EC[lv][v - 1], c = Math.floor(rawBits(v) / 8) - e * b, head = 4 + (v < 10 ? 8 : 16);
      if (bytes.length * 8 + head <= c * 8) { ver = v; level = lv; cap = c; break outer; }
    }
    if (!ver) return null;
    const bits = [], put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    for (let p = 0xec; data.length < cap; p ^= 0xec ^ 0x11) data.push(p);
    // 分區塊、各自算糾錯碼、交錯排列
    const [ecLen, nb] = EC[level][ver - 1], total = Math.floor(rawBits(ver) / 8), short = nb - total % nb, len = Math.floor(total / nb), div = rsDivisor(ecLen), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k += len - ecLen + (i < short ? 0 : 1)), ec = rsRemainder(d, div); if (i < short) d.push(0); blocks.push(d.concat(ec)); }
    const code = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== len - ecLen || j >= short) code.push(b[i]); });
    // 畫固定圖形
    const n = ver * 4 + 17, M = Array.from({ length: n }, () => new Array(n).fill(false)), F = Array.from({ length: n }, () => new Array(n).fill(false));
    const set = (x, y, on) => { M[y][x] = !!on; F[y][x] = true; };
    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(([cx, cy]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); } });
    const al = []; if (ver > 1) { const a = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (a * 2 - 2)) * 2; al.push(6); for (let p = n - 7; al.length < a; p -= step) al.splice(1, 0, p); }
    al.forEach((y, i) => al.forEach((x, j) => { if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const format = mask => {
      const d = (level === "L" ? 1 : 0) << 3 | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const f = (d << 10 | r) ^ 0x5412, b = i => (f >>> i) & 1;
      for (let i = 0; i <= 5; i++) set(8, i, b(i)); set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, b(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, b(i)); set(8, n - 8, true);
    };
    format(0);
    if (ver > 6) { let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const v = ver << 12 | r; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, b = Math.floor(i / 3), on = (v >>> i) & 1; set(a, b, on); set(b, a, on); } }
    // 之字形填資料
    let i = 0;
    for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let v = 0; v < n; v++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? n - 1 - v : v; if (!F[y][x] && i < code.length * 8) { M[y][x] = ((code[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; } } }
    // 八種遮罩挑最好讀的
    const rule = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const flip = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && rule[k](x, y)) M[y][x] = !M[y][x]; };
    const score = () => {
      let s = 0, dark = 0; const line = g => { let run = 0, last = null, str = ""; for (let a = 0; a < n; a++) { const v = g(a); str += v ? "1" : "0"; if (v === last) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else { last = v; run = 1; } } for (const p of ["10111010000", "00001011101"]) for (let k = str.indexOf(p); k >= 0; k = str.indexOf(p, k + 1)) s += 40; };
      for (let y = 0; y < n; y++) { line(x => M[y][x]); line(x => M[x][y]); for (let x = 0; x < n; x++) { if (M[y][x]) dark++; if (x < n - 1 && y < n - 1 && M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) s += 3; } }
      return s + Math.floor(Math.abs(dark / (n * n) - 0.5) * 20) * 10;
    };
    let bestK = 0, bestS = Infinity;
    for (let k = 0; k < 8; k++) { format(k); flip(k); const s = score(); if (s < bestS) { bestS = s; bestK = k; } flip(k); }
    format(bestK); flip(bestK);
    return M;
  }
  /* 向量圖：放多大都清楚，四周留四格白邊（規格要求，少了掃不到） */
  function qrSvg(text) {
    const M = qr(text); if (!M) return "";
    const n = M.length; let d = "";
    M.forEach((row, y) => { for (let x = 0; x < n; x++) if (row[x]) { let w = 1; while (x + w < n && row[x + w]) w++; d += "M" + (x + 4) + " " + (y + 4) + "h" + w + "v1h-" + w + "z"; x += w - 1; } });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 8) + " " + (n + 8) + '" shape-rendering="crispEdges" role="img" aria-label="QR code"><path fill="#fff" d="M0 0h' + (n + 8) + "v" + (n + 8) + 'H0z"/><path fill="#111" d="' + d + '"/></svg>';
  }
  const api = { matrix: qr, svg: qrSvg };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.PhysicsLabQR = api;
})(typeof window !== "undefined" ? window : null);
