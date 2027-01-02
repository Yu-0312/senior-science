/*
 * track.js — 記下一支測試實際用到專案裡的哪些檔案
 *
 * run-all.js 用 NODE_OPTIONS=--require 預先載入，測試本身不用改，測試叫起來的 node 子程序也一併記錄。
 * 每碰到一個新路徑就立刻寫一行：r＝讀內容，l＝列出資料夾，p＝只查在不在。
 * 沒有 LEDGER_TRACE 時什麼都不做。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const Module = require("module");
const root = process.env.LEDGER_ROOT, out = process.env.LEDGER_TRACE;

if (root && out) {
  const fd = fs.openSync(out, "a"), write = fs.writeSync, seen = new Set();
  const note = (kind, p) => {
    try {
      if (p instanceof URL) p = require("url").fileURLToPath(p);
      if (Buffer.isBuffer(p)) p = p.toString();
      if (typeof p !== "string") return;
      const abs = path.resolve(p);
      if (abs !== root && !abs.startsWith(root + path.sep)) return;
      const line = kind + " " + (path.relative(root, abs).split(path.sep).join("/") || ".") + "\n";
      if (!seen.has(line)) { seen.add(line); write(fd, line); }
    } catch (e) { /* 記錄失敗不能影響測試結果 */ }
  };
  const hook = (owner, names, kind) => names.forEach(name => {
    const original = owner[name];
    if (typeof original !== "function") return;
    owner[name] = Object.assign(function (p) { note(kind, p); return original.apply(this, arguments); }, original);
  });
  const reads = ["readFile", "open", "copyFile", "cp"], lists = ["readdir", "opendir"], probes = ["stat", "lstat", "access", "realpath"];
  const both = list => list.concat(list.map(n => n + "Sync"));
  hook(fs, both(reads).concat("createReadStream"), "r");
  hook(fs, both(lists), "l");
  hook(fs, both(probes).concat("existsSync"), "p");
  hook(fs.promises, reads, "r"); hook(fs.promises, lists, "l"); hook(fs.promises, probes, "p");
  const resolve = Module._resolveFilename;
  Module._resolveFilename = function () {
    const file = resolve.apply(this, arguments);
    if (path.isAbsolute(file)) note("r", file);
    return file;
  };
}
