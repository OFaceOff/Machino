"use strict";
const BOX_COLORS=["#b0452f","#2d6f8f","#c98a1e","#4a7d46","#8a8f96","#7a3b6d","#23506f","#a3342b"];
const PLATFORMS=[1600,1680];
const CRANE={x:3210,z:1610,y:52,home:{x:3210,z:1610},job:null,haul:null,turn:0,yard:new Map(),shift:null,view:null};
const LOAD_TIME=5;
const boxCache={};

function containerGeometry(color){
  if(boxCache[color])return boxCache[color];
  const b=new Builder();
  b.box(0,0,0,30,11,12.4,color);
  for(let x=-12;x<=12;x+=4)b.box(x,.6,0,.9,9.8,12.9,"#2b2a2c");
  b.box(0,11,0,30.4,.6,12.8,"#d8d4c8");
  return boxCache[color]=b.geometry();
}

function containerMesh(color){
  const m=new THREE.Mesh(containerGeometry(color),GFX.solid);
  m.castShadow=true;
  m.receiveShadow=true;
  return m;
}

function buildCrane(){
  const steel="#d99a20",girder="#e0a526";
  const rails=new Builder();
  for(const z of [1534,1748])rails.box(3299,0,z,404,1.6,4,"#5b5f66");
  GFX.scene.add(rails.mesh(GFX.solid,false));

  const frame=new Builder();
  for(const x of [-22,22]){
    for(const z of [1534,1748]){
      frame.box(x,4,z,5,62,5,steel);
      frame.box(x,1.6,z,13,4,8,"#33363b");
    }
    frame.box(x,66,1641,5,6,222,girder);
  }
  for(const z of [1534,1748]){
    frame.box(0,66,z,50,5,6,steel);
    frame.box(0,26,z,44,2.4,2.4,steel);
  }
  const gantry=new THREE.Group();
  const body=frame.mesh(GFX.solid,true);
  gantry.add(body);

  const cart=new Builder();
  cart.box(0,72,0,52,5,14,steel);
  cart.box(0,77,0,18,4,10,"#c3342b");
  cart.box(17,58,0,11,9,11,"#3d3f42");
  cart.box(17,60,6,9,4,.6,"#9fd2ee");
  const trolley=cart.mesh(GFX.solid,true);
  gantry.add(trolley);

  const cableGeo=new THREE.BoxGeometry(.7,1,.7);
  cableGeo.translate(0,-.5,0);
  const cableMat=new THREE.MeshBasicMaterial({color:"#15181b"});
  const cables=[-10,10].map(x=>{
    const c=new THREE.Mesh(cableGeo,cableMat);
    c.position.set(x,72,0);
    trolley.add(c);
    return c;
  });
  const grip=new Builder();
  grip.box(0,0,0,32,2,13,"#f2c230");
  for(const x of [-15,15])grip.box(x,-1.6,0,2,2,13.6,"#33363b");
  const spreader=grip.mesh(GFX.solid,true);
  trolley.add(spreader);
  const load=containerMesh(BOX_COLORS[0]);
  load.position.y=-11.6;
  load.visible=false;
  spreader.add(load);
  GFX.scene.add(gantry);
  CRANE.view={gantry,trolley,spreader,cables,load};
}

function clearYard(){
  for(const stack of CRANE.yard.values())for(const m of stack)GFX.scene.remove(m);
  CRANE.yard.clear();
  Object.assign(CRANE,{x:CRANE.home.x,z:CRANE.home.z,y:52,job:null,haul:null,turn:0});
  if(CRANE.view)CRANE.view.load.visible=false;
  for(const b of CITY.yardStock)addBox(b.row+":"+columnOf(b.x),b.color,b.x,3+b.level*11.6,b.z);
}

const columnOf=x=>Math.round((x-3165)/41);
const yardCount=()=>{let n=0;for(const stack of CRANE.yard.values())n+=stack.length;return n};

function addBox(key,color,x,y,z){
  let stack=CRANE.yard.get(key);
  if(!stack)CRANE.yard.set(key,stack=[]);
  const m=containerMesh(color);
  m.position.set(x,y,z);
  m.userData.color=color;
  stack.push(m);
  GFX.scene.add(m);
}

function yardSlot(x,fromZ){
  const column=columnOf(x);
  const depth=z=>(CRANE.yard.get(z+":"+column)||[]).length;
  let z=PLATFORMS[0];
  if(fromZ>1680)z=PLATFORMS[1];
  else if(fromZ>1600)z=depth(PLATFORMS[0])<=depth(PLATFORMS[1])?PLATFORMS[0]:PLATFORMS[1];
  return {key:z+":"+column,x,z,level:Math.min(1,depth(z))};
}

function dropBox(job){
  if(job.placed)return;
  job.placed=true;
  const stack=CRANE.yard.get(job.slot.key)||[];
  if(stack.length>=2){
    GFX.scene.remove(stack.shift());
    stack.forEach((m,i)=>m.position.y=3+i*11.6);
  }
  addBox(job.slot.key,job.color,job.slot.x,3+stack.length*11.6,job.slot.z);
}

const ease=u=>{const k=Math.max(0,Math.min(1,u));return k*k*(3-2*k)};
const span=(u,a,b)=>ease((u-a)/(b-a));
const mixTo=(a,b,k)=>a+(b-a)*k;

function boxOrder(tr,view){
  return tr.flip?view.boxes:[...view.boxes].reverse();
}

function nearestBox(){
  let best=null;
  for(const stack of CRANE.yard.values()){
    const mesh=stack[stack.length-1];
    if(mesh&&(!best||mesh.position.x>best.mesh.position.x))best={stack,mesh};
  }
  return best;
}

function startHaul(truck){
  const box=nearestBox();
  if(!box)return;
  CRANE.haul={truck,stack:box.stack,mesh:box.mesh,color:box.mesh.userData.color,u:0,lifted:false,from:{x:CRANE.x,z:CRANE.z,y:CRANE.y}};
}

function liftBox(haul){
  if(haul.lifted)return;
  haul.lifted=true;
  const i=haul.stack.indexOf(haul.mesh);
  if(i>=0)haul.stack.splice(i,1);
  GFX.scene.remove(haul.mesh);
}

function finishHaul(){
  const haul=CRANE.haul;
  if(haul.lifted)haul.truck.load=haul.truck.cargo=haul.color;
  CRANE.haul=null;
}

function stepHaul(dt){
  const h=CRANE.haul;
  h.u=Math.min(1,h.u+dt/(LOAD_TIME*turnaround()));
  const u=h.u,at=h.mesh.position;
  CRANE.x=mixTo(mixTo(h.from.x,at.x,span(u,0,.24)),DOCK.x,span(u,.52,.74));
  CRANE.z=mixTo(mixTo(h.from.z,at.z,span(u,0,.24)),DOCK.load,span(u,.52,.74));
  let y=mixTo(h.from.y,52,span(u,0,.2));
  y=mixTo(y,at.y+11.6,span(u,.24,.38));
  y=mixTo(y,52,span(u,.4,.52));
  y=mixTo(y,DOCK.bed+11.6,span(u,.74,.86));
  CRANE.y=mixTo(y,52,span(u,.9,1));
  CRANE.turn=span(u,.52,.74)*(1-span(u,.9,1));
  if(u>=.39)liftBox(h);
  if(u>=.87)h.truck.load=h.color;
  if(u>=1)finishHaul();
}

function updateCrane(dt){
  if(!CRANE.view)return;
  if(CRANE.shift!==S){clearYard();CRANE.shift=S}
  const active=S.crane&&trainById(S.crane);
  const working=!!active&&!active.outside&&active.dwell>0&&active.v<1&&TRAINVIEW.has(active);
  let carried=null,index=-1,u=0;
  if(working){
    const p=Math.min(5.999,active.dwell/unloadTime()*6);
    index=Math.floor(p);
    u=p-index;
  }
  for(const tr of S.trains){
    const view=TRAINVIEW.get(tr);
    if(!view||!view.boxes)continue;
    let taken=tr.unloaded?6:Math.min(6,Math.floor(tr.dwell/unloadTime()*6));
    if(working&&tr===active)taken=index+(u>=.38?1:0);
    boxOrder(tr,view).forEach((b,i)=>b.mesh.visible=i>=taken);
  }
  const job=CRANE.job;
  if(job&&!job.placed){
    const owner=trainById(job.train);
    if(owner&&(owner.unloaded||owner.dwell/unloadTime()*6>=job.index+1))dropBox(job);
  }
  if(working&&CRANE.haul)finishHaul();
  if(!working&&!CRANE.haul){
    const truck=waitingTruck();
    if(truck)startHaul(truck);
  }
  if(!CRANE.haul)CRANE.turn=Math.max(0,CRANE.turn-dt*2);
  if(working){
    const view=TRAINVIEW.get(active),b=boxOrder(active,view)[index];
    const wx=b.car.position.x,wz=b.car.position.z;
    const key=active.id+":"+index;
    if(!CRANE.job||CRANE.job.key!==key)CRANE.job={key,train:active.id,index,color:b.color,placed:false,from:{x:CRANE.x,z:CRANE.z,y:CRANE.y},slot:yardSlot(wx,wz)};
    const j=CRANE.job,onWagon=18.2,onYard=3+j.slot.level*11.6+11.6;
    CRANE.x=mixTo(j.from.x,wx,span(u,0,.2));
    CRANE.z=mixTo(mixTo(j.from.z,wz,span(u,0,.2)),j.slot.z,span(u,.52,.7));
    let y=mixTo(j.from.y,52,span(u,0,.2));
    y=mixTo(y,onWagon,span(u,.2,.36));
    y=mixTo(y,52,span(u,.4,.52));
    y=mixTo(y,onYard,span(u,.7,.84));
    CRANE.y=mixTo(y,52,span(u,.88,1));
    if(u>=.38&&u<.86)carried=j.color;
    if(u>=.86)dropBox(j);
  }else if(CRANE.haul){
    const h=CRANE.haul;
    stepHaul(dt*UI.speed);
    if(h.lifted&&h.u<.87)carried=h.color;
  }else{
    const k=Math.min(1,dt*1.6);
    CRANE.x=mixTo(CRANE.x,CRANE.home.x,k);
    CRANE.z=mixTo(CRANE.z,CRANE.home.z,k);
    CRANE.y=mixTo(CRANE.y,52,Math.min(1,dt*4));
  }
  const v=CRANE.view;
  v.gantry.position.x=CRANE.x;
  v.trolley.position.z=CRANE.z;
  v.spreader.position.y=CRANE.y;
  const turn=CRANE.turn*Math.PI/2;
  v.spreader.rotation.y=turn;
  v.cables.forEach((c,i)=>{
    const side=i?10:-10;
    c.position.set(Math.cos(turn)*side,72,-Math.sin(turn)*side);
    c.scale.y=Math.max(1,72-CRANE.y-2);
  });
  v.load.visible=!!carried;
  if(carried)v.load.geometry=containerGeometry(carried);
}
