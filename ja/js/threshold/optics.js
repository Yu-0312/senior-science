/* A glass cross-section you can read at a glance. All coordinates come
   from the same model as the report, including the hidden-plate phase. */
(function() {
  "use strict";
  const between=(n,lo,hi)=>Math.max(lo,Math.min(hi,Number(n)||0));
  const material={sodium:"ナトリウム",magnesium:"マグネシウム",copper:"銅",zinc:"亜鉛"};
  const lightColor=nm=>nm<400?"#ce9cff":nm<=447?"#9889ff":nm<488?"#64cfff":nm<567?"#7beec2":nm<610?"#ffc56c":"#ff7d67";
  function travel(f) { return f?{x:f.position,dir:f.direction==="out"?1:f.direction==="back"?-1:0}:null; }
  function paint(host,frame) {
    const tint=lightColor(frame.nm), x=t=>219+352*between(t,0,1);
    const ticks=Array.from({length:21},(_,i)=>'<path d="M'+(219+17.6*i)+' 58v'+(i%5?5:10)+'"/>').join("");
    const lines=Array.from({length:27},(_,i)=>'<path d="M'+(261+i*10)+' -30v60"/>').join("");
    const rays=Math.min(5,Math.max(1,frame.rate||1));
    function meter(hit) {
      const ink=hit===null?"#a5bacb":hit?"#80f4cd":"#d8e2ec";
      const value=hit===null?"—":hit?"信号あり":"0";
      const angle=hit===true?47:hit===false?-48:0;
      const marks=Array.from({length:21},(_,i)=>'<path transform="rotate('+(-57+5.7*i)+')" d="M0 -44v'+(i%5?3:7)+'"/>').join("");
      return '<g transform="translate(703 2)">'+
        '<rect x="-63" y="-60" width="126" height="120" rx="19" fill="url(#th-steel)" stroke="#162739" stroke-width="3"/>'+
        '<rect x="-59" y="-56" width="118" height="112" rx="16" fill="#182e3d" stroke="#617988"/>'+
        '<g transform="translate(0 3)"><path d="M-42 -26A50 50 0 0 1 42 -26" fill="none" stroke="#587786" stroke-width="2"/>'+
        '<g fill="none" stroke="#e5f5ff" stroke-width="1.7">'+marks+'</g>'+
        (hit===null?'':'<path d="M-2 3 0 -41 2 3Z" transform="rotate('+angle+')" fill="'+ink+'"/>')+
        '<circle r="5" fill="url(#th-rivet)"/></g>'+
        '<rect x="-49" y="16" width="98" height="31" rx="6" fill="#091d28"/>'+
        '<text y="40" font-weight="750" font-size="'+(hit===true?21:26)+'" text-anchor="middle" fill="'+ink+'">'+value+'</text></g>';
    }
    function tube(item,i) {
      const name=i?"B":"A", y=frame.tubes.length===1?214:i?304:118;
      const active=(item.name||name)===frame.selected;
      const c=active?"#83f1d6":"#bed4df";
      const electron=item.electron, hit=item.signal ?? null;
      const direction=electron?.dir||0;
      const coord=x(electron?.x||0);
      const raysArt=Array.from({length:rays},(_,i)=>{
        const row=(i-(rays-1)/2)*8;
        return '<path stroke="'+tint+'" stroke-width="3" opacity=".88" stroke-linecap="round" stroke-dasharray="5 7" class="th-ray" d="M119 '+row+'H201"/>';
      }).join("");
      const mark=Number.isFinite(item.mark)?'<g transform="translate('+x(item.mark)+' 0)" fill="none" stroke="#ffcc7b"><path d="M0 -34v68" stroke-dasharray="3 4" stroke-width="1.6"/><circle r="13" stroke-width="2.4"/></g>':"";
      const sensor=Number.isFinite(frame.probe)?
        '<g transform="translate('+x(frame.probe)+' 0)"><rect x="-5" y="-46" width="10" height="92" fill="#ffd683" opacity=".24"/><path d="M0 -39v81" stroke="#ffd585" stroke-width="2" stroke-dasharray="3 4"/><path d="M-13 -53h26l-5 17H-8Z M-13 53h26l-5-17H-8Z" fill="url(#th-brass)"/></g>':"";
      const speed=direction ? '<path d="M11 0H44 M34 -6l10 6-10 6" transform="scale('+direction+' 1)" fill="none" stroke="#c4ffed" stroke-width="4" stroke-linecap="round"/>':"";
      const motion=!electron?"":'<g transform="translate('+coord+' 0)">'+speed+'<circle r="25" fill="url(#th-bloom)"/><circle r="8" fill="#5bf6d7" stroke="#e4ffff" stroke-width="2"/><path d="M-4 0h8" stroke="#0c4448" stroke-width="2.6"/></g>';
      const hidden=!item.metal&&!frame.uncovered;
      const cap=hidden?'<g><rect x="237" y="-46" width="314" height="92" rx="11" fill="url(#th-casing)" stroke="#537285"/>'+
        '<g stroke="#6c96a9" stroke-width="1.5" opacity=".28">'+lines+'</g>'+
        '<rect x="345" y="-22" width="96" height="44" rx="5" stroke="#4a6a7b" fill="#132939"/>'+
        '<path d="M385 -1v-6a8 8 0 0 1 16 0v6" fill="none" stroke="#bfd7e2" stroke-width="4"/><rect x="379" y="-2" width="28" height="17" rx="3" fill="#bfd7e2"/><path d="M393 2v7" stroke="#15334a" stroke-width="3"/></g>':"";
      const metal=material[item.metal]||"";
      return '<g data-tube="'+(i?"B":"A")+'" transform="translate(0 '+y+')">'+
        '<path d="M182 11h-15v62h510V40M602 0h43" fill="none" stroke="#061320" stroke-width="9" stroke-linejoin="round"/>'+
        '<path d="M182 10h-15v62h510V39" fill="none" stroke="#d68854" stroke-width="4" stroke-linejoin="round"/>'+
        '<path d="M602 -1h43" fill="none" stroke="#7bbcd8" stroke-width="5"/>'+
        '<g transform="translate(58)"><circle r="33" fill="#0b1c2c" stroke="'+c+'" stroke-width="2"/><text text-anchor="middle" y="11" font-size="32" font-weight="700" fill="'+c+'">'+name+'</text></g>'+
        '<g transform="translate(90)"><rect x="0" y="-22" width="33" height="44" rx="8" fill="url(#th-steel)"/><rect x="19" y="-28" width="11" height="56" rx="4" fill="url(#th-rim)"/><ellipse cx="32" cy="0" rx="6" ry="19" fill="'+tint+'"/></g>'+
        (frame.light?'<path d="M122 -15 215 -41V41L122 15Z" fill="'+tint+'" opacity="'+(0.1*rays+0.08)+'"/>'+raysArt:"")+
        '<rect x="170" y="-52" width="449" height="104" rx="49" fill="url(#th-glass)" stroke="#afccdb" stroke-width="2"/>'+
        '<path d="M191 -33c8-9 18-12 36-12h337c23 0 31 4 38 13" stroke="#fcffff" opacity=".45" stroke-width="5" stroke-linecap="round" fill="none"/>'+
        '<path d="M209 38h370" stroke="#72a8bf" opacity=".6" stroke-width="3"/>'+
        '<path d="M232 0h329" stroke="#95c4ce" stroke-dasharray="3 9" stroke-width="2" opacity=".52"/>'+
        '<rect x="201" y="-44" width="18" height="88" rx="7" fill="url(#th-brass)" stroke="#ffe2a5"/>'+
        '<rect x="571" y="-44" width="18" height="88" rx="7" fill="url(#th-rim)" stroke="#c2dce4"/>'+
        '<rect x="158" y="-12" width="43" height="24" rx="3" fill="url(#th-steel)"/>'+
        '<rect x="589" y="-12" width="39" height="24" rx="3" fill="url(#th-steel)"/>'+
        (metal?'<text x="204" y="-65" text-anchor="middle" font-weight="600" font-size="19" fill="#ffdb9d">'+metal+'</text>':"")+
        '<g stroke="#99b8c8" stroke-width="1.35">'+ticks+'</g>'+cap+mark+sensor+motion+meter(hit)+'</g>';
    }
    const depth=frame.tubes.length===1;
    const root=host.querySelector("svg.th-glass");
    if(!root){
      host.innerHTML='<svg class="th-glass" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 420" preserveAspectRatio="xMidYMid meet">'+
        '<defs><linearGradient id="th-bg" x2="1" y2="1"><stop stop-color="#17374a"/><stop offset=".67" stop-color="#112a3b"/><stop offset="1" stop-color="#0b1d2f"/></linearGradient>'+
        '<linearGradient id="th-glass" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#cee5ee" stop-opacity=".82"/><stop offset=".17" stop-color="#598399" stop-opacity=".7"/><stop offset=".45" stop-color="#265365" stop-opacity=".55"/><stop offset=".76" stop-color="#0c2433"/><stop offset="1" stop-color="#7297a7"/></linearGradient>'+
        '<linearGradient id="th-steel" x2="0" y2="1"><stop stop-color="#577082"/><stop offset=".22" stop-color="#dfedf4"/><stop offset=".5" stop-color="#8498a1"/><stop offset=".81" stop-color="#374e60"/><stop offset="1" stop-color="#6d889b"/></linearGradient>'+
        '<linearGradient id="th-casing" x2="0" y2="1"><stop stop-color="#547185"/><stop offset=".15" stop-color="#365a70"/><stop offset=".68" stop-color="#233b4e"/><stop offset=".94" stop-color="#142939"/><stop offset="1" stop-color="#426072"/></linearGradient>'+
        '<linearGradient id="th-brass"><stop stop-color="#8c5931"/><stop offset=".36" stop-color="#ffe3a3"/><stop offset=".67" stop-color="#df9f43"/><stop offset="1" stop-color="#94532b"/></linearGradient>'+
        '<linearGradient id="th-rim"><stop stop-color="#60737b"/><stop offset=".35" stop-color="#f4f9fb"/><stop offset=".77" stop-color="#9bafbd"/><stop offset="1" stop-color="#334552"/></linearGradient>'+
        '<radialGradient id="th-rivet" cx=".35" cy=".35"><stop stop-color="white"/><stop offset="1" stop-color="#607580"/></radialGradient>'+
        '<radialGradient id="th-bloom"><stop stop-color="#39fbd0" stop-opacity="1"/><stop offset="1" stop-color="#39fbd0" stop-opacity="0"/></radialGradient>'+
        '<pattern id="th-grid" patternUnits="userSpaceOnUse" width="35" height="35"><path d="M35 0H0V35" fill="none" stroke="#72b1c5" stroke-opacity=".11" stroke-width="1"/></pattern></defs>'+
        '<rect width="800" height="420" fill="url(#th-bg)" rx="18"/><rect width="800" height="420" fill="url(#th-grid)" rx="18"/><g data-stage=""></g></svg>';
    }
    const svg=host.querySelector("svg.th-glass");
    svg.setAttribute("aria-label",frame.label || "二本の光電管と電流計");
    // Numeric coordinates only. Strings originate from the fixed labels above.
    svg.querySelector("[data-stage]").innerHTML=frame.tubes.map(tube).join("")+
      '<g fill="#c0d9e4" font-size="18" font-weight="550"><text x="24" y="31">'+between(frame.nm,1,1000)+' nm · '+rays+'×</text>'+
      '<text x="768" y="31" text-anchor="end">'+(Number.isFinite(frame.tubes[0]?.volts)?
        frame.tubes.map((t,i)=>(i?"B":"A")+"  "+between(t.volts,0,10).toFixed(2)+" V").join("　 /　 "):
        between(frame.volts,0,10).toFixed(2)+" V")+'</text>'+
      (depth?'<text x="393" y="120" text-anchor="middle" font-size="22">光電効果</text>':"")+'</g>';
  }
  function curve(host,f,percent,anchor,pair) {
    const pts=Array.from({length:101},(_,t)=>[42+3.12*t,101-84*window.ThresholdPhysics.at(f,t/100).position]);
    const dot=(p,c,r)=>pts[p]?'<circle cx="'+pts[p][0]+'" cy="'+pts[p][1]+'" r="'+r+'" fill="'+c+'"/>':"";
    host.innerHTML='<svg viewBox="0 0 376 124" class="th-curve" aria-hidden="true">'+
      '<path d="M42 10V101H361M42 17H354M42 59H354M198 17V101" fill="none" stroke="currentColor" opacity=".22"/>'+
      '<g font-size="11" fill="currentColor"><text x="5" y="22">100%</text><text x="21" y="105">0</text><text x="38" y="118">0</text><text x="186" y="118">50%</text><text x="327" y="118">100%</text></g>'+
      '<polyline points="'+pts.map(p=>p.join(",")).join(" ")+'" stroke="var(--accent)" stroke-width="2.6" fill="none"/>'+
      (pts[anchor]?'<path d="M42 '+pts[anchor][1]+'H354" fill="none" stroke="var(--th-amber)" stroke-dasharray="4 5"/>'+dot(anchor,"var(--th-amber)",4):"")+
      (pair?dot(pair.out,"#5794e9",4)+dot(pair.back,"#5794e9",4):"")+
      dot(percent,"currentColor",4.5)+'</svg>';
  }
  window.ThresholdOptics=Object.freeze({paint,travel,curve,material,lightColor});
})();
