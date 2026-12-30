/* Optional comparisons on a measurement bench. The controls never take a
   reading, choose an instrument setting, or submit the pupil's hypothesis. */
(function(kit){
  "use strict";
  const B=kit.inquiry;
  B.ideas=function({m,via,teacher,embedded,lesson,host,el,link,status,save}){
    const own=B.paths?.get(m.id);
    if(!own)return null;
    const title=id=>{
      const item=lesson.get(id);
      return String(item.no).padStart(3,"0")+"  "+item.title;
    };
    const route=(id,source)=>"#"+id+(teacher?"/teach":"/challenge")+"/board/from-"+source;
    const target=title(own.to);
    const origin=via&&B.question(m,via)?via:null;
    host.id="idea-book";
    host.setAttribute("aria-label",teacher?"問問全班":"預測與對照");
    const axis=m.x+(kit.two(m)?" · "+m.z:"")+"  →  "+m.y.join(" · ");
    const prompt=source=>source===m.id?"本題預測":title(source);
    const at=source=>B.question(m,source);
    let state,current,details,count,complete,working;
    function preview(s,source){
      const q=at(source),note=s.thoughts?.find(item=>item.source===source);
      return {q,note,rows:s.rows.length?B.examples(m,s,q):[]};
    }
    function open(s,keep){
      const measured=s.rows.length>0,phase=measured?"after":"before";
      const source=current,{q,note,rows}=preview(s,source);
      const show=teacher||!measured||current!==m.id;
      const subject=teacher?"問問全班":!measured?"先預測":note?.before?"對照預測":"對照讀數";
      let action=teacher?"看條件":!measured?(note?.before?"修改想法":"寫下想法"):note?.after?"回看筆記":"看證據";
      host.replaceChildren();
      details=el("details","idea-panel",host);
      details.open=keep;
      const summary=el("summary","",details);
      summary.dataset.action="idea-toggle";
      const line=el("span","idea-line",summary);
      el("strong","",line,subject);
      if(current!==m.id)el("small","",line,"延伸提問"+" · "+String(lesson.get(current).no).padStart(3,"0"));
      else if(!teacher&&!measured)el("small","",line,"選填，不計分");
      const edit=el("span","idea-action",line);
      details.ontoggle=()=>{edit.textContent=details.open?"收起":action;};
      details.ontoggle();
      if(show)el("span","idea-question",summary,q.ask);
      const quote=show?null:el("span","idea-quote",summary);
      const body=el("div","idea-body",details);
      const sources=[...new Set([m.id,origin,...(s.thoughts||[]).map(e=>e.source)].filter(Boolean))];
      if(!teacher&&sources.length>1){
        const select=el("select","idea-select",body);
        select.setAttribute("aria-label","切換要對照的提問");
        for(const source of sources){
          const option=el("option","",select,prompt(source));
          option.value=source;option.selected=source===current;
        }
        select.onchange=()=>{
          current=select.value;open(s,true);
          host.querySelector("select")?.focus({preventScroll:true});
        };
      }
      if(!show)el("p","idea-question",body,q.ask);
      if(note?.before&&measured&&!teacher){
        const original=el("div","idea-original",body);
        el("b","",original,"原來的想法");
        el("p","",original,note.before);
      }
      if(measured||teacher){
        el("strong","idea-sub",body,"可以這樣比");
        el("p","idea-axis",body,axis);
        const list=el("ol","idea-samples",body);
        for(const row of measured?rows:B.examples(m,s,q)){
          const item=el("li",row.values?"observed":"",list);
          el("span","",item,row.condition);
          const end=el("span","",item);
          if(row.values){
            el("small","",end,"#"+row.number);
            el("b","",end,row.values.join(" · "));
          }else el("span","",end,"尚未記錄");
        }
        if(!teacher&&s.done&&rows.some(row=>!row.values)){
          const replay=link(body,"idea-retry","去自由探索再試 →","#"+m.id+(current!==m.id?"/try/from-"+current:""));
          if(embedded){replay.href="missions.html"+replay.hash;replay.target="_blank";replay.rel="noopener";}
        }
      }
      if(teacher)return;
      const label=el("label","idea-write",body);
      const hint=measured?(note?.before?"哪些讀數讓你確認或改變想法？":"哪兩個條件值得比較？你注意到什麼？"):"你預測會怎樣？為什麼？";
      el("span","",label,hint);
      const field=el("textarea","",label);
      field.dataset.action="idea-"+phase;
      field.maxLength=180;field.rows=2;
      field.value=note?.[phase]||"";
      field.placeholder=measured?"我觀察到……":"我猜……";
      const feedback=el("div","idea-status",body);
      const message=el("span","",feedback),counter=el("span","",feedback);
      message.id="idea-policy";message.setAttribute("role","status");
      field.setAttribute("aria-describedby",message.id);
      function update(){
        const state=status();
        const policy=state==="stale"?"其他分頁已更新，請先下載這份筆記。":
          state==="temporary"?"只保留在這個分頁，重整前請下載。":
          measured?"只存在這台裝置":"選填，自動存於本機。記下第一筆後就不能修改預測。";
        if(message.textContent!==policy)message.textContent=policy;
        feedback.classList.toggle("unsaved",state!=="saved");
        counter.textContent=field.value.length+" / 180";
        action=measured?(field.value.trim()?"回看筆記":"看證據"):(field.value.trim()?"修改想法":"寫下想法");
        if(quote)quote.textContent=note?.before||B.writing(field.value).trim();
      }
      update();
      field.oninput=()=>{
        if(s!==state||source!==current||!B.write(m,s,source,phase,field.value))return;
        save();update();
      };
      field.onkeydown=e=>{
        if(e.key!=="Escape"||e.isComposing||e.keyCode===229)return;
        e.stopPropagation();e.preventDefault();details.open=false;summary.focus({preventScroll:true});
      };
    }
    function paint(s){
      if(state===s&&count===s.rows.length&&complete===s.done&&working===s.opened)return;
      const keep=state===s&&details?.open&&working===s.opened&&!s.done&&(teacher||count>0);
      if(s!==state)current=origin||(s.thoughts?.some(t=>t.source===m.id)?m.id:s.thoughts?.[0]?.source)||m.id;
      state=s;count=s.rows.length;complete=s.done;working=s.opened;
      open(s,!!keep);
    }
    function recall(){
      details.open=true;
      details.querySelector("summary").focus({preventScroll:true});
      host.scrollIntoView({block:host.offsetHeight>innerHeight-24?"start":"center"});
    }
    function bridge(parent){
      const href=route(own.to,m.id);
      const next=link(parent,"idea-next",null,(embedded?"missions.html":"")+href);
      if(embedded){next.target="_blank";next.rel="noopener";}
      const top=el("span","idea-where",next);
      const image=el("img","",top);
      image.alt="";image.width=88;image.height=44;image.loading="lazy";image.decoding="async";
      image.onerror=()=>image.remove();
      image.src=window.PhysicsLabSite.artwork(own.to);
      const place=el("span","",top);
      const revisit=origin===own.to;
      el("small","",place,teacher?"延伸討論":revisit?"回到上一個實驗":"換個實驗試試");
      el("strong","",place,target);
      el("span","idea-bridge",next,own.bridge);
      el("span","idea-go",next,teacher?"開啟課堂演示 →":revisit?"換個角度再比較 →":"帶著問題去量測 →");
    }
    function paper(s){
      const records=teacher?[]:(s.thoughts||[]).map(item=>{
        const {q,rows}=preview(s,item.source);
        return {...item,ask:q.ask,rows:rows.filter(row=>row.number).map(row=>"#"+row.number+"  "+row.condition+"  →  "+row.values.join(" · "))};
      });
      return {ask:at(current).ask,records,axis,target,bridge:own.bridge};
    }
    function append(s,lines){
      const report=paper(s);
      if(teacher)lines.push("問問全班",report.ask);
      for(const item of report.records){
        lines.push(item.ask);
        if(item.before)lines.push("原來的想法",item.before);
        if(item.rows.length)lines.push(report.axis,...item.rows);
        if(item.after)lines.push("量測後的發現",item.after);
      }
      if(s.done||teacher)lines.push("延伸討論",target,own.bridge);
    }
    return {paint,bridge,paper,append,recall};
  };
})(window.ProbeLab);
