/* A publish tree can be copied while the second language is still being
   generated. Check the exact bytes that would be shipped, before opening
   or replacing a release directory. No HTTP requests or cache writes. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const assert=require("node:assert/strict");
function verify(root,read=name=>fs.readFileSync(path.join(root,name),"utf8")){
  let build,pages=0;
  for(const prefix of ["","ja/"]){
    const src=name=>read(prefix+name);
    const site=src("js/site-config.js").match(/\bbuild:\s*"([^"]+)"/)?.[1];
    assert(site,prefix+"js/site-config.js needs a build identifier");
    build??=site;
    assert.equal(site,build,prefix+"js/site-config.js is from another build");
    const scope="https://lab.invalid/"+prefix;
    const source=src("sw.js")+"\n;({BUILD,PAGE_LANG,READING_IDS,READING_SIZE,validReading})";
    const sw=vm.runInNewContext(source,{URL,self:{registration:{scope},addEventListener(){}}},{timeout:3000});
    assert.equal(sw.BUILD,build,prefix+"sw.js is from another build");
    assert.equal(sw.PAGE_LANG,prefix?"ja":"zh-Hant",prefix+"sw.js language mismatch");
    for(const file of ["index.html","missions.html","duo/index.html","duo/embed.html","experiments.html"]){
      const versions=[...src(file).matchAll(/[?&]v=(\d{8}-[\d]+)\b/g)];
      assert(versions.length,prefix+file+" has no versioned resources");
      for(const [,id] of versions)assert.equal(id,build,prefix+file+" mixes builds");
    }
    assert(Number.isInteger(sw.READING_SIZE)&&sw.READING_SIZE>0);
    assert.equal(new Set(sw.READING_IDS).size,226);
    for(let i=0,part=0;i<sw.READING_IDS.length;i+=sw.READING_SIZE,part++){
      const file="p/reading-"+part+".json";
      const data=JSON.parse(src(file)),ids=sw.READING_IDS.slice(i,i+sw.READING_SIZE);
      assert.equal(Object.keys(data).length,ids.length*2,prefix+file+" page count");
      for(const id of ids)for(const key of [id+".html","worksheet-"+id+".html"]){
        assert(sw.validReading(data[key],key),prefix+file+" contains an invalid or stale "+key+" for "+build);
        assert.equal(data[key]===src("p/"+key),true,prefix+file+" disagrees with "+key);
        pages++;
      }
    }
  }
  return {build,pages};
}
module.exports=verify;
if(require.main===module)console.log(verify(path.resolve(process.argv[2]||path.join(__dirname,".."))));
