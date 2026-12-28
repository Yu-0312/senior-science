(function (kit) {
  "use strict";
  const { cases, catalog, two, variants, count, key, read, format, fresh, record, grade, restore } = kit;
  const root = document.getElementById("workspace"), live = document.getElementById("live");
  const lang = document.getElementById("language"), ja = document.documentElement.lang === "ja";
  const labels = {
    B: "未知量の特定", D: "二条件の設計", R: "測定値の再現",
    E: "極値の探索", T: "境界の探索", S: "測定と並べ替え", P: "証拠のペア"
  };
  const tips = {
    B: "２回以上測り、全ての測定値と一致する候補を一つに絞ろう。",
    D: "２通り以上測り、条件を同時に満たす記録を一つ選ぼう。",
    R: "２通り以上測り、指定値を再現した設定を提出しよう。",
    E: "極値とその両隣を測ってから、極値を選ぼう。",
    T: "境界を挟んで隣り合う測定値を２つ選ぼう。",
    P: "記録から課題に合う２つを選ぼう。",
    S: "全てを測り、値が小さい順に記録を選ぼう。"
  };
  const errors = {
    empty: "設定を選び、まず測定しよう。",
    few: "比較のため別の設定でもう一度測ろう。",
    guess: "候補を一つ選ぼう。",
    ambiguous: "まだ複数の候補が残っている。区別できる条件を試そう。",
    excluded: "予想と測定値が合わない。",
    measureAll: "未測定の項目を測ろう。",
    sequence: "測定値に従い最後まで並べよう。",
    inversion: "隣り合う値が逆の箇所がある。小さい順に並べよう。",
    pair: "記録から２つ選ぼう。",
    side: "この２点は境界の同じ側。反対側の結果を探そう。",
    between: "２点の間にはまだ目盛りがある。範囲を狭めよう。",
    other: "この組はまだ条件を満たさない。２つの値と条件を見直そう。",
    unseen: "現在の設定をまだ測定していない。",
    edge: "端では片側の証拠が足りない。",
    adjacent: "この目盛りの両隣の測定値が必要だ。",
    slope: "より適した極値がある。値の変化を追ってみよう。",
    constraints: "全ての条件を満たしていない。一方を固定して他方を変えよう。",
    low: "値が低すぎる。", high: "値が高すぎる。"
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
  const storageWarning = "記録はこのタブだけに残る。閉じたり更新したりする前にコピーしておこう。";
  let find = "", type = "", unit = "", todo = false, paused = false;
  let cleanup;
  function modes(heading,origin,mode) {
    const routes=el("div","modes",heading);
    for(const [key,t] of [["studio","手を動かす"],["try","自由探究"],["challenge","課題に挑む"],["teach","授業で実演"],["demo","実演ステップ"]]){
      const a=link(routes,"",t,origin+(key==="try"?"":"/"+key));
      if(mode===key)a.setAttribute("aria-current","page");
    }
  }
  function library(studio) {
    document.title = "物理実験室｜探究ミッション";
    const solved = new Set([...cases.values()].filter(m=>studio?
      kit.studio.labs.has(m.id)&&kit.studio.load(kit.studio.labs.get(m.id)).proof:load(m,false).done).map(m=>m.id));
    const head = el("section","intro",root);
    const left = el("div","",head);
    el("p","kicker",left,"FIELD LAB  /  01 — 12");
    el("h1","",left,"探究ミッション一覧");
    el("p","muted",left,studio?"図の器具を動かし、結果を見て次の手を考えよう。":"法則を探し、自分で測った記録を使って課題を解こう。");
    const tabs=el("div","modes switcher",left);
    const work=link(tabs,"","手を動かす","#list"), data=link(tabs,"","測定ミッション","#measurements");
    (studio?work:data).setAttribute("aria-current","page");
    const right = el("div","tally",head);
    el("strong","",right,solved.size+" / "+cases.size);
    el("span","",right,"達成した課題");
    if (volatile) el("p","warning",root,storageWarning);
    const tools = el("div","filters",root);
    const search = el("input","",tools);
    search.type = "search"; search.value = find;
    search.placeholder = "実験・場面・物理量を検索";
    search.setAttribute("aria-label",search.placeholder);
    function select(label, pairs, val, on) {
      const select = el("select","",tools);
      select.setAttribute("aria-label",label);
      for (const [v,t] of [["",label],...pairs]) el("option","",select,t).value = v;
      select.value = val;
      select.onchange = () => { on(select.value); results(); };
    }
    const units = [...new Set(catalog.map(a=>a[2]))];
    select("すべての単元",units.map(t=>[t,t]),unit,t=>unit=t);
    if(!studio)select("全タイプ",Object.entries(labels),type,t=>type=t);
    const remain = button(tools,"chip","未達成",()=>{todo=!todo; results();});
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
        button(lists,"primary","絞り込みを解除",()=>{find=type=unit="";todo=false;route();});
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
          if(spec?.stages)el("div","entry-stages",a,spec.stages.length+" 段階 · "+"証拠を集めてから挑戦");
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
    link(top,"back","‹  探究ミッション一覧","#measurements");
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
    el("span","",conflict,"別のタブで進捗が更新されたため保存を停止しました。必要な記録を先にダウンロードしてください。");
    button(conflict,"chip","最新の進捗を読み込む",route,"reload");
    const work=el("div","work",wrap), bench=el("section","bench",work), side=el("section","side",work);
    const bottom=el("section","log",wrap);
    const foot=el("footer","",wrap);
    link(foot,"","元の実験を開く ↗","index.html#"+m.id+"?step=try&explore=1");
    link(foot,"","コースのステージ ↗","duo/index.html#"+m.id);
    const nfo=el("span","muted",foot,teacher?"授業での実演記録は保存されない。":"探究の進捗はこのブラウザ内に保存される。");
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
        el("span","muted",target,"指定値");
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
        const button1=button(nav,"link","現象の模式図",()=>{chartView=false;paint();},"diagram");
        const button2=button(nav,"link","データの比較",()=>{chartView=true;paint();},"chart");
        pressed(button1,!chartView);pressed(button2,chartView);
        if (!chartView&&show&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
          button(nav,"link pause",paused?"再生":"一時停止",()=>{paused=!paused;paint();},"pause");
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
          el("span","",overlay,"条件を決めて測定し、結果を観察しよう。");
        }
        el("p","caption",bench,show?labeled(r):"測定前は結果を非表示");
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
        const action=button(controls,"primary fire",measured ? "この設定は測定済み" : free?"測定値を記録":"この設定を測定",take,"measure");
        action.disabled=measured;
      } else {
        el("p","headline",controls,m.why);
      }
      const line=el("div","row",side);
      el("span","tag",line,s.done?"✓ 検証済み":free?"自由探究":teacher?"授業で実演":"課題に挑む");
      el("span","serial",line,s.rows.length+" / "+count(m));
      const header=el("h2","",side,s.done?"証拠を確認":m.goal);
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
          (blind?"条件と測定値の関係を見よう。試料を変えると練習の記録はリセットされる。課題ではパラメータが隠れる。":
            "目盛りを変えると測定値が変わる。記録を取り、課題に進もう。練習と課題の記録は別々に残る。") : tips[m.kind]);
        if (free) {
          link(side,"primary proceed","課題へ進む →",origin+"/challenge");
        } else {
          if (blind) {
            dial(side,m.z,m.zs,s.pick[0],"candidate",i=>{s.pick=[i];msg="";warn=false;paint();});
          } else if(selectRows){
            const box=el("div","selection",side);
            const full=!rank||s.rows.length===m.xs.length;
            if(!full) el("p","muted",box,"未測定項目");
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
                button(box,"link","選択を解除",()=>{s.pick=[];msg="";paint();},"clear");
              }
            }
          }
          if(dual&&measured&&m.kind==="R") {
            el("p","offset",side,"差分");
            el("strong","difference",side,format(Number(r.values[0])-Number(format(m.rule[s.v]))));
          }
          const check=button(side,"primary verify",selectRows?"選択結果を検証":blind?"仮説を検証":"この設定で検証",verify,"verify");
          check.disabled=!s.rows.length;
        }
        if(msg) el("p",warn?"warning":"last",side,msg);
        if(hint) el("p","hint",side,m.hint);
        const note=button(side,"link",hint?"ヒントを閉じる":"ヒントを見る",()=>{hint=!hint;paint();if(hint)announce(m.hint);},"hint");
        note.setAttribute("aria-expanded",String(hint));
      }
      const actions=el("div","small-actions",side);
      if(reset){
        el("span","",actions,"今回の記録を消去しますか？");
        button(actions,"chip","キャンセル",()=>{reset=false;paint();focus("reset");},"cancel");
        button(actions,"chip","やり直す",()=>{
          const n=variants(m);s=fresh(m,n>1?(s.v+1+Math.floor(Math.random()*(n-1)))%n:0);
          reset=false;hint=false;msg="";warn=false;paint();focus("axis-x-0");
        },"confirm");
      } else button(actions,"link",(variants(m)>1&&!free)?"別の問題":"やり直す",()=>{reset=true;paint();focus("cancel");},"reset");
      const head=el("div","row",bottom);
      el("h2","",head,"測定の記録");
      if(!s.rows.length) {
        el("p","muted",bottom,"各設定につき１回だけ記録する。");
      } else {
        const exportText=[m.title,m.story,m.goal,...s.rows.map(k=>print(data(k)))];
        if(blind&&(free||s.done)) exportText.push(m.z+" "+m.zs[s.v].text);
        if(s.done) exportText.push(m.why);
        const saveLink=link(head,"chip","記録を保存","data:text/plain;charset=utf-8,"+encodeURIComponent(exportText.join("\n")));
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
            b.setAttribute("aria-label",(selectRows?"選択":"再表示")+" "+print(d));pressed(b,active);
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
    lang.textContent=ja?"中国語（繁体字）":"中文";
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
