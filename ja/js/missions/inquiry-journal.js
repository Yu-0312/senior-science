/* Portable record built from the same model as the live board.
   Use textContent for all writing. A saved sheet never runs a script. */
(function(kit){
  "use strict";
  const B=kit.inquiry,ns="http://www.w3.org/2000/svg";
  const styles=`.inq-sheet{--ink:#122a3e;--green:#016a63;color:var(--ink);background:white;font:16px/1.55 system-ui,sans-serif;
  box-sizing:border-box;margin:0 auto;max-width:850px;overflow-wrap:anywhere;word-break:normal;font-variant-numeric:tabular-nums;
  padding:clamp(16px,3vw,36px);text-align:left}
.inq-sheet *{box-sizing:border-box}
.inq-sheet :is(h1,h2,h3,dl,dd,dt,p,figure,figcaption,ul,li){padding:0;margin:0;color:inherit;line-height:inherit}
.inq-sheet h1{font-size:1.65em;line-height:1.3;margin:.55em 0 .25em;text-wrap:pretty;letter-spacing:.01em}
.inq-sheet .mast{display:flex;flex-wrap:wrap;gap:4px 13px;justify-content:space-between;color:var(--green);padding-bottom:8px;border-bottom:2px solid currentColor;font-weight:720;font-size:.95em}
.inq-sheet .name-space{display:flex;flex-wrap:wrap;gap:.65em 1em;margin:.85em 0 .9em;font-weight:560;color:#344c5a}
.inq-sheet .name-space span{flex:1;min-width:8em;display:flex;gap:8px}
.inq-sheet .name-space span::after{content:"";flex:1;border-bottom:1px solid #879cb0}
.inq-sheet .task{font-size:1.08em;font-weight:600;margin-top:.36em}
.inq-sheet .thought{border-inline-start:3px solid #72b2ad;margin:.72em 0;padding-left:.78em;break-inside:avoid}
.inq-sheet .thought b,.inq-sheet .further b{color:var(--green);margin-right:.6em}
.inq-sheet .thought .copy{white-space:pre-wrap}
.inq-sheet .thought .sample{color:#41576a;font-size:.93em;white-space:pre-line}
.inq-sheet .thought .answer-space{height:1.8em;border-bottom:1px solid #c1ced6}
.inq-sheet .further{clear:both;padding-top:.8em;break-inside:avoid}
.inq-sheet .observations{display:grid;gap:.4em;list-style:none;margin:.8em 0 1.2em}
.inq-sheet .observations li{display:flex;align-items:baseline;gap:.7em;border-bottom:1px solid #cdd9e2;padding-bottom:.4em}
.inq-sheet [hidden]{display:none!important}
.inq-sheet .observations b{color:var(--green)}
.inq-sheet .observations span{flex:1}
.inq-sheet .panes{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr))}
.inq-sheet figure{break-inside:avoid;min-width:0}
.inq-sheet figcaption{font-weight:bold;color:var(--green);margin-bottom:.36em;font-size:1.07em}
.inq-sheet figure:first-child:not(:only-child) figcaption{color:#8b4612}
.inq-sheet figure svg{display:block;width:100%;background:#0b1624;aspect-ratio:2;border-radius:9px;
  font:16px/1.2 system-ui,sans-serif;font-variant-numeric:tabular-nums}
.inq-sheet figure p{font-size:.96em;line-height:1.5;margin-top:.5em}
.inq-sheet .evidence{break-inside:avoid;margin-top:1em;border-top:2px solid var(--green);padding-top:.75em}
.inq-sheet .pupil-code{color:var(--green);font-size:.83em;text-align:center;font-weight:bold;float:right;
  background:white;margin-left:10px;position:relative;z-index:1;padding-left:.4em}
.inq-sheet .pupil-code svg{display:block;margin:auto;width:94px}
.inq-sheet .footnote{clear:both}
.inq-sheet h2{font-size:1.06em;color:var(--green)}
.inq-sheet .pupil{margin-top:8px;white-space:pre-wrap}
.inq-sheet .empty-space{height:106px;border-bottom:1px solid #c1ced6;position:relative}
.inq-sheet .empty-space::after,.inq-sheet .empty-space::before{
  content:"";position:absolute;width:100%;bottom:35px;border-bottom:1px solid #c1ced6}
.inq-sheet .empty-space::before{bottom:70px}
.inq-sheet .footnote{margin-top:1.25em;font-size:.83em;line-height:1.4;color:#41576a}
@media print{
  @page{size:A4 portrait;margin:11mm 13mm}
  .inq-sheet{print-color-adjust:exact;-webkit-print-color-adjust:exact;padding:0;font-size:11.3pt}
  .inq-sheet .panes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4mm}
  .inq-sheet figure:only-child{grid-column:1/-1;max-width:145mm;width:100%;margin:auto}
  .inq-sheet h1{font-size:18pt;margin:.45em 0 .25em}.inq-sheet p{line-height:1.45}
  .inq-sheet .observations{margin:.7em 0}
  .inq-sheet:has(.name-space) figure{max-width:136mm}
  .inq-sheet:has(.name-space) .empty-space{
    height:106px
  }
  .inq-sheet .thought{margin:.5em 0}
  .inq-sheet :is(.thought,.further){font-size:10.8pt;line-height:1.4}
  .inq-sheet .footnote{margin-top:.7em}
  .inq-sheet:has(.name-space) .pupil-code svg{width:107px}
  .inq-sheet .evidence{margin-top:.8em;padding-top:.5em}
}`;
  function offline(sheet,title){
    const doc=document.implementation.createHTMLDocument(title);
    doc.documentElement.lang=document.documentElement.lang;
    const charset=doc.createElement("meta");charset.setAttribute("charset","utf-8");doc.head.prepend(charset);
    const viewport=doc.createElement("meta");
    viewport.name="viewport";viewport.content="width=device-width, initial-scale=1";doc.head.append(viewport);
    const policy=doc.createElement("meta");
    policy.httpEquiv="Content-Security-Policy";policy.content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'";
    doc.head.append(policy);
    const css=doc.createElement("style");
    css.textContent=styles+"body{margin:0;background:white}";doc.head.append(css);
    const palette=document.querySelector(".material-library");
    if(palette)doc.body.append(doc.importNode(palette,true));
    doc.body.append(doc.importNode(sheet,true));
    return "<!doctype html>\n"+doc.documentElement.outerHTML;
  }
  B.journal=function({host,opener,id,unit,activity,story,s,exercise,rows,ideas,trail="",teacher,el,button,status,save}){
    const plan=exercise.plan;
    if(!plan||plan.need||(!teacher&&!s.done))return;
    const record=el("dialog","inquiry-paper",host);
    const label=teacher?"作図ワークシート":"私の作図記録";
    record.setAttribute("aria-label",label);
    el("style","",record,styles);
    const bar=el("div","inquiry-paper-bar",record);
    const tag=el("b","",bar,label);
    tag.tabIndex=-1;
    const sheet=el("article","inq-sheet",record);
    const mast=el("div","mast",sheet);
    el("span","",mast,unit+" · "+activity);
    el("span","",mast,label);
    if(teacher){
      const line=el("div","name-space",sheet);
      for(const field of ["クラス","氏名","日付"])el("span","",line,field);
    }
    el("h1","",sheet,exercise.title);
    el("p","",sheet,story);
    if(ideas){
      // A projection or a fresh worksheet contains only the class question.
      for(const item of teacher?[{ask:ideas.ask}]:ideas.records){
        const block=el("section","thought",sheet);
        const line=el("p","",block);
        el("b","",line,teacher||item.before?"まず予想":"測定値を比べる");
        el("span","",line,item.ask);
        if(teacher){el("div","answer-space",block);continue;}
        if(item.before)el("p","copy",block,item.before);
        if(item.rows.length)el("p","sample",block,[ideas.axis,...item.rows].join("\n"));
        if(item.after){
          const after=el("p","",block);
          el("b","",after,"測定して気づいたこと");
          el("span","copy",after,item.after);
        }
      }
    }
    el("p","",sheet,exercise.lead);
    el("p","task",sheet,plan.ask);
    const source=el("ul","observations",sheet);
    rows.forEach(([no,value])=>{
      const item=el("li","",source);
      el("b","",item,"#"+no);el("span","",item,value);
    });
    const figures=el("div","panes",sheet);
    function chart(title,a,explain){
      const tile=el("figure","",figures);
      el("figcaption","",tile,title);
      const svg=document.createElementNS(ns,"svg");
      svg.setAttribute("viewBox","0 0 480 240");svg.setAttribute("role","img");
      svg.setAttribute("aria-label",title+" · "+plan.live(a));
      tile.append(svg);
      kit.art.paint(svg,()=>plan.draw(a.slice(),1));
      if(teacher)for(const g of B.grips(plan,a))if(g.mark){
        const mark=document.createElementNS(ns,"circle");
        for(const [k,v] of Object.entries({cx:g.x,cy:g.y,stroke:g.color,"stroke-width":3,r:8,fill:"#0b1624"}))
          mark.setAttribute(k,v);
        svg.append(mark);
      }
      if(explain){
        el("p","",tile,plan.live(a));
        el("p","",tile,plan.judge(a.slice()).note);
      }
    }
    if(teacher)chart("作図前の図",B.start(plan),false);
    else{
      if(s.earlier)chart("前回の試み",s.earlier,true);
      chart("検証した図",s.answer,true);
    }
    const conclusion=el("section","evidence",sheet);
    if(teacher&&window.PhysicsLabQR&&window.PhysicsLabSite){
      const to=new URL("missions.html",window.PhysicsLabSite.siteUrl);
      to.hash=id+(s.certified?"/challenge":"/challenge/board")+trail;
      const qr=el("div","pupil-code",conclusion);
      qr.innerHTML=window.PhysicsLabQR.svg(to.href);
      el("div","",qr,"読み取って実験");
    }
    const prompt=!teacher&&s.earlier?"どの測定値を見て、方法を変えましたか？":"あなたの方法の最も強い根拠となる測定値はどれですか？";
    el("h2","",conclusion,prompt);
    const note=el("p","pupil",conclusion);
    const lines=el("div","empty-space",conclusion);
    if(ideas){
      const more=el("p","further",sheet);
      el("b","",more,"発展の問い"+" · "+ideas.target);
      el("span","",more,ideas.bridge);
    }
    el("p","footnote",sheet,teacher?"初期配置の図に調整したい箇所を示し、2つの測定値から理由を説明しよう。":
      "図はシミュレーションの測定値から再現されています。");
    function sync(){
      const written=!teacher&&s.reason?.trim();
      lines.hidden=!!written;note.hidden=!written;
      note.textContent=written||"";
    }
    sync();
    if(!teacher){
      const form=el("div","inquiry-writing",conclusion);
      const input=el("textarea","",form);
      input.maxLength=180;input.rows=3;input.value=s.reason||"";
      input.setAttribute("aria-label",prompt);
      input.placeholder="気づいたことを書きましょう。空欄にして印刷後に書き込むこともできます。";
      const feedback=el("span","",form);
      function counter(result){
        const status=result==="stale"?"別のタブで記録が更新されました。まずこちらをダウンロードしてください。":result==="temporary"?
          "記録はこのタブだけに残る。閉じたり更新したりする前にコピーしておこう。":"この端末にのみ保存";
        feedback.textContent=status+" · "+input.value.length+" / 180";
      }
      counter(status());
      input.oninput=()=>{
        const text=B.writing(input.value);
        if(text)s.reason=text;else delete s.reason;
        sync();counter(save());
      };
      sheet.classList.add("editing");
    }
    const download=el("a","chip",bar,"図付きで保存");
    download.download=id+(s.certified?"-application-"+(s.round+1):"")+(teacher?"-worksheet":"-record")+".html";
    download.href="#";
    download.addEventListener("click",()=>{
      // Include only the two drawings, selected readings and the learner's
      // voluntary note. No controls, progress keys, answer model or network.
      const page=sheet.cloneNode(true);
      page.classList.remove("editing");
      page.querySelector(".inquiry-writing")?.remove();
      const url=URL.createObjectURL(new Blob([offline(page,exercise.title)],{type:"text/html;charset=utf-8"}));
      download.href=url;
      setTimeout(()=>URL.revokeObjectURL(url),45000);
    });
    button(bar,"chip","印刷",()=>window.print(),"journal-print");
    button(bar,"chip","閉じる",()=>record.close(),"journal-close");
    record.addEventListener("keydown",e=>e.stopPropagation());
    record.onclose=()=>{
      record.remove();
      if(opener.isConnected)opener.focus({preventScroll:true});
    };
    record.showModal();
    record.scrollTop=0;tag.focus({preventScroll:true});
    return record;
  };
})(window.ProbeLab);
