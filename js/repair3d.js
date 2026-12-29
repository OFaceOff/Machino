"use strict";
const WORKS={crew:[],barriers:[],sparks:null,ribbons:{},box:null};
const SPARKS=34;

function repairCar(b,lit,role){
  const orange="#f07a1a",deep="#c45c0c",frame="#2b2d31",steel="#b9bfc6",glass="#1f2d3b",yellow="#f2c230";
  const w=TW,half=TL/2,dir=role==="head"?1:-1;
  const at=x=>x*dir;
  const block=(x0,x1,y,h,d,color,z=0)=>b.box(at((x0+x1)/2),y,z,x1-x0,h,d,color);
  block(-half-1.6,half,3.6,2.6,w,frame);
  block(-half-1.6,half,6.2,1,w+.6,orange);
  const c0=half-15,c1=half-2;
  block(c0,c1,7.2,4,w,orange);
  block(c0+.6,c1-1.6,11.2,4.8,w-.8,glass);
  for(const x of [c0,c0+5.6,c1-1.4])for(const z of [-w/2+.3,w/2-.3])block(x,x+1,11.2,4.8,.9,orange,z);
  for(const z of [-2.4,0,2.4])block(c1-1.7,c1-1.2,11.2,4.8,.5,orange,z);
  for(const z of [-3.6,1.4]){
    block(c1-1.1,c1-.9,11.6,.5,3.2,frame,z+.4);
    block(c1-1.1,c1-.9,11.9,2.6,.4,frame,z);
  }
  block(c0-.4,c1,16,1.8,w+.6,orange);
  block(c0+1,c1-1,17.8,.8,w-3,deep);
  for(const z of [-4.4,0,4.4]){
    block(c1-1,c1+.6,17.8,1.6,2,frame,z);
    lit.box(at(c1+.8),18,z,.5,1.2,1.5,"#ffffff");
  }
  for(const z of [-w/2-.2,w/2+.2])lit.box(at(c0+6),11.6,z,9,3.8,.4,"#ffffff");
  const front=half+.2;
  block(front-2,front,3,4.6,w+.4,yellow);
  for(let z=-w/2;z<w/2-1;z+=3.4){
    const x=at(front+.15),quad=[[x,3,z+2.6],[x,3,z+1],[x,7.6,z-.2+.2],[x,7.6,z+1.6]];
    b.face(dir>0?quad:quad.slice().reverse(),frame);
  }
  for(const z of [-5,5])b.box(at(front+.3),7.8,z,.8,1.8,2.2,"#fff3c4");
  b.box(at(front+.1),8.8,0,.6,1.6,5,"#f4f1e6");
  block(-half+1,c0-1,7.2,2.2,w-4,deep);
  for(const x of [-half+4,-half+12]){
    block(x,x+5,9.4,4.4,w-6,orange);
    for(const z of [-w/2+1.6,w/2-1.6])b.cyl(at(x+2.5),9.4,z,1,6.4,steel,8);
    block(x+1,x+4,13.8,1.2,w-8,frame);
  }
  for(const z of [-w/2+.6,w/2-.6]){
    block(-half,c0,16.4,1,1,orange,z);
    for(const x of [-half+1,c0-2])block(x,x+1,7.2,9.2,1,orange,z);
  }
  block(-half,-half+19,15.2,1.1,2.6,steel);
  for(const x of [-6,2])for(const z of [-w/2-.6,w/2+.6]){
    b.box(at(x),.8,z,2.2,4.4,1.4,"#17181b");
    b.box(at(x),5.2,z,1.2,3,1,steel);
  }
}

function repairMaterial(color,opacity){
  return new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});
}

function buildWorker(helmet,tool){
  const mesh=buildPerson("#3f4d66","#2a3140",helmet,"#eef23a");
  const vest=new THREE.Mesh(new THREE.BoxGeometry(3.45,3.2,4.85),new THREE.MeshStandardMaterial({color:"#ff7a12",emissive:"#5a2400"}));
  vest.position.y=7.2;
  mesh.add(vest);
  const b=new Builder();
  if(tool==="pick"){
    b.box(3.4,-.5,0,7,.9,.9,"#8a6236");
    b.box(6.8,-1.7,0,1.4,3.6,1.6,"#5d646c");
  }else if(tool==="flag"){
    b.box(1.6,-3,0,.7,11,.7,"#d8d8d8");
    b.box(1.6,5,2,.4,3.2,4,"#e5352a");
  }else if(tool==="torch"){
    b.box(2.6,-1.6,0,4.6,.9,.9,"#c3342b");
    b.box(5,-4,0,.7,3,.7,"#9aa0a8");
  }
  const held=new THREE.Mesh(b.geometry(),GFX.solid);
  held.position.set(1.4,6.4,0);
  mesh.add(held);
  return {mesh,held,tool};
}

function buildBarrier(){
  const b=new Builder();
  for(const z of [-8.6,8.6]){
    b.box(0,0,z,4,.8,1.6,"#2b2d31");
    b.box(0,.8,z,1.1,8,1.1,"#cfd4d8");
  }
  for(let i=0;i<8;i++)b.box(0,5.4,-8.05+i*2.3,1.3,3.2,2.3,i%2?"#f4f1e6":"#e5352a");
  const mesh=new THREE.Mesh(b.geometry(),GFX.solid);
  mesh.castShadow=true;
  mesh.visible=false;
  GFX.scene.add(mesh);
  const lamp=new THREE.Sprite(new THREE.SpriteMaterial({map:GFX.glowTexture,color:"#ffb020",transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  lamp.scale.set(16,16,1);
  lamp.position.set(0,10.4,0);
  mesh.add(lamp);
  return {mesh,lamp};
}

function buildWorks(){
  WORKS.crew=[buildWorker("#f2c230","torch"),buildWorker("#f2c230","pick"),buildWorker("#f4f6f7","flag"),buildWorker("#f2c230","pick")];
  WORKS.barriers=[buildBarrier(),buildBarrier()];
  for(const id of WORK_TRACKS)WORKS.ribbons[id]=overlayRibbon(E[id].pts,15,3.7,"#ff3b30",.4);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(SPARKS*3),3));
  const sparks=new THREE.Points(geo,new THREE.PointsMaterial({map:GFX.glowTexture,color:"#ffd46a",size:6,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  sparks.frustumCulled=false;
  sparks.visible=false;
  GFX.scene.add(sparks);
  const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:GFX.glowTexture,color:"#cfe4ff",transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  flash.visible=false;
  GFX.scene.add(flash);
  const crate=new Builder();
  crate.box(0,0,0,9,3.4,5,"#8a6236");
  crate.box(12,0,1,14,1.6,1.4,"#9aa0a8");
  crate.box(12,0,-2,14,1.6,1.4,"#9aa0a8");
  const box=new THREE.Mesh(crate.geometry(),GFX.solid);
  box.castShadow=true;
  box.visible=false;
  GFX.scene.add(box);
  Object.assign(WORKS,{sparks,flash,box});
}

function workingTrain(){
  const w=S.work,tr=w&&trainById(w.id);
  if(!tr||tr.outside||tr.crash||!(tr.dwell>0)||tr.v>=1)return null;
  return tr;
}

function besideTrack(d,side){
  const last=workingTrain().path[workingTrain().path.length-1],e=E[S.work.edge];
  const local=d-last.start,p=pointAt(e,last.d>0?local:e.len-local),a=last.d>0?p.a:p.a+Math.PI;
  return {x:p.x-Math.sin(a)*side,z:p.z+Math.cos(a)*side,a};
}

function updateWorks(time){
  const w=S.work,tr=workingTrain();
  for(const id in WORKS.ribbons){
    const m=WORKS.ribbons[id];
    m.visible=!!w&&w.edge===id;
    if(m.visible)m.material.opacity=.3+.14*Math.sin(time*3);
  }
  WORKS.barriers.forEach((bar,i)=>{
    bar.mesh.visible=!!w;
    if(!w)return;
    const e=E[w.edge],p=pointAt(e,i?e.len-18:18);
    bar.mesh.position.set(p.x,1.4,p.z);
    bar.mesh.rotation.y=-p.a;
    bar.lamp.material.opacity=Math.floor(time*2+i)%2?.95:.1;
  });
  const spots=[[20,3.5,-1.9],[34,-10,1.35],[50,13,-2.2],[-40,11,-1.6]];
  WORKS.crew.forEach((worker,i)=>{
    const {mesh,held,tool}=worker;
    mesh.visible=!!tr;
    if(!tr)return;
    const [ahead,side,turn]=spots[i],p=besideTrack(ahead>0?tr.s+ahead:tr.s-lenOf(tr)+ahead*.4,side);
    mesh.position.set(p.x,1.4,p.z);
    mesh.rotation.y=-(p.a+turn+(i===0?-.9:0));
    held.rotation.z=tool==="pick"?.35+Math.pow(Math.abs(Math.sin(time*3.2+i*1.3)),3)*1.5-.9:tool==="flag"?Math.sin(time*2.4)*.35:-.1+Math.sin(time*14)*.03;
    mesh.position.y=1.4+(tool==="torch"?-.9:0);
  });
  WORKS.sparks.visible=!!tr;
  WORKS.flash.visible=!!tr;
  WORKS.box.visible=!!tr;
  if(!tr)return;
  const weld=besideTrack(tr.s+24,4.6),pos=WORKS.sparks.geometry.attributes.position,burst=Math.sin(time*2.1)>-.35;
  WORKS.sparks.visible=burst;
  WORKS.flash.visible=burst;
  for(let i=0;i<SPARKS;i++){
    const u=(i*.137+time*2.2)%1,a=i*2.4,r=u*(5+(i%5)*2);
    pos.setXYZ(i,weld.x+Math.cos(a)*r,2.6+Math.sin(Math.PI*u)*(3+(i%4)*2),weld.z+Math.sin(a)*r);
  }
  pos.needsUpdate=true;
  WORKS.flash.position.set(weld.x,3.4,weld.z);
  WORKS.flash.scale.setScalar(13+Math.abs(Math.sin(time*31))*12);
  const crate=besideTrack(tr.s+30,15);
  WORKS.box.position.set(crate.x,1,crate.z);
  WORKS.box.rotation.y=-crate.a;
}
