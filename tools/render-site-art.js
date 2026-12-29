#!/usr/bin/env node
// Rebuild the app icons and the link card from the site artwork. Run after
// tools/render-instruments.js. Uses only local source and a Chromium renderer.
"use strict";
const fs = require("node:fs");
const {chromium} = require("playwright");

async function generate() {
  const svg=fs.readFileSync("icons/icon.svg","utf8");
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    await page.context().setOffline(true);
    for(const [size,mask] of [[192,false],[512,false],[512,true]]){
      const icon=mask?svg.replace('rx="22"','rx="0"').replace('<g fill','<g transform="translate(9 9) scale(.82)"><g fill').replace('</svg>','</g></svg>'):svg;
      await page.setViewportSize({width:size,height:size});
      await page.setContent('<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>'+icon);
      await page.screenshot({path:"icons/icon-"+(mask?"maskable-":"")+size+".png",omitBackground:true});
    }
    // Keep the title, marks and image within the centre crop used by link previews.
    const tube=fs.readFileSync("icons/benches/photoelectric.webp").toString("base64");
    await page.setViewportSize({width:1200,height:630});
    await page.setContent(`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><style>
      *{box-sizing:border-box}
      body{margin:0;color:#ebf4ff;font:600 26px 'PingFang TC','Noto Sans CJK TC',sans-serif;background:#0c1d2c}
      main{width:1200px;height:630px;overflow:hidden;position:relative;padding:56px 58px;
        background:radial-gradient(ellipse at 75% 49%,#305065 0,transparent 57%),
                   linear-gradient(114deg,#0b1b2b 35%,#193747)}
      main:before{position:absolute;content:"";inset:0;
        background-image:linear-gradient(#99c9e50e 1px,transparent 1px),linear-gradient(90deg,#99c9e50e 1px,transparent 1px);
        background-size:32px 32px}
      header,footer{position:relative;display:flex;align-items:center;gap:18px}
      header{font-weight:700;font-size:34px;letter-spacing:2px}
      svg{width:68px;height:68px;border-radius:15px;outline:1px solid #7ab3c755}
      aside{margin-left:auto;font:600 21px ui-monospace,monospace;color:#85ebd4;letter-spacing:2px}
      article{position:relative;margin-top:55px}
      h1{margin:0;font:900 81px/1.34 'Songti TC','Noto Serif CJK TC',serif;letter-spacing:2px}
      em{font-style:normal;color:#84efd5}
      img{position:absolute;width:758px;top:-40px;left:450px;filter:drop-shadow(0 15px 12px #030b1870)}
      footer{position:absolute;bottom:51px;left:58px;right:58px;padding-top:23px;border-top:1px solid #a9c4d456;color:#d6e7f3}
      b{font:700 38px ui-monospace,monospace;color:#83ead4}span{margin-right:28px}
    </style><main>
      <header>${svg}物理實驗室<aside>PHYSICS LAB</aside></header>
      <article><img src="data:image/webp;base64,${tube}"><h1>課本上的物理，<br>自己<em>動手</em>做一次</h1></article>
      <footer><b>12</b><span>學習模組</span><b>226</b><span>互動實驗</span><aside>senior-science.vercel.app</aside></footer>
    </main>`);
    await page.evaluate(async()=>{ await document.fonts.ready; await document.querySelector("img").decode(); });
    await page.screenshot({path:"icons/og-card.png"});
    await page.evaluate(async()=>{
      document.documentElement.lang="ja";
      document.querySelector("header").childNodes[1].textContent="物理実験室";
      const h=document.querySelector("h1");
      h.innerHTML="教科書の物理を<br><em>自分の手</em>で試す";
      h.style.fontFamily="'Hiragino Mincho ProN','Noto Serif CJK JP',serif";
      document.querySelector("footer span").textContent="単元";
      document.querySelector("footer span:last-of-type").textContent="実験";
      document.querySelector("footer aside").textContent+="/ja";
      await document.fonts.ready;
    });
    await page.screenshot({path:"i18n/og-ja.png"});
  }finally{await browser.close();}
}
generate().catch(e=>{console.error(e);process.exitCode=1;});
