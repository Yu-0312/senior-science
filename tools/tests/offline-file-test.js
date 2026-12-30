// Keep all navigation changes inside the classroom build. Verify the
// actual inputs in both languages, including the inline closing tags.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const {localPage,localMap,localLinks}=require("../offline-site.js");
const link=url=>'<a class="n" href="'+url+'">go</a>';
for(const dir of ["../","./","ja/","duo/","../duo/"]){
  for(const suffix of ["","#pendulum","?view=3d","#prepare?list=%5B%22a%22%5D"]){
    const html=localPage(link(dir+suffix));
    assert.equal(html,link(dir+"index.html"+suffix));
    assert.equal(localPage(html),html);
  }
}
for(const url of ["https://example.org/duo/#demo","//example.org/ja/","./p/spring.html","#/","missions.html?view=3d#freefall/studio"]){
  assert.equal(localPage(link(url)),link(url));
}
assert.equal(localLinks('new URL("duo/#",site)'), 'new URL("duo/#",site)');
assert.equal(localLinks('a.href = "../#"+id'), 'a.href = "../index.html#"+id');
assert.equal(localLinks("a.href='duo/#'+id"),"a.href='duo/index.html#'+id");
for(const prefix of ["","ja/"]){
  const read=file=>fs.readFileSync(prefix+file,"utf8");
  const template=localPage(read("duo/index.html")),sim=read("duo/embed.html");
  assert(!template.includes("local-bench"));
  const copy=localMap(template,sim);
  const [script,json]=copy.match(/<script id="local-bench" type="application\/json">([^<]*)<\/script>\n/);
  assert.equal(JSON.parse(json),localPage(sim));
  assert.equal(copy.replace(script,""),template);
  assert(copy.indexOf(script)<copy.indexOf('src="duo.js'));
  for(const file of ["duo/duo.js","js/sim-path.js","js/sim-explore.js"]){
    const s=read(file),local=localLinks(s);
    assert.notEqual(s,local);
    assert.equal(localLinks(local),local);
    assert.match(local,/\.href\s*=\s*["'](?:duo|\.\.)\/index\.html#/);
  }
}
console.log("✓ file routes, encoded lesson links, share URLs and both embedded challenge maps");
