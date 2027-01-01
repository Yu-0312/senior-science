/* Previews are computed from each teaching scene, not a separate copy
   of classroom values. This catches stale labels in either language. */
"use strict";
const {execFileSync}=require("node:child_process");
const script=require("node:path").join(__dirname,"..","board-stations.js");
for(const args of [[],["--ja"]]){
  process.stdout.write(execFileSync(process.execPath,[script,...args],{encoding:"utf8"}));
}
