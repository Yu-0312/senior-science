#!/usr/bin/env node
/* Build the copy opened from the school file system. The deployed version
   still uses optional web fonts. Keep its bytes and URLs untouched. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const assets=["css","duo","icons","ja","js","p","manifest.json","sw.js","experiments.html",
  "index.html","lab.html","missions.html","lessons.html","licensing.html","LICENSE.md"];
const remoteFont=/<link\b[^>]*\bhref=["']https:\/\/fonts\.(?:googleapis|gstatic)\.com(?:\/[^"']*)?["'][^>]*>/gi;
function localPage(source){
  return source.replace(remoteFont,"").replace(/<noscript>\s*<\/noscript>/gi,"");
}
function stage(src,out){
  assert(src&&out,"node tools/offline-site.js <built-site> <new-folder>");
  const from=path.resolve(src),to=path.resolve(out);
  assert(!fs.existsSync(to),"Choose a new folder. Existing files are never replaced.");
  assert(!to.startsWith(from+path.sep),"Choose a folder outside the source tree.");
  for(const entry of assets)assert(fs.existsSync(path.join(from,entry)),"Missing "+entry);
  fs.mkdirSync(to,{recursive:true});
  for(const entry of assets)fs.cpSync(path.join(from,entry),path.join(to,entry),{recursive:true});
  let pages=0,changed=0;
  function check(folder){
    for(const entry of fs.readdirSync(folder,{withFileTypes:true})){
      const file=path.join(folder,entry.name);
      if(entry.isDirectory()){check(file);continue;}
      if(!entry.name.endsWith(".html"))continue;
      pages++;
      const source=fs.readFileSync(file,"utf8"),copy=localPage(source);
      // Keep ordinary links, QR destinations and metadata. Only check
      // resources the browser could request without a student's action.
      const tags=copy.replace(/<!--[\s\S]*?-->/g,"").match(/<(?:script|link|img|iframe|source|video|audio)\b[^>]*>/gi)||[];
      for(const tag of tags){
        if(/^<link/i.test(tag)&&!/\brel=["'](?:preload|prefetch|preconnect|dns-prefetch|modulepreload|stylesheet|icon|manifest)["']/i.test(tag))continue;
        assert(!/\b(?:href|src|srcset|poster)=["'](?:https?:)?\/\//i.test(tag),path.relative(to,file)+" loads "+tag);
      }
      if(copy!==source){fs.writeFileSync(file,copy);changed++;}
    }
  }
  check(to);
  return {pages,changed};
}
if(require.main===module)console.log(stage(process.argv[2],process.argv[3]));
module.exports={stage,localPage};
