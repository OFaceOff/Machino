"use strict";
const STEAM={black:"#2e3036",soot:"#202126",graphite:"#53565e",tire:"#8b9097",steel:"#b4b9c0",gold:"#e8b93c",brass:"#b98f3b"};
const SPECIAL_DIGITS="2027";
const DRIVER=2.9,CRANK=1.25,PUFFS=54;
const BIG_BOY={
  head:{drivers:[-13,-7,-1,5],pin:-1,cross:9.4},
  rear:{drivers:[-6,0,6,12],pin:6,cross:15.4}
};
const STEAM_CACHE={textures:{},figures:{}};
const CARGO={body:"#c4581f",dark:"#8e3b14",rail:"#e07a36",stencil:"#f2e8da"};
const PARTY={face:"#eceae3",rim:"#ffffff",side:"#d3d6dc",bulb:"#ffdc7a",gold:["#d49a17","#f6cc4a"],silver:["#aab4c2","#eef1f6"],pearl:"#fbf8f0"};
const DEPTH=5,DECK=7.6,LEAN=.24;

function driverWheel(b,x){
  const S3=STEAM,y=1.3+DRIVER;
  for(const side of [-1,1]){
    b.tube(x,y,side*4.6,DRIVER,1.1,S3.tire,Math.PI/2,18);
    b.tube(x,y,side*4.75,DRIVER-.55,1.2,S3.soot,Math.PI/2,18);
    b.tube(x,y,side*4.9,.8,1.3,S3.steel,Math.PI/2,10);
    for(let k=0;k<4;k++){
      const a=k*Math.PI/4,dx=Math.cos(a)*(DRIVER-.6),dy=Math.sin(a)*(DRIVER-.6);
      strut(b,[x-dx,y-dy,side*5.4],[x+dx,y+dy,side*5.4],.3,S3.graphite);
    }
  }
}

function smallAxle(b,x,r){
  const S3=STEAM,y=1.3+r;
  for(const side of [-1,1]){
    b.tube(x,y,side*4.6,r,1.1,S3.tire,Math.PI/2,14);
    b.tube(x,y,side*4.8,r-.5,1.1,S3.soot,Math.PI/2,14);
    b.tube(x,y,side*5.1,.55,.9,S3.steel,Math.PI/2,8);
  }
}

function cylinderBlock(b,x,len){
  const S3=STEAM;
  for(const z of [-5.7,5.7]){
    b.tube(x,6.2,z,2.25,len,S3.black,0,16);
    b.tube(x+len/2+.2,6.2,z,1.75,.4,S3.steel,0,14);
    b.tube(x,8.5,z*.9,1.1,len*.8,S3.soot,0,10);
  }
  b.box(x,4.6,0,len-1,3.2,8,S3.soot);
}

function runningGear(b,x0,x1){
  const S3=STEAM,mid=(x0+x1)/2,len=x1-x0;
  b.box(mid,5.6,0,len,1.4,7.6,S3.soot);
  for(const z of [-6.5,6.5]){
    b.box(mid,8.4,z,len,.45,1.3,S3.soot);
    b.box(mid,8.85,z*1.09,len,.25,.18,S3.gold);
    b.box(mid,13.6,z*.9,len,.3,.3,S3.steel);
    for(let x=x0+2;x<x1-1;x+=5.5)b.box(x,8.8,z*.9,.25,4.8,.25,S3.steel);
    b.tube(mid,9.6,z*.82,.55,len-3,S3.brass,0,8);
  }
}

function engineFront(b,lit){
  const S3=STEAM;
  for(const x of BIG_BOY.head.drivers)driverWheel(b,x);
  smallAxle(b,11.4,1.75);
  smallAxle(b,15.6,1.75);
  cylinderBlock(b,12,4.6);
  runningGear(b,-20.5,15);
  b.tube(-3,12,0,5.2,35,S3.black,0,20);
  for(const x of [-15,-5,5])b.tube(x,12,0,5.36,.55,S3.gold,0,20);
  b.tube(16.1,12,0,5.4,3.4,S3.graphite,0,20);
  b.tube(17.95,12,0,4.1,.4,S3.soot,0,20);
  b.tube(18.2,12,0,1,.4,S3.steel,0,10);
  b.tube(18.6,14.6,0,1.55,1.6,S3.soot,0,14);
  lit.box(19.45,13.6,0,.2,2,2,"#ffffff");
  b.box(19.6,13.6,0,.16,2,2,"#fff3c4");
  for(const x of [8.6,12.6]){
    b.cyl(x,16.6,0,1.55,2.1,S3.soot,12);
    b.cyl(x,18.5,0,1.8,.45,S3.gold,12);
  }
  b.cyl(2,16.4,0,2.7,1.9,S3.black,14);
  b.cyl(-9,16.4,0,2.2,1.7,S3.black,14);
  b.cyl(2,18.3,0,1.3,.5,S3.gold,12);
  b.cyl(16.2,17,0,.9,1,S3.brass,10);
  b.box(18,7.2,0,3.6,.8,13.2,S3.soot);
  b.box(19.2,4.6,0,1,2.7,12.6,S3.black);
  loft(b,[[18.6,1.9,5.4,6.4],[21,1.9,3.2,4.4]],S3.soot);
  for(let z=-4.8;z<=4.8;z+=1.6)strut(b,[19.4,4.9,z*1.15],[21.15,2.2,z*.85],.4,S3.graphite);
  for(const z of [-6,6]){
    for(const x of [16.8,19.4])b.box(x,8,z,.3,4.4,.3,S3.steel);
    b.box(18.1,12.4,z,2.9,.3,.3,S3.steel);
  }
  b.box(19.4,12.4,0,.3,.3,12.2,S3.steel);
  b.box(15.6,17.2,0,1,3,8.4,S3.soot);
  couplers(b);
}

function engineRear(b,lit){
  const S3=STEAM;
  for(const x of BIG_BOY.rear.drivers)driverWheel(b,x);
  smallAxle(b,-11.4,2.05);
  smallAxle(b,-16,2.05);
  cylinderBlock(b,18,4.4);
  runningGear(b,-8,20.5);
  b.tube(11,12,0,5.2,19,S3.black,0,20);
  b.tube(12,12,0,5.36,.55,S3.gold,0,20);
  b.cyl(9,16.4,0,2.4,1.8,S3.black,14);
  b.box(-3,7,0,10,8,12,S3.black);
  b.box(-3,15,0,10,1.6,10,S3.black);
  b.box(-3,16.6,0,9,.7,7,S3.soot);
  b.box(1.9,10,0,.5,6,12.3,S3.gold);
  for(const z of [-6.1,6.1])for(const x of [-6,-2.5])b.box(x,9,z,2.4,3.6,.4,S3.soot);
  b.box(-13,6,0,9.8,2.4,12.6,S3.soot);
  b.box(-13,8.4,0,9.8,9,13.2,S3.black);
  b.box(-13.2,17.4,0,11,.9,13.8,S3.soot);
  b.box(-13.2,18.3,0,9,.5,8,S3.graphite);
  for(const z of [-6.66,6.66]){
    for(const x of [-10.6,-14.8])lit.box(x,12.8,z,2.9,3,.14,"#ffffff");
    b.box(-13,11.9,z,9.9,.45,.14,S3.gold);
    b.box(-13,16.4,z,9.9,.35,.14,S3.gold);
  }
  for(const z of [-4.8,4.8])lit.box(-8.02,13.2,z,.14,2.6,2,"#ffffff");
  b.box(-18.4,5.8,0,1.4,1,10,S3.graphite);
}

function tender(b,load){
  const S3=STEAM;
  b.box(0,4.4,0,37,1.6,11,S3.soot);
  for(const x of [14.2,10])smallAxle(b,x,1.9);
  for(const x of [3.6,-.6,-4.8,-9,-13.2])smallAxle(b,x,1.9);
  for(const z of [-5.7,5.7])b.box(12.1,2.9,z,8,1.1,.5,S3.graphite);
  b.box(0,6,0,36,9.4,13,S3.black);
  b.box(0,15.4,0,36,1,13.4,S3.soot);
  for(const z of [-6.56,6.56]){
    b.box(0,8,z,36.1,.5,.12,S3.gold);
    b.box(0,13.4,z,36.1,.5,.12,S3.gold);
    for(let x=-16;x<=16;x+=4)b.box(x,6.6,z,.3,.3,.16,S3.steel);
  }
  for(const z of [-6.3,6.3])b.box(0,16.4,z,36,.9,.6,S3.black);
  for(const x of [-17.7,17.7])b.box(x,16.4,0,.6,.9,12,S3.black);
  coalHeap(load,2,3);
  for(const z of [-1.9,1.9])b.box(-18.2,9,z,.2,1,1,"#e0342b");
  couplers(b);
}

function ball(b,x,y,z,r,color,seg=9,rings=6){
  const at=(i,j)=>{
    const t=j/rings*Math.PI-Math.PI/2,a=i/seg*Math.PI*2,c=Math.cos(t)*r;
    return [x+Math.cos(a)*c,y+Math.sin(t)*r,z-Math.sin(a)*c];
  };
  for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){
    if(j===0)b.face([at(i,0),at(i+1,1),at(i,1)],color);
    else if(j===rings-1)b.face([at(i,j),at(i+1,j),at(i,j+1)],color);
    else b.face([at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],color);
  }
}

function digitWagon(b){
  bogie(b,-12,2);
  bogie(b,12,2);
  b.box(0,4.4,0,37,1.2,11,PAINT.iron);
  b.box(0,5.2,0,36.4,DECK-5.2,12.4,CARGO.dark);
  for(const z of [-6.35,6.35]){
    b.box(0,4.9,z,36.6,2.9,.5,CARGO.body);
    b.box(0,7.7,z,36.8,.45,.7,CARGO.rail);
    for(let x=-16.8;x<=16.9;x+=4.8)b.box(x,4.9,z*1.06,.55,2.9,.25,CARGO.dark);
    for(const x of [-9.6,9.6])b.box(x,6,z*1.07,2.6,.55,.12,CARGO.stencil);
    b.tube(0,5.6,z*1.15,1.35,.35,PAINT.red,Math.PI/2,10);
    b.tube(0,5.6,z*1.19,.7,.35,CARGO.dark,Math.PI/2,8);
  }
  for(const x of [-18.35,18.35])b.box(x,4.9,0,.5,3,13.2,CARGO.body);
  for(const end of [-1,1]){
    ball(b,end*15.4,DECK+2.1,3.1,2.1,PARTY.gold[1]);
    ball(b,end*14.1,DECK+1.7,-2.7,1.7,PARTY.silver[1]);
    ball(b,end*16.6,DECK+1.3,-.4,1.3,PARTY.pearl);
  }
  couplers(b);
}

const arc=(cx,cy,rx,ry,from,to,n)=>Array.from({length:n+1},(_,i)=>{
  const a=(from+(to-from)*i/n)*Math.PI/180;
  return [cx+Math.cos(a)*rx,cy+Math.sin(a)*ry];
});

const DIGIT_SHAPES={
  "0":()=>({outer:arc(0,16,11.2,16,0,345,23),holes:[arc(0,16,4.6,9.4,0,345,23)]}),
  "2":()=>({outer:[...arc(0,21.5,10.5,10.5,176,-35,16),[0,6.5],[11,6.5],[11,0],[-11,0],[-11,5.5],...arc(0,21.5,4,4,-35,176,10)],holes:[]}),
  "7":()=>({outer:[[-11,32],[11,32],[11,26.5],[1.5,0],[-6.5,0],[3,25.5],[-11,25.5]],holes:[]})
};

const loopArea=loop=>loop.reduce((s,p,i)=>{const q=loop[(i+1)%loop.length];return s+p[0]*q[1]-q[0]*p[1]},0);

function slab(b,shape){
  const outer=loopArea(shape.outer)>0?shape.outer:[...shape.outer].reverse();
  const holes=shape.holes.map(h=>loopArea(h)<0?h:[...h].reverse());
  const all=[...outer,...holes.flat()],h=DEPTH/2;
  const vectors=loop=>loop.map(p=>new THREE.Vector2(p[0],p[1]));
  for(const tri of THREE.ShapeUtils.triangulateShape(vectors(outer),holes.map(vectors))){
    const pts=tri.map(i=>all[i]);
    if(loopArea(pts)<0)pts.reverse();
    b.face(pts.map(p=>[p[0],p[1],h]),PARTY.face);
    b.face(pts.slice().reverse().map(p=>[p[0],p[1],-h]),PARTY.side);
  }
  const loops=[outer,...holes];
  for(const loop of loops)loop.forEach((p,i)=>{
    const q=loop[(i+1)%loop.length];
    b.face([[p[0],p[1],h],[p[0],p[1],-h],[q[0],q[1],-h],[q[0],q[1],h]],PARTY.side);
  });
  return loops;
}

function marquee(b,glow,loops){
  const z=DEPTH/2;
  for(const loop of loops){
    let carry=0;
    loop.forEach((p,i)=>{
      const q=loop[(i+1)%loop.length],len=Math.hypot(q[0]-p[0],q[1]-p[1]);
      strut(b,[p[0],p[1],z+.3],[q[0],q[1],z+.3],1.1,PARTY.rim);
      for(;carry<len;carry+=2.7){
        const k=carry/len;
        glow.box(p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k-.36,z+1.05,.72,.72,.4,PARTY.bulb);
      }
      carry-=len;
    });
  }
}

const jitter=k=>{const v=Math.sin(k*91.17)*43758.5453;return v-Math.floor(v)};

function garland(b,from,to,sag,colors){
  const n=Math.ceil((Math.hypot(to[0]-from[0],to[1]-from[1])+Math.abs(sag))/.45),z=DEPTH/2+1.6;
  for(let i=0;i<=n;i++){
    const t=i/n,x=from[0]+(to[0]-from[0])*t,y=from[1]+(to[1]-from[1])*t-Math.sin(Math.PI*t)*sag;
    const a=jitter(i+from[0]*7+to[1])*Math.PI*2,r=.75+jitter(i*3+to[0])*.6,dz=(jitter(i*5+from[1])-.5)*.9;
    strut(b,[x-Math.cos(a)*r,y-Math.sin(a)*r,z-dz],[x+Math.cos(a)*r,y+Math.sin(a)*r,z+dz],.5,colors[i%2]);
  }
}

function star(b,x,y,r){
  const z=DEPTH/2+1.2;
  const pts=Array.from({length:10},(_,i)=>{
    const a=Math.PI/2+i*Math.PI/5,k=i%2?r*.45:r;
    return [x+Math.cos(a)*k,y+Math.sin(a)*k,z];
  });
  for(let i=0;i<10;i++)b.face([[x,y,z+r*.35],pts[i],pts[(i+1)%10]],PARTY.gold[i%2]);
}

function burst(b,x,y,r){
  const z=DEPTH/2+1;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,k=i%2?r*.65:r;
    strut(b,[x+Math.cos(a)*r*.2,y+Math.sin(a)*r*.2,z],[x+Math.cos(a)*k,y+Math.sin(a)*k,z],.3,PARTY.gold[i%2]);
  }
  ball(b,x,y,z,.5,PARTY.gold[1],6,4);
}

function streamer(b,x,y,len){
  const z=DEPTH/2+1.4;
  let px=x,py=y;
  for(let i=1;i<=6;i++){
    const nx=x+(i%2?.65:-.65),ny=y-len*i/6;
    strut(b,[px,py,z],[nx,ny,z],.32,PARTY.gold[i%2]);
    px=nx;
    py=ny;
  }
}

function bunting(b,x0,x1,y){
  const z=DEPTH/2+1.5;
  strut(b,[x0,y,z],[x1,y,z],.25,PARTY.gold[0]);
  for(let x=x0+1.4,i=0;x<x1-.8;x+=2.6,i++)b.face([[x-1,y,z+.1],[x,y-2.4,z+.1],[x+1,y,z+.1]],i%2?PARTY.gold[0]:PARTY.gold[1]);
}

const bauble=(b,x,y,color)=>ball(b,x,y,DEPTH/2+1.6,1.15,color,8,5);

const FIGURE_DECOR=[
  b=>{
    garland(b,[-9,24],[8.5,23],-6,PARTY.gold);
    garland(b,[-8,9],[6,17],1,PARTY.silver);
    star(b,6.5,20,2.1);
    star(b,-4.5,9,1.7);
    burst(b,3.5,28,2.8);
    bauble(b,-7.5,24,PARTY.gold[1]);
    streamer(b,-9.6,22,5.5);
  },
  b=>{
    garland(b,[-9.4,22.5],[-2,30.6],-1.6,PARTY.gold);
    garland(b,[-10.4,13.5],[-4,7.6],1.4,PARTY.gold);
    garland(b,[3,3.6],[10,13],1.4,PARTY.gold);
    garland(b,[9.8,21.5],[5,18],.8,PARTY.silver);
    star(b,-7.8,18,2.2);
    star(b,7.8,8,1.9);
    star(b,.5,3.6,1.6);
    burst(b,6.5,25.5,3);
    bauble(b,-6,8.5,PARTY.silver[1]);
    bauble(b,8,16,PARTY.gold[1]);
  },
  b=>{
    garland(b,[-3,30],[8,18.5],-2.6,PARTY.gold);
    garland(b,[-7,9],[3.5,15],-.6,PARTY.silver);
    star(b,7.5,23,2);
    star(b,-7.8,22.5,1.7);
    burst(b,-4.5,28,2.8);
    bauble(b,3,11,PARTY.gold[1]);
    streamer(b,9,18,6);
  },
  b=>{
    bunting(b,-10,10,31.2);
    garland(b,[10,27],[3.5,14],.6,PARTY.silver);
    garland(b,[3,19],[-3.5,6],-1.4,PARTY.gold);
    star(b,3.6,18,2.1);
    star(b,-2.6,3.4,1.8);
    star(b,-7.5,27.6,1.6);
    bauble(b,0,9.5,PARTY.gold[1]);
    streamer(b,-10.2,25.6,7);
    streamer(b,9.8,25,6);
  }
];

function figureModel(index){
  if(!STEAM_CACHE.figures[index]){
    const b=new Builder(),glow=new Builder(),ch=SPECIAL_DIGITS[index];
    marquee(b,glow,slab(b,DIGIT_SHAPES[ch]()));
    FIGURE_DECOR[index](b);
    if(ch==="2"){
      b.box(0,.1,DEPTH/2+1.3,23.4,7.6,2.2,PARTY.pearl);
      for(let x=-11;x<=11.1;x+=2.2)glow.box(x,7.5,DEPTH/2+2.3,.72,.72,.5,PARTY.bulb);
    }
    STEAM_CACHE.figures[index]={body:b.geometry(),glow:glow.geometry()};
  }
  return STEAM_CACHE.figures[index];
}

function partyMaterial(){
  if(!GFX.party){
    GFX.party=new THREE.MeshLambertMaterial({vertexColors:true});
    GFX.party.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.2;");
    };
  }
  return GFX.party;
}

function figure(index){
  const model=figureModel(index),group=new THREE.Group(),tilt=new THREE.Group();
  const body=new THREE.Mesh(model.body,partyMaterial());
  body.castShadow=body.receiveShadow=true;
  tilt.rotation.x=-LEAN;
  tilt.add(body,new THREE.Mesh(model.glow,GFX.basic));
  let sign=null;
  if(SPECIAL_DIGITS[index]==="2"){
    sign=plate(greetingMaterial(),22,6.2,0,3.9,DEPTH/2+2.46,0);
    tilt.add(sign);
  }
  group.add(tilt);
  return {group,sign};
}

function plateMaterial(key,w,h,back,ink,edge,size){
  if(!STEAM_CACHE.textures[key]){
    const text=key.split(":")[1];
    const map=canvasTexture(w,h,g=>{
      g.fillStyle=back;
      g.fillRect(0,0,w,h);
      g.lineWidth=Math.round(h*.07);
      g.strokeStyle=edge;
      g.strokeRect(g.lineWidth/2,g.lineWidth/2,w-g.lineWidth,h-g.lineWidth);
      g.fillStyle=ink;
      g.font="900 "+size+"px 'Arial Black',Arial,sans-serif";
      g.textAlign="center";
      g.textBaseline="alphabetic";
      const m=g.measureText(text);
      g.fillText(text,w/2,(h+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,w*.9);
    });
    STEAM_CACHE.textures[key]=new THREE.MeshLambertMaterial({map,emissive:"#ffffff",emissiveMap:map,emissiveIntensity:.3});
  }
  return STEAM_CACHE.textures[key];
}

const greetingMaterial=()=>plateMaterial("greet:"+txt("newYear"),512,144,"#fffdf7","#a86804","#e8b93c",64);
const numberMaterial=()=>plateMaterial("number:"+SPECIAL_DIGITS,256,88,"#17181c","#f7d877","#e8b93c",66);

function plate(material,w,h,x,y,z,turn){
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
  mesh.position.set(x,y,z);
  mesh.rotation.y=turn;
  return mesh;
}

function rodMesh(w,h,d){
  if(!GFX.trainRod)GFX.trainRod=new THREE.MeshLambertMaterial({color:"#c3c8cf",emissive:"#2a2c30"});
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),GFX.trainRod);
  mesh.castShadow=true;
  return mesh;
}

function dressSteamCar(car,role,extras){
  if(role==="digit"){
    const slot=new THREE.Group(),made=figure(extras.digits.length);
    slot.position.y=DECK;
    slot.add(made.group);
    car.add(slot);
    extras.digits.push({car,slot});
    extras.figures.push(made);
    return;
  }
  if(role==="head"){
    car.add(plate(numberMaterial(),7.8,2.7,16.18,18.7,0,Math.PI/2));
  }
  if(role==="rear"){
    car.add(plate(numberMaterial(),6.6,2.3,-13,10.2,6.76,0),plate(numberMaterial(),6.6,2.3,-13,10.2,-6.76,Math.PI));
  }
  const gear=BIG_BOY[role];
  if(!gear)return;
  const span=gear.drivers[gear.drivers.length-1]-gear.drivers[0],centre=(gear.drivers[0]+gear.drivers[gear.drivers.length-1])/2;
  for(const side of [-1,1]){
    const couple=rodMesh(span+1.6,.8,.35),main=rodMesh(1,.75,.35);
    car.add(couple,main);
    extras.rods.push({couple,main,centre,side,pin:gear.pin,cross:gear.cross});
  }
}

function turnRods(rods,travel){
  const hub=1.3+DRIVER;
  for(const rod of rods){
    const a=-travel/DRIVER+(rod.side<0?Math.PI/2:0),dx=Math.cos(a)*CRANK,dy=Math.sin(a)*CRANK;
    rod.couple.position.set(rod.centre+dx,hub+dy,rod.side*5.75);
    const x=rod.pin+dx,y=hub+dy,cy=5.6;
    rod.main.position.set((x+rod.cross)/2,(y+cy)/2,rod.side*6.15);
    rod.main.scale.x=Math.hypot(rod.cross-x,cy-y);
    rod.main.rotation.z=Math.atan2(cy-y,rod.cross-x);
  }
}

function makeSmoke(group,count=PUFFS){
  if(!GFX.puff)GFX.puff=new THREE.IcosahedronGeometry(1,1);
  const puffs=[];
  for(let i=0;i<count;i++){
    const mesh=new THREE.Mesh(GFX.puff,new THREE.MeshLambertMaterial({color:"#eceef2",emissive:"#55575c",transparent:true,depthWrite:false}));
    mesh.visible=false;
    group.add(mesh);
    puffs.push({mesh,age:0,life:0});
  }
  return {puffs,next:0,wait:0,side:0,vent:0,last:null};
}

const SPOT=new THREE.Vector3();

function emitPuff(smoke,car,x,y,z,life,size,rise,spread){
  const puff=smoke.puffs[smoke.next];
  smoke.next=(smoke.next+1)%smoke.puffs.length;
  car.updateMatrixWorld();
  car.localToWorld(puff.mesh.position.set(x,y,z));
  SPOT.set(0,0,z).applyQuaternion(car.quaternion);
  Object.assign(puff,{age:0,life,size,rise,vx:3+(Math.random()-.5)*3+SPOT.x*spread,vz:(Math.random()-.5)*3+SPOT.z*spread});
  puff.mesh.visible=true;
}

function ageSmoke(smoke,dt){
  for(const puff of smoke.puffs){
    if(!puff.mesh.visible)continue;
    puff.age+=dt;
    if(puff.age>=puff.life){puff.mesh.visible=false;continue}
    const k=puff.age/puff.life;
    puff.mesh.position.x+=puff.vx*dt;
    puff.mesh.position.z+=puff.vz*dt;
    puff.mesh.position.y+=puff.rise*(1-k*.6)*dt;
    puff.mesh.scale.setScalar(puff.size*(.45+k));
    puff.mesh.material.opacity=.8*(1-k)*Math.min(1,k*6+.3);
  }
}

function updateSmoke(smoke,car,tr){
  const dt=smoke.last===null?0:clamp(S.t-smoke.last,0,.15);
  smoke.last=S.t;
  if(!dt)return;
  ageSmoke(smoke,dt);
  if(!car.visible)return;
  smoke.wait-=dt;
  if(smoke.wait<=0){
    smoke.wait=tr.v>1?clamp(4/tr.v,.07,.2):.45;
    smoke.side^=1;
    emitPuff(smoke,car,smoke.side?12.6:8.6,20,0,2.8,5.6,17,0);
  }
  smoke.vent-=dt;
  if(smoke.vent<=0){
    smoke.vent=.22;
    if(tr.v>1&&tr.v<45)for(const z of [-7,7])emitPuff(smoke,car,15,4,z,.9,2.6,2,1.2);
  }
}

function orderDigits(extras){
  const d=extras.digits;
  if(d.length<2)return;
  const a=d[0].car.position.clone().project(GFX.camera),c=d[d.length-1].car.position.clone().project(GFX.camera);
  const dx=(c.x-a.x)*GFX.camera.aspect,dy=c.y-a.y;
  const score=Math.abs(dx)>=Math.abs(dy)?dx:-dy;
  if(Math.abs(score)>.01)extras.forward=score>0;
  const material=greetingMaterial();
  extras.figures.forEach((made,i)=>{
    const wagon=d[extras.forward?i:d.length-1-i];
    if(made.group.parent!==wagon.slot)wagon.slot.add(made.group);
    if(made.sign)made.sign.material=material;
    wagon.slot.rotation.y=CAM.yaw-wagon.car.rotation.y;
  });
}
