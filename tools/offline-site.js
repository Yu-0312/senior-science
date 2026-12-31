#!/usr/bin/env node
/* Build the copy opened from the school file system. The deployed version
   still uses optional web fonts. Keep its bytes and URLs untouched. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const assets=["css","duo","icons","ja","js","p","manifest.json","sw.js","experiments.html",
  "index.html","lab.html","missions.html","lessons.html","licensing.html","LICENSE.md"];
const remoteFont=/<link\b[^>]*\bhref=["']https:\/\/fonts\.(?:googleapis|gstatic)\.com(?:\/[^"']*)?["'][^>]*>/gi;
// A file URL ending in a slash can open a directory listing. Preserve
// the language, query and fragment, including a teacher's encoded lesson.
// Only rewrite the site's own relative navigation, never QR/share URLs.
function localPage(source){
  // An extracted page cannot install a PWA. WebKit still tries to
  // fetch its manifest from an opaque file origin and rejects it.
  return source.replace(remoteFont,"").replace(/<link\b[^>]*\srel\s*=\s*["']manifest["'][^>]*>/gi,"")
    .replace(/<noscript>\s*<\/noscript>/gi,"")
    .replace(/(<a\b[^>]*?\s+href\s*=\s*["'])((?:(?:\.{1,2}|duo|ja)\/)+)(?=["'#?])/gi,"$1$2index.html");
}
// These three paths are assembled after the activity changes phase.
// Sharing uses a public base even when the page is opened from disk.
function localLinks(source){
  return source.replace(/(\.href\s*=\s*)(["'])((?:duo|\.\.)\/)#\2/g,"$1$2$3index.html#$2");
}
function localMap(copy,embed){
  // Keep the full simulation in this language. The embedded source
  // is data, never parsed as markup on the outer challenge map.
  const json=JSON.stringify(localPage(embed)).replaceAll("<","\\u003c");
  const anchor=/<script\b[^>]*\bsrc=["']duo\.js(?:\?[^"']*)?["'][^>]*>/i;
  assert(anchor.test(copy),"Missing challenge entry");
  return copy.replace(anchor,tag=>'<script id="local-bench" type="application/json">'+json+'</script>\n'+tag);
}
function stage(src,out){
  assert(src&&out,"node tools/offline-site.js <built-site> <new-folder>");
  const from=path.resolve(src),to=path.resolve(out);
  assert(!fs.existsSync(to),"Choose a new folder. Existing files are never replaced.");
  assert(!to.startsWith(from+path.sep),"Choose a folder outside the source tree.");
  for(const entry of assets)assert(fs.existsSync(path.join(from,entry)),"Missing "+entry);
  require("./verify-bilingual.cjs")(from);
  fs.mkdirSync(to,{recursive:true});
  for(const entry of assets)fs.cpSync(path.join(from,entry),path.join(to,entry),{recursive:true});
  let pages=0,changed=0;
  function check(folder){
    for(const entry of fs.readdirSync(folder,{withFileTypes:true})){
      const file=path.join(folder,entry.name);
      if(entry.isDirectory()){check(file);continue;}
      if(["sim-path.js","sim-explore.js","duo.js"].includes(entry.name)){
        const src=fs.readFileSync(file,"utf8");
        const links=localLinks(src);
        assert.notEqual(links,src,"Check offline lesson route in "+path.relative(to,file));
        fs.writeFileSync(file,links);
        continue;
      }
      if(!entry.name.endsWith(".html"))continue;
      pages++;
      const source=fs.readFileSync(file,"utf8");
      let copy=localPage(source);
      if(entry.name==="index.html"&&path.basename(folder)==="duo"){
        copy=localMap(copy,fs.readFileSync(path.join(folder,"embed.html"),"utf8"));
      }
      // Keep QR destinations and metadata. Only check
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
module.exports={stage,localPage,localLinks,localMap};
