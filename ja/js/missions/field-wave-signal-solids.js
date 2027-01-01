/* Rotatable instruments for the transfer experiments. Parts and measurements
   are evaluated from the same settings and replay position as the chart. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {sin,cos,PI:pi,sqrt,abs,min,max}=Math,rad=n=>pi*n/180;
  const both=[-1,1],clamp=(n,a=0,b=1)=>max(a,min(n,b));
  const points=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  const stops=(n,f)=>Array.from({length:n},(_,i)=>[...f(i),i,0]);
  const along=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);
  function pedestal(k,x,y,z,r=13,bottom=209){
    k.rod([x,bottom,z],[x,bottom-6,z],r,"dark",r*.82);
    k.rod([x,bottom-6,z],[x,y,z],3.1,"chrome");
    k.rod([x,y,z],[x,y+7,z],5,"brass");
  }
  function dial(k,x,y,z,r,f,c="sun",divisions=6){
    k.rod([x,y,z-7],[x,y,z],r,"slate");
    k.rod([x,y,z],[x,y,z+2],r-1,"dark");
    k.hoop([x,y,z+2],r-1,1.7,"chrome");
    const at=(a,d)=>[x-d*cos(pi*a),y-d*sin(pi*a),z+3];
    for(let j=0;j<=divisions;j++)k.rod(at(j/divisions,r-4),at(j/divisions,r-(j%3?7:10)),.9,"chalk");
    if(f!=null)k.rod(at(f,0),at(f,r-6),1.45,c);
    k.ball(at(0,0),3,"brass");
  }

  solid("field-refraction-slab",(k,{v,q:[a,b],sent,t})=>{
    const ratio=[.5,1/3,2/3][v],mark=[8,9,8][v],far=[18,16,20][v];
    const X=x=>83+13*x,Z=h=>136-13*h;
    const ray=x=>[X(x),138,Z(x-(1-ratio)*clamp(x-a,0,b-a))];
    k.view(-13,52,[236,144,-6],440);
    k.baseplate(235,183,424,359,-1);
    for(let j=0;j<=24;j+=2){
      k.box([X(j),181.6,-20],.7,.7,312,"dark");
      k.box([239,181.6,Z(j)],312,.7,.7,"dark");
    }
    for(const z of [-155,156])k.rod([79,173,z],[399,173,z],3,"steel");
    k.box([X((a+b)/2),140,0],X(b)-X(a),79,300,"glass");
    for(const [i,x]of [a,b].entries()){
      const c=i?"hot":"blue",u=X(x);
      for(const sign of both){
        k.box([u,141,sign*152],9,82,10,c);
        k.box([u,173,sign*155],18,16,13,"dark");
      }
      k.rod([u,99,-150],[u,99,150],1.7,c);
      k.ball([u,96,152],7,c);
      k.slide(i?"出射面":"入射面",[u,96,152],"a"+i,stops(i?12:10,j=>[X((i?12:1)+j),96,152]));
    }
    const center=X((a+b)/2),l=max(1-a,12-b),r=min(10-a,23-b);
    k.rod([X(a),90,-107],[X(b),90,-107],2.6,"chrome");
    for(const edge of [X(a),X(b)])k.rod([edge,89,-107],[edge,100,-107],3,"steel");
    const grip=n=>[center+13*n,86,-107];
    k.box(grip(0),22,14,26,"ceramic");
    for(const offset of [-5,0,5])k.box([center+offset,78,-107],2,2,17,"slate");
    if(r>l)k.slide("ガラス板を平行移動",grip(0),"a0",Array.from({length:r-l+1},(_,i)=>{
      const n=i+l;return [...grip(n),a-1+n,b-12+n];
    }),{second:1});
    k.rod([54,138,165],[78,138,141],11,"dark");
    k.rod([69,138,150],ray(0),8,"brass",5);
    pedestal(k,62,142,157,12,182);
    for(const [x,h] of [[11,mark],[24,far]]){
      const reached=sent&&24*t>=x-1e-8;
      const miss=reached&&abs(ray(x)[2]-Z(h))>1e-6;
      k.hoop([X(x),138,Z(h)],9,1.7,miss?"sun":"chalk",[1,0,x===11?-ratio:-1]);
      if(reached)k.ball(ray(x),3.6,miss?"sun":"glow");
      k.rod([X(x),147,Z(h)],[X(x),181,Z(h)],1.6,"steel");
    }
    const end=sent?24*t:a;
    k.path([0,min(a,end),min(b,end),end].map(ray),2,"glow");
    k.ball(ray(end),3.5,"glow");
  });

  solid("field-apparent-depth",(k,{v,q:[n,l],sent,t})=>{
    const liquids=[1.2,4/3,1.5,1.6],which=liquids.indexOf(n);
    const marks=[[8,20],[9,15],[6,18]][v],unit=3.6,top=115-3*unit*l;
    k.view(21,18,[235,132,-2],445);
    k.baseplate(238,210,427,136);
    k.box([105,201,2],142,15,68,"dark");
    for(let i=0;i<4;i++){
      const x=51+36*i;
      k.rod([x,190,1],[x,155,1],12,["haze","water","smoke","glass"][i]);
      k.lathe([x,193,1],[[0,0],[14,0],[14,43],[9,49],[8,58],[7,58],[7,49],[12,42],[12,2],[0,2]],"glass");
      k.rod([x,138,1],[x,129,1],9,i===which?"mint":"steel");
      k.hoop([x,172,1],14,1.1,"chalk",[0,1,0]);
    }
    k.box([105,119,1],139,6,8,"steel");
    for(const x of [41,170])k.path([[x,193,-22],[x,119,-22],[x,119,1]],2,"steel");
    k.box([51+36*which,117,2],21,12,23,"mint");
    k.slide("試料の切替",[51+36*which,117,2],"a0",stops(4,j=>[51+36*j,117,2]));
    k.box([316,205,0],205,8,111,"dark");
    k.box([316,157,0],190,84,97,["haze","water","smoke","glass"][which]);
    k.box([316,158,0],196,86,102,"glass");
    for(let i=0;i<l;i++){
      const y=115-(i+.5)*3*unit;
      k.box([316,y,0],200,3*unit-.5,105,"haze");
      k.rod([217,y+5,52],[415,y+5,52],.9,"ray");
    }
    k.box([316,top-6,-24],56,12,18,"brass");
    k.slide("ガラスぶた",[316,top-6,-24],"a1",stops(6,i=>[316,109-3*unit*(i+1),-24]));
    for(const [i,h]of marks.entries()){
      const x=266+99*i,c=i?"sun":"glow",y=115+unit*h;
      k.rod([x,200,0],[x,y,0],1.6,"steel");k.ball([x,y,0],5,c);
      const goal=top+unit*[[10,19],[8,12],[11,21]][v][i];
      for(const sign of both)k.rod([x+8*sign,goal,54],[x+22*sign,goal,54],1.4,c);
      if(!sent)continue;
      const glass=l*min(1,2*t),depth=min(h,marks[1]*max(0,2*t-1));
      const observed=top+unit*(2*glass+depth/n);
      k.rod([x,top,54],[x,observed,54],1.3,c);
      k.hoop([x,observed,54],4.8,1.2,c);
      if(depth>=h){
        for(const sign of both){
          const slope=sign*.22,u=x+unit*depth*slope/n,w=x+(observed-top)*slope;
          k.path([[x,y,0],[u,115,0],[w,top,0],[w+slope*35,top-35,0]],1,c);
          const origin=[x,observed,0],exit=[w,top,0];
          for(let j=0;j<4;j++)k.rod(along(origin,exit,j/4),along(origin,exit,(j+.55)/4),.9,"chalk");
        }
      }
    }
  });

  solid("field-spring",(k,{v,q:[ratio,n],sent,t})=>{
    const x=311+(sent?36*(cos(2*pi*t)-1):0),h=153;
    k.view(23,20,[236,147,1],425);
    k.baseplate(234,200,411,137);
    for(const z of [-26,26]){
      k.box([236,188,z],365,20,10,"dark");k.box([236,177,z],367,4,13,"chrome");
    }
    k.box([62,154,0],14,87,87,"slate");
    k.box([x,153,0],82,18,79,"blue");
    k.box([x,142,0],88,5,82,"steel");
    for(const s of both)for(const u of both){
      const px=x+s*27;
      k.rod([px,164,u*21],[px,164,u*31],11,"rubber");
      k.rod([px,164,u*30],[px,164,u*33],7,"chrome");
    }
    const spring=(a,b,z,turns)=>{
      k.rod([a,h,z],[a+6,h,z],3,"brass");
      k.coil([a+6,h,z],[b-6,h,z],11,turns,2.1,"copper");
      k.rod([b-6,h,z],[b,h,z],3,"brass");
    };
    if(ratio===.5){
      const mid=(69+x-41)/2;
      spring(69,mid-3,0,8);spring(mid+3,x-41,0,8);
      k.rod([mid-4,h,0],[mid+4,h,0],12,"mint");
    }else if(ratio===2)for(const z of [-20,20])spring(69,x-41,z,11);
    else spring(69,x-41,0,11);
    for(let i=0;i<n;i++){
      const a=x-19+(i%2)*38,b=129-21*Math.floor(i/4),z=-18+36*(Math.floor(i/2)%2);
      k.box([a,b,z],36,20,34,"wood");k.box([a,b,z],7,20.6,34.6,"brass");
    }
    k.box([62,151,45],16,66,5,"dark");
    const select=i=>[62,128+i*23,52];
    for(let i=0;i<3;i++)k.ball([62,128+i*23,48],3,"steel");
    const mode=[.5,1,2].indexOf(ratio);
    k.box(select(mode),19,11,9,"mint");
    k.slide("ばね切替",select(mode),"a0",stops(3,select));
    k.box([400,127,0],9,142,15,"slate");
    const lever=i=>[400,175-i*9.7,13];
    for(let i=0;i<=12;i++)k.box([404,175-i*9.7,8],i%4===0?16:8,1.5,1,"chalk");
    k.box(lever(n),18,9,10,"hot");
    k.slide("積載レバー",lever(n),"a1",stops(13,lever));
    const [empty,slope]=[[2,1],[1.5,.5],[2,2]][v];
    const p=(time,r)=>[111-r*cos(pi*time/8),69-r*sin(pi*time/8),-26];
    pedestal(k,111,70,-47,14,199);
    k.rod([111,69,-49],[111,69,-30],37,"slate");
    k.rod([111,69,-30],[111,69,-28],35,"dark");
    k.hoop([111,69,-29],36,1.8,"chrome");
    for(let j=0;j<=8;j++)k.rod(p(j,32),p(j,j%2?27:24),1,"chalk");
    if(sent)k.rod(p(0,0),p(t*sqrt((empty+n*slope)/ratio),27),1.8,"glow");
    k.ball(p(0,0),3.2,"brass");
  });

  solid("field-pendulum-measure-g",(k,{v,q:[a,b],sent,t})=>{
    const [length,period]=[[1,2],[1.8,3],[1.6,4]][v],g=40*length/period**2;
    const time=sent?sqrt(2*max(a,b)/g)*t:0,drop=g*time*time/2;
    const y=h=>40+6.8*h,p=76*length,angle=.18*cos(2*pi*time/period);
    k.view(14,11,[229,118,-8],383);
    k.baseplate(231,210,381,116);
    for(const x of [90,182,266,383]){
      k.rod([x,207,-32],[x,19,-32],4,"steel");
      k.rod([x,210,-32],[x,196,-32],10,"dark");
    }
    k.box([136,21,-30],106,12,22,"slate");
    k.rod([136,26,-34],[136,26,20],6,"brass");
    const at=u=>[136+p*sin(u),26+p*cos(u),11];
    k.path(points(30,s=>at((s-.5)*.36)),1.5,"haze");
    k.rod([136,26,11],at(angle),1.7,"steel");k.ball(at(angle),11,"hot");
    k.box([324,22,-23],129,10,30,"slate");
    k.box([324,27,0],37,10,44,"steel");
    k.rod([324,34,0],[324,200,0],14,"glass");
    k.rod([324,209,0],[324,201,0],21,"rubber");
    for(let j=0;j<=22;j++)k.box([287,y(j),-29],j%5?7:15,1.35,3,"chalk");
    k.box([287,115,-32],16,161,4,"dark");
    for(const [i,h]of [a,b].entries()){
      const x=i?383:266,sign=i?-1:1,c=i?"hot":"blue",yy=y(h);
      k.rod([x,yy-8,-32],[x,yy+8,-32],8,c);
      k.box([x,yy,-14],10,8,37,c);
      k.box([x+sign*20,yy,0],41,8,14,c);
      k.box([x+sign*40,yy,0],7,11,12,"dark");
      if(sent&&drop+1e-8>=h)k.ball([x+sign*40,yy,6],3,"glow");
      k.slide(i?"金の光ゲート":"青の光ゲート",[x,yy,0],"a"+i,stops(22,j=>[x,y(j+1),0]));
    }
    k.ball([324,y(drop),0],10,"chrome");
  });

  solid("field-spring-scale-buoyancy",(k,{v,q:[H,d],sent,t})=>{
    const h=sent?35*t:35,F=6-.1*([.8,.9,.7][v]*min(h,H)+d*max(0,h-H));
    const y=u=>113+2.5*u,top=y(h)-87.5,split=y(H);
    k.view(17,11,[228,119,-5],380);
    k.baseplate(231,210,380,149);
    k.rod([84,209,-40],[84,-7,-40],5,"slate");
    k.rod([84,210,-40],[84,194,-40],18,"dark");
    const from=top-9-2.2*(sent?F:6);
    k.rod([84,from-6,-40],[84,from+6,-40],9,"brass");
    k.path([[84,from,-40],[149,from,-40],[149,from,0]],4,"steel");
    k.coil([149,from,0],[149,top,0],4,5,1.25,"copper");
    k.rod([149,top,0],[149,y(h),0],10,"ceramic");
    for(let j=0;j<7;j++)k.hoop([149,top+12.5*j,0],10,.7,"slate",[0,1,0]);
    k.hoop([149,103,0],51,2,"chrome",[0,1,0]);
    k.rod([149,207,0],[149,split,0],48,"smoke");
    k.rod([149,split,0],[149,113,0],48,"water");
    k.rod([149,208,0],[149,103,0],51,"glass");
    k.hoop([149,113,0],48,1,"ray",[0,1,0]);
    k.hoop([149,split,0],49,1.6,"sun",[0,1,0]);
    for(let j=0;j<=7;j++)k.rod([119,y(5*j),43],[129,y(5*j),48],1,"chalk");
    k.rod([184,108,40],[184,207,40],2,"steel");
    k.box([184,split,40],14,7,11,"hot");
    k.slide("液層の境界",[184,split,40],"a0",stops(14,j=>[184,y(j+11),40]));
    pedestal(k,305,70,-32,24);
    dial(k,305,70,-13,51,sent?F/6:null);
    k.box([300,200,22],180,16,51,"dark");
    for(let i=0;i<5;i++){
      const x=232+34*i;
      k.rod([x,190,22],[x,159,22],11,"water");
      k.rod([x,191,22],[x,150,22],12,"glass");
      k.rod([x,150,22],[x,144,22],9,Math.round((d-1)*10)===i?"mint":"steel");
    }
    const pin=i=>[232+34*i,201,50];
    k.box(pin(Math.round((d-1)*10)),27,10,6,"mint");
    k.slide("下層の試料",pin(Math.round((d-1)*10)),"a1",stops(5,pin));
  });

  solid("field-heat",(k,{v,q:[change,off],sent,t})=>{
    const [a,b,p,ta,tb]=[[2,1,100,31,33],[1,2,50,27,26],[4,2,200,20,36]][v];
    const time=sent?off*t:0,temps=[ta+a*p*min(change,time)/200,tb+b*p*max(0,time-change)/200];
    k.view(18,18,[239,139,0],428);
    k.baseplate(240,210,428,142);
    for(const [i,temp]of temps.entries()){
      const x=i?385:95,c=i?"hot":"blue";
      k.rod([x,207,0],[x,196,0],54,"dark");
      k.rod([x,193,0],[x,112,0],45,"water");
      k.rod([x,196,0],[x,85,0],48,"glass");
      k.hoop([x,85,0],48,2,c,[0,1,0]);
      k.hoop([x,112,0],45,1,"ray",[0,1,0]);
      k.rod([x,79,-47],[x,171,-47],3,c);
      k.rod([x-21,72,17],[x-21,178,17],5,"glass");
      k.ball([x-21,174,17],7,"red");
      k.rod([x-21,174,17],[x-21,174-.73*temp,17],2.7,"laser");
      for(let j=1;j<=6;j++)k.box([x-15,174-.73*j*20,22],8,1.5,2,"chalk");
    }
    const active=sent&&time>=change&&change<off?385:95;
    for(const x of [73,407])k.rod([x,209,-55],[x,43,-55],4,"steel");
    k.box([240,43,-55],356,10,10,"chrome");
    k.path([[active,43,-55],[active,43,0],[active+12,43,0],[active+12,135,0]],5,"dark");
    k.coil([active+12,135,0],[active+12,178,0],13,4,2.8,sent&&t<1?"sun":"copper");
    k.box([active+12,75,0],28,16,28,"slate");
    k.box([240,149,7],139,114,63,"slate");
    k.rod([240,132,5],[240,132,46],66,"dark");
    k.hoop([240,132,46],65,2.4,"chrome");
    const at=(s,r,z=49)=>[240+r*sin(rad(12.5*s-150)),132-r*cos(rad(12.5*s-150)),z];
    for(let j=0;j<=24;j++)k.rod(at(j,j%2?58:j%4?55:52),at(j,61),1,"chalk");
    for(const [i,s]of [change,off].entries()){
      const d=i?52:34,z=i?51:55,c=i?"hot":"blue";
      k.rod(at(0,0,z),at(s,d,z),2.7,c);k.ball(at(s,d,z),5,c);
      k.slide(i?"電源の切断":"槽の切替",at(s,d,z),"a"+i,stops(i?23:21,j=>at(j+i+1,d,z)));
    }
    if(sent)k.rod(at(0,0,58),at(time,57,58),1.35,"glow");
    k.ball([240,132,56],5,"chrome");
  });

  solid("field-hydrostatic-pressure",(k,{v,q:[u,h],sent,t})=>{
    const [slope,offset]=[[10,3],[11,-2],[9,7]][v];
    const X=x=>91+8.3*x,Y=h=>53+8.3*h;
    k.view(13,16,[235,132,-2],395);
    k.baseplate(232,210,400,147);
    k.box([152,204,0],210,9,110,"dark");
    k.box([152,125,0],200,144,101,"haze");
    k.box([152,121,0],205,157,106,"glass");
    for(let i=0;i<=16;i++){
      k.rod([X(i),53,-48],[X(i),Y(16),-48],i%4?.68:1,"slate");
      k.rod([91,Y(i),-48],[X(16),Y(i),-48],i%4?.68:1,"slate");
      k.box([67,Y(i),54],i%4?8:15,1.2,1,"chalk");
    }
    k.hoop([91,53,-8],13,4,"hot",[0,1,0]);
    k.hoop([91,49,-8],13,1.5,"chalk",[0,1,0]);
    k.path([[91,52,5],[91,37,5],[91,37,21]],2,"chrome");
    k.rod([91,34,21],[91,40,21],3,"brass");
    for(let j=0;j<3;j++)k.ball([91,44+4*j,23+2*j],1.1,"sun");
    for(const x of [75,243])k.rod([x,18,27],[x,205,27],2,"chrome");
    k.rod([75,21,27],[243,21,27],4,"slate");
    k.box([X(u),21,27],18,13,17,"hot");
    k.rod([X(u),24,27],[X(u),Y(h)-7,27],1,"steel");
    k.ball([X(u),Y(h),27],8,"sun");k.hoop([X(u),Y(h),27],8,1.5,"hot",[0,1,0]);
    k.slide("横移動台",[X(u),21,27],"a0",stops(17,j=>[X(j),21,27]));
    k.slide("標識の深さ",[X(u),Y(h),27],"a1",stops(17,j=>[X(u),Y(j),27]));
    if(sent){
      const src=[91,53,27],dst=[X(u),Y(h),27];
      const p=along(src,dst,1-abs(2*t-1));
      k.rod(t<.5?src:dst,p,1.65,t<.5?"ray":"glow");k.ball(p,5,"glow");
    }
    pedestal(k,340,107,0,29);
    dial(k,340,107,10,58,sent&&t>=.5?(slope*h+offset+20)/200:null,"ray",10);
    const target=pi*([123,53,61][v]+20)/200;
    k.ball([340-51*cos(target),107-51*sin(target),15],3.1,"sun");
  });

  solid("field-atmospheric-pressure",(k,{v,q:[x,p],sent,t})=>{
    const [l,r,ambient,load]=[[12,8,100,90],[5,15,95,130],[13,7,80,60]][v];
    const mount=s=>78+2.26*s,pressure=n=>25+34*n/ambient;
    k.view(16,13,[238,128,3],425);
    k.baseplate(238,210,422,138);
    for(const [i,area] of [l,r].entries()){
      const u=mount(100*i),radius=8.4*sqrt(area);
      k.rod([u,210,-48],[u,32,-48],6,"slate");
      k.box([u,32,-23],17,12,71,"steel");
      k.rod([u,32,0],[u,68,0],6.4,"brass");
      const grip=n=>[u,pressure(n),15];
      k.rod([u,66,15],grip(p),3,"chrome");
      k.box(grip(p),34,9,12,"blue");
      k.slide(i?"右のポンプ":"左のポンプ",grip(p),"a1",stops(ambient/5-1,j=>grip(5+j*5)));
      k.lathe([u,98,0],[[radius,0],[radius,4],[radius*.76,7],[radius*.56,20],[9,24],[9,31],[5,31],[5,21],[radius*.49,17],[radius*.7,4],[radius-2,0],[radius,0]],"rubber");
      k.hoop([u,96,0],radius,1.7,"blue",[0,1,0]);
      k.hoop([u,76,0],9,2,"steel",[0,1,0]);
      if(sent){
        const cap=(ambient-p)*area/10,need=load*t*(i?x:100-x)/100;
        const color=need>cap+1e-8?"laser":need<cap-1e-8?"ray":"glow";
        k.arrow([u,107,43],[u,107+.53*need,43],2.1,color);
        k.box([u,107+.53*cap,40],22,2.4,3,"sun");
      }
    }
    k.path([[78,55,0],[367,55,0],[367,84,0]],3,"blue");
    k.box([191,104,0],283,12,73,"slate");
    // A standoff rail below the suction bar keeps the weight centred
    // between the same supports and the carriage clear of the bar lip.
    for(const u of [54,327])k.box([u,119,6],8,25,12,"slate");
    k.rod([58,129,6],[323,129,6],3,"chrome");
    const h=mount(x);
    k.box([h,129,6],20,13,15,"hot");
    k.hoop([h,143,6],8,2.2,"brass");
    k.rod([h,150,6],[h,163,6],2.7,"steel");
    k.rod([h,163,6],[h,192,6],16+load/18,"hot");
    k.hoop([h,185,6],16+load/18,1.6,"dark",[0,1,0]);
    k.slide("荷重の取付位置",[h,129,6],"a0",stops(21,j=>[mount(j*5),129,6]));
    k.rod([367,210,0],[367,80,0],19,"slate");k.rod([367,83,0],[367,67,0],14,"chrome");
    const at=(n,r=37)=>[379-r*cos(pi*(1.5*n/ambient-.25)),134-r*sin(pi*(1.5*n/ambient-.25)),28];
    k.rod([379,134,9],[379,134,24],44,"slate");
    k.rod([379,134,24],[379,134,26],43,"dark");
    k.hoop([379,134,27],42,1.8,"chrome");
    for(let n=0;n<=ambient;n+=5)k.rod(at(n,n%10?35:31),at(n,40),.88,"chalk");
    k.rod(at(p,0),at(p,29),1.4,"ray");
    k.ball(at(p,0),3,"brass");k.ball(at(p),4.5,"blue");
    k.slide("圧力調整リング",at(p),"a1",stops(ambient/5-1,j=>at((j+1)*5)));
  });

  solid("field-metal-specific-heat",(k,{v,q:[n,c],sent,t})=>{
    const sel=[.39,.45,.23].indexOf(c),mats=["copper","steel","chrome"];
    const slot=(i,r,z)=>[156+r*sin(pi*i/10),111-r*cos(pi*i/10),z];
    k.view(18,13,[233,119,0],393);
    k.baseplate(238,215,399,137);
    k.box([156,154,-36],53,120,18,"slate");
    k.rod([156,111,-39],[156,111,20],29,"dark");
    k.rod([156,111,-15],[156,111,0],94,"slate");
    k.hoop([156,111,1],96,2.3,"brass");
    for(let i=0;i<20;i++){
      const pt=(u,d)=>slot(i+.035+.93*u,d,0).slice(0,2);
      // Same mass and face area, so depth varies inversely with density.
      // Room-temperature densities in g/cm³, RSC Periodic Table (Al, Cu, Fe, Sn).
      const depth=27*2.7/(i<n?2.7:[8.96,7.87,7.287][sel]);
      k.prism([...points(5,t=>pt(t,91)),...points(5,t=>pt(1-t,38))],.5+depth/2,depth,i<n?"blue":mats[sel]);
      if(sent&&t>.001){
        const output=t*(i<n?.9:c);
        k.rod(slot(i+.5,44,1.7+depth),slot(i+.5,44+47*output,1.7+depth),1.9,"glow");
      }
    }
    k.rod([156,111,13],[156,111,31],29,"steel");
    k.hoop([156,111,31],24,2,"dark");
    k.rod([156,111,35],slot(n,86,35),3,"hot");k.ball(slot(n,86,35),6,"brass");
    k.slide("アルミの境目",slot(n,86,35),"a0",stops(19,j=>slot(j+1,86,35)));
    pedestal(k,342,85,-30,22,214);
    dial(k,342,85,-15,46,sent?t*(.9*n+(20-n)*c)/18:null,"glow");
    const goal=pi*[1968,4185,2394][v]/(90*[40,60,30][v]);
    k.ball([342-40*cos(goal),85-40*sin(goal),-10],3.3,"sun");
    k.box([344,202,16],130,23,47,"dark");
    for(let i=0;i<3;i++)k.box([303+41*i,170,16],34,43,26,mats[i]);
    k.box([303+41*sel,201,40],33,11,7,"hot");
    k.slide("金属試料",[303+41*sel,201,40],"a1",stops(3,j=>[303+41*j,201,40]));
  });

  solid("field-doppler",(k,{v,q:[speed,hz],sent,t})=>{
    const f=[360,380,400][v],choice=u=>[82+3.7*u,176,44];
    const time=t-.5,x=sent?240+3.7*speed*time:choice(speed)[0];
    k.view(14,13,[234,139,10],465);
    k.baseplate(238,208,464,161,4);
    for(const z of [-5,34])k.box([240,165,z],431,15,12,"chrome");
    k.box([240,192,16],443,31,61,"slate");
    k.box([x,139,14],79,17,62,"blue");
    for(const s of both)for(const z of [-5,34]){
      const u=x+26*s;
      k.rod([u,147,z-5],[u,147,z+5],11,"rubber");
      k.rod([u,147,z-5.7],[u,147,z+5.7],6.5,"chrome");
    }
    k.box([x,104,13],52,55,43,"dark");
    k.rod([x,103,32],[x,103,40],20,"slate");
    k.hoop([x,103,41],19,2,"chrome");k.ball([x,103,41],7,"mint",7,3);
    const mic=sent?240:439;
    pedestal(k,mic,70,-40,15,207);
    k.rod([mic,62,-40],[mic,93,-40],10,"rubber");
    k.rod([mic,64,-40],[mic,82,-40],10.5,"steel");
    for(let i=0;i<3;i++)k.hoop([mic,67+5*i,-40],10.5,1,"dark",[0,1,0]);
    const start=sent?240-1.85*speed:choice(0)[0];
    k.rod([start,48,12],[x,48,12],1.5,"sun");
    k.ball([start,48,12],3,"hot");k.ball([x,48,12],3,"sun");
    k.box([240,177,44],335,11,8,"dark");
    k.box(choice(speed),21,11,10,"hot");
    k.slide("速度の目印",choice(speed),"a0",stops(11,j=>choice(8.5*j)));
    if(sent){
      const tx=time<0?f:hz,dir=time<0?1:-1;
      for(let i=0;i<12;i++){
        const age=(4*i+((time*tx)%4+4)%4)/tx;
        if(time>=0&&age>time)break;
        const u=x+3.7*dir*age*(340-dir*speed);
        if((u-240)*dir>0)break;
        k.hoop([u,103,12],22+age*245,1.3,dir>0?"sun":"glow",[1,0,0]);
      }
    }
    const dial=(f,r=46)=>[96+r*sin(rad((f-500)*.75)),66-r*cos(rad((f-500)*.75)),-49];
    pedestal(k,96,80,-67,15,207);
    k.rod([96,66,-79],[96,66,-55],53,"dark");
    k.hoop([96,66,-54],52,2,"chrome");
    for(let i=0;i<=40;i++)k.rod(dial(300+i*10,i%5?40:35),dial(300+i*10,45),i%5?.78:1.25,"chalk");
    k.rod([96,66,-49],dial(hz),2.4,"ray");k.ball(dial(hz),5.6,"blue");
    k.slide("通過後の周波数",dial(hz),"a1",stops(41,i=>dial(300+i*10)));
  });

  solid("field-sound-properties",(k,{v,q:[i,f],sent,t})=>{
    // Equal sound speed makes quarter-wave resonator length proportional to 1/f.
    const src=[[270,360,400,450,540],[240,300,360,480,600],[310,450,600,750,900]][v];
    const kept=src.filter((_,j)=>i!==j),anchor=f*Math.round(kept[0]/f);
    const start=sent?kept[0]+min(1,2*t)*(anchor-kept[0]):kept[0];
    k.view(21,21,[236,143,0],436);
    k.baseplate(239,213,431,169);
    const pipe=(x,z,F,c,muted)=>{
      const h=26700/F;
      k.rod([x,197,z],[x,197-h,z],15,"glass");
      k.rod([x,201,z],[x,194,z],15,c);
      k.hoop([x,197-h,z],15,2.5,c,[0,1,0]);
      k.rod([x,193,z],[x,197-h,z],4,c);
      if(muted)k.rod([x,197-h,z],[x,186-h,z],17,"rubber");
    };
    for(const z of [-39,34])k.box([235,206,z],386,11,40,"dark");
    src.forEach((F,j)=>pipe(73+j*81,-39,F,j===i?"slate":"blue",j===i));
    for(const [j,n]of kept.entries()){
      const hz=start+j*f,x=112+j*81;
      pipe(x,34,hz,"brass",false);
      k.rod([73+81*src.indexOf(n),201,-22],[x,201,18],1.5,"chrome");
      if(sent&&t>=.5+j/6){
        const y=188-26700/hz;
        if(n===anchor+j*f)k.hoop([x,y,34],14,2.8,"glow",[0,1,0]);
        else for(const s of both)k.rod([x-10,y,34+s*10],[x+10,y,34-s*10],2.2,"laser");
      }
    }
    k.box([235,80,-69],350,9,6,"steel");
    for(const x of [60,410])k.rod([x,80,-69],[x,211,-69],3,"slate");
    k.box([73+i*81,80,-67],26,21,9,"red");
    k.slide("消音クリップ",[73+i*81,80,-67],"a0",stops(5,j=>[73+j*81,80,-67]));
    const lever=f=>[79+3.1*(f-65),201,67];
    k.box([234,207,67],331,10,16,"slate");
    k.box(lever(f),16,14,19,"hot");
    // 在旋鈕前緣另排四個齒，齒距與頻差成正比，和前方各管的振動頻率相配。
    for(let i=0;i<4;i++){
      const x=75+.65*f*i;
      k.rod([x,198,82],[x,181,82],1.7,"brass");
      k.ball([x,181,82],3,"sun");
      if(i)k.rod([x-.65*f,198,82],[x,198,82],1.3,"steel");
    }
    k.slide("くしの歯間隔",lever(f),"a1",stops(21,j=>lever(65+j*5)));
  });

  solid("field-resonance-tube-sound-speed",(k,{v,q:[l,cap],sent,t})=>{
    const x=74+4.5*l,mode=cap?3:2;
    k.view(17,18,[234,137,1],435);
    k.baseplate(238,213,424,152);
    for(const i of [0,1]){
      const z=i?36:-36,y=i?139:95,c=i?"ray":"glow";
      for(const u of [88,x-14]){
        pedestal(k,u,y+23,z,13,212);k.hoop([u,y,z],23,2,"chrome",[1,0,0]);
      }
      k.rod([74,y,z],[x,y,z],22,"glass");
      for(const u of [74,x])k.hoop([u,y,z],22,2.1,"blue",[1,0,0]);
      if(cap)k.rod([x,y,z],[x+6,y,z],22.5,"brass");
      if(i){
        const ring=L=>[74+4.5*L/(cap?3:4),y,z];
        k.hoop(ring(l),25,2.3,"chalk",[1,0,0]);
        const mark=L=>[ring(L)[0],y-25,z];
        k.ball(mark(l),4,"brass");
        k.slide("第2音の節",mark(l),"a0",stops(61,j=>mark(j+15)));
      }
      if(sent){
        const cycles=(cap?1:2)*(i?mode:1)/4;
        for(let j=0;j<=12;j++){
          const u=j/12,shape=cos(2*pi*cycles*u),node=abs(shape)<1e-8;
          const dx=node?0:min(6,(x-74)/42)*sin(2*pi*1.125*t*(i?mode:1))*shape;
          k.ball([74+u*(x-74)+dx,y,z],node?3.6:2.55,node?"chalk":c);
        }
      }
    }
    k.box([242,204,62],358,14,10,"slate");
    const cut=l=>[74+4.5*l,195,62];
    k.box(cut(l),10,21,14,"hot");
    k.slide("管長調整台",cut(l),"a0",stops(61,j=>cut(j+15)));
    const at=i=>[438,146-50*i,6];
    k.box([438,147,0],15,130,10,"dark");k.ball(at(cap),11,"brass");
    k.slide("管端のふた",at(cap),"a1",stops(2,at));
  });

  solid("field-malus-law",(k,{v,q:[a,exposure],sent,t})=>{
    const [background,signal]=[[30,0],[120,90],[150,90]][v];
    const elapsed=sent?exposure*t:0;
    k.view(38,20,[237,131,2],415);
    k.baseplate(237,211,417,171);
    pedestal(k,75,107,-8,23,210);
    k.rod([47,107,-8],[106,107,-8],27,"slate",21);
    k.rod([100,107,-8],[110,107,-8],19,"ray");
    // Looking toward the source, positive screen-right is negative z.
    const axis=(x,n,r)=>[x,107-r*sin(rad(n)),-8-r*cos(rad(n))];
    k.rod(axis(112,signal,-19),axis(112,signal,19),2.4,"blue");
    pedestal(k,207,165,-8,23,210);
    k.rod([203,107,-8],[211,107,-8],56,"glass");
    k.hoop([207,107,-8],57,4.5,"chrome",[1,0,0]);
    for(let j=0;j<24;j++){
      const n=15*j;
      k.rod(axis(213,n,j%3?49:45),axis(213,n,54),1.35,"slate");
    }
    k.rod(axis(214,a,-52),axis(214,a,52),3.1,"hot");
    k.ball(axis(214,a,52),7,"brass");
    k.slide("検光子の環",axis(214,a,52),"a0",stops(12,j=>axis(214,15*j,52)));
    k.box([351,120,-8],52,177,102,"dark");
    k.box([323,107,-8],6,94,82,"ceramic");
    for(let i=0;i<2;i++){
      const ratio=cos(rad(a-(i?signal:background)))**2;
      const z=-8+(i?8:-8),c=i?"ray":"sun";
      if(sent){
        k.rod([110,107,z],[204,107,z],4,c);
        if(ratio>1e-7)k.rod([211,107,z],[320,107,z],4*sqrt(ratio),c);
      }
      k.box([340+22*i,116,46],14,121,4,"slate");
      const h=112*elapsed*ratio*(i?.8:1)/9;
      if(h>1e-8)k.box([340+22*i,172-h/2,49],10,h,4,c);
      if(i)k.box([362,172-112*[120,80,180][v]/900,52],20,1.9,2,"glow");
    }
    k.box([201,204,64],244,11,33,"dark");
    const reel=j=>[105+24*j,194,64];
    for(let j=0;j<9;j++)k.box(reel(j),21,4,27,j<elapsed?"glow":j<exposure?"mint":"slate");
    const head=j=>[105+24*j,189,76];
    k.box(head(exposure-1),17,11,9,"brass");
    k.slide("露光時間",head(exposure-1),"a1",stops(9,head));
  });

  solid("field-fiber-optics",(k,{v,q:route,sent,t})=>{
    const map=[
      [[9,1],[8,1],[7,1],[6,1]],
      [[4,2],[8,1],[5,1],[7,1]],
      [[9,1],[7,1],[6,2],[8,1]]
    ][v];
    const total=route.reduce((s,lower,i)=>s+(lower?map[i][0]:10),0);
    k.view(16,40,[238,125,0],474);
    k.baseplate(240,171,477,235);
    let left=total*t,spot,bends=0;
    for(const [i,lower]of route.entries()){
      const x=20+110*i,[length,count]=map[i];
      const upper=points(32,u=>[x+110*u,132,-47*sin(pi*u)**2]);
      const turns=(count===2?[28,82]:[55]).map(d=>[x+d,132,43]);
      const shortcut=[[x,132,0],...turns,[x+110,132,0]];
      k.path(upper,lower?2:3.5,lower?"slate":"mint");
      k.path(shortcut,lower?3.5:2,lower?"mint":"slate");
      for(const p of turns){
        k.ball(p,6,"hot");k.rod([p[0],169,p[2]],p,3,"dark");
      }
      for(const dx of [-11,11]){
        const h=29+(i*9+(dx>0?17:2))%16;
        k.box([x+55+dx,170-h/2,0],19,h,32,"slate");
        k.box([x+55+dx,169-h,0],21,3,34,"steel");
        k.box([x+55+dx,178-h,16],13,6,1,"ray");
      }
      k.rod([x,170,0],[x,132,0],7,"dark");k.ball([x,132,0],7,"chrome");
      const selector=j=>[x+55,121,j?43:-47];
      for(const j of [0,1]){
        const [cx,cy,cz]=selector(j);
        k.hoop([cx,132,cz],10,2.3,"chrome",[0,1,0]);
        if(j===lower){
          k.hoop([cx,cy,cz],13,3,"blue",[0,1,0]);
          for(const d of [-10,10])k.rod([cx+d,131,cz],[cx+d,cy,cz],1.8,"blue");
        }
      }
      k.slide(["A の経路","B の経路","C の経路","D の経路"][i],selector(lower),"a"+i,stops(2,selector));
      if(sent&&!spot){
        const path=lower?shortcut:upper,km=lower?length:10;
        const gaps=path.slice(1).map((p,j)=>Math.hypot(p[0]-path[j][0],p[2]-path[j][2]));
        let d=clamp(left/km)*gaps.reduce((a,b)=>a+b,0);
        for(const [j,gap]of gaps.entries()){
          if(d<gap-1e-7){spot=along(path[j],path[j+1],d/gap);break}
          if(lower&&j<count)bends++;
          d-=gap;
        }
        left-=km;
      }
    }
    k.rod([460,170,0],[460,132,0],7,"dark");k.ball([460,132,0],7,"chrome");
    if(sent){
      const p=spot||[460,132,0],loss=.2*total*t+1.5*bends;
      const pulse=[p[0],p[1]-12,p[2]];
      k.rod(p,pulse,1,"chalk");k.ball(pulse,10,"haze");
      k.ball(pulse,9*10**(-loss/20),"glow");
    }
  });

  solid("field-prism-spectrometer",(k,{v,q:[a,b],sent,t})=>{
    const [a1,a2,b1,b2,target]=[[1.5,1.52,1.6,1.64,1.6],[1.45,1.46,1.55,1.58,2.4],[1.6,1.62,1.5,1.53,2.4]][v];
    const head=sent?14+295*t:78;
    k.view(16,15,[217,117,0],430);
    k.baseplate(218,210,452,137);
    k.rod([1,100,0],[14,100,0],9,"steel");
    k.box([7,155,0],13,105,18,"dark");
    for(const [i,n]of [a,b].entries()){
      const x=77+139*i,tip=i?39:161,base=i?161:39;
      const w=12+4.5*(n-1),c=i?"hot":"blue";
      k.prism([[x,tip],[x-w,base],[x+w,base]],0,64,"haze");
      for(const sign of both)k.path([[x-w,base,sign*32],[x,tip,sign*32],[x+w,base,sign*32]],1.6,c);
      k.rod([x-w,base,-33],[x+w,base,-33],2.6,"chrome");
      k.box([x,125,-42],10,168,10,"slate");
      k.box([x,base,-39],137,8,12,"dark");
      k.rod([x+w,base,-40],[x+w,base,40],3,"steel");
      k.ball([x+w,base,40],7,c);
      k.slide(i?"プリズム B":"プリズム A",[x+w,base,40],"a"+i,stops(12,j=>[x+12+4.5*j,base,40]));
    }
    k.box([313,100,0],8,136,52,"ceramic");k.box([316,164,0],13,90,20,"dark");
    k.box([382,107,0],72,192,30,"dark");
    k.rod([382,195,0],[382,209,0],18,"slate");
    for(let i=-7;i<=7;i++)k.box([357,99-11*i,16],12,1.2,2,"steel");
    k.box([388,99-11*target,16],47,1.8,1,"glow");
    k.rod([14,100,0],[min(head,78),100,0],2.2,"chalk");
    if(sent&&head<=78)k.ball([head,100,0],4,"chalk");
    if(sent&&head>78)for(const i of [0,1]){
      const first=a*((i?a2:a1)-1),second=first-b*((i?b2:b1)-1);
      const y=100-5*first*clamp((head-78)/138),z=i?1.9:0,c=i?"ray":"laser",r=i?1.25:2.5;
      k.rod([78,100,z],[min(head,216),y,z],r,c);
      if(head>216)k.rod([216,y,z],[head,y-5*second*(head-216)/138,z],r,c);
      k.ball([head,y-5*second*max(0,head-216)/138,z],i?2.2:4.6,c);
      if(head>=216)k.ball([378+15*i,99-11*(head>=309?second:first),19],5,c);
    }
  });

  solid("field-resonance",(k,{v,q:[a,b],sent,t})=>{
    const [natural,z,limit]=[[100,.1,3],[80,.2,2],[120,.3,1.55]][v];
    const step=natural/20,f=t<.5?a:b,lo=max(natural/2,f-step),hi=min(1.5*natural,f+step);
    const test=lo+(hi-lo)*clamp(2*t-(t<.5?0:1)),r=test/natural;
    const gain=1/Math.hypot(1-r*r,2*z*r),peak=sent?gain:0;
    k.view(21,15,[236,123,0],420);
    k.baseplate(235,212,422,147);
    k.box([171,112,-27],219,130,53,"wood");
    k.box([171,112,2],203,113,11,"dark");
    k.rod([92,110,7],[92,110,20],23,"slate");
    k.hoop([92,110,20],20,1.8,"brass");
    k.box([189,110,16],5,86,7,"steel");
    const x=189+peak*12;
    k.coil([115,110,18],[x-12,110,18],8,8,2,"copper");
    k.box([x,110,18],22,64,22,"blue");
    k.rod([189,68,17],[x,68,17],2.4,peak>=limit?"laser":"glow");
    k.box([189+12*limit,68,17],3,14,5,"red");
    pedestal(k,351,105,-25,24,211);
    dial(k,351,105,-9,51,sent?peak/6:null,peak>=limit?"laser":"glow");
    k.ball([351-45*cos(pi*limit/6),105-45*sin(pi*limit/6),-4],2.9,"sun");
    k.box([239,183,50],365,53,27,"slate");
    for(let j=0;j<=20;j++){
      const x=79+j*16,hz=natural/2+j*step;
      const recorded=sent&&((abs(hz-a)<=step&&(t>=.5||hz<=test))||(t>=.5&&abs(hz-b)<=step&&hz<=test));
      const cut=hz>=a&&hz<=b;
      k.box([x,185,64],14,17,4,cut?"mint":"steel");
      k.box([x,183,67],12,14,3,"dark");
      if(cut)k.box([x,193,68],11,2.3,2,"glow");
      if(recorded){
        const u=hz/natural,h=1/Math.hypot(1-u*u,2*z*u),bar=h*14*z/.6;
        k.box([x,188-bar/2,70],8,bar,2,h>=limit?"laser":"glow");
      }else k.box([x,181,70],1.4,j%5?7:14,2,"chalk");
    }
    const handle=(j,y)=>[79+16*j,y,67];
    for(const [i,n]of [a,b].entries()){
      const y=i?197:165,pos=handle((n-natural/2)/step,y);
      k.box(pos,11,16,8,i?"hot":"blue");
      k.slide(i?"高域の境界":"低域の境界",pos,"a"+i,stops(21,j=>handle(j,y)));
    }
    if(sent)k.box([79+16*(test-natural/2)/step,181,73],2.4,14,3,"chalk");
  });

  solid("field-physical-pendulum",(k,{v,q:[r,J],sent,t})=>{
    const [mass,d,T2]=[[2,30,2.4],[1.5,50,3.2],[3,40,2]][v];
    const Y=h=>29+1.55*h;
    const head=sent?218+24*min(2*t,1):218;
    const phase=sent?clamp(2*t-1):0;
    const impulse=J*(phase<.5?2*phase**2:1-2*(1-phase)**2),speed=impulse*r*4/(100*mass*T2),reaction=mass*speed-impulse;
    k.view(15,11,[205,119,4],439);
    k.baseplate(216,218,373,146);
    k.box([275,119,-41],44,196,13,"slate");
    k.rod([275,29,-41],[275,29,28],8,"chrome");
    k.box([275,110,0],34,173,27,"wood");
    k.rod([275,29,15],[275,29,28],12,"brass");
    k.ball([275,Y(d),16],7,"blue");
    for(let i=0;i<=10;i++)k.box([262,Y(i*10),14],i%2?6:11,1.4,2,"chalk");
    k.rod([188,214,-25],[188,35,-25],5,"chrome");
    k.rod([188,217,-25],[188,205,-25],12,"slate");
    k.rod([188,Y(r),-25],[188,Y(r),0],8,"slate");
    k.rod([188,Y(r),0],[head,Y(r),0],3.7,"steel");
    k.box([head,Y(r),0],32,21,32,"hot");
    k.rod([head+12,Y(r),0],[head+16,Y(r),0],10,"rubber");
    k.slide("打撃位置",[188,Y(r),0],"a0",stops(19,j=>[188,Y(10+5*j),0]));
    k.box([100,136,30],161,137,19,"slate");
    k.box([100,136,40],152,128,3,"dark");
    const dial=n=>[33+13*n,179,49];
    k.rod([33,80,45],[33,179,45],1.1,"chalk");
    k.rod(dial(0),dial(10),1.2,"chrome");
    for(let i=0;i<=10;i++)k.rod(dial(i),[33+13*i,185,49],1,"steel");
    const trace=u=>[33+26*J*u,179-85*(1-abs(2*u-1)),50];
    k.path([trace(0),trace(.5),trace(1)],1.8,"sun");
    k.box(dial(2*J),10,13,11,"hot");
    k.slide("パルス幅",dial(2*J),"a1",stops(10,j=>dial(j+1)));
    if(sent&&phase>0){
      k.path([trace(0),trace(min(phase,.5)),trace(phase)],2.1,"glow");
      k.ball(trace(phase),3.3,"chalk");
    }
    if(sent){
      k.arrow([282,Y(d),28],[282+22*speed,Y(d),28],2.7,"glow");
      if(abs(reaction)>1e-8)k.arrow([275,29,31],[275+22*reaction,29,31],2.5,"laser");
      else if(impulse>0)k.hoop([275,29,30],13.5,1.7,"glow");
    }
  });

  solid("field-beats",(k,{v,q:[l,r],sent,t})=>{
    const ref=[432,427,434][v],elapsed=t*[.5,.25,.2][v];
    k.view(14,18,[238,135,10],411);
    k.baseplate(238,215,406,140);
    for(const [j,n]of [l,ref,r].entries()){
      const x=103+135*j,c=["blue","chrome","mint"][j],height=101*sqrt(440/n);
      k.box([x,186,-5],100,54,82,"wood");
      k.box([x,187,37],84,38,5,"dark");
      k.rod([x,162,-5],[x,137,-5],6,"chrome");
      k.box([x,136,-5],52,11,16,"steel");
      for(const s of both){
        k.box([x+s*21,136-height/2,-5],10,height,16,"chrome");
        k.box([x+s*21,143-height,-5],12,9,18,c);
      }
      if(j===1){
        k.hoop([x,187,40],14,3,"brass");continue;
      }
      const at=f=>[x-41,49+2.6*(450-f),14];
      k.box([x-41,94,8],11,110,10,"slate");
      k.box([x-41,154,8],11,20,10,"steel");
      k.box(at(n),18,11,15,c);
      k.slide(j?"高音の調整":"低音の調整",at(n),j?"a1":"a0",stops(36,i=>at(415+i)));
      if(sent){
        const beat=abs(n-ref),level=cos(pi*elapsed*beat)**2;
        if(level>1e-8)k.box([x-34+34*level,182,41],68*level,12,3,j?"glow":"ray");
        for(let m=1;m<=elapsed*beat+1e-8;m++)k.ball([x-33+8.25*(m-1),198,41],2.8,"sun");
      }
    }
  });

  solid("field-seismic-waves",(k,{v,q:[p,q],sent,t})=>{
    const [g,a,b,pa,pb]=[[4,3,8,90,180],[5,12,4,90,90],[4,9,12,180,90]][v];
    const phi=t*2*pi,at=z=>[g*sin(z),a*sin(z+rad(pa)),b*sin(z+rad(pb))];
    const offsets=sent?at(phi):[0,0,0],[G,A,B]=offsets.map(d=>1.5*d);
    const peak=i=>{
      const d=i?a:g,w=i?b:a,l=rad(i?pa:0),r=rad(i?pb:pa);
      const ds=w*cos(r)-d*cos(l),dc=w*sin(r)-d*sin(l);
      return phi>=(Math.atan2(ds,dc)+pi)%pi?Math.hypot(ds,dc):max(abs(dc),abs(offsets[i+1]-offsets[i]));
    };
    const limit=i=>sent?(peak(i)>[p,q][i]+1e-8?"laser":"glow"):(i?"hot":"blue");
    k.view(13,15,[238,123,0],464);
    k.baseplate(240,222,466,154);
    k.box([136+G,194,-5],244,12,100,"slate");
    for(const x of [65,201])k.rod([x,211,-42],[x,211,23],11,"dark");
    for(const [i,x]of [90,207].entries()){
      const u=i?B:A,c=i?"hot":"blue";
      k.box([x+u,63,-7],55,12,73,c);
      for(const dx of both)for(const dz of both)k.beam([x+G+dx*20,188,-7+dz*25],[x+u+dx*20,69,-7+dz*25],7,7,"steel");
      for(let j=1;j<=3;j++)k.box([x+u+(G-u)*j/4,69+29.75*j,-7],49,6,62,"dark");
    }
    k.path([[25+G,188,21],[25+G,129,21],[57+A,129,21],[57+A,63,21],[67+A,63,21]],4,"blue");
    const joint=(25+G+57+A)/2;
    k.rod([joint-5,129,21],[joint+5,129,21],6,limit(0));
    const left=117+A,right=180+B,mid=(left+right)/2;
    k.box([mid,68,-8],right-left,6,45,"brass");
    k.box([mid,67,-8],9,10,48,limit(1));
    for(const s of both){
      const z=-8+19*s;
      k.path(points(16,u=>[left+u*(right-left),35+92*u*(1-u),z]),1.45,"brass");
      for(const x of [left,right])k.rod([x,35,z],[x,68,z],2,"slate");
      for(const f of [.25,.75])k.rod([left+f*(right-left),35+92*f*(1-f),z],[left+f*(right-left),68,z],1,"chrome");
    }
    // Coupled two-axis travel limiter, with a separate jaw for the bridge.
    k.box([368,128,-15],190,186,37,"slate");
    k.box([368,124,5],177,166,7,"dark");
    const X=j=>305+7.5*j,Y=j=>189-7.5*j,grip=(u,w)=>[X(u),Y(w),22];
    for(let i=0;i<=18;i+=3){
      k.box([X(i),121.5,9],1,135,1,i?"slate":"hot");
      k.box([372.5,Y(i),9],135,1,1,i?"slate":"blue");
    }
    k.box([X(p),189-q*3.75,13],3,7.5*q,4,"blue");
    k.box([305+3.75*p,Y(q),15],7.5*p,3,4,"hot");
    k.hoop(grip(p,q),6,2.3,"chalk");
    const corners=[[0,0],[18,0],[18,18],[0,18]].map(([u,w])=>[...grip(u,w),u,w]);
    k.pad("可動枠の角",grip(p,q),"a0",corners,{second:1});
    const stop=u=>[284,Y(u),18];
    k.box(stop(q),12,12,11,"hot");k.rod(stop(q),[305,Y(q),15],1.9,"brass");
    k.slide("橋の伸縮量",stop(q),"a1",stops(19,stop));
    const pipe=n=>[X(n),205,22];
    k.box(pipe(p),12,12,11,"blue");
    k.rod(pipe(p),[X(p),189,13],1.9,"brass");
    k.slide("配管の伸縮量",pipe(p),"a0",stops(19,pipe));
    if(sent){
      const point=u=>{
        const [g,a,b]=at(phi*u);
        return [X(abs(a-g)),Y(abs(b-a)),18];
      };
      k.path(points(96,point),1.35,"chalk");k.ball(point(1),4,"glow");
      k.box([X(peak(0)),195,18],3,15,4,limit(0));
      k.box([299,Y(peak(1)),18],15,3,4,limit(1));
    }
  });

  solid("field-sound-interference",(k,{v,q:[gain,delay],sent,t})=>{
    const [a,b,w]=[[2,3,4],[4,3,2],[4,5,1.5]][v];
    const mic=113+254*a/(a+b);
    k.view(21,17,[236,129,3],438);
    k.baseplate(240,211,445,147);
    for(const [i,x]of [73,407].entries()){
      const s=i?-1:1;
      k.box([x,116,-20],68,136,87,"dark");
      k.box([x,194,-20],73,23,90,"wood");
      k.rod([x+s*31,94,-20],[x+s*38,94,-20],23,i?"hot":"blue");
      k.rod([x+s*35,94,-20],[x+s*40,94,-20],21,"rubber",14);
      k.ball([x+s*40,94,-20],5,"steel",10,10);
    }
    pedestal(k,mic,93,-20,14,210);
    k.rod([mic,77,-20],[mic,107,-20],9,"chrome");
    k.hoop([mic,95,-20],9,1.4,"rubber",[0,1,0]);
    k.box([238,49,-51],205,86,12,"dark");
    for(const x of [143,326])k.rod([x,211,-55],[x,58,-55],3.5,"chrome");
    const level=i=>[150+4*i,77-8*i,-38];
    const socket=i=>[221+24*clamp(i-4,0,4),21+14*min(i,4,12-i),-38];
    const jack=level(4*gain-1),tap=socket(delay/30);
    k.rod(level(0),level(7),2,"chrome");
    for(let j=0;j<=11;j++){
      if(j<8)k.ball(level(j),3.5,"brass");
      if(j>0)k.rod(socket(j-1),socket(j),1.5,j<=delay/30?"sun":"slate");
      k.ball(socket(j),3.9,j<=delay/30?"hot":"steel");
    }
    k.path(points(32,t=>{
      const r=1-t;
      return [r*jack[0]+t*tap[0],r*jack[1]+t*tap[1]+65*t*r,-36+80*r*t];
    }),2.5,"mint");
    k.ball(jack,5,"hot");k.ball(tap,5,"hot");
    k.slide("振幅端子",jack,"a0",stops(8,level));
    k.slide("遅延端子",tap,"a1",stops(12,socket));
    k.box([237,156,37],110,108,24,"slate");
    k.rod([237,156,47],[237,156,53],49,"dark");
    k.hoop([237,156,54],49,2.6,"chrome");
    const adjust=min(1,2*t),turn=max(0,2*t-1),angle=rad(delay)+2*pi*(b-a)/w*turn;
    const gap=sent?12*clamp(1-3*abs(sin(angle))):0;
    for(const d of both){
      k.rod([237+d*42,156,55],[237+d*33,156,55],1.1,"steel");
      k.rod([237,156+42*d,55],[237,156+33*d,55],1.1,"steel");
    }
    const reference=44/(1+2*max(1,a/b));
    k.arrow([237,156-gap,56],[237+reference,156-gap,56],1.7,"ray");
    if(sent){
      const scale=reference*gain*a/(a+adjust*(b-a)),x=237+reference*adjust;
      const tip=[x+scale*cos(angle),156+scale*sin(angle),60];
      if(gap>5)k.rod([x,156-gap,56],[x,156+gap,56],.8,"slate");
      k.arrow([x,156+gap,60],[tip[0],tip[1]+gap,60],1.7,"sun");
      if(adjust===1){
        k.arrow([237,156,63],[tip[0],tip[1],63],1.4,"glow");
        k.ball([tip[0],tip[1],63],3,"glow");
      }
      k.rod([113,94,-20],[mic-9,94,-20],1.7,"ray");
      k.rod([367,94,-20],[mic+9,94,-20],1.7*gain,"sun");
    }
  });

  solid("field-polarization",(k,{v,q:angles,sent,t})=>{
    const columns=[[0,60],[0,30],[60,120]][v],drop=sent?clamp((t-.06)/.35):1,insert=sent?clamp((t-.54)/.42):1;
    const reference=[[[37.5,37.5],[0,37.5]],[[12.5,0],[50,37.5]],[[0,37.5],[37.5,0]]][v];
    k.view(13,10,[239,120,1],463);
    k.baseplate(240,220,447,129);
    k.box([136,120,-41],206,200,14,"slate");
    k.box([346,120,-19],210,199,18,"dark");
    for(const x of [41,136,232])k.box([x,118,-16],6,198,44,"steel");
    for(const y of [20,119,218])k.box([137,y,14],200,6,13,"steel");
    for(let i=0;i<2;i++){
      const y=69+i*99,a=angles[i],col=clamp((156*drop-90*i)/66);
      for(let j=0;j<2;j++){
        const x=87+99*j,n=columns[j],dy=(1-col)*86;
        const row=clamp((122*insert-64*(1-j))/58),dx=(1-row)*89;
        k.box([x,y,-29],88,86,8,"dark");
        if(sent)k.box([x,y,-23],83,81,4,"chalk");
        if(col>0)k.box([x,y-dy/2,-10],89,86*col,3,"haze");
        if(col>0&&col<1)k.rod([x-44,y+43-dy,-8],[x+44,y+43-dy,-8],1.8,"ray");
        const fraction=.5*cos(rad(a-n))**2;
        const tint=fraction<1e-8?"rubber":fraction<.25?"slate":fraction<.45?"steel":"chalk";
        if(row>0)k.box([x+dx/2,y,15],89*row,86,3,sent?tint:"smoke");
        for(const [axis,z,c,on]of [[n,-6,"blue",col],[a,19,"hot",row]]){
          k.hoop([x,y,z],37,2,c);
          if(on>=1){
            // The front bezel repeats the first axis as a longer blue index,
            // so the second sheet never hides it in a head-on comparison.
            const front=!sent&&c==="blue",r=front?36:c==="hot"?29:34,w=front?18:!sent?24.5:z;
            k.rod([x-r*cos(rad(axis)),y+r*sin(rad(axis)),w],[x+r*cos(rad(axis)),y-r*sin(rad(axis)),w],front?4:2.5,c);
          }
        }
        // The gold notch is the target. The light bar appears only on test.
        k.box([x,y+38,25],84,8,5,"dark");
        if(sent){
          const area=1-col+col*(.5*(1-row)+row*fraction);
          if(area>1e-8)k.box([x-41+41*area,y+38,28],82*area,6,3,"glow");
        }
        k.box([x-41+.82*reference[i][j],y+38,31],1.6,11,2,"sun");
      }
      if(sent&&insert>0&&insert<1){
        const x=230-188*insert;
        k.rod([x,y-43,23],[x,y+43,23],2,"sun");
      }
      // Each magazine has a copy of all six orientations. The selector
      // loads a complete strip, leaving the other row unchanged.
      const pos=j=>[264+33*j,y+27,19];
      k.box([346,y+27,8],198,10,10,"slate");
      k.rod([246,y+27,16],[444,y+27,16],1.7,"chrome");
      for(let j=0;j<6;j++){
        const x=pos(j)[0],axis=rad(30*j);
        k.box([x,y-10,2],28,52,20,a===30*j?"steel":"slate");
        k.rod([x-11*cos(axis),y-10+11*sin(axis),14],[x+11*cos(axis),y-10-11*sin(axis),14],1.55,"sun");
      }
      k.box(pos(a/30),23,16,14,"hot");
      k.rod(pos(a/30),[pos(a/30)[0],y+16,19],4,"brass",0);
      k.slide(i?"下段の板選択":"上段の板選択",pos(a/30),"a"+i,stops(6,pos));
    }
  });

  solid("field-thin-film",(k,{v,q:[d,n],sent,t})=>{
    const waves=[[600,400],[450,600],[480,600]][v],bottom=62+.19*d;
    k.view(18,15,[237,117,1],400);
    k.baseplate(235,216,405,145);
    k.box([162,(bottom+184)/2,0],191,184-bottom,103,n<1.5?"slate":"violet");
    k.box([162,(bottom+62)/2,0],191,bottom-62,103,"haze");
    k.box([162,197,0],202,26,111,"dark");
    k.box([162,62,0],191,1,102,"glass");
    k.box([244,111,56],8,96,5,"steel");
    k.box([244,bottom,63],26,9,12,"hot");
    // A single, non-repeating micrometer track keeps all 19 settings
    // distinguishable from an oblique view even after several optical cycles.
    const tip=j=>[232+28*cos(rad(130+15*j)),174+28*sin(rad(130+15*j)),82];
    k.rod([232,174,55],[232,174,74],34,"dark");
    k.hoop([232,174,74],33,2,"chrome");
    for(let j=0;j<19;j++){
      const [x,y]=tip(j);
      k.rod([x,y,75],[x+(232-x)*.16,y+(174-y)*.16,75],.95,j%3?"steel":"chalk");
    }
    const handle=tip((d-80)/20);
    k.rod([232,174,79],handle,2,"hot");k.ball(handle,6,"hot");k.ball([232,174,79],5,"chrome");
    k.slide("膜厚の微調整つまみ",handle,"a0",stops(19,tip));
    const pos=i=>[100+62*i,197,59];
    k.box([131,197,57],88,9,6,"slate");
    k.box(pos(n<1.5?0:1),22,13,11,"mint");k.slide("基板の切替",pos(n<1.5?0:1),"a1",stops(2,pos));
    pedestal(k,71,17,-63,8,215);
    k.path([[71,17,-63],[114,17,-63],[114,17,-9]],3,"chrome");
    k.rod([114,9,0],[114,33,0],11,"dark");
    k.rod([114,33,0],[114,62,0],1.7,"chalk");
    k.arrow([129,62,0],[129,15,0],1.8,"glow");
    if(sent){
      const tip=62+(bottom-62)*(1-abs(2*t-1));
      k.rod([162,62,0],[162,t<.5?tip:bottom,0],1.9,"chalk");
      if(t>=.5)k.path([[162,bottom,0],[177,bottom,0],[177,tip,0]],1.9,"uv");
      if(t===1)k.arrow([177,62,0],[177,15,0],1.9,"uv");
      k.ball([t<.5?162:177,tip,0],4,t<.5?"chalk":"uv");
    }
    k.box([349,116,0],112,198,45,"slate");
    for(const [j,w]of waves.entries()){
      const y=60+93*j,phase=2*pi*(3*d*t/w+(t<.5||n<1.5?.5:0));
      k.rod([347,y,21],[347,y,27],37,"dark");
      const gap=sent?7*clamp((cos(phase)-.9)*10):0;
      k.hoop([347,y,27],36,2.2,"chrome");
      const optical=2*pi*3*d/w;
      k.ball([347+36*cos(optical),y-36*sin(optical),31],4,"hot");
      k.arrow([347,y-gap,30],[376,y-gap,30],1.8,"glow");
      if(sent)k.arrow([347,y+gap,33],[347+29*cos(phase),y+gap-29*sin(phase),33],1.8,"uv");
      k.box([347,y+42,26],81,7,5,"dark");
      if(sent&&t===1){
        const q=cos(phase/2)**2;
        if(q>1e-8)k.box([307+40*q,y+42,30],80*q,5,3,j?"uv":"glow");
      }
    }
  });

  solid("field-human-eye",(k,{v,q:[d,h],sent,t})=>{
    const [minP,maxP]=[[51,54],[52,56],[51.5,55]][v],need=50+100/d;
    const power=clamp(need,minP,maxP),focus=50/(power-100/d);
    const X=n=>282-2*n,Y=n=>137-4.7*n,x=X(d),y=Y(h),w=5+1.36*h,stroke=min(1.9,.52*h);
    k.view(16,16,[240,126,3],447);
    k.baseplate(238,215,452,146);
    const center=[378,105,0];
    pedestal(k,378,166,0,29,214);
    k.hoop(center,68,2.7,"chrome",[1,0,0]);
    k.ball([347,105,0],sent?7+1.1*(power-minP):8,"haze",40,40);
    k.hoop([347,105,0],41,2.2,"blue",[1,0,0]);
    k.rod([407,105,0],[411,105,0],52,"smoke");
    k.ball(center,68,"glass",73,68);
    k.hoop([409,105,0],52,2.6,"steel",[1,0,0]);
    for(const z of [-23,23])k.rod([30,193,z],[300,193,z],3.5,"steel");
    k.box([163,205,0],283,16,69,"slate");
    for(let i=10;i<=120;i+=5)k.box([X(i),197,31],1.3,1.3,i%20?7:14,"chalk");
    k.box([x,188,0],21,18,61,"blue");
    k.rod([x,183,-10],[x,142,-10],5,"chrome");
    k.box([x+14,100,-5.5],49,95,7,"ceramic");
    k.rod([x+8,y,0],[x+8,137,0],stroke,"dark");
    for(const u of [0,.5,1])k.rod([x+8,y+4.7*h*u,0],[x+8+w*(u===.5?.7:1),y+4.7*h*u,0],stroke,"dark");
    k.rod([x,y,3],[x+8,y,0],1.1,"brass");
    k.ball([x,y,3],4.5,"hot");
    k.slide("視標の台",[x,188,26],"a0",stops(23,j=>[X(10+5*j),188,26]));
    k.slide("字高調整",[x,y,3],"a1",stops(16,j=>[x,Y(j+1),3]));
    // 斜向導軌按整毫米刻度聯動物距與字高。上限外的點不能繼續延長導軌。
    // A rigid outrigger lets a finger follow the equal-angle carriage
    // without hitting the adjacent height bead on a small screen.
    const link=(x,y)=>[x-34,y,27];
    const track=Array.from({length:23},(_,i)=>{
      const n=10+5*i,g=Math.round(n*h/d);
      return [...link(X(n),Y(g)),i,g-1];
    }).filter(p=>p[4]>=0&&p[4]<16);
    if(track.length>1){
      k.path(track.map(p=>p.slice(0,3)),1.4,"mint");
      k.rod([x,y,3],link(x,y),1.65,"brass");
      k.ball(link(x,y),6.5,"mint");
      k.slide("視角に合わせる",link(x,y),"a0",track,{second:1});
    }
    if(sent){
      const enter=min(1,2*t),exit=max(0,2*t-1),size=28*h/d;
      for(const s of both){
        const c=power===need?"glow":"laser",Y=105+31*s,z=105+31*s*(1-1/d);
        k.rod([317,z,0],[317+30*enter,z+(Y-z)*enter,0],1.4,c);
        if(exit>0)k.rod([347,Y,0],[347+60*exit,105+31*s*(1-exit/focus),0],1.4,c);
      }
      k.rod([317,105-size/2,0],[317+30*enter,105-(1-enter)*size/2,0],1.2,"sun");
      if(exit>0)k.rod([347,105,0],[347+60*exit,105+size*exit,0],1.3,"sun");
      if(exit===1&&power===need)k.rod([407,105,0],[407,105+size,0],3,"sun");
    }
  });

  solid("field-brewster-angle",(k,{v,q:[x,u],sent,t})=>{
    const [n1,n2,below,above]=[[1.5,1,12,8],[1,1.5,12,12],[4/3,1,16,12]][v];
    const point=[240,107,0],bottom=a=>[240-6*a,107+6*below,0],top=a=>[240+6*a,107-6*above,0];
    const source=bottom(x),detector=top(u);
    k.view(17,14,[241,119,-2],410);
    k.baseplate(240,226,410,134);
    if(n1===4/3)k.box([240,165,-41],363,116,2,"water");
    k.box([240,n1>1?165:62,0],364,n1>1?116:90,86,"haze");
    k.box([240,107,0],367,1.5,87,"glass");
    if(n1===1)for(const s of both)k.rod([240+183*s,224,-30],[240+183*s,20,-30],4,"slate");
    for(const [i,fn]of [bottom,top].entries()){
      const [x,y]=i?detector:source;
      const mat=i?"blue":"hot";
      const post=fn(22)[0];
      k.rod([post,y,-23],[post,225,-23],3.3,"dark");
      k.box([post,220,-23],18,10,18,"slate");
      k.rod([fn(2)[0],y,-23],[post,y,-23],3,"chrome");
      k.box([x,y,-15],19,14,21,"dark");
      k.ball([x,y,0],9,mat);
      for(let j=2;j<=22;j+=2)k.box([fn(j)[0],y-6,-23],1.5,6,3,"steel");
      k.slide(i?"受光レール":"光源レール",[x,y,0],"a"+i,stops(11,j=>fn(2+2*j)));
    }
    for(let j=-5;j<=5;j++)k.rod([240,104+j*16,0],[240,111+j*16,0],.8,"steel");
    k.rod(source,along(source,point,sent?min(1,2*t):1),1.9,"sun");
    const input=Math.atan(x/below),output=Math.atan(u/above);
    for(const [s,a,c]of [[-1,input,"hot"],[1,output,"blue"]]){
      k.path(points(28,t=>[240+38*s*sin(t*a),107-38*s*cos(t*a),5]),1.6,c);
    }
    for(let j=0;j<6;j++){
      k.rod(along(point,detector,j/6),along(point,detector,(j+.5)/6),1,"ray");
      k.rod([240+10*j*sin(input),107+10*j*cos(input),0],[240+(10*j+6)*sin(input),107+(10*j+6)*cos(input),0],1,"steel");
    }
    if(sent&&t>.5){
      const theta=Math.atan(x/below),s=n1*sin(theta)/n2,exit=2*t-1;
      const a=n2*cos(theta),b=n1*sqrt(max(0,1-s*s)),power=s>=1?1:((a-b)/(a+b))**2;
      if(power>1e-10)k.rod(point,[240+6*x*exit,107+6*below*exit,0],1+1.3*sqrt(power),"uv");
      if(s<1){
        const reach=above*s/sqrt(1-s*s),f=min(1,28/reach)*exit;
        const hit=[240+6*reach*f,107-6*above*f,0];
        k.rod(point,hit,1.8,"glow");k.ball(hit,3.3,"glow");
        if(t===1&&abs(reach-u)<1e-8)k.hoop(detector,12.5,2.1,"glow");
        if(t===1&&power<1e-10){
          const a=16*s,b=16*sqrt(1-s*s);
          k.path([[240+a,107-b,0],[240+a+b,107+a-b,0],[240+b,107+a,0]],1.4,"glow");
        }
      }
    }
  });
})(window.ProbeLab);
