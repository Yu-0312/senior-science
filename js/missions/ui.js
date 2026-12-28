(function (kit) {
  "use strict";
  const { cases, catalog, two, variants, count, key, read, format, fresh, record, grade, restore } = kit;
  const root = document.getElementById("workspace"), live = document.getElementById("live");
  const lang = document.getElementById("language"), ja = document.documentElement.lang === "ja";
  const labels = {
    B: "未知量鑑定", D: "雙條件設計", R: "讀數復原",
    E: "尋找極值", T: "臨界點", S: "實測排序", P: "證據配對"
  };
  const tips = {
    B: "至少量兩次，再選出唯一符合所有讀數的候選。",
    D: "試兩組以上，選取同時符合條件的紀錄送驗。",
    R: "試兩組以上，再送出符合指定讀數的設定。",
    E: "測出極值和兩邊相鄰的讀數，點選極值送驗。",
    T: "選取門檻兩側相鄰的兩筆實測。",
    P: "從實測紀錄中點選符合任務的兩筆。",
    S: "逐一測量所有項目，再按讀數從小到大點選。"
  };
  const errors = {
    empty: "還沒有讀數，先選一個設定量測。",
    few: "多量一組不同設定，才能做對照。",
    guess: "從候選項目選一個推論。",
    ambiguous: "還有其他候選也說得通，換一個能分辨它們的條件。",
    excluded: "這個推論與實測不符。",
    measureAll: "還有項目沒量，先補齊讀數。",
    sequence: "依照讀數選出完整順序。",
    inversion: "有相鄰兩筆順序相反，請由小排到大。",
    pair: "從量測紀錄選出兩筆。",
    side: "這兩筆在門檻的同一側。換一筆結果不同的。",
    between: "中間還有未排除的刻度。試試更窄的區間。",
    other: "這一對還不符合任務，對照兩筆數值與條件。",
    unseen: "目前設定尚未量測。",
    edge: "端點缺少一側的證據。",
    adjacent: "還需要這個刻度左右兩側的相鄰讀數。",
    slope: "還有更合適的極值，沿著讀數變化繼續找。",
    constraints: "尚未同時滿足條件。保留一個設定，再改另一個。",
    low: "讀數偏低。", high: "讀數偏高。"
  };
  const lesson = new Map(catalog.map((row, i) => [row[0], { title:row[1], unit:row[2], topic:row[3], no:i+1 }]));
  function el(tag, cls, parent, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.append(n);
    return n;
  }
  function link(parent, cls, label, url) {
    const n = el("a", cls, parent, label);
    n.href = url;
    return n;
  }
  function button(parent, cls, label, fn, name) {
    const b = el("button", cls, parent, label);
    b.type = "button";
    if (name) b.dataset.action = name;
    b.addEventListener("click",fn);
    return b;
  }
  const pressed = (b,on) => b.setAttribute("aria-pressed",String(on));
  const pad = n => String(n).padStart(3,"0");
  const storeKey = (m,free) => "probe-v1-" + (free ? "try-" : "run-") + m.id;
  let volatile = false;
  const memory = new Map();
  function load(m,free) {
    const k = storeKey(m,free);
    let value = memory.get(k);
    try { if (!volatile) value = JSON.parse(localStorage.getItem(k)); } catch { volatile = true; }
    const s = restore(m,value);
    if (free) s.done = false;
    return s;
  }
  function raw(k) {
    try { return volatile ? null : localStorage.getItem(k); }
    catch { volatile=true;return null; }
  }
  const storageWarning = "本次紀錄只保留在這個分頁，關閉或重整前請複製。";
  let find = "", type = "", unit = "", todo = false, paused = false;
  let cleanup;
  function modes(heading,origin,mode) {
    const routes=el("div","modes",heading);
    for(const [key,t] of [["studio","動手實作"],["try","自由探索"],["challenge","任務挑戰"],["teach","課堂演示"],["demo","示範節點"]]){
      const a=link(routes,"",t,origin+(key==="try"?"":"/"+key));
      if(mode===key)a.setAttribute("aria-current","page");
    }
  }
  function library(studio) {
    document.title = "物理實驗室｜專題任務";
    const solved = new Set([...cases.values()].filter(m=>studio?
      kit.studio.labs.has(m.id)&&kit.studio.load(kit.studio.labs.get(m.id)).proof:load(m,false).done).map(m=>m.id));
    const head = el("section","intro",root);
    const left = el("div","",head);
    el("p","kicker",left,"FIELD LAB  /  01 — 12");
    el("h1","",left,"專題任務館");
    el("p","muted",left,studio?"移動圖上的器材，觀察結果，再想下一步。":"先試出規律，再用自己的量測紀錄過關。");
    const tabs=el("div","modes switcher",left);
    const work=link(tabs,"","動手實作","#list"), data=link(tabs,"","量測任務","#measurements");
    (studio?work:data).setAttribute("aria-current","page");
    const right = el("div","tally",head);
    el("strong","",right,solved.size+" / "+cases.size);
    el("span","",right,"已完成的任務");
    if (volatile) el("p","warning",root,storageWarning);
    const tools = el("div","filters",root);
    const search = el("input","",tools);
    search.type = "search"; search.value = find;
    search.placeholder = "搜尋實驗、情境或物理量";
    search.setAttribute("aria-label",search.placeholder);
    function select(label, pairs, val, on) {
      const select = el("select","",tools);
      select.setAttribute("aria-label",label);
      for (const [v,t] of [["",label],...pairs]) el("option","",select,t).value = v;
      select.value = val;
      select.onchange = () => { on(select.value); results(); };
    }
    const units = [...new Set(catalog.map(a=>a[2]))];
    select("全部單元",units.map(t=>[t,t]),unit,t=>unit=t);
    if(!studio)select("全部玩法",Object.entries(labels),type,t=>type=t);
    const remain = button(tools,"chip","未完成",()=>{todo=!todo; results();});
    const count = el("p","muted results",root); count.setAttribute("role","status");
    const lists = el("div","topics",root);
    function results() {
      pressed(remain,todo);
      cleanup?.();lists.replaceChildren();
      const rows = catalog.filter(([id])=>{
        const m=cases.get(id), item=lesson.get(id);
        const spec=studio?kit.studio.labs.get(id):null;
        return m && (!studio||spec) && (!unit || item.unit === unit) && (studio || !type || m.kind === type) && (!todo || !solved.has(id)) &&
          [id,pad(item.no),item.title,item.unit,m.title,m.story,m.x,...m.y,m.goal,spec?.title,spec?.goal,...(spec?.stages||[]).map(p=>p.goal)].join(" ").toLowerCase().includes(find.trim().toLowerCase());
      });
      count.textContent = rows.length+" / "+cases.size;
      if (!rows.length) {
        button(lists,"primary","清除篩選",()=>{find=type=unit="";todo=false;route();});
        return;
      }
      for (const topic of units) {
        const group=rows.filter(a=>a[2]===topic);
        if (!group.length) continue;
        const section=el("section","unit",lists);
        el("h2","",section,topic);
        const grid=el("div","deck",section);
        for (const [id] of group) {
          const m=cases.get(id), info=lesson.get(id);
          const spec=studio?kit.studio.labs.get(id):null;
          const a=link(grid,"ticket",null,"#"+id+(studio?"/studio":""));
          a.dataset.kind=m.kind;
          const tag=el("div","row",a);
          el("span","tag",tag,studio?info.title:labels[m.kind]);
          el("span","serial",tag,solved.has(id) ? "✓ "+pad(info.no) : pad(info.no));
          if(studio)el("div","preview",a).dataset.preview=id;
          el("h3","",a,studio?spec.title:m.title);
          if(!studio)el("p","muted",a,info.title);
          if(spec?.stages)el("div","entry-stages",a,spec.stages.length+" 個階段 · "+"先找證據，再挑戰");
          el("p","question",a,studio?spec.stages?.[0].goal||spec.goal:m.goal);
        }
      }
      if(studio)cleanup=kit.studio.previews(lists);
    }
    search.oninput=()=>{find=search.value;results();};
    results();
  }
  function start(m,mode) {
    const free=mode==="try", teacher=mode==="teach", dual=two(m);
    const info=lesson.get(m.id), blind=m.kind==="B", rank=m.kind==="S";
    const pair=m.kind==="P" || m.kind==="T";
    const selectRows=!free && (pair || rank);
    const origin="#"+m.id;
    let s=teacher ? fresh(m) : load(m,free), msg="", warn=false, hint=false, reset=false;
    const storage=storeKey(m,free);
    let revision=teacher?null:raw(storage);
    if (free && !s.rows.length && !revision && !memory.has(storage)) s.v=0;
    document.title=m.title+" · "+info.title;
    const top=el("div","breadcrumb",root);
    link(top,"back","‹  專題任務館","#measurements");
    el("span","topic",top,pad(info.no)+"  /  "+info.unit+"  /  "+info.title);
    const wrap=el("article","mission",root);wrap.dataset.kind=m.kind;
    const header=el("div","heading",wrap);
    const name=el("div","",header);
    el("span","tag",name,labels[m.kind]);
    el("h1","",name,m.title);
    modes(header,origin,mode);
    el("p","story",wrap,m.story);
    const prompt=el("p","mobile-goal",wrap,m.goal);
    const conflict=el("div","warning conflict",wrap);
    conflict.hidden=true; conflict.setAttribute("role","alert");
    el("span","",conflict,"另一分頁已更新進度。此頁暫停儲存，請先下載想保留的紀錄。");
    button(conflict,"chip","載入最新進度",route,"reload");
    const work=el("div","work",wrap), bench=el("section","bench",work), side=el("section","side",work);
    const bottom=el("section","log",wrap);
    const foot=el("footer","",wrap);
    link(foot,"","回原實驗操作 ↗","index.html#"+m.id+"?step=try&explore=1");
    link(foot,"","課程關卡 ↗","duo/index.html#"+m.id);
    const nfo=el("span","muted",foot,teacher?"課堂演示不儲存紀錄。":"專題進度獨立儲存在此瀏覽器。");
    const data = k=>read(m,s.v,k);
    const names = r=>m.xs[r.i].text+(dual?" · "+m.zs[r.j].text:"");
    const values = r=>m.y.map((y,i)=>y+" "+r.values[i]).join("  ·  ");
    const labeled = r=>m.x+" "+m.xs[r.i].text+(dual?"  ·  "+m.z+" "+m.zs[r.j].text:"");
    const print = r=>labeled(r)+"  →  "+values(r);
    const choose = (i,j) => {
      if (s.done) return;
      s.cursor=key(m,i,j);msg="";warn=false;paint();
    };
    function save() {
      if (teacher) return;
      const next=JSON.stringify(s);
      const other=raw(storage);
      if(!volatile && other!==revision) { conflict.hidden=false;return; }
      if(!volatile && next===revision)return;
      memory.set(storage,s);
      if(!volatile) {
        try { localStorage.setItem(storage,next);revision=next; } catch { volatile=true; }
      }
      if(volatile) nfo.textContent=storageWarning;
    }
    function play(k) {
      if (s.done) return;
      s.cursor=k;
      if (selectRows) {
        const at=s.pick.indexOf(k);
        if (at>=0) s.pick.splice(at,1);
        else { if(pair&&s.pick.length===2)s.pick.shift();s.pick.push(k); }
      }
      msg="";warn=false;paint();
    }
    function focus(name) {
      const target=wrap.querySelector('[data-action="'+name+'"]:not(:disabled)');
      target?.focus({preventScroll:true});
    }
    function announce(text) { live.textContent=text; }
    function take() {
      if (!record(s,s.cursor)) return;
      const r=data(s.cursor);warn=false;
      if(selectRows&&pair) { if(s.pick.length===2)s.pick.shift();s.pick.push(s.cursor); }
      msg=print(r); announce(msg);
      if(!free && rank && s.rows.length===m.xs.length) s.pick=[];
      paint();
      focus("axis-x-"+r.i);
    }
    function verify() {
      const result=grade(m,s);
      if (result==="won") {
        s.done=true;msg="";warn=false;hint=false;
        announce(m.why);
        paint();side.querySelector("h2").focus({preventScroll:true});
        if(matchMedia("(max-width: 760px)").matches)side.scrollIntoView({block:"nearest"});
        return;
      }
      warn=true;msg=errors[result];
      if (result==="excluded") {
        const k=s.rows.find(k=>data(k).values[0]!==read(m,s.pick[0],k).values[0]);
        msg+=" "+print(data(k))+"  ≠  "+read(m,s.pick[0],k).values[0];
      }
      if (result==="inversion") {
        const i=s.pick.findIndex((k,i)=>i>0&&data(k).ys[0]<data(s.pick[i-1]).ys[0]);
        msg+="  "+names(data(s.pick[i-1]))+" → "+names(data(s.pick[i]));
      }
      announce(msg);paint();
    }
    function dial(parent, label, arr, index, name, on) {
      const group=el("fieldset","dial",parent);
      el("legend","",group,label);
      const tray=el("div","keys",group);
      arr.forEach((v,i)=>{
        const b=button(tray,"key",v.text,()=>on(i),"axis-"+name+"-"+i);
        pressed(b,index===i);
        b.addEventListener("keydown",e=>{
          if(!["ArrowUp","ArrowLeft","ArrowDown","ArrowRight"].includes(e.key)) return;
          e.preventDefault();
          const next=Math.min(arr.length-1,Math.max(0,i+(/Left|Up/.test(e.key)?-1:1)));
          on(next);focus("axis-"+name+"-"+next);
        });
      });
    }
    let chartView=false;
    function paint() {
      kit.art.stop();
      prompt.hidden=s.done;
      const previous=document.activeElement?.dataset.action;
      const chartScroll=bench.querySelector(".matrix-wrap,.chart")?.scrollLeft||0;
      const scroll=bottom.querySelector(".records")?.scrollTop||0;
      bench.replaceChildren();side.replaceChildren();bottom.replaceChildren();
      save();
      const r=data(s.cursor), measured=s.rows.includes(s.cursor);
      const show=free||measured, out=el("div","readings",bench);
      m.y.forEach((name,i)=>{
        const meter=el("div","meter",out);
        el("span","muted",meter,name);
        el("strong","digit",meter,show?r.values[i]:"—");
      });
      if (m.kind==="R"&&!free) {
        const target=el("div","meter target",out);
        el("span","muted",target,"指定讀數");
        el("strong","digit",target,format(m.rule[s.v]));
      }
      if (blind&&!free) {
        const hidden=el("div","meter target",out);
        el("span","muted",hidden,m.z);
        el("strong","digit",hidden,s.done?m.zs[s.v].text:"?");
      }
      const hasScene=kit.art.scenes.has(m.id);
      if (hasScene) {
        const nav=el("div","scene-modes",bench);
        const button1=button(nav,"link","物理示意",()=>{chartView=false;paint();},"diagram");
        const button2=button(nav,"link","數據比較",()=>{chartView=true;paint();},"chart");
        pressed(button1,!chartView);pressed(button2,chartView);
        if (!chartView&&show&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
          button(nav,"link pause",paused?"播放":"暫停",()=>{paused=!paused;paint();},"pause");
        }
      }
      if (hasScene&&!chartView){
        const display=el("div","display",bench);
        if (show) {
          kit.art.show(display,m,r,paused);
          display.setAttribute("role","img");
          display.setAttribute("aria-label",m.title+" · "+print(r));
        } else {
          const overlay=el("div","covered",display);
          el("span","",overlay,"＋");
          el("span","",overlay,"選好條件後，按量測觀察結果。");
        }
        el("p","caption",bench,show?labeled(r):"量測前隱藏結果");
      }else {
        const chart=el("div","plot",bench);
        kit.plot(chart,m,s,free,choose);
        chart.querySelector(".matrix-wrap,.chart").scrollLeft=chartScroll;
      }
      const controls=el("div","controls",bench);
      if (!s.done) {
        if (blind&&free) dial(controls,m.z,m.zs,s.v,"v",i=>{
          if (s.v===i) return;
          s=fresh(m,i);s.cursor=r.i;msg="";warn=false;paint();
        });
        dial(controls,m.x,m.xs,r.i,"x",i=>choose(i,r.j));
        if (dual) dial(controls,m.z,m.zs,r.j,"z",j=>choose(r.i,j));
        const action=button(controls,"primary fire",measured ? "已量過這組設定" : free?"記下這筆讀數":"量測這組設定",take,"measure");
        action.disabled=measured;
      } else {
        el("p","headline",controls,m.why);
      }
      const line=el("div","row",side);
      el("span","tag",line,s.done?"✓ 已驗證":free?"自由探索":teacher?"課堂演示":"任務挑戰");
      el("span","serial",line,s.rows.length+" / "+count(m));
      const header=el("h2","",side,s.done?"證據成立":m.goal);
      header.tabIndex=-1;
      if (s.done) {
        el("p","muted",side,m.goal);
        if(blind)el("strong","solution",side,m.z+"  "+m.zs[s.v].text);
        let proof=s.pick;
        if(blind)proof=s.rows;
        if(!proof.length)proof=m.kind==="E"?[s.cursor-1,s.cursor,s.cursor+1]:[s.cursor];
        const summary=el("ul","proof",side);
        proof.forEach(k=>el("li","",summary,print(data(k))));
        if(!teacher){
          const next=catalog.slice(info.no).concat(catalog.slice(0,info.no-1)).map(([id])=>cases.get(id)).find(n=>n&&!load(n,false).done);
          if(next)link(side,"primary",next.title+"  →","#"+next.id);
        }
      } else {
        el("p","muted",side,free ?
          (blind?"調整已知參數，觀察讀數如何改變。更換樣本會清空練習紀錄，挑戰時將隱藏參數。":
            "調整刻度，讀數會即時更新。記下幾組結果後試著挑戰，兩邊的紀錄分開保留。") : tips[m.kind]);
        if (free) {
          link(side,"primary proceed","進入挑戰 →",origin+"/challenge");
        } else {
          if (blind) {
            dial(side,m.z,m.zs,s.pick[0],"candidate",i=>{s.pick=[i];msg="";warn=false;paint();});
          } else if(selectRows){
            const box=el("div","selection",side);
            const full=!rank||s.rows.length===m.xs.length;
            if(!full) el("p","muted",box,"待測項目");
            const slots=el("div","keys",box);
            if(!full) m.xs.forEach((o,i)=>{if(!s.rows.includes(i))button(slots,"chip",o.text,()=>choose(i,0),"unread-"+i);});
            else {
              for (const k of s.rows) {
                const d=data(k),pos=s.pick.indexOf(k);
                const b=button(slots,"chip evidence",(pos<0?"":(pos+1)+" · ")+names(d)+" → "+d.values[0],()=>play(k),"pick-"+k);
                pressed(b,pos>=0);
              }
              if(s.pick.length){
                if(rank)el("p","order",box,s.pick.map(k=>names(data(k))).join(" → "));
                button(box,"link","清除選取",()=>{s.pick=[];msg="";paint();},"clear");
              }
            }
          }
          if(dual&&measured&&m.kind==="R") {
            el("p","offset",side,"差值");
            el("strong","difference",side,format(Number(r.values[0])-Number(format(m.rule[s.v]))));
          }
          const check=button(side,"primary verify",selectRows?"驗證選取結果":blind?"驗證推論":"送出目前設定",verify,"verify");
          check.disabled=!s.rows.length;
        }
        if(msg) el("p",warn?"warning":"last",side,msg);
        if(hint) el("p","hint",side,m.hint);
        const note=button(side,"link",hint?"收起線索":"看一個線索",()=>{hint=!hint;paint();if(hint)announce(m.hint);},"hint");
        note.setAttribute("aria-expanded",String(hint));
      }
      const actions=el("div","small-actions",side);
      if(reset){
        el("span","",actions,"清除此輪紀錄？");
        button(actions,"chip","取消",()=>{reset=false;paint();focus("reset");},"cancel");
        button(actions,"chip","確定重做",()=>{
          const n=variants(m);s=fresh(m,n>1?(s.v+1+Math.floor(Math.random()*(n-1)))%n:0);
          reset=false;hint=false;msg="";warn=false;paint();focus("axis-x-0");
        },"confirm");
      } else button(actions,"link",(variants(m)>1&&!free)?"換一題":"重新開始",()=>{reset=true;paint();focus("cancel");},"reset");
      const head=el("div","row",bottom);
      el("h2","",head,"量測紀錄");
      if(!s.rows.length) {
        el("p","muted",bottom,"每組設定只記一次。");
      } else {
        const exportText=[m.title,m.story,m.goal,...s.rows.map(k=>print(data(k)))];
        if(blind&&(free||s.done)) exportText.push(m.z+" "+m.zs[s.v].text);
        if(s.done) exportText.push(m.why);
        const saveLink=link(head,"chip","下載紀錄","data:text/plain;charset=utf-8,"+encodeURIComponent(exportText.join("\n")));
        saveLink.download=m.id+"-"+mode+".txt";
        const list=el("div","records",bottom);
        const table=el("table","",list), th=el("tr","",el("thead","",table));
        for(const t of ["#",m.x,...(dual?[m.z]:[]),...m.y]) el("th","",th,t).scope="col";
        const body=el("tbody","",table);
        s.rows.slice().reverse().forEach((k,i)=>{
          const d=data(k),line=el("tr","",body),cell=el("td","",line);
          const active=selectRows?s.pick.includes(k):k===s.cursor;
          if(active)line.className="selected";
          if(!s.done) {
            const pos=s.pick.indexOf(k);
            const b=button(cell,"chip",selectRows?(pos>=0?"✓ "+(pos+1):"+"):"↶ "+(s.rows.length-i),()=>{
              if(rank&&s.rows.length!==count(m))choose(k,0);else play(k);
            },"row-"+k);
            b.setAttribute("aria-label",(selectRows?"選取":"回看")+" "+print(d));pressed(b,active);
          } else cell.textContent=String(s.rows.length-i);
          el("td","",line,m.xs[d.i].text);
          if(dual)el("td","",line,m.zs[d.j].text);
          d.values.forEach(v=>el("td","",line,v));
        });
        list.scrollTop=scroll;
      }
      if(previous)focus(previous);
    }
    paint();
  }
  function route() {
    cleanup?.();cleanup=null;kit.art.stop();
    const [id,part]=location.hash.slice(1).split("/");
    const m=cases.get(id);
    const mode=["challenge","teach"].includes(part)?part:"try";
    lang.href=(ja?"../":"ja/")+"missions.html"+(m||id==="measurements"?location.hash:"#list");
    lang.textContent=ja?"\u7e41\u9ad4\u4e2d\u6587":"\u65e5\u672c\u8a9e";
    lang.lang=ja?"zh-Hant":"ja";
    root.replaceChildren();
    if(m && (part==="studio"||part==="demo") && kit.studio.labs.has(id)){
      cleanup=kit.studio.mount({root,live,info:lesson.get(id),spec:kit.studio.labs.get(id),
        teacher:part==="demo",el,button,link,route,modes,storageWarning});
    }else if(m)start(m,mode);else library(id!=="measurements");
    root.focus({preventScroll:true});window.scrollTo(0,0);
  }
  window.addEventListener("hashchange",route);
  window.addEventListener("pageshow",e=>{if(e.persisted)route();});
  route();
})(window.ProbeLab);
