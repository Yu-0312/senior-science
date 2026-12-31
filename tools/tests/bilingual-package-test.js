"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const verify=require("../verify-bilingual.cjs"),root=path.join(__dirname,"../..");
const {build,pages}=verify(root);
assert.equal(pages,904);
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
function changed(target,patch){
  return ()=>verify(root,file=>file===target?patch(read(file)):read(file));
}
for(const file of ["ja/index.html","ja/sw.js","ja/js/site-config.js","ja/p/reading-9.json","p/reading-2.json"]){
  assert.throws(changed(file,s=>s.replaceAll(build,"20000101-0000")),/another build|mixes builds|invalid or stale/,file);
}
assert.throws(changed("ja/p/freefall.html",s=>s+" "),/disagrees/);
console.log("✓ Two languages,",pages,"pages from one build. Incorrect version and changed page fixtures rejected.");
