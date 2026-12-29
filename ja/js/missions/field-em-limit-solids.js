/* Linked spatial field instruments. Board units run right, down and toward the viewer. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial,{PI,sin,cos,sqrt,hypot,abs,min,max,exp,atan,log}=Math,TAU=2*PI;
  const rad=n=>n*PI/180,clip=(n,a=0,b=1)=>max(a,min(n,b));
  const steps=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n,j));
  const lerp=(a,b,t)=>a.map((u,i)=>u+t*(b[i]-u));
  const axis=(k,name,index,n,point,at)=>k.slide(name,at,"a"+index,steps(n-1,(_,j)=>[...point(j),j,0]));
  const along=(x,y,r,a,z=0)=>[x+r*cos(a),y-r*sin(a),z];
  const cap=(k,x,y,z,r,d,c)=>k.rod([x,y,z-d/2],[x,y,z+d/2],r,c);
  const post=(k,x,z,top,bottom=206,r=3)=>{
    k.rod([x,bottom,z],[x,bottom-4,z],3.1*r,"dark",2.2*r);
    k.rod([x,bottom-4,z],[x,top,z],r,"chrome");
    k.rod([x,top+4,z],[x,top-3,z],r+2,"brass");
  };
  const cable=(k,a,b,c,bend=18,out=12,r=1.7)=>k.path(steps(18,t=>{
    const [x,y,z]=lerp(a,b,t),s=4*t*(1-t);
    return [x,y+bend*s,z+out*s];
  }),r,c);
  function thumb(k,x,y,z,angle,color="hot",radius=15){
    cap(k,x,y,z+1,radius+3,4,"rubber");
    cap(k,x,y,z+7,radius,11,"slate");
    cap(k,x,y,z+13,radius-2,2,"dark");
    const p=along(x,y,radius-3,angle,z+15);
    k.rod([x,y,z+15],p,1.7,color);
    return p;
  }
  function socket(k,x,y,z,c="brass"){
    cap(k,x,y,z+2,6,5,"rubber");
    cap(k,x,y,z+6,4.5,6,c);
    cap(k,x,y,z+9,2,1,"dark");
  }

  solid("field-iv-measurement",(k,{v,q,sent,t})=>{
    const [head,parallel,series]=q,inputs=[[11,2],[3,.5],[7,1]][v];
    const target=[[1,1],[.5,.25],[2/3,1]][v];
    const ratios=[inputs[0]/(head+100/parallel),inputs[1]/(.1+head*series/1000)];
    const mode=sent&&t>.5?1:0,amount=ratios[mode]*clip(t*2-mode),x=228,y=115;
    k.view(-13,14,[237,124,0],481);
    k.box([237,118,-23],418,197,62,"slate");
    k.box([237,118,8],411,190,6,"dark");
    for(const X of [64,407])k.box([X,221,-21],43,11,88,"rubber");
    const angle=u=>PI*(.875-.75*u),pos=(r,u,z=23)=>along(x,y,r,angle(u),z);
    k.path(steps(42,u=>pos(73,u)),2,"steel");
    for(let j=0;j<=12;j++)k.rod(pos(65,j/12),pos(73,j/12),1.5,"chalk");
    for(let j=0;j<2;j++)k.rod(pos(61+15*j,target[j]),pos(73+15*j,target[j]),2.5,j?"blue":"mint");
    cap(k,x,y,21,9,19,"brass");
    if(sent){
      k.rod([x,y,33],pos(69,clip(amount),33),2.5,amount>1+1e-7?"laser":mode?"ray":"glow");
      if(t>=.5)k.ball(pos(58,clip(ratios[0]),30),3.9,ratios[0]>1+1e-7?"laser":"glow");
    }
    const sensitivity=j=>[196+32*j,139,21],i=[.5,1,2].indexOf(head);
    k.box([228,139,13],91,11,5,"rubber");
    k.box(sensitivity(i),14,19,10,"hot");
    axis(k,"計器の最大偏角",0,3,sensitivity,sensitivity(i));
    // One movement. The knife selects a shunt across its terminals or a
    // multiplier in series. A small memory dot keeps the first deflection.
    for(let j=0;j<2;j++){
      const x=j?380:84,opts=j?[450,900,950,1800,1900,3800]:[5,10,20,25,50];
      const index=opts.indexOf(q[j+1]),at=i=>along(x,70,26,angle(i/(opts.length-1)),28);
      thumb(k,x,70,12,angle(index/(opts.length-1)),j?"ray":"glow",29);
      for(let i=0;i<opts.length;i++)cap(k,...along(x,70,35,angle(i/(opts.length-1)),14),3,4,i===index?"hot":"steel");
      axis(k,j?"直列倍率":"分流抵抗",j+1,opts.length,at,at(index));
    }
    const A=[84,118,20],V=[141,118,20],pivot=[117,161,20];
    k.rod([47,118,20],A,2.5,"mint");
    k.rod(A,[84,192,20],2.6,"copper");
    k.rod([84,133,20],[84,177,20],9,"mint");
    k.rod([84,192,20],[418,192,20],2.5,"chrome");
    k.rod([267,164,20],[267,192,20],2.5,"chrome");
    k.rod(pivot,[182,164,20],2.5,"copper");
    k.rod(pivot,mode?V:A,3.3,"brass");
    for(const p of [A,V,pivot])k.ball(p,5,"steel");
    for(const X of [182,267])socket(k,X,164,12);
    for(const [X,Y,c] of [[47,118,"mint"],[418,118,"blue"],[418,192,"steel"]])socket(k,X,Y,12,c);
    k.rod([418,118,20],[339,118,20],2.5,"copper");
    k.rod([400,118,20],[354,118,20],9,"blue");
    k.path([[339,118,20],[320,177,14],[154,177,14],[141,125,14],[141,118,20]],2,"blue");
  });

  solid("field-electrostatic-shield",(k,{v,q,sent,t})=>{
    const centre=[2,-1,1][v],d=v===1?0:[1,0,5][v]-q[2],charges=[...q,d];
    const X=139,Y=102,R=24;
    k.view(15,48,[232,126,0],474);
    k.box([237,218,0],420,13,221,"dark");
    k.box([237,209,0],414,6,214,"slate");
    k.rod([X,206,0],[X,195,0],37,"dark");
    // Cut the hemishells at a common equator. The dots report net
    // charges per surface, not point charges in the equilibrium model.
    for(const j of [0,1]){
      const inner=R*(2*j+1),outer=inner+R;
      const surface=(r,u)=>[r*sin(u*PI/2),-r*cos(u*PI/2)];
      k.lathe([X,Y,0],[...steps(24,u=>surface(outer,u)),...steps(24,u=>surface(inner,1-u))],"steel");
    }
    const label=(x,y,z,r,n)=>{
      k.ball([x,y,z],r,n>0?"red":"blue");
      k.box([x,y-r,z],1.25*r,1.5,1.7,"chalk");
      if(n>0)k.box([x,y-r,z],1.7,1.5,1.25*r,"chalk");
    };
    label(X,Y,0,11,centre);
    const colors=["hot","blue","mint","violet"];
    charges.forEach((n,i)=>{
      const r=R*(i+1);
      k.hoop([X,Y,0],r,1.9,colors[i],[0,1,0]);
      for(let j=0;j<abs(n);j++){
        const u=TAU*j/abs(n)+i*.42;
        label(X+r*cos(u),Y-4,r*sin(u),5.3,n);
      }
    });
    if(sent){
      const r=R/22*(t<.5?17+32*t:33+88*(t-.5));
      k.ball([X,Y,0],r,"glass");
      k.hoop([X,Y-2,0],r,1.3,"chalk",[0,1,0]);
      k.hoop([X,Y,0],r,1.2,"chalk");
      const n=centre+q[0];
      if(t>=.5)k.ball([X,Y-1.5*R,0],4.6,n?"laser":"chalk");
      if(t===1)k.ball([X,Y-3.5*R,0],4.6,n+q[1]+q[2]?"laser":"chalk");
    }
    k.box([345,170,0],173,71,163,"dark");
    for(let i=0;i<4;i++){
      const z=-60+40*i,at=j=>[283+16*j,128,z];
      k.box([347,133,z],146,4,18,"slate");
      k.box([347,129,z],3,4,26,"chalk");
      if(i<3){
        const p=at(q[i]+4);
        k.box(p,13,11,23,colors[i]);
        axis(k,["A 内面","A 外面","B 内面"][i],i,9,at,p);
      }else{
        k.box([347+4*d,128,z],8*abs(d),6,12,d<0?"blue":"red");
      }
    }
  });

  solid("field-electric-heating",(k,{v,q,sent,t})=>{
    const tick=4*t,active=sent?clip(Math.ceil(tick)-1,0,3):-1;
    k.view(15,16,[236,124,0],473);
    k.box([236,209,0],414,32,143,"dark");
    k.box([236,192,0],411,5,141,"slate");
    k.box([131,113,-10],177,153,79,"slate");
    let rise=0;
    for(let i=0;i<4;i++){
      const x=69+41*i,pick=j=>[x,160-24*j,41],u=q[i];
      k.box([x,112,31],18,117,6,"rubber");
      for(let j=0;j<5;j++)k.box([x,160-24*j,35],j===2?22:10,2,2,"steel");
      k.box(pick(2+u/2),29,14,12,!u?"steel":u>0?"red":"blue");
      cap(k,x,43,31,4,4,active===i?"sun":"dark");
      axis(k,"U"+(i+1)+" (V)",i,5,pick,pick(2+u/2));
      if(sent&&(tick>i||i===0)){
        rise=rise/2+u*u*clip(tick-i)/2;
        k.box([268+4*rise,201+6*i,73],8*rise,3,3,"hot");
      }
    }
    // A small temperature rise is read on a thermometer. The resistor
    // itself does not glow. Current reverses without reversing the heating.
    for(const x of [260,360]){
      k.box([x,148,0],13,84,17,"dark");
      k.rod([x-6,105,0],[x+6,105,0],18,"steel");
    }
    k.rod([260,105,0],[360,105,0],12,"ceramic");
    k.coil([260,105,0],[360,105,0],14,10,2,"copper");
    k.rod([253,105,0],[367,105,0],23,"glass");
    k.path([[260,119,0],[246,119,0],[218,135,0]],2.1,"red");
    k.path([[360,119,0],[366,163,38],[248,163,38],[218,161,24]],2.1,"blue");
    k.box([408,104,-7],42,171,26,"dark");
    k.rod([408,161,11],[408,30,11],7,"glass");
    k.ball([408,167,11],10,"red");
    for(let i=0;i<=8;i++)k.box([421,159-i*16,7],8,2,3,"steel");
    if(sent){
      k.rod([408,166,11],[408,159-8*rise,11],4,"laser");
      const V=q[active];
      k.arrow([310-10*V,69,0],[310+10*V,69,0],2.7,V>0?"laser":"ray");
    }
  });

  solid("field-electrolysis",(k,{v,q,sent,t})=>{
    const [k0,a,n]=q,ratio=[[1,1],[2,1],[1,3]][v],target=[[9.2,5.6],[10.8,12.6],[9.8,17.4]][v];
    const passed=sent?n*t:0,V=ratio.map((r,i)=>a*r+.6*passed*(i===k0?2:1)),level=m=>29+5.1*m;
    k.view(-19,14,[233,127,1],481);
    k.box([234,220,0],416,22,117,"dark");
    k.box([234,208,0],413,5,111,"slate");
    const tube=[80,218],cathode=j=>[tube[j],200,47];
    k.rod([80,180,0],[218,180,0],12,"glass");
    k.rod([80,180,0],[218,180,0],9,"water");
    k.rod([149,180,0],[149,124,0],12,"glass");
    k.rod([149,180,0],[149,125,0],9,"water");
    k.rod([149,124,0],[149,105,0],12,"glass",23);
    for(let i=0;i<2;i++){
      const x=tube[i],neg=i===k0,c=neg?"blue":"red",initial=level(a*ratio[i]),edge=level(V[i]);
      k.rod([x,196,0],[x,27,0],29,"glass");
      k.rod([x,192,0],[x,edge,0],27,"water");
      k.rod([x,23,0],[x,29,0],30,"steel");
      k.rod([x,199,0],[x,191,0],31,"slate");
      k.rod([x,205,0],[x,197,0],18,"rubber");
      k.rod([x,193,0],[x,172,0],5,"chrome");
      for(let j=1;j<=5;j++)k.box([x-17,level(5*j),24],12,1.5,2,"steel");
      k.hoop([x,initial,0],29.4,1.7,"hot",[0,1,0]);
      k.box([x,level(target[i]),29],28,2.6,2,"chalk");
      if(sent){
        k.hoop([x,edge,0],27,1.8,c,[0,1,0]);
        const bubbles=neg?4:2;
        if(t>0&&t<1)for(let j=0;j<bubbles;j++){
          const u=(passed+j/bubbles)%1;
          k.ball([x+7*(j%2?1:-1),172-(168-edge)*u,10],2.8,"chalk");
        }
      }
      k.rod([x,200,0],cathode(i),3,c);
      k.ball(cathode(i),7,c);
      // The supply polarity stays fixed. A reversal crosses the leads
      // at different depths, leaving the collection tubes in place.
      const terminal=neg?319:392,z=i?69:86;
      k.path([cathode(i),[x,200,z],[terminal-27,200,z],[terminal,189,55]],2.3,c);
    }
    axis(k,"負極端子",0,2,cathode,cathode(k0));
    k.box([355,132,0],156,146,97,"slate");
    for(const x of [319,392])socket(k,x,189,48,x===319?"blue":"red");
    k.box([355,90,48],138,32,5,"dark");
    const air=j=>[299+28*j,130,57],charge=j=>[292+14*j,166,57];
    for(let j=0;j<10;j++){
      const done=sent?passed>=j+1:n>j;
      k.box([292+14*j,90,52],9,20,4,done?"glow":"slate");
      k.box([292+14*j,166,51],2,18,3,"steel");
    }
    k.box([355,130,49],132,10,4,"rubber");
    k.box(air(a-1),16,20,12,"hot");
    k.box(charge(n-1),12,27,11,"mint");
    axis(k,"初期空気量",1,5,air,air(a-1));
    axis(k,"通過電気量",2,10,charge,charge(n-1));
  });

  solid("field-equipotential-mapping",(k,{v,q,sent,t})=>{
    const [x1,q1,x2,q2]=[[-2,1,4,-2],[-5,3,3,-1],[2,2,7,-3]][v];
    const [c,r]=q,X=n=>240+14*n,Y=110,R=14*r,C=[X(c),Y,0];
    k.view(17,17,[235,128,0],474);
    k.box([240,221,0],420,35,189,"dark");
    k.box([240,202,0],414,5,184,"slate");
    k.rod([58,Y,0],[422,Y,0],1,"steel");
    for(const x of [58,422])post(k,x,0,110,200,2);
    for(let j=-12;j<=12;j++)k.rod([X(j),Y-3,0],[X(j),Y+3,0],.8,j?"steel":"chalk");
    for(const [x,charge] of [[x1,q1],[x2,q2]]){
      k.ball([X(x),Y,0],9,charge>0?"red":"blue");
      k.box([X(x),Y,9],10,2,2,"chalk");
      if(charge>0)k.box([X(x),Y,9],2,10,2,"chalk");
    }
    // Revolving the proposed circle around the axis joining the charges
    // preserves both distances. The translucent shell is a trial locus.
    k.ball(C,R,"glass");
    k.hoop(C,R,2.2,"brass");
    k.hoop(C,R,1.2,"steel",[0,1,0]);
    k.hoop(C,R,1.2,"steel",[1,0,0]);
    k.ball(C,3,"hot");
    const centre=j=>[X(j-6),192,78],radius=j=>[X(c),Y-14*(j+1),0];
    k.rod(centre(0),centre(12),3,"steel");
    k.box(centre(c+6),13,13,17,"hot");
    k.rod(C,radius(r-1),1.6,"brass");
    k.ball(radius(r-1),5.8,"hot");
    axis(k,"球の中心",0,13,centre,centre(c+6));
    axis(k,"測定半径",1,6,radius,radius(r-1));
    if(sent){
      const point=along(X(c),Y,R,PI*(1-t));
      for(const [x,dye] of [[x1,"laser"],[x2,"ray"]])k.rod([X(x),Y,0],point,1.6,dye);
      k.hoop(point,8,1.7,"chalk");
    }
    for(let i=0;i<3;i++){
      const u=c+(i-1)*r,z=i===1?r:0,a=hypot(u-x1,z),b=hypot(u-x2,z);
      const value=!a||!b?null:q1/a+q2/b;
      const col=!sent||2*t<i?"dark":value===null?"sun":abs(value)<1e-10?"glow":value>0?"laser":"ray";
      cap(k,144+96*i,220,96,11,6,"steel");
      cap(k,144+96*i,220,101,8,5,col);
    }
  });

  solid("field-lenz",(k,{v,q,sent,t})=>{
    const width=[2,3,1][v],w=42,x0=156,step=sent?t*(4+width):0;
    const left=x0+w*(step-width),right=x0+w*step;
    k.view(-15,26,[240,131,1],493);
    k.box([240,199,0],451,63,156,"dark");
    k.box([240,166,0],445,6,152,"slate");
    for(const z of [-53,53]){
      k.box([240,113,z],439,7,9,"chrome");
      for(const x of [32,448])k.box([x,140,z],13,49,14,"slate");
    }
    // Looking down onto the track, +B points upward and positive EMF
    // follows the counterclockwise loop (rightward on the front edge).
    q.forEach((B,i)=>{
      const x=x0+w*(i+.5),c=!B?"steel":B>0?"blue":"red";
      k.box([x,155,0],40,17,80,c);
      k.box([x,144,0],36,6,77,"steel");
      if(B){
        const low=[x,128,0],high=[x,128-37*abs(B),0];
        k.arrow(B>0?low:high,B>0?high:low,2.7,B>0?"ray":"laser");
      }
      const pick=j=>[x,221-12*j,85];
      k.box([x,197,79],23,57,4,"rubber");
      k.box([x,197,82],26,2,2,"steel");
      k.box(pick(B+2),18,9,13,c);
      axis(k,"B"+(i+1)+" (mT)",i,5,pick,pick(B+2));
    });
    const front=[left,100,40],corner=[right,100,-40];
    k.path([front,[right,100,40],corner,[left,100,-40],front],3.6,"brass");
    for(const x of [left,right])for(const j of [-1,1])k.box([x,105,49*j],14,10,24,"dark");
    k.arrow([left+3,77,-40],[right-3,77,-40],2.1,"chalk");
    k.box([363,198,80],112,21,4,"rubber");
    k.box([363,198,87],2,19,2,"chalk");
    if(sent&&step>0){
      const i=Math.ceil(step)-1,e=(q[i-width]||0)-(q[i]||0),m=(left+right)/2;
      const d=Math.sign(e)*min(9+3*abs(e),w*width*.4);
      k.arrow([m-d,99,45],[m+d,99,45],2.6,"glow");
      for(const [j,x] of [[i-width,left],[i,right]])if(q[j])k.rod([x,98,-35],[x,98,35],2.7,"sun");
      const peak=e*10;
      k.box([363+peak/2,198,84],abs(peak),8,3,"glow");
    }
  });

  solid("field-ampere-force",(k,{v,q,sent,t})=>{
    const [a,b,I]=q,A=[.5,.5,-.5][v],B=[-.5,-1,1][v];
    const x=54+19*a,y=113-19*b,first=[54,113,21],mid=[x,y,21],last=[282,113,21];
    k.view(19,14,[237,127,0],476);
    k.box([237,225,0],429,16,117,"dark");
    k.box([166,120,-33],272,192,15,"slate");
    // Adjacent domains have opposite normal directions. Blue comes
    // toward the viewer, red recedes. Current follows the two slanted rods.
    for(const [l,h,F] of [[42,x,A],[x,294,B]]){
      const c=F>0?"blue":"red",X=(l+h)/2;
      k.box([X,113,-19],h-l-2,173,11,c);
      for(const j of [-1,0,1]){
        const start=[X,113+60*j,-11],end=[X,113+60*j,-11+56*abs(F)];
        k.arrow(F>0?start:end,F>0?end:start,2.5,"chalk");
      }
    }
    const xPick=j=>[73+19*j,21,1],yPick=j=>[x,189-19*j,21];
    k.box([168,21,0],229,7,10,"chrome");
    k.box(xPick(a-1),11,15,21,"hot");
    k.rod([x,26,3],[x,199,3],2.4,"chrome");
    k.rod([x,y,3],mid,4,"slate");
    for(const p of [first,last]){
      k.rod([p[0],p[1],-14],p,6,"dark");
      k.ball(p,7,"ceramic");
    }
    for(const [p,r] of [[first,mid],[mid,last]]){
      k.rod(p,r,4,"brass");
      const arrow=s=>{const [X,Y]=lerp(p,r,I>0?s:1-s);return [X,Y,27]};
      k.arrow(arrow(.17),arrow(.78),2.8,"chalk");
    }
    k.ball(mid,8.5,"hot");
    axis(k,"磁場の境界",0,11,xPick,xPick(a-1));
    axis(k,"導線の折れ点",1,9,yPick,mid);
    k.box([383,127,0],133,180,65,"slate");
    k.box([383,103,33],124,121,6,"dark");
    k.box([383,103,37],115,1.6,2,"steel");
    k.box([383,103,37],1.6,114,2,"steel");
    const swap=j=>[415-64*j,191,43];
    k.box([383,191,34],98,16,6,"dark");
    k.box(swap(I>0?0:1),25,20,13,"hot");
    axis(k,"電流の反転",2,2,swap,swap(I>0?0:1));
    if(!sent)return;
    const parts=[[I*A*b,I*A*a],[-I*B*b,I*B*(12-a)]],origin=[383,103,41];
    const scale=v?2.4:4.5;
    let point=origin;
    for(let j=0;j<2;j++){
      const u=j?clip((t-.5)/.34):clip(t*2),[x,y]=parts[j],c=j?"laser":"ray";
      const p=j?lerp(mid,last,.5):lerp(first,mid,.5);
      const end=[point[0]+x*u*scale,point[1]+y*u*scale,41];
      k.arrow(p,[p[0]+x*u*scale,p[1]+y*u*scale,p[2]],2.5,c);
      k.arrow(point,end,1.9,c);
      point=end;
    }
    if(t>.84)k.arrow(origin,lerp(origin,point,(t-.84)/.16),2.4,"glow");
    k.ball(origin,3.7,"chalk");
  });

  solid("field-tangent-galvanometer",(k,{v,q,sent,t})=>{
    const [d,c,b]=q,pair=[[1.62,-1.62],[1.9,-1.18],[.7,-2.15]][v];
    const X=144,Y=140,H=61,L=21*d,screen=X+L;
    const factor=t<.5?2*t:3-4*t,theta=atan((b+(sent?factor*c:0))/60);
    const point=(angle,length)=>[X+length*sin(angle),Y,-length*cos(angle)];
    k.view(-12,44,[220,127,1],481);
    k.box([217,222,0],402,41,220,"dark");
    k.box([217,201,0],398,4,216,"slate");
    k.rod([X,199,0],[X,183,0],24,"dark");
    k.rod([X,183,0],[X,179,0],23,"ceramic");
    k.rod([X,179,0],[X,H,0],2.2,"brass");
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      k.rod([X+16*sin(a),177,-16*cos(a)],[X+21*sin(a),177,-21*cos(a)],i?1:2.3,i?"steel":"red");
    }
    for(const j of [-1,1]){
      k.rod([X,Y,0],point(theta,43*j),6,j>0?"red":"blue",.6);
      const x=X+36*j;
      k.coil([x-10,Y,0],[x+10,Y,0],48,c,1.5,"copper");
      k.box([x,194,0],25,10,27,"slate");
    }
    // A north-pointing needle carries a vertical mirror parallel to it.
    // The incident ray travels west. Its return crosses the screen at
    // z = L tan(2θ), so the double angle is visible from above.
    k.box([X-1.5*cos(theta),H,-1.5*sin(theta)],3,26,39,"chrome",0,-theta);
    k.box([screen,H,0],3,50,188,"haze");
    for(const z of [-76,76])k.box([screen-2,H-15,z],2,2.1,12,"chalk");
    k.box([screen-2,H-15,76],2,12,2.1,"chalk");
    for(const j of [-1,1]){
      k.box([screen,118,94*j],6,162,6,"steel");
      k.box([screen,195,94*j],14,9,11,"dark");
      k.rod([X+63,190,94*j],[X+210,190,94*j],3,"steel");
    }
    k.rod([screen,H,0],[X,H,0],1,"brass");
    k.box([screen+5,H,0],11,7,7,"dark");
    for(let j=0;j<2;j++){
      const z=21*pair[j],a=atan((b+(j?-c:c))/60),P=[screen,H,L*Math.tan(2*a)];
      k.box([screen-2,H,z],2,37,2,"hot");
      if(sent&&t>=(j+1)/2){
        k.rod([X,H,0],P,1.7,j?"laser":"ray");
        k.ball(P,4.5,j?"laser":"ray");
      }
    }
    if(sent&&t<1){
      const P=[screen,H,L*Math.tan(2*theta)];
      k.rod([X,H,0],P,1.3,"chalk");
      k.ball(P,4,"chalk");
    }
    const frame=j=>[X+21*(3+j),190,94],drive=j=>[61+43*j,222,117],offset=j=>[209+28*j,222,117];
    k.box(frame(d-3),15,14,13,"hot");
    k.box([104,222,111],117,11,3,"rubber");
    k.box([293,222,111],192,11,3,"rubber");
    k.box(drive(c/3-1),16,21,11,"brass");
    const bias=offset(b+3);
    for(const s of [-1,1])k.box([bias[0]+6*s,222,117],12,22,11,s<0?"blue":"red");
    axis(k,"反射板の距離",0,8,frame,frame(d-3));
    axis(k,"コイルの磁場",1,3,drive,drive(c/3-1));
    axis(k,"東向き偏磁",2,7,offset,bias);
  });

  solid("field-solenoid-field",(k,{v,q,sent,t})=>{
    const [a,b,s]=q,I=6/(a+2*b),reverse=sent&&v===2&&t>.5;
    const phase=sent?min(1,t*(v===2?2:1)):1,polarity=s*(reverse?-1:1);
    const X=185,Y=104;
    k.view(-26,21,[237,126,0],480);
    k.box([236,213,0],420,43,160,"dark");
    k.box([236,192,0],413,5,154,"slate");
    for(const x of [61,309]){
      k.box([x,173,0],20,33,54,"dark");
      k.hoop([x,Y,0],55,4,"steel",[1,0,0]);
      k.hoop([x,Y,0],32,2.2,"steel",[1,0,0]);
    }
    k.rod([62,Y,0],[308,Y,0],32,"glass");
    let field=0;
    for(let i=0;i<2;i++){
      const n=q[i],r=i?51:34,c=i?"brass":"blue",sign=i?s:1;
      // Each drawn block of three turns denotes a hundred on the scale.
      // A reverse connection changes current direction, never winding shape.
      const coil=u=>[61+248*u,Y+r*cos(TAU*n*3*u),-sign*r*sin(TAU*n*3*u)];
      k.path(steps(n*3*18,coil),i?1.8:2.4,c);
      const amount=.2*PI*I*n,part=reverse?(i?2*t-1:1):clip(phase*2-i);
      const direction=i?polarity:1,w=sent?18*amount*part:21;
      const y=i?168:37;
      k.arrow([X-w*direction,y,0],[X+w*direction,y,0],2.8,i?"sun":"ray");
      field+=amount*part*direction;
      if(sent){
        const u=1/(24*n),dl=.3/(18*n),reverseFlow=reverse&&i;
        k.arrow(coil(u),coil(u+dl*(reverseFlow?-1:1)),2.1,"chalk");
      }
      const pick=j=>[69+46*j,205+17*i,86];
      k.box([184,205+17*i,81],250,10,4,"rubber");
      for(let j=0;j<6;j++)cap(k,pick(j)[0],205+17*i,83,2.5,3,"steel");
      k.box(pick(n-1),15,13,8,c);
      axis(k,i?"外巻数":"内巻数",i,6,pick,pick(n-1));
    }
    if(sent){
      k.arrow([X,Y,0],[X+36*field,Y,0],3.8,"glow");
      k.ball([X,Y,0],4,"chalk");
    }
    k.box([383,130,0],85,119,103,"slate");
    k.box([383,103,52],72,42,5,"dark");
    const throwAt=j=>[383,139+j*32,70];
    k.box([383,155,56],25,50,8,"rubber");
    k.rod([383,155,58],throwAt((1-s)/2),4,"steel");
    k.ball(throwAt((1-s)/2),8,"hot");
    axis(k,"外巻方向",2,2,throwAt,throwAt((1-s)/2));
    cap(k,359,147,54,5,4,reverse?"laser":"dark");
    if(sent)k.box([351+16*I,103,56],32*I,11,4,"glow");
    k.path([[61,138,0],[42,138,0],[42,171,-50],[355,171,-62],[355,141,-51]],2.1,"red");
    k.path([[61,155,0],[50,155,0],[50,178,49],[322,178,55],[340,163,24]],2.1,"copper");
    k.path([[309,138,0],[323,138,0],[330,122,-35],[340,130,-35]],2,"copper");
    k.path([[309,155,0],[328,155,0],[340,148,4]],2,"blue");
  });

  solid("field-halflife",(k,{v,q,sent,t})=>{
    const [age,pct]=q,years=age*min(1,2*t),fraction=sent?clip(2*t-1):1;
    k.view(12,37,[235,125,0],486);
    k.box([235,195,0],432,34,212,"dark");
    k.box([235,177,0],427,5,207,"slate");
    // Each rack carries twenty 5% mass portions. The substitution is
    // mass-for-mass; the separate dial measures activity per unit mass.
    for(let i=0;i<2;i++){
      const x=126+213*i,replace=(v===0&&i?1:2)*pct/10*fraction;
      const source=i?(v===0?1:0):v===2?.5:1,mat=source===0?"steel":source===1?"hot":"violet";
      const rack=(u,r=67)=>[x+r*sin(u*PI/10),0,-r*cos(u*PI/10)];
      k.rod([x,174,0],[x,161,0],89,"dark");
      k.rod([x,161,0],[x,157,0],85,"steel");
      k.hoop([x,155,0],80,2.4,"brass",[0,1,0]);
      for(let j=0;j<20;j++){
        const [X,,z]=rack(j+.5),f=clip(replace-j);
        k.rod([X,156,z],[X,108+48*f,z],7.6,"blue");
        k.rod([X,108+48*f,z],[X,108,z],7.6,mat);
      }
      k.rod([x,157,0],[x,103,0],40,"slate");
      k.rod([x,103,0],[x,100,0],36,"rubber");
      const tick=(u,r=30)=>[x+r*sin((u-.5)*1.3*PI),98,-r*cos((u-.5)*1.3*PI)];
      k.path(steps(24,u=>tick(u)),1.5,"steel");
      for(let j=0;j<5;j++)k.rod(tick(j/4),tick(j/4,24),1.2,"chalk");
      if(sent){
        const f=replace/20,activity=(1-f)*2**(-years)+source*f;
        k.rod([x,97,0],tick(activity),2.1,"glow");
      }
      k.ball([x,97,0],4,"brass");
      if(!i){
        const stop=j=>{const [X,,z]=rack(j*2,82);return [X,101,z]};
        const mark=stop(pct/10);
        k.rod([mark[0],154,mark[2]],mark,3,"steel");
        k.ball(mark,7,"hot");
        axis(k,"A の混入率",1,7,stop,mark);
      }
    }
    const knob=j=>[129+35*j,197,114];
    k.box([234,197,107],237,11,5,"rubber");
    for(let j=0;j<7;j++)cap(k,129+35*j,197,110,3,4,"steel");
    k.box(knob(age),18,20,12,"brass");
    axis(k,"試料年代",0,7,knob,knob(age));
  });

  solid("field-cathode-ray-em",(k,{v,q,sent,t})=>{
    const [angle,setting]=q,U=v===2?setting:v===1?132:88,B=v===1?setting:v===2?1.2:1;
    const specific=v===0?setting:1.76,rho=9.5e5*sqrt(2*U/(specific*1e11))/B;
    const a=rad(angle),R=rho*sin(a),pitch=TAU*rho*cos(a),x=106,y=110;
    const [rGoal,hGoal]=[[2.74,9.93],[1.29,14.05],[2.64,16.56]][v];
    // B points along +x. The electron enters at -z with upward transverse
    // velocity, so q(v cross B) points toward +z. Rotate to the entrance for
    // the end-on view. Axial and radial lengths have the same cm scale.
    const helix=u=>[x+pitch*u,y-R*sin(TAU*u),-R*cos(TAU*u)];
    k.view(-27,16,[234,124,0],483);
    k.box([234,211,0],428,47,164,"dark");
    k.box([234,187,0],421,6,159,"slate");
    k.rod([x,y,0],[412,y,0],56,"glass");
    k.rod([x,y,0],[412,y,0],.8,"steel");
    for(const X of [120,392]){
      for(let j=-2;j<=2;j++)k.hoop([X+j*3,y,0],60,1.25,"copper",[1,0,0]);
      k.hoop([X,y,0],57,2.3,"steel",[1,0,0]);
      k.box([X,176,0],28,16,41,"slate");
    }
    k.arrow([187,39,0],[306,39,0],3.3,"ray");
    const gun=(m,a,z)=>[x-m*cos(a),y+m*sin(a),z],stop=j=>gun(61,rad(15+15*j),65);
    k.path(steps(26,u=>gun(61,rad(15+60*u),65)),2,"steel");
    k.rod(gun(61,a,65),gun(61,a,-R),3.3,"brass");
    k.rod(gun(60,a,-R),gun(17,a,-R),12,"slate");
    k.rod(gun(17,a,-R),helix(0),8,"steel",4);
    k.ball(stop(angle/15-1),6,"hot");
    axis(k,"入射角",0,5,stop,stop(angle/15-1));
    const choices=[[1.4,1.6,1.76,1.9,2.1],[.75,1,1.25,1.5,1.75],[88,132,176,220,264]][v];
    const pick=choices.indexOf(setting),knob=j=>[95+36*j,211,91];
    k.box([167,211,83],166,12,4,"rubber");
    for(let j=0;j<5;j++)cap(k,95+36*j,211,86,3.5,3,"steel");
    k.box(knob(pick),17,24,10,"hot");
    axis(k,["比電荷設定","磁場の強さ","加速電圧"][v],1,5,knob,knob(pick));
    if(sent)k.hoop([x+9.5*hGoal,y,0],9.5*rGoal,1.4,"chalk",[1,0,0]);
    const u=sent?t:1;
    for(let j=0;j<2;j++){
      const part=clip(2*u-j);
      if(part>0)k.path(steps(36,s=>helix((j+s*part)/2)),2.2,j?"ray":"glow");
    }
    const point=helix(u);
    k.rod([point[0],y,0],point,1.8,"sun");
    k.ball(point,5.5,sent?"sun":"hot");
  });

  solid("field-capacitor",(k,{v,q,sent,t})=>{
    const [a,b]=q,h=sent?clip((t-.3)/.7):1,n=a+(b-a)*h;
    const start=198,w=26,depth=start+w*n,U=12*(2+a)/(2+n);
    k.view(-24,19,[238,126,0],480);
    k.box([236,212,0],445,20,155,"dark");
    k.box([236,200,0],440,5,151,"slate");
    // The same dielectric slab fills either air or dielectric columns
    // between the plates. Two independent stops retain before and after.
    for(let j=0;j<2;j++){
      const y=j?155:73,c=j?"blue":"red",sign=j?1:-1;
      k.box([276,y,0],156,10,115,c);
      k.box([276,y+7*sign,0],156,4,114,"steel");
      k.rod([354,y,0],[367,y,0],2.5,"copper");
      k.rod([402,y,0],[416,y,0],2.5,"copper");
      const angle=sent?clip(t/.3)*PI/3:PI/3;
      k.rod([402,y,0],[402-35*cos(angle),y+sign*35*sin(angle),0],2.5,"brass");
      for(const x of [367,402])k.ball([x,y,0],4.5,"brass");
      for(let m=0;m<2+a;m++){
        const p=(6+3*n)*(m+.5)/(2+a),u=start+w*(p<4*n?p/4:p-3*n);
        k.ball([u,y,58],3.7,"chalk");
      }
      const stop=i=>[start+i*w,y+sign*21,61];
      k.rod(stop(0),stop(6),2,"chrome");
      for(let i=0;i<=6;i++)k.rod([start+i*w,y+sign*15,61],stop(i),1,"steel");
      k.box(stop(q[j]),11,18,11,j?"mint":"hot");
      axis(k,j?"交換後の位置":"充電位置",j,7,stop,stop(q[j]));
    }
    for(const x of [205,348]){
      k.box([x,181,-35],11,34,18,"dark");
      k.rod([x,73,-63],[x,155,-63],4,"ceramic");
      for(const y of [73,155])k.box([x,y,-60],10,8,18,"steel");
    }
    k.box([depth-78,114,0],156,70,112,"violet");
    k.box([depth-155,114,0],6,70,116,"dark");
    k.box([depth,114,57],4,69,4,"hot");
    for(let i=1;i<6;i++)k.box([depth-i*w,114,57],1,69,2,"steel");
    k.box([432,131,0],45,134,84,"slate");
    k.box([432,115,43],33,89,4,"dark");
    if(sent)k.box([432,154-U*.81,47],15,1.62*U,4,"glow");
    k.box([432,135,50],22,2.2,3,"chalk");
  });

  solid("field-meter-loading",(k,{v,q,sent,t})=>{
    const [pin,a,b]=q,load=[8,400,100][v],p=pin?191:55;
    const eq=load*b/(load+b),I=t/(a+(pin?eq:load)),V=pin?eq*I:t;
    const Ir=pin?V/load:I,Iv=V/b,scale=.5+200*load/(load+200);
    k.view(14,19,[235,123,0],481);
    k.box([232,122,-18],409,205,51,"slate");
    k.box([232,121,8],403,197,6,"dark");
    for(const x of [53,405])k.box([x,227,-17],39,8,70,"rubber");
    // The movable tap sits either before the ammeter or directly across
    // the test resistor. Both meters respond to the same terminal sweep.
    for(const [x0,x1] of [[42,78],[168,247],[350,417]])k.rod([x0,155,18],[x1,155,18],2.8,"steel");
    k.rod([247,155,18],[350,155,18],12,"ceramic");
    const bands=[["slate","hot","wood"][v],"rubber",v?"wood":"brass"];
    for(let j=0;j<3;j++)k.rod([266+21*j,155,18],[273+21*j,155,18],12.5,bands[j]);
    k.rod([297,72,22],[391,72,22],2.4,"blue");
    k.rod([391,72,22],[391,155,22],2.4,"blue");
    const contact=j=>[55+136*j,155,37];
    for(let i=0;i<2;i++)socket(k,contact(i)[0],155,19);
    cap(k,p,155,33,7,11,"hot");
    k.path([contact(pin),[p,72,37],[254,72,22]],2.6,"brass");
    axis(k,"電圧端子",0,2,contact,contact(pin));
    for(let i=0;i<2;i++){
      const x=i?298:123,y=i?72:155,ratio=i?V:I*scale,c=i?"ray":"glow";
      cap(k,x,y,24,46,23,"steel");
      cap(k,x,y,36,42,6,"dark");
      const tick=(j,r)=>along(x,y+9,r,rad(156-132*j),42);
      k.path(steps(28,u=>tick(u,32)),1.4,"steel");
      for(let j=0;j<6;j++)k.rod(tick(j/5,32),tick(j/5,26),1.4,"chalk");
      if(sent)k.rod([x,y+9,43],tick(ratio,31),2,c);
      cap(k,x,y+9,43,4,4,"brass");
      const choice=j=>[x+44*(j-1),i?202:49,22];
      const index=i?[200,1000,5000].indexOf(b):[8,2,.5].indexOf(a);
      k.box([x,i?202:49,13],109,14,6,"rubber");
      k.box(choice(index),18,23,12,c);
      axis(k,i?"電圧計の内部抵抗":"電流計の内部抵抗",i+1,3,choice,choice(index));
    }
    if(sent&&t>0){
      const arrow=(x,y,w,u,c)=>k.arrow([x,y,38],[x+w*t,y,38],1.6+3*u/(Ir+Iv),c);
      arrow(45,135,36,I,"glow");
      arrow(p+5,72,231-p,Iv,"ray");
      arrow(351,155,34,Ir,"sun");
    }
  });

  solid("field-rc-timer",(k,{v,q,sent,t})=>{
    const [lo,hi,tau]=q,on=tau*log((10-lo)/(10-hi)),off=tau*log(hi/lo),phase=4*t%(on+off);
    const lit=phase<on,U=lit?10-(10-lo)*exp(-phase/tau):hi*exp(-(phase-on)/tau);
    k.view(-19,16,[236,126,0],472);
    k.box([236,217,0],416,25,149,"dark");
    k.box([236,203,0],413,6,144,"slate");
    // A changeover contact drives the RC node either toward 10 V or
    // toward ground. The lamp indicates the charging state of the relay.
    k.box([118,115,-3],136,170,80,"dark");
    const Y=u=>183-13.5*u,pick=(j,i)=>[j?152:84,Y(i+(j?6:1)),47];
    k.box([118,115,39],22,140,6,"rubber");
    for(let i=0;i<=10;i++)k.box([118,Y(i),42],31,1.7,1.5,"steel");
    for(let j=0;j<2;j++){
      const p=i=>pick(j,i),selected=q[j]-(j?6:1),c=j?"mint":"violet";
      k.rod(p(0),p(3),3,"steel");
      k.box(p(selected),19,12,11,c);
      k.box([118,p(selected)[1],53],60,2,2,c);
      axis(k,j?"上側しきい値":"下側しきい値",j,4,p,p(selected));
    }
    if(sent)k.box([118,183-6.75*U,47],12,13.5*U,8,lit?"glow":"uv");
    k.box([259,146,-4],93,108,76,"slate");
    k.rod([257,93,-5],[257,75,-5],21,"dark");
    for(let j=0;j<3;j++)k.hoop([257,85-5*j,-5],16,2,"brass",[0,1,0]);
    k.lathe([257,76,-5],[[14,0],[15,9],[22,16],[29,25],[31,33],[30,41],[26,48],[20,53],[11,56],[0,57]],"glass");
    for(const d of [-1,1])k.rod([257+d*7,76,-5],[257+d*11,49,-5],1.2,"steel");
    k.path(steps(16,(t,i)=>[246+22*t,49+(i%2?2:-2),-5]),1.6,sent&&lit?"sun":"copper");
    if(sent&&lit)k.ball([257,49,-5],11,"sun");
    const pole=[264,153,44];
    k.box([259,151,35],81,78,7,"dark");
    for(const j of [-1,1])cap(k,237,153+23*j,42,6,8,j<0?"red":"blue");
    k.rod(pole,[237,153+(sent?lit?-23:23:0),44],3.1,"brass");
    cap(k,264,153,44,6,9,"steel");
    k.rod(pole,[354,153,44],2,"copper");
    k.rod([314,153,44],[344,153,44],6,"ceramic");
    k.rod([376,201,0],[376,124,0],34,"blue");
    k.rod([376,124,0],[376,118,0],34,"steel");
    k.path([[354,153,44],[354,106,44],[360,106,0],[360,118,0]],2,"red");
    k.path([[392,118,0],[392,101,0],[392,101,-42],[237,101,-42],[237,176,-42]],2,"blue");
    const angle=i=>rad(205-77*i),choice=i=>along(376,159,21,angle(i),49);
    thumb(k,376,159,34,angle(2*tau-1),"hot",24);
    axis(k,"時定数",2,4,choice,choice(2*tau-1));
  });

  solid("field-triboelectric",(k,{v,q,sent,t})=>{
    const pads=[[1,2,0,1],[-1,0,-1,-2]],state=Array(8).fill(0);
    const x=j=>100+43*j;
    k.view(16,17,[238,121,0],475);
    k.box([234,219,0],421,16,118,"dark");
    k.box([234,210,0],416,4,112,"slate");
    for(const X of [57,429])k.box([X,119,-38],13,184,19,"dark");
    // Each relief block stands for one cloth patch. The transfer markers
    // are electrons, so a positive print receives arrows away from the sheet.
    for(let k0=0;k0<2;k0++){
      const d=k0?1:-1,face=pads[k0].slice(),first=q[k0]-1,flip=q[k0+2],col=k0?"blue":"red";
      if(flip)face.reverse();
      const stop=j=>[x(j+1.5),119+d*83,-21];
      const lever=j=>[54+21*(2*j-1),119+d*65,10];
      k.rod([57,119+d*83,-38],[429,119+d*83,-38],5,"chrome");
      k.box(stop(first),165,17,34,"slate");
      k.box([x(first+1.5),119+d*83,7],167,12,37,col);
      k.box([54,119+d*65,-5],57,23,32,"slate");
      k.rod([54,119+d*65,10],lever(flip),4,"steel");
      k.ball(lever(flip),7,"hot");
      k.arrow([x(first+1.5)+(flip?25:-25),119+d*83,29],[x(first+1.5)+(flip?-25:25),119+d*83,29],1.9,"chalk");
      axis(k,k0?"下布の位置":"上布の位置",k0,5,stop,stop(first));
      axis(k,k0?"下布を反転":"上布を反転",k0+2,2,lever,lever(flip));
      face.forEach((amount,j)=>{
        const X=x(first+j),s=8*t-4*k0-j,active=sent&&s>=0&&s<1;
        const reach=active&&amount?24*sin(PI*s):0,y=119+d*(61-reach);
        k.rod([X,119+d*80,0],[X,y,0],5,"chrome");
        k.box([X,y,1],39,21,37,active?"brass":"dark");
        if(amount)k.box([X,y-d*12,1],38,10,35,col);
        for(let m=0;m<abs(amount);m++){
          const xx=X+12*(m-(abs(amount)-1)/2);
          cap(k,xx,y,21,4,3,col);
          if(active){
            const u=amount>0?s:1-s;
            const p=[xx,119+d*(18+(abs(y-119)-18)*u),33];
            k.ball(p,4,"ray");
            k.box([xx,p[1],37],5,1.4,1,"chalk");
          }
        }
        if(sent&&s>=1)state[first+j]+=amount;
      });
    }
    k.box([250,119,-26],356,14,13,"steel");
    state.forEach((value,j)=>{
      const X=x(j);
      k.box([X,119,0],41,38,44,"ceramic");
      if(!sent)return;
      const c=value?value>0?"red":"blue":"mint";
      k.box([X,119,23],36,27,3,c);
      for(let i=0;i<abs(value);i++){
        const cx=X+14*(i-(abs(value)-1)/2);
        k.box([cx,119,25],10,2.2,2,"chalk");
        if(value>0)k.box([cx,119,25],2.2,10,2,"chalk");
      }
    });
  });

  solid("field-current-balance",(k,{v,q,sent,t})=>{
    const [wire,mag,I]=q,dir=sent?t<.5?2*t:3-4*t:0,amps=I*dir;
    const load=[0,0,0],X=j=>82+158*j;
    load[wire]+=24+5*amps;load[mag]+=80-5*amps;
    k.view(-15,40,[236,126,0],499);
    for(let j=0;j<3;j++){
      const x=X(j);
      k.box([x,211,0],138,47,158,"dark");
      k.box([x,184,0],132,9,153,j===2?"slate":"steel");
      if(j===2){
        for(let i=-2;i<=2;i++)k.box([x+22*i,210,81],8,36,4,"slate",.42);
      }else{
        k.box([x,210,80],113,19,5,"rubber");
        if(sent)k.box([x-52+load[j]/2,210,83],load[j],12,4,"glow");
      }
    }
    // Wire and magnet use separate front/back load paths, even on the
    // same pan. The third rigid support is independent of both balances.
    const wireFoot=j=>[X(j)-16,175,-60],magFoot=j=>[X(j)+16,175,62];
    const W=wireFoot(wire),M=magFoot(mag);
    k.box(W,39,9,24,"blue");
    k.box(M,39,9,24,"red");
    k.path([W,[W[0],33,-60],[240,33,-60],[240,33,0]],4,"blue");
    k.box([240,33,0],225,9,9,"blue");
    k.path([[130,33,0],[130,83,0],[350,83,0],[350,33,0]],4.3,"copper");
    k.path([M,[M[0],139,62],[240,139,62],[240,139,0],[240,117,0]],5,"red");
    k.box([240,115,0],162,12,84,"slate");
    for(const j of [-1,1]){
      k.box([240,91,31*j],154,37,20,j<0?"red":"blue");
      k.box([240,90,20*j],151,34,3,"steel");
    }
    k.arrow([240,58,-22],[240,58,22],2,"chalk");
    if(sent&&amps){
      k.rod([185,83,0],[185,83,48],1,"ray");
      k.arrow([185,83,48],[185,83+11*amps,48],2.9,"ray");
      k.arrow([295,83,46],[295,83-11*amps,46],2.9,"laser");
      k.arrow([240-13*amps,79,2],[240+13*amps,79,2],3.2,"sun");
    }
    const level=j=>[174+44*j,26,10];
    k.box([240,26,6],160,11,9,"dark");
    k.box(level(I-1),15,18,13,"hot");
    axis(k,"導線の支持点",0,3,wireFoot,W);
    axis(k,"磁石の支持点",1,3,magFoot,M);
    axis(k,"導線の電流",2,4,level,level(I-1));
  });

  solid("field-em-polarization",(k,{v,q,sent,t})=>{
    const row=sent&&v===2&&t>.5?1:0,stage=3*(v===2?2*t-row:t);
    const angles=[...q,90].map(rad),y=112;
    k.view(-37,18,[239,124,0],488);
    k.box([240,211,0],429,17,147,"dark");
    k.box([240,202,0],425,5,141,"slate");
    k.rod([42,y,0],[73,y,0],22,"dark");
    k.rod([73,y,0],[81,y,0],16,"steel");
    k.rod([81,y,0],[84,y,0],12,"glow");
    k.box([57,163,0],22,73,32,"slate");
    const pos=i=>139+95*i;
    const electric=(x,r,a,h=0)=>[x,y-r*sin(a)-h*cos(a),r*cos(a)-h*sin(a)];
    // The field of each outgoing segment lies on the preceding filter's
    // axis. Its amplitude (not power) is multiplied by the signed cosine.
    const segment=(x0,x1,a,amp,c)=>{
      if(abs(amp)<1e-8)return;
      k.rod([x0,y,0],[x1,y,0],1.1+abs(amp),c);
      k.path(steps(35,u=>electric(x0+(x1-x0)*u,21*amp*sin(TAU*u),a)),1.5,c);
    };
    let prior=rad(row*45),amp=1;
    const color=row?"ray":"glow";
    if(sent)segment(84,pos(0)-6,prior,amp,color);
    else k.rod([84,y,0],[400,y,0],1,"steel");
    angles.forEach((a,i)=>{
      const x=pos(i),p=(r,h=0)=>electric(x,r,a,h);
      k.box([x,184,0],19,32,42,"dark");
      k.rod([x-2,y,0],[x+2,y,0],56,"glass");
      k.hoop([x,y,0],57,4,"steel",[1,0,0]);
      for(let h=-42;h<=42;h+=12){
        const r=sqrt(56*56-h*h);
        k.rod(p(-r,h),p(r,h),1.3,"slate");
      }
      k.rod(p(-56),p(56),2.4,i<2?"brass":"steel");
      if(i<2){
        const stop=j=>electric(x,57,rad(j*15));
        k.ball(stop(q[i]/15),7,"hot");
        axis(k,i?"B 透過軸":"A 透過軸",i,12,stop,stop(q[i]/15));
      }
      if(!sent||stage<i||abs(amp)<1e-8)return;
      const u=clip(stage-i),projected=amp*cos(a-prior);
      const before=electric(x-6,40*amp,prior),after=electric(x-6,40*projected,a);
      const spot=lerp(before,after,u);
      k.rod(before,after,1.15,"chalk");
      if(hypot(spot[1]-y,spot[2])>1e-8){
        k.rod([x-6,2*y-spot[1],-spot[2]],spot,2.5,color);
        k.ball(spot,4,color);
      }
      amp=projected;prior=a;
      if(stage>=i+1)segment(x+6,i<2?pos(i+1)-6:400,a,amp,color);
    });
    k.box([419,140,0],38,119,65,"dark");
    k.rod([400,y,0],[396,y,0],19,"ceramic");
    if(sent&&stage>=3&&abs(amp)>1e-8)k.rod([396,y,0],[394,y,0],16*abs(amp),color);
    for(let i=0;i<=(v===2?1:0);i++){
      const power=angles.reduce((f,a,j)=>f*cos(a-(j?angles[j-1]:rad(45*i)))**2,1);
      k.box([411+16*i,140,33],11,85,5,"slate");
      if(sent&&power>=1e-12&&(row>i||row===i&&stage>=3))k.box([411+16*i,182-42*power,36],8,84*power,3,i?"ray":"glow");
    }
  });

  solid("field-rutherford",(k,{v,q,sent,t})=>{
    const [a,b]=q,K=[3,2,4][v],Y=113,X=313,radius=sqrt(a*a+t*(b*b-a*a));
    k.view(-38,17,[226,122,0],469);
    k.box([230,224,0],421,16,192,"dark");
    k.box([230,215,0],416,5,187,"slate");
    k.box([111,204,0],32,18,43,"dark");
    k.hoop([111,Y,0],90,6,"steel",[1,0,0]);
    k.hoop([111,Y,0],44+4*b,44-4*b,"slate",[1,0,0]);
    k.rod([105,Y,0],[116,Y,0],8*a,"dark");
    k.hoop([104,Y,0],8*a,2.4,"hot",[1,0,0]);
    k.hoop([104,Y,0],8*b,2.4,"blue",[1,0,0]);
    for(const j of [-1,1])k.rod([111,Y,0],[111,Y+89*j,0],1.1,"steel");
    const inner=j=>[101,Y+8*(1+j),0],outer=j=>[101,Y-8*(6+j),0];
    k.ball(inner(a-1),6,"hot");k.ball(outer(b-6),6,"blue");
    axis(k,"環の内縁",0,5,inner,inner(a-1));
    axis(k,"環の外縁",1,5,outer,outer(b-6));
    k.arrow([139,Y,0],[214,Y,0],2,"steel");
    k.ball([X,Y,0],6,"brass");
    k.hoop([X,Y,0],99,2.6,"steel");
    for(let i=0;i<12;i++)k.rod(along(X,Y,92,i*PI/6),along(X,Y,99,i*PI/6),1.4,"chalk");
    if(!sent)return;
    k.hoop([102,Y,0],8*radius,1.8,"chalk",[1,0,0]);
    // The spherical goniometer displays asymptotic directions, not
    // straight-through collision tracks. Rings sweep equal beam areas.
    (v===2?[K,2]:[K]).forEach((strength,j)=>{
      const r=j?68:96,c=j?"uv":"glow";
      const angle=u=>2*atan(strength/sqrt(a*a+(radius*radius-a*a)*u));
      const edge=(u,z)=>[X+r*cos(angle(u)),Y-r*sin(angle(u))*cos(z),r*sin(angle(u))*sin(z)];
      for(let m=0;m<=6;m++){
        if(m&&t===0)break;
        const u=m/6;
        k.rod([X,Y,0],edge(u,0),1.25,c);
        if(!m||m===6){
          const n=angle(u);
          k.hoop([X+r*cos(n),Y,0],r*sin(n),1.3,c,[1,0,0]);
        }
      }
      for(let i=0;i<8;i++)k.path(steps(22,t=>edge(t,PI*i/4)),i?1:2.6,c);
      k.ball(edge(1,0),4.7,"chalk");
    });
  });

  solid("field-radiation-shielding",(k,{v,q,sent,t})=>{
    const goal=[[8,32,16,16,48.03],[20,20,8,68,22.02],[64,4,16,16]][v];
    const paths=[[0,1],[2,3],[0,2],[1,3],v?[1,2]:[0,3]],bg=v===1?4:0;
    const x0=167,w=72,y=115;
    k.view(-20,39,[224,135,-4],478);
    k.box([224,179,0],409,22,237,"dark");
    k.box([224,166,0],404,6,231,"slate");
    // Identical square cells. A selector changes their optical depth
    // per side in half-value layers, including both diagonal segments.
    q.forEach((n,i)=>{
      const x=x0+w*(i%2-.5),z=w*(Math.floor(i/2)-.5);
      k.box([x,155,z],70,14,70,"slate");
      k.box([x,y,z],70,67,70,["glass","haze","water","smoke"][n]);
      k.box([x,80,z],69,4,69,"haze");
      const stop=j=>[x-24+16*j,73,z];
      k.box([x,78,z],60,4,12,"dark");
      k.box(stop(n),10,9,20,"blue");
      for(let j=0;j<n;j++)k.box([x-14+14*j,76,z+20],4,4,12,"chalk");
      axis(k,["左上の試料","右上の試料","左下の試料","右下の試料"][i],i,4,stop,stop(n));
    });
    k.box([359,109,-7],117,104,107,"dark");
    goal.forEach((value,j)=>{
      const p=j<2?[x0-w,y,(j-.5)*w]:j<4?[x0+(j-2.5)*w,y,-w]:[x0+(v?w:-w),y,-w];
      const d=j<2?[2*w,0,0]:j<4?[0,0,2*w]:[(v?-2:2)*w,0,2*w];
      const pos=s=>p.map((a,k)=>a+s*d[k]),Y=74+18*j,step=t*goal.length;
      k.rod(pos(-.17),pos(-.04),10,j===4?"brass":"slate",6);
      k.rod(pos(1.04),pos(1.17),11,"steel",9);
      k.box([359,Y,47],100,11,3,"rubber");
      k.box([311+96*(value-bg)/128,Y,54],2.3,14,3,"chalk");
      if(!sent||step<j)return;
      const f=clip(step-j),[a,b]=paths[j];
      const depth=(q[a]*min(1,2*f)+q[b]*max(0,2*f-1))*(j===4?Math.SQRT2:1);
      const width=96*2**(-depth);
      k.box([311+width/2,Y,50],width,8,3,f===1?"glow":"sun");
      if(f<1){
        k.rod(pos(-.04),pos(f),2.4,"sun");
        k.ball(pos(f),5,"glow");
      }
    });
  });

})(window.ProbeLab);
