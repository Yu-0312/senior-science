/* The file contains data, never paths to scripts or computed results.
   Load the same physics used by the classroom, only for a real import. */
(function(root){
  "use strict";
  const safe=root.PhysicsLabSafe;
  const text=(s,n=4000)=>typeof s==="string"&&s.length<=n;
  const whole=n=>Number.isSafeInteger(n)&&n>=0;
  const list=(a,n)=>Array.isArray(a)&&a.length<=n;
  const eq=(a,b)=>a===b||Array.isArray(a)&&Array.isArray(b)&&
    a.length===b.length&&a.every((n,k)=>eq(n,b[k]));
  const contains=(s,raw,fields)=>fields.every(k=>raw[k]==null||eq(s[k],raw[k]));
  const lab=unit=>"js/missions/"+unit+".js";

  async function prepare(items,load) {
    const includes=name=>items.some(d=>d.type===name);
    const scripts=names=>Promise.all([...new Set(names)].map(unit=>load(lab(unit))));
    if(includes("map")||includes("run"))await load("js/duo-progress.js");
    if(!items.some(d=>["board","meter","field","studio"].includes(d.type)))return;
    await load(lab("engine"));
    await scripts(["catalog","mech","wave","em","scene"]);
    await scripts(["measure","inquiry","field",...(includes("studio")?["studio"]:[])]);
    const K=root.ProbeLab;
    const applied=items.filter(d=>d.type==="meter"&&!d.free&&K.applicationKind(K.cases.get(d.id)));
    if(applied.length){
      await load(lab("consequence"));
      await scripts(applied.map(({id})=>{
        const m=K.cases.get(id);
        const family=m.kind==="S"?"projection":K.two(m)?"anchor":["T","P"].includes(m.kind)?"pair":"consequence";
        return family+"-"+K.measure.source(id).team;
      }));
    }
    const units=new Map(K.catalog.map(([id,,,unit])=>[id,unit]));
    const fields=[],teams=[],kits=[],pages=[];
    for(const {id,type} of items) {
      if(!K.cases.has(id))continue;
      if(type==="studio")teams.push(K.measure.source(id).team+"-studio");
      if(type==="field")fields.push("field-"+K.fieldwork.path(K.cases.get(id),units.get(id)));
      if(type==="board"){
        const {kit,module}=K.measure.source(id);
        kits.push(kit.replace("measure-","inquiry-"));
        pages.push(module.replace("measure-","inquiry-"));
      }
    }
    await Promise.all([scripts(["inquiry-paths",...teams,...fields]),...[...new Set(kits)].map(load)]);
    await Promise.all([...new Set(pages)].map(load));
  }

  function notebook(key,kind,raw) {
    const K=root.ProbeLab,B=K.inquiry;
    const {id,type,free}=kind;
    const current=K.cases.get(id);
    if(!current)return;
    const m=kind.version===1&&current.archive?current.archive:current;
    if(key!==(type==="board"?B.key(current):K.storeKey(m,free)))return;
    if(!whole(raw.v)||raw.v>=K.variants(m)||!list(raw.rows,K.count(m))||
       !whole(raw.cursor)||raw.cursor>=K.count(m)||typeof raw.done!=="boolean"||free&&raw.done)return;
    if((raw.round!==undefined||raw.certified!==undefined)&&
       (free||type!=="meter"||!K.consequence?.has(m)||!whole(raw.round)||raw.round>2||typeof raw.certified!=="boolean"))return;
    const s=type==="board"?B.restore(m,raw):K.restore(m,raw);
    if(type!=="board")B.restoreThoughts(m,s,raw);
    // A truncated or fabricated solution must leave the destination intact.
    if(s.done!==raw.done||!eq(s.rows,raw.rows)||!contains(s,raw,
       ["reference","answer","evidence","reason","settings","order","last","boardVersion","round","certified"]))return;
    if(type==="meter"&&!m.scenarios&&!contains(s,raw,["pick"]))return;
    if(raw.thoughts!=null&&(!Array.isArray(raw.thoughts)||raw.thoughts.length!==(s.thoughts?.length||0)||
       raw.thoughts.some((entry,i)=>!["source","before","after"].every(k=>entry?.[k]===s.thoughts[i]?.[k]))))return;
    return s;
  }

  function studio(kind,raw) {
    const S=root.ProbeLab.studio,spec=S.labs.get(kind.id);
    const action=a=>list(a,S.maxTrace*2+1)&&text(a[0],140)&&a[0]&&a.length%2===1&&
      a.slice(1).every((n,i)=>whole(n)&&n<=(i%2?240:480));
    const log=xs=>list(xs,S.limit)&&xs.every(action);
    if(!spec||!log(raw.actions)||(raw.proof!=null&&!log(raw.proof)))return;
    const data={actions:raw.actions,proof:raw.proof??null};
    if(kind.version===3||kind.version===2&&spec.compatible){
      const attempt=S.load(spec,JSON.stringify(data));
      if(attempt.steps.length!==raw.actions.length+1||raw.proof?.length&&!attempt.proof)return;
      data.proof=attempt.proof;
    }
    // A retired control can only remain a transcript under its old key.
    return data;
  }

  function field(key,kind,raw) {
    const F=root.ProbeLab.fieldwork,spec=F.labs.get(kind.id)?.scenarios[kind.index];
    if(!spec||!list(raw.rows,F.limit)||!Array.isArray(raw.pick))return;
    let s;
    if(key===F.key(kind.id,kind.index)){
      s=F.read(spec,raw);
      if(!contains(s,raw,["pick","pin","rows","proof"]))return;
    }else if(kind.version===1){
      const valid=row=>list(row,12)&&row.length>0&&row.every(n=>whole(n)&&n<=1024);
      if(!valid(raw.pick)||!raw.rows.every(valid)||[raw.pin,raw.proof].some(a=>a!=null&&!valid(a)))return;
      s={pick:raw.pick,rows:raw.rows,pin:raw.pin??null,proof:raw.proof??null};
    }else return;
    if(whole(raw.time)&&raw.time>0)s.time=raw.time;
    return s;
  }
  function challengeMap(raw,known) {
    const {xp,streak,done,mistakes}=raw;
    if(!whole(xp)||!safe.isPlain(streak)||!whole(streak.count)||!text(streak.last,32)||
       !safe.isPlain(done)||!list(mistakes,80))return;
    const cleaned=safe.dict(),review=[];
    for(const [id,entry] of Object.entries(done)){
      if(!known(id)||!safe.isPlain(entry)||![1,2,3].includes(entry.stars)||!whole(entry.at)||
         !text(entry.token??"",180))return;
      cleaned[id]={stars:entry.stars,at:entry.at,token:entry.token??""};
    }
    for(const row of mistakes){
      if(!safe.isPlain(row)||!known(row.id)||!text(row.prompt))return;
      const response={id:row.id,prompt:row.prompt};
      for(const prop of ["kind","answer","explain","tried","lang"]){
        if(!text(row[prop]??""))return;
        response[prop]=row[prop]??"";
      }
      response.item=root.DuoProgress.question(row.item);
      if(row.item!=null&&!response.item)return;
      review.push(response);
    }
    return {xp,done:cleaned,streak:{count:streak.count,last:streak.last},mistakes:review};
  }

  function challengeRun(raw) {
    const s=root.DuoProgress.read(raw);
    if(!s)return;
    if(raw.result?.tips!=null){
      const hints=raw.result.tips;
      if(s.result?.mode!=="bad"||!Array.isArray(hints)||hints.length!==3||!hints.every(t=>text(t)))return;
      s.result.tips=hints.slice();
    }
    if(raw.evidence!=null){
      const {at,head,rows,forecast,plot}=raw.evidence;
      const label=n=>text(n,256);
      if(!whole(at)||!at||at>s.answered||!list(head,3)||head.length<2||!head.every(label)||
         !list(rows,6)||rows.length<2||!rows.every(row=>list(row,3)&&row.length===head.length&&row.every(label))||
         !text(forecast,1000))return;
      s.evidence={at,head,rows,forecast};
      // Duo verifies the numeric points against the printed readings when
      // rendering them. A plot does not contribute to any verdict.
      if(plot&&head.length===3&&list(plot.points,6)&&plot.points.length===rows.length&&
         plot.points.every(pair=>list(pair,2)&&pair.length===2&&pair.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e100))&&
         list(plot.units,2)&&plot.units.length===2&&plot.units.every(unit=>text(unit,48)))
        s.evidence.plot={points:plot.points,units:plot.units};
    }
    return s;
  }

  async function verify(records,load,known,update) {
    const selected=[];
    for(const [key,value] of records){
      const info=safe.notebookKey(key,known);
      if(info&&text(value,info.type==="map"?2000000:524288))selected.push({...info,key,value});
    }
    if(!selected.length)return [];
    await prepare(selected,load);
    const entries=[];
    let progress=0,start=Date.now();
    for(const info of selected){
      const {key,type,value}=info;
      if(Date.now()-start>45){
        update?.(progress,selected.length);
        await new Promise(resolve=>setTimeout(resolve,0));start=Date.now();
      }
      progress++;
      try{
        const data=JSON.parse(value);
        if(!safe.isPlain(data))continue;
        const accepted=type==="studio"?studio(info,data):type==="field"?field(key,info,data):
          type==="map"?challengeMap(data,known):type==="run"?challengeRun(data):notebook(key,info,data);
        if(accepted)entries.push([key,JSON.stringify(accepted)]);
      }catch{
        // A bad notebook cannot discard other students' valid work.
      }
    }
    return entries;
  }
  // Keep the preview, conflict selection and rollback code off the
  // critical path of the catalog. Rebuild progress only after a commit.
  async function restore(file,{$,el,store,byId,load,knownNotebook,showSaveStatus,exportLearningSave,refresh}){
    const SAFE=safe;
    function notebookName(key) {
      const item = knownNotebook(key);
      if (item) {
        if (item.type === "map") return "ステージマップ・星・間違えた問題";
        const label = item.type === "studio" ? "実験課題" :
          item.type === "meter" ? (item.free ? "自由測定" : "測定値で解く") :
          item.type === "field" ? "応用実験" + " " + (item.index + 1) :
          item.type === "run" ? "解答中" + " · " + (item.lang === "ja" ? "中文" : "繁体字中国語") : "図で解く";
        return byId[item.id].exp.title + " · " + label;
      }
      const names = {
        "pl-threshold-v1":"Threshold", "pl-progress":"開いた実験", "pl-path":"自習のステップ",
        "pl-practice-done":"完了した練習問題", "pl-practice-answers":"自分の解答",
        "pl-lab-v1":"自由実験室", "pl-study-plan":"学習計画", "pl-review":"復習の記録",
        "pl-theme":"外観", "pl-last-viewed":"前回開いた実験", "pl-hw":"授業の課題",
        "pl-scope":"学習範囲", "pl-view3d":"装置の表示方法", "pl-hw-who":"課題の氏名"
      };
      if (names[key]) return names[key];
      const prefix = key.match(/^pl-(reflection|record|challenge|path-try|path-explore|path-pair|predict|guess|checkpoint|numeric|path-number|path-use)-(.+)$/);
      if (prefix && byId[prefix[2]]) {
        const tags = {reflection:"学習の振り返り",record:"記録表",challenge:"チャレンジ",guess:"最初の予想",
          "path-try":"試してみよう", "path-explore":"探究ノート", "path-pair":"測定値の比較",
          "path-use":"応用練習", "path-number":"計算の下書き"};
        return byId[prefix[2]].exp.title + " · " + (tags[prefix[1]] || prefix[1]);
      }
      return key;
    }

    // One conflict concerns one notebook (or the whole challenge map).
    // Never mix the evidence from one attempt with a different answer.
    function chooseNotebooks(entries, skipped) {
      return new Promise(resolve => {
        const box = el("dialog","notebook-preview",document.body);
        box.setAttribute("aria-labelledby","notebook-preview-title");
        const title = el("h2","",box);
        title.id = "notebook-preview-title";
        title.textContent = "この端末に取り込む";
        const incoming = entries.filter(row => row.before !== row.value);
        const collisions = incoming.filter(row => row.before != null);
        const groups = [
          ["学習の進み具合と設定", d => !d],
          ["Threshold", d => d?.type === "light"],
          ["自由測定と測定課題", d => d?.type === "meter"],
          ["実験課題と応用", d => d?.type === "studio" || d?.type === "field"],
          ["作図の課題とノート", d => d?.type === "board"],
          ["ステージマップと解答記録", d => d?.type === "map" || d?.type === "run"]
        ];
        const list = el("dl","notebook-counts",box);
        const changes = incoming.map(row => row.key === "pl-threshold-v1" ? {type:"light"} : knownNotebook(row.key));
        for (const [label, relevant] of groups) {
          const n = changes.filter(relevant).length;
          if (!n) continue;
          el("dt","",list).textContent = label;
          el("dd","",list).textContent = String(n);
        }
        if (skipped) el("p","notebook-skip",box).textContent = "確認できずスキップする記録" + " · " + skipped;
        const choices = el("fieldset","",box);
        if (collisions.length) {
          el("legend","",choices).textContent = "内容の異なる記録" + " · " + collisions.length;
          el("p","",choices).textContent = collisions.length === 1 ? notebookName(collisions[0].key) :
            "ノートと測定値を一緒に保存します。ステージマップと星、間違えた問題は一つの記録です。";
        } else choices.hidden = true;
        const chosenKeys = new Set();
        function apply() {
          const all = $("#notebook-use-file",box)?.checked;
          const custom = $("#notebook-custom",box)?.checked;
          return incoming.filter(row => row.before == null || all || custom && chosenKeys.has(row.key));
        }
        const actions = el("div","notebook-actions",box);
        const add = (label,primary,fn) => {
          const b = el("button","study-btn" + (primary ? " primary" : ""),actions);
          b.type = "button"; b.textContent = label; b.onclick = fn; return b;
        };
        add("キャンセル",false,() => box.close());
        const submit = add("",true,() => box.close("confirm"));
        submit.id = "confirm-notebooks";
        const refresh = () => {
          const n = apply().length;
          submit.textContent = "取り込む" + " · " + n;
          submit.disabled = !n;
        };
        if (collisions.length) {
          const policies = [["notebook-keep","この端末にない記録だけ追加"],["notebook-use-file","同じ記録はファイルを優先"]];
          if (collisions.length > 1) policies.push(["notebook-custom","置き換える記録を選択"]);
          const records = el("div","notebook-items",null);
          let pos = 0;
          const more = el("button","notebook-first",records);
          more.type = "button";
          function render() {
            const until = Math.min(pos + 24, collisions.length);
            for (; pos < until; pos++) {
              const row = collisions[pos];
              const entry = el("label","",null);
              const check = el("input","",entry);
              check.type = "checkbox";
              check.onchange = () => {
                if (check.checked) chosenKeys.add(row.key);
                else chosenKeys.delete(row.key);
                refresh();
              };
              el("span","",entry).textContent = notebookName(row.key);
              records.insertBefore(entry,more);
            }
            more.hidden = pos >= collisions.length;
            more.textContent = "さらに表示" + " · " + (collisions.length - pos);
          }
          more.onclick = render;
          for (const [id,label] of policies) {
            const item = el("label","",choices), radio = el("input","",item);
            radio.type = "radio"; radio.name = "notebook-policy"; radio.id = id;
            radio.checked = id === "notebook-keep";
            radio.onchange = () => {
              records.hidden = id !== "notebook-custom";
              if (!records.hidden && !pos) render();
              refresh();
            };
            el("span","",item).textContent = label;
          }
          records.hidden = true;
          choices.append(records);
          const keep = el("button","notebook-first",choices);
          keep.type = "button"; keep.textContent = "この端末のバックアップを先に保存";
          keep.onclick = exportLearningSave;
        }
        refresh();
        box.addEventListener("keydown",event=>event.stopPropagation());
        box.addEventListener("close", () => {
          const chosen = box.returnValue === "confirm" ? apply() : null;
          box.remove();
          resolve(chosen);
        },{once:true});
        box.showModal();
      });
    }


    let raw, save;
    try { raw = await file.text(); }
    catch { showSaveStatus("ファイルを読み込めませんでした", "warn"); return; }
    try { save = JSON.parse(raw); }
    catch { showSaveStatus("データが正しい JSON ではありません", "warn"); return; }
    if (!save || save.app !== "senior-science" || !SAFE.isPlain(save.data) ||
        (save.version != null && ![1,2].includes(save.version))) {
      showSaveStatus("データの形式が正しくありません", "warn");
      return;
    }
    const all = Object.entries(save.data);
    const before = new Map(all.map(([key]) => [key,store.raw(key)]));
    if (Object.hasOwn(save.data,"pl-threshold-v1") && !window.ThresholdLab) {
      await Promise.all(["model","room"].map(file => load("js/threshold/"+file+".js")));
    }
    const checked = all.filter(([key,value]) => SAFE.saveEntryOk(key,value));
    const extras = all.filter(([key]) => knownNotebook(key));
    if (extras.length) {
      const items = await verify(extras,load,id => typeof id === "string" && !!byId[id],
        (n,total) => showSaveStatus("実験の記録を再生中" + " · " + n + " / " + total));
      checked.push(...items);
    }
    const skipped = all.length - checked.length;
    if (!checked.length) { showSaveStatus("データの中に使える学習記録がありません", "warn"); return; }
    let entries = checked.map(([key,value]) => ({key,value,before:before.get(key)}));
    const unused = entries.filter(it => it.value !== it.before).length;
    if (!unused) {
      showSaveStatus("この端末には同じ記録があります" +
        (skipped ? "。形式が合わない " + skipped + " 件は読み込んでいません" : ""), skipped ? "warn" : "ok");
      return;
    }
    if (save.version === 2 || extras.length) {
      entries = await chooseNotebooks(entries,skipped);
      if (!entries) { showSaveStatus("取り込みを取り消しました。元の記録はそのままです。"); return; }
    }
    if (entries.some(row => store.raw(row.key) !== row.before)) {
      showSaveStatus("別のタブで進み具合が更新されたため、取り込みを中止しました。ファイルを選び直してください。", "warn");
      return;
    }
    // Commit shorter replacements before expanding entries. On a quota
    // error, roll back in reverse order and verify the restored contents.
    const changes = [];
    const delta = row => row.value.length - (row.before?.length || 0);
    for (const row of entries.sort((a,b) => delta(a) - delta(b))) {
      if (row.before === row.value) continue;
      if (store.raw(row.key) === row.before && store.setRaw(row.key, row.value)) { changes.push(row); continue; }
      let reverted = true;
      for (const old of changes.reverse()) {
        if (store.raw(old.key) !== old.value) { reverted = false; continue; }
        if (old.before == null) store.remove(old.key); else store.setRaw(old.key,old.before);
        if (store.raw(old.key) !== old.before) reverted = false;
      }
      showSaveStatus(reverted ? "書き込みに失敗したので、元の進み具合に戻しました" :
        "保存が中断され、一部の記録が変わりました。バックアップを手元に残し、他のタブも確認してください。", "warn");
      return;
    }

    refresh();
    showSaveStatus("" + changes.length + " 件の学習記録を読み込みました" + (skipped ? "。形式が合わない " + skipped + " 件は読み込んでいません" : ""), skipped ? "warn" : "ok");
  }
  root.PhysicsNotebooks={verify,restore};
})(window);
