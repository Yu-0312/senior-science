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
    host.setAttribute("aria-label",teacher?"クラスへの問い":"予想と比較");
    const axis=m.x+(kit.two(m)?" · "+m.z:"")+"  →  "+m.y.join(" · ");
    const prompt=source=>source===m.id?"この実験の予想":title(source);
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
      const subject=teacher?"クラスへの問い":!measured?"まず予想":note?.before?"予想と比較":"測定値を比べる";
      let action=teacher?"条件を見る":!measured?(note?.before?"書き直す":"予想を書く"):note?.after?"メモを見る":"記録を見る";
      host.replaceChildren();
      details=el("details","idea-panel",host);
      details.open=keep;
      const summary=el("summary","",details);
      summary.dataset.action="idea-toggle";
      const line=el("span","idea-line",summary);
      el("strong","",line,subject);
      if(current!==m.id)el("small","",line,"次の問い"+" · "+String(lesson.get(current).no).padStart(3,"0"));
      else if(!teacher&&!measured)el("small","",line,"任意・採点外");
      const edit=el("span","idea-action",line);
      details.ontoggle=()=>{edit.textContent=details.open?"閉じる":action;};
      details.ontoggle();
      if(show)el("span","idea-question",summary,q.ask);
      const quote=show?null:el("span","idea-quote",summary);
      const body=el("div","idea-body",details);
      const sources=[...new Set([m.id,origin,...(s.thoughts||[]).map(e=>e.source)].filter(Boolean))];
      if(!teacher&&sources.length>1){
        const select=el("select","idea-select",body);
        select.setAttribute("aria-label","比較する問いを切り替え");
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
        el("b","",original,"最初の予想");
        el("p","",original,note.before);
      }
      if(measured||teacher){
        el("strong","idea-sub",body,"比べ方の例");
        el("p","idea-axis",body,axis);
        const list=el("ol","idea-samples",body);
        for(const row of measured?rows:B.examples(m,s,q)){
          const item=el("li",row.values?"observed":"",list);
          el("span","",item,row.condition);
          const end=el("span","",item);
          if(row.values){
            el("small","",end,"#"+row.number);
            el("b","",end,row.values.join(" · "));
          }else el("span","",end,"未記録");
        }
        if(!teacher&&s.done&&rows.some(row=>!row.values)){
          const replay=link(body,"idea-retry","自由探究でもう一度試す →","#"+m.id+(current!==m.id?"/try/from-"+current:""));
          if(embedded){replay.href="missions.html"+replay.hash;replay.target="_blank";replay.rel="noopener";}
        }
      }
      if(teacher)return;
      const label=el("label","idea-write",body);
      const hint=measured?(note?.before?"どの値を見て、予想どおりだと思ったり、考えを変えたりした？":"どの二つの条件を比べたい？何に気づいた？"):"どうなると思う？その理由は？";
      el("span","",label,hint);
      const field=el("textarea","",label);
      field.dataset.action="idea-"+phase;
      field.maxLength=180;field.rows=2;
      field.value=note?.[phase]||"";
      field.placeholder=measured?"気づいたことは……":"私の予想は……";
      const feedback=el("div","idea-status",body);
      const message=el("span","",feedback),counter=el("span","",feedback);
      message.id="idea-policy";message.setAttribute("role","status");
      field.setAttribute("aria-describedby",message.id);
      function update(){
        const state=status();
        const policy=state==="stale"?"別のタブで更新されました。先にこのメモをダウンロードしてください。":
          state==="temporary"?"このタブだけに保存中。再読み込み前にダウンロードしてください。":
          measured?"この端末にのみ保存":"記入は任意で、この端末に自動保存。最初の測定を記録すると予想は変更できません。";
        if(message.textContent!==policy)message.textContent=policy;
        feedback.classList.toggle("unsaved",state!=="saved");
        counter.textContent=field.value.length+" / 180";
        action=measured?(field.value.trim()?"メモを見る":"記録を見る"):(field.value.trim()?"書き直す":"予想を書く");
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
      el("small","",place,teacher?"発展の問い":revisit?"前の実験に戻る":"別の実験で試す");
      el("strong","",place,target);
      el("span","idea-bridge",next,own.bridge);
      el("span","idea-go",next,teacher?"授業用デモを開く →":revisit?"別の視点で比べる →":"この問いを測って確かめる →");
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
      if(teacher)lines.push("クラスへの問い",report.ask);
      for(const item of report.records){
        lines.push(item.ask);
        if(item.before)lines.push("最初の予想",item.before);
        if(item.rows.length)lines.push(report.axis,...item.rows);
        if(item.after)lines.push("測定して気づいたこと",item.after);
      }
      if(s.done||teacher)lines.push("発展の問い",target,own.bridge);
    }
    return {paint,bridge,paper,append,recall};
  };
})(window.ProbeLab);
