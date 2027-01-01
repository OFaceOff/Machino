"use strict";
const STEAM={black:"#2e3036",soot:"#202126",graphite:"#53565e",tire:"#8b9097",steel:"#b4b9c0",gold:"#e8b93c",brass:"#b98f3b"};
const SPECIAL_DIGITS="2027";
const DRIVER=2.9,CRANK=1.25,PUFFS=54;
const BIG_BOY={
  head:{drivers:[-13,-7,-1,5],pin:-1,cross:9.4},
  rear:{drivers:[-6,0,6,12],pin:6,cross:15.4}
};
const STEAM_CACHE={textures:{}};
const HERITAGE={body:"#e8731c",band:"#b9471a",skirt:"#8a3a18",trim:"#f3e3c0",gold:"#f0c24a",roof:"#ec7a1e",vent:"#f3e3c0",under:"#2c2e34"};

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

function heritageCoach(b,lit,tail){
  const H=HERITAGE,P=PAINT;
  bogie(b,-12,2);
  bogie(b,12,2);
  b.box(0,4.9,0,36.6,.9,12.4,H.under);
  for(const [x,w] of [[-3.5,6],[4.5,7]])b.box(x,2.3,0,w,2.6,9.4,H.under);
  const end=tail?-13.6:-18.4;
  shell(b,[[end,end,5.6,15.4,6.5,2],[18.4,18.4,5.6,15.4,6.5,2]],H.body,H.roof,1);
  if(tail)shell(b,[[-18.6,-18.6,5.6,14.6,4.2,2],[-13.6,-13.6,5.6,15.4,6.5,2]],H.body,H.roof,1);
  const from=tail?-13.6:-18.4,strip=(y0,y1,z,color)=>flank(b,[[from,y0],[18.4,y0],[18.4,y1],[from,y1]],z,color);
  strip(5.8,7.2,6.55,H.skirt);
  strip(7.2,7.5,6.57,H.gold);
  strip(8.6,13,6.56,H.band);
  strip(8.3,8.6,6.58,H.trim);
  strip(13,13.3,6.58,H.trim);
  for(const z of [-6.62,6.62]){
    for(let k=0;k<7;k++){
      const x=-9.6+k*3.35;
      b.box(x,9.1,z,2.8,3.5,.06,H.trim);
      lit.box(x,9.4,z*1.008,2.3,2.9,.06,P.glass);
    }
    for(const x of tail?[15.6]:[-15.6,15.6]){
      b.box(x,5.9,z,3.4,8.6,.06,H.skirt);
      b.box(x,6.1,z*1.005,2.8,8.2,.06,H.body);
      lit.box(x,10.2,z*1.012,1.6,2.6,.06,P.glass);
      for(const dx of [-2,2])b.box(x+dx,6,z*1.02,.3,7,.2,H.gold);
    }
  }
  for(const x of [-10,0,10])b.box(x,15.4,0,6,.7,4.6,H.vent);
  b.box(19,6,0,1.2,8.6,7,P.iron);
  if(tail){
    for(const z of [-2.4,2.4])lit.box(-18.66,10,z,.1,2.6,2.6,P.glass);
    b.tube(-18.8,8,0,1.7,.3,P.red,0,14);
    b.tube(-19,8,0,1.15,.2,H.trim,0,14);
    for(const z of [-3.4,3.4])b.box(-18.75,12.9,z,.2,.9,.9,P.red);
    b.box(-19.6,6,0,2,.5,8,H.under);
    for(let z=-3.8;z<=3.8;z+=1.9)b.box(-20.4,6.5,z,.25,3,.25,H.gold);
    b.box(-20.4,9.5,0,.3,.3,8,H.gold);
  }else b.box(-19,6,0,1.2,8.6,7,P.iron);
  couplers(b);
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
