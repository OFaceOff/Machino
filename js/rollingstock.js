"use strict";
const PAINT={
  frame:"#3a3c42",iron:"#222328",wheel:"#4a4c52",hub:"#a6a9ae",glass:"#ffffff",lamp:"#fff3c4",red:"#e0342b",
  yellow:"#ffc632",ochre:"#d9920f",rail:"#666a72",panto:"#50545d",roof:"#a09e99",roofDark:"#6f7074",
  white:"#e9ebee",grey:"#8a929c",silver:"#dfe3e7",crimson:"#c8342c"
};

const LIVERIES=[
  {main:"#2f74d0",dark:"#1d4a88",light:"#63a6e4",stripe:"#f2c230"},
  {main:"#2f9e58",dark:"#1c6b39",light:"#6cc98d",stripe:"#f4f1e6"},
  {main:"#7d4fc4",dark:"#523289",light:"#aa87e2",stripe:"#f2c230"},
  {main:"#13999d",dark:"#0b6568",light:"#58c7c8",stripe:"#ff8a3d"},
  {main:"#4b586e",dark:"#2b3342",light:"#8490a6",stripe:"#3fd4c2"}
];

function outward(b,pts,color,centre){
  const [p,q,r]=pts;
  const u=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],v=[r[0]-p[0],r[1]-p[1],r[2]-p[2]];
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const m=[0,1,2].map(i=>pts.reduce((s,pt)=>s+pt[i],0)/pts.length-centre[i]);
  b.face(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<0?pts.slice().reverse():pts,color);
}

function hull(b,near,far,color,top){
  const all=[...near,...far];
  const centre=[0,1,2].map(i=>all.reduce((s,p)=>s+p[i],0)/all.length);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    outward(b,[near[i],near[j],far[j],far[i]],i===2&&top?top:color,centre);
  }
  outward(b,near,color,centre);
  outward(b,far,color,centre);
}

const ring=([x,y0,y1,hw,xt=x])=>[[x,y0,-hw],[x,y0,hw],[xt,y1,hw],[xt,y1,-hw]];

function loft(b,sections,color,top){
  for(let i=0;i<sections.length-1;i++)hull(b,ring(sections[i]),ring(sections[i+1]),color,top);
}

function strut(b,p,q,t,color){
  const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],len=Math.hypot(...d)||1,u=d.map(k=>k/len);
  const ref=Math.abs(u[1])<.9?[0,1,0]:[1,0,0];
  let s=[u[1]*ref[2]-u[2]*ref[1],u[2]*ref[0]-u[0]*ref[2],u[0]*ref[1]-u[1]*ref[0]];
  const sl=Math.hypot(...s);
  s=s.map(k=>k/sl*t/2);
  const v=[(s[1]*u[2]-s[2]*u[1]),(s[2]*u[0]-s[0]*u[2]),(s[0]*u[1]-s[1]*u[0])];
  const at=(o,a,c)=>o.map((k,i)=>k+s[i]*a+v[i]*c);
  const end=o=>[at(o,-1,-1),at(o,1,-1),at(o,1,1),at(o,-1,1)];
  hull(b,end(p),end(q),color);
}

function sheet(b,pts,color){
  b.face(pts,color);
  b.face(pts.slice().reverse(),color);
}

function pane(lit,section,dir,u0,u1,v0,v1){
  const [x,y0,y1,hw,xt=x]=section;
  const at=(u,v)=>[x+(xt-x)*v+dir*.14,y0+(y1-y0)*v,u*hw];
  const pts=[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)];
  outward(lit,pts,PAINT.glass,[x-dir*20,(y0+y1)/2,0]);
}

function bogie(b,x,axles){
  const r=axles>2?1.85:2,step=axles>2?4.1:5.2,span=(axles-1)*step,hubY=1.3+r;
  for(let i=0;i<axles;i++){
    const wx=x-span/2+i*step;
    for(const z of [-4.7,4.7])b.tube(wx,hubY,z,r,1.2,PAINT.wheel,Math.PI/2,12);
    for(const z of [-6,6])b.box(wx,hubY-.7,z,1.5,1.4,.5,PAINT.hub);
  }
  for(const z of [-5.55,5.55])b.box(x,hubY-.35,z,span+4,1.2,.6,PAINT.iron);
  b.box(x,hubY+.3,0,4,1.2,9,PAINT.iron);
}

function couplers(b){
  for(const x of [-19.4,19.4])b.box(x,4.3,0,1.8,.9,1.6,PAINT.iron);
}

function dieselLoco(b,lit){
  const P=PAINT;
  bogie(b,-11,3);
  bogie(b,11,3);
  b.box(0,2.2,0,8.6,3,9.4,P.frame);
  b.box(0,5,0,37,1.3,13.6,P.frame);
  b.box(-6,6.3,0,23,6.8,9,P.ochre);
  b.box(-6,13.1,0,23,1.5,9.4,P.roofDark);
  for(const z of [-4.56,4.56])for(let x=-15.8;x<4.6;x+=3.3){
    b.box(x,7,z,2.7,5.3,.14,P.yellow);
    b.box(x,7.4,z*1.02,2,.3,.1,P.iron);
  }
  loft(b,[[-18.2,12.2,15.6,6],[-10,12.2,15.6,6]],P.roofDark,P.roof);
  for(let x=-17.2;x<-10.5;x+=1.7)b.box(x,15.6,0,.8,.35,10,P.iron);
  for(const z of [-6.05,6.05])b.box(-14.1,12.8,z,6.6,2.2,.12,P.iron);
  b.cyl(-6.8,14.6,0,2.3,.8,P.iron,12);
  b.box(-1.8,14.6,0,3.6,1,3.6,P.roof);
  b.box(-1.8,15.6,0,2,.8,2,P.iron);
  b.box(2.8,14.6,0,2.8,.6,7,P.roof);
  b.box(9.2,6.3,0,7.4,4.9,12.6,P.yellow);
  const cab=[12.9,11.2,15.8,6.3,11.3];
  loft(b,[[5.5,11.2,15.8,6.3],cab],P.roof);
  loft(b,[[5.7,15.8,16.6,4.8],[11.1,15.8,16.6,4.8,10.6]],P.roofDark);
  pane(lit,cab,1,-.88,-.08,.2,.82);
  pane(lit,cab,1,.08,.88,.2,.82);
  for(const z of [-6.36,6.36]){
    lit.box(8,12,z,2.8,2.6,.14,P.glass);
    lit.box(10.9,12,z,1.6,2.6,.14,P.glass);
    b.box(9.2,10.7,z,7.4,.45,.14,P.ochre);
  }
  loft(b,[[12.9,6.3,11.4,4.7],[16.3,6.3,10.3,4.4]],P.yellow,P.roof);
  b.box(16.45,8.5,0,.3,1.1,2.6,P.lamp);
  for(const z of [-1.9,1.9])b.box(16.45,6.8,z,.3,2.6,.35,P.iron);
  b.box(11.2,16.5,0,1,.6,2,P.lamp);
  b.box(7,16.6,2.2,2.4,.6,.8,P.iron);
  for(const z of [-6.5,6.5]){
    for(const x of [16.8,18.3])b.box(x,6.3,z,.4,4.2,.4,P.rail);
    b.box(17.55,10.2,z,1.9,.4,.4,P.rail);
    b.box(-6,9.8,z,23,.38,.38,P.rail);
    for(let x=-17.4;x<=5.6;x+=3.83)b.box(x,6.3,z,.34,3.6,.34,P.rail);
    for(const y of [2.5,3.9])b.box(16.9,y,z,2.6,.35,1,P.iron);
  }
  b.box(18.3,10.2,0,.4,.4,13.4,P.rail);
  b.box(18.3,8.3,0,.3,.3,13.4,P.rail);
  loft(b,[[18,2,5,6.6],[19.6,2,3.6,5.2]],P.frame);
  for(const z of [-3.2,3.2]){
    b.box(18.6,5.1,z,.4,.9,1.3,P.lamp);
    b.box(-17.62,11.2,z,.2,.8,.8,P.red);
  }
  couplers(b);
}

function pantograph(b,x,up){
  const P=PAINT;
  for(const dx of [-2.6,2.6])for(const z of [-2.2,2.2])b.cyl(x+dx,15.8,z,.55,.9,P.white,8);
  for(const z of [-2.2,2.2])b.box(x,16.6,z,6.2,.4,.5,P.panto);
  for(const dx of [-2.6,2.6])b.box(x+dx,16.6,0,.5,.4,4.9,P.panto);
  const knee=up?19.4:17.6,top=up?21.8:18.2;
  for(const d of [-1,1])for(const z of [-1.6,1.6]){
    strut(b,[x+d*1.2,17,z],[x+d*3.8,knee,z],.45,P.panto);
    strut(b,[x+d*3.8,knee,z],[x+d*.5,top,z*.6],.45,P.panto);
  }
  b.box(x,top,0,1.6,.4,9.6,P.panto);
  for(const z of [-5,5])b.box(x,top-.35,z,1.6,.4,.6,P.iron);
}

function electricLoco(b,lit,L){
  const P=PAINT;
  bogie(b,-11,2);
  bogie(b,11,2);
  b.box(0,2.6,0,9,2.6,9.4,P.iron);
  b.box(0,5,0,36.4,1.2,13.2,P.frame);
  loft(b,[[-18,6.2,9,6.6],[18,6.2,9,6.6]],L.dark);
  const front=[18,9,14.6,6.6,15.8],back=[-18,9,14.6,6.6,-15.8];
  loft(b,[back,front],L.main,L.light);
  b.box(0,8.5,0,36.4,1,13.4,L.stripe);
  loft(b,[[-14.8,14.6,15.8,5.4,-13.8],[14.8,14.6,15.8,5.4,13.8]],L.light);
  for(const [end,dir] of [[front,1],[back,-1]]){
    pane(lit,end,dir,-.86,-.07,.26,.86);
    pane(lit,end,dir,.07,.86,.26,.86);
    b.box(dir*18.12,7.6,0,.24,1,8,L.stripe);
    for(const z of [-4.6,4.6])b.box(dir*18.2,6.5,z,.3,1,1.4,dir>0?P.lamp:P.red);
    for(const side of [-1,1]){
      const x=dir*18.2;
      outward(b,[[x,9,side*6.6],[x,7.8,side*6.6],[x,6.4,0],[x,7.6,0]],L.stripe,[0,8,0]);
    }
  }
  for(const z of [-6.66,6.66]){
    for(const x of [-13,13])lit.box(x,10.6,z,2.8,2.8,.14,P.glass);
    for(let x=-8;x<=8;x+=4){
      b.box(x,10.2,z,2.8,3.4,.12,L.dark);
      for(const y of [11,12,13])b.box(x,y,z*1.015,2.4,.22,.08,P.iron);
    }
  }
  pantograph(b,-7,true);
  pantograph(b,7,false);
  couplers(b);
}

function coach(b,lit,cab,L){
  const P=PAINT;
  bogie(b,-12,2);
  bogie(b,12,2);
  b.box(-3,2.9,0,6,2,10.4,P.iron);
  b.box(4,2.9,0,4,2,10.4,P.frame);
  b.box(0,4.9,0,36.4,.9,12.6,P.frame);
  const end=cab?[-18,8.9,13.8,6.6,-15.4]:[-18,8.9,13.8,6.6];
  loft(b,[[-18,5.8,8.9,6.6],[18,5.8,8.9,6.6]],L.main);
  loft(b,[end,[18,8.9,13.8,6.6]],P.white);
  b.box(0,8.5,0,36.3,.8,13.34,L.stripe);
  const from=cab?-15:-17.6,mid=(from+17.6)/2,len=17.6-from;
  loft(b,[[from,13.8,15,6,from+.6],[17.6,13.8,15,6]],P.grey);
  b.box(mid,15,0,len-3,.6,7.6,P.roofDark);
  for(const x of [-7,8])b.box(x,15.6,0,6,.8,5.6,P.silver);
  for(const z of [-6.66,6.66]){
    for(let x=-10.4;x<=10.6;x+=4.2)lit.box(x,10.1,z,3.1,2.7,.14,P.glass);
    for(const x of [cab?-13.6:-15,15]){
      b.box(x,6,z,2.7,7,.1,P.silver);
      lit.box(x,10.2,z*1.012,1.5,2.4,.08,P.glass);
    }
  }
  b.box(18.5,6,0,1.1,7.2,7,P.iron);
  if(cab){
    pane(lit,end,-1,-.86,-.07,.2,.82);
    pane(lit,end,-1,.07,.86,.2,.82);
    for(const z of [-4.2,4.2])b.box(-18.15,6.6,z,.3,1,1.4,P.red);
  }else b.box(-18.5,6,0,1.1,7.2,7,P.iron);
  couplers(b);
}

function expressCar(b,lit,dir,panto){
  const P=PAINT;
  bogie(b,-12,2);
  bogie(b,12,2);
  b.box(0,2.8,0,12,2.4,11.6,P.iron);
  const at=(x,y0,y1,hw)=>[dir<0?-x:x,y0,y1,hw];
  const end=dir?4:19;
  loft(b,[at(-19,4.6,8.6,6.7),at(end,4.6,8.6,6.7)],P.crimson);
  loft(b,[at(-19,8.6,13.6,6.6),at(end,8.6,13.6,6.6)],P.silver);
  loft(b,[at(-18.6,13.6,15,5.2),at(end,13.6,15,5.2)],P.grey,P.roofDark);
  for(const z of [-6.64,6.64])for(let x=-15.6;x<end-1;x+=3.5){
    lit.box(dir<0?-x:x,9.8,z,3.1,2.6,.14,P.glass);
  }
  for(const z of [-6.62,6.62])b.box(dir<0?15.4:-15.4,5.6,z*1.02,2.4,7.4,.1,P.grey);
  if(dir){
    loft(b,[at(4,4.6,8.6,6.7),at(11,4.6,8.6,6.4),at(16,4.6,8.4,5.2),at(19.8,4.8,6.4,2.4)],P.crimson);
    loft(b,[at(4,8.6,15,6.4),at(10,8.6,14,5.9),at(16,8.4,9.6,4.6)],P.silver);
    const a=dir*10.2,c=dir*15.4,face=[[a,14.14,-4.6],[a,14.14,4.6],[c,10.5,3.7],[c,10.5,-3.7]];
    outward(lit,face,P.glass,[a,0,0]);
    for(const z of [-2.2,2.2])b.box(dir*19.6,5.6,z,.5,.8,1.2,dir>0?P.lamp:P.red);
  }else{
    b.box(19.2,6,0,.8,7.4,7,P.iron);
  }
  if(panto)pantograph(b,0,true);
  couplers(b);
}

function coalHeap(load,variant,lift=0){
  const shades=["#1b1c1f","#26272b","#303136","#202125"],nx=12,nz=4;
  const noise=(i,j)=>{const k=Math.sin(i*12.9898+j*78.233+variant*3.7)*43758.5453;return k-Math.floor(k)};
  const point=(i,j)=>{
    const side=j===0||j===nz,cap=i===0||i===nx;
    const rise=side||cap?0:(1.5+noise(i,j)*1.3)*Math.sin(i/nx*Math.PI)**.3;
    const jitter=side||cap?0:noise(j,i)-.5;
    return [-16.6+i*33.2/nx+jitter,13.4+lift+rise,-6.1+j*12.2/nz+jitter*.8];
  };
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j);
    load.face([a,b,c],shades[Math.floor(noise(i+7,j)*4)]);
    load.face([a,c,d],shades[Math.floor(noise(i,j+7)*4)]);
  }
}

function hopper(b,load,shade,loaded){
  const P=PAINT;
  const body=["#8f4233","#7e3a2f","#9a4f38"][shade],rim="#b4634b",inner="#a2574a";
  bogie(b,-12,2);
  bogie(b,12,2);
  for(const z of [-5.8,5.8])b.box(0,5,z,37,1.2,.9,body);
  for(const x of [-17.8,17.8])b.box(x,5,0,1.6,1.2,13,body);
  for(const z of [-6.3,6.3])b.box(0,6.2,z,34,7.8,.5,body);
  for(const z of [-6.45,6.45])b.box(0,14,z,35,.8,1,rim);
  for(const x of [-17.2,17.2])b.box(x,14,0,.9,.8,13.9,rim);
  for(let x=-17;x<=17.1;x+=4.25)for(const z of [-6.75,6.75])b.box(x,6.2,z,.55,7.8,.45,body);
  for(const d of [-1,1]){
    sheet(b,[[d*17,14,-6.1],[d*17,14,6.1],[d*9,7,6.1],[d*9,7,-6.1]],inner);
    for(const z of [-6,6])b.box(d*17,6.2,z,.7,7.8,.7,body);
    for(let y=6.6;y<13.6;y+=1.7)b.box(d*15.6,y,d*7.05,1.8,.25,.2,P.iron);
  }
  b.box(0,6.4,0,18.4,.6,12.2,inner);
  for(const x of [-4.4,4.4]){
    const square=(y,w,d)=>[[x-w,y,-d],[x-w,y,d],[x+w,y,d],[x+w,y,-d]];
    hull(b,square(3.2,1.8,3.4),square(6.4,4,6),body);
  }
  if(loaded)coalHeap(load,shade);
  else for(const x of [-5.6,0,5.6]){
    strut(b,[x,12.8,-6.1],[x,12.8,6.1],.7,rim);
    sheet(b,[[x,7,-6],[x,7,6],[x,11.6,0]],inner);
  }
  couplers(b);
}

function flatWagon(b){
  const P=PAINT;
  bogie(b,-12,2);
  bogie(b,12,2);
  b.box(0,4.4,0,37,1,12.6,P.frame);
  for(const z of [-6.2,6.2]){
    b.box(0,3.6,z,26,.9,.6,P.iron);
    for(let x=-15;x<=15;x+=5)b.box(x,4.5,z*1.03,.8,.8,.4,P.hub);
  }
  for(const x of [-17.8,17.8])b.box(x,5.4,0,1.4,1.3,13,"#c98a1e");
  couplers(b);
}

function carModel(type,role,variant){
  const key=type+role+variant;
  if(GEO[key])return GEO[key];
  const b=new Builder(),lit=new Builder(),load=new Builder(),glow=new Builder();
  const lead=role==="head",tail=role==="tail";
  if(type==="mt"){
    bogie(b,-12,2);
    bogie(b,12,2);
    repairCar(b,lit,role);
  }else if(type==="px"){
    const livery=LIVERIES[variant%LIVERIES.length];
    if(lead)electricLoco(b,lit,livery);
    else coach(b,lit,tail,livery);
  }else if(type==="bb"){
    if(lead)engineFront(b,lit);
    else if(role==="rear")engineRear(b,lit);
    else if(role==="tender")tender(b,load);
    else digitWagon(b);
  }else if(type==="ex")expressCar(b,lit,lead?1:tail?-1:0,variant===1);
  else if(lead)dieselLoco(b,lit);
  else if(role==="flat")flatWagon(b);
  else hopper(b,load,variant%3,variant>=3);
  const body=b.geometry();
  GEO[key]={body,edges:new THREE.EdgesGeometry(body,35),lit:lit.n?lit.geometry():null,load:load.n?load.geometry():null,glow:glow.n?glow.geometry():null};
  return GEO[key];
}
