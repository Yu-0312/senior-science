/* 說明頁、學習單與索引的語言、對照網址和站內連結。每一種語言都要回到自己的實驗台。 */
"use strict";
const fs = require("fs");
const R = require("./_lib.js").reporter();
const read = file => fs.readFileSync(file, "utf8");
const root = /siteUrl:\s*"([^"]+)"/.exec(read("js/site-config.js"))[1];
const pages = ["index.html", "lab.html", "licensing.html", "experiments.html"]
  .concat(fs.readdirSync("p").filter(f => f.endsWith(".html")).map(f => "p/" + f));
const list = a => a.slice(0, 4).join("、");

for (const dir of ["", "ja/"]) {
  const lang = dir ? "ja" : "zh-Hant", locale = dir ? "ja_JP" : "zh_TW", base = root + dir;
  const qr = require("../../" + dir + "js/qr.js");
  const metadata = [], alternates = [], links = [], codes = [];
  R.section(lang);
  for (const file of pages) {
    const html = read(dir + file);
    const page = file === "index.html" ? "" : file, canonical = base + page;
    if (!html.includes('<html lang="' + lang + '"') ||
        !html.includes('property="og:locale" content="' + locale + '"') ||
        !html.includes('rel="canonical" href="' + canonical + '"') ||
        !html.includes('property="og:url" content="' + canonical + '"')) metadata.push(file);
    for (const [language, url] of [["zh-Hant", root + page], ["ja", root + "ja/" + page], ["x-default", root + page]]) {
      if (!html.includes('rel="alternate" hreflang="' + language + '" href="' + url + '"')) alternates.push(file);
    }
    if (!file.startsWith("p/")) continue;
    const sheet = file.startsWith("p/worksheet-"), id = file.replace(/^p\/(worksheet-)?|\.html$/g, "");
    const targets = Array.from(html.matchAll(/<a\b[^>]*href="([^"]+)"/g), m => new URL(m[1], canonical).href);
    if (sheet) {
      if (!targets.includes(base + "p/" + id + ".html")) links.push(file);
      const svg = qr.svg(base + "#" + id);
      if (!svg || !html.includes(svg)) codes.push(file);
    } else {
      if (!targets.includes(base + "index.html#" + id) || !targets.includes(base + "p/worksheet-" + id + ".html")) links.push(file);
      const data = JSON.parse(/<script type="application\/ld\+json">([^<]+)/.exec(html)[1]);
      if (data.inLanguage !== lang || data.url !== canonical) metadata.push(file);
    }
  }
  R.ok(!metadata.length, pages.length + " 頁的語言、canonical、社群預覽和結構化資料一致", list(metadata));
  R.ok(!alternates.length, "兩種語言的對照網址都指向同一頁", list(alternates));
  R.ok(!links.length, "說明頁、實驗台和學習單的相對網址保留語言與實驗", list(links));
  R.ok(!codes.length, "學習單的 QR code 對應同語言的實驗網址", list(codes));
}
R.done();
