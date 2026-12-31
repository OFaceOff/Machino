"use strict";
const CAM={x:1850,z:1190,dist:1500,yaw:0,el:.95,follow:false,width:800,height:600,shadow:0};
const ray=new THREE.Vector3(),proj=new THREE.Vector3();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function applyCamera(){
  CAM.x=clamp(CAM.x,-200,W+200);
  CAM.z=clamp(CAM.z,-200,H+200);
  CAM.dist=clamp(CAM.dist,230,6200);
  CAM.el=clamp(CAM.el,.6,1.5);
  const c=GFX.camera,flat=Math.cos(CAM.el)*CAM.dist;
  c.position.set(CAM.x+Math.sin(CAM.yaw)*flat,Math.sin(CAM.el)*CAM.dist,CAM.z+Math.cos(CAM.yaw)*flat);
  c.lookAt(CAM.x,0,CAM.z);
  c.updateMatrixWorld();
  const half=clamp(Math.round(CAM.dist*.62/80)*80,400,2400);
  const sun=GFX.sun,low=GFX.night>.35&&GFX.night<.8;
  sun.target.position.set(CAM.x,0,CAM.z);
  sun.position.set(CAM.x-1400,low?1150:1900,CAM.z+1000);
  if(half!==CAM.shadow){
    CAM.shadow=half;
    const s=sun.shadow.camera;
    s.left=-half;s.right=half;s.top=half;s.bottom=-half;
    s.near=200;s.far=6500;
    s.updateProjectionMatrix();
  }
}

function toScreen(x,y,z){
  proj.set(x,y,z).project(GFX.camera);
  if(proj.z>1)return null;
  return {x:(proj.x+1)/2*CAM.width,y:(1-proj.y)/2*CAM.height};
}

function groundAt(px,py){
  const c=GFX.camera;
  ray.set(px/CAM.width*2-1,1-py/CAM.height*2,.5).unproject(c).sub(c.position);
  const t=ray.y<-.0001?-c.position.y/ray.y:6000/ray.length();
  return {x:c.position.x+ray.x*t,z:c.position.z+ray.z*t};
}

function zoomAt(px,py,factor){
  const p=groundAt(px,py),before=CAM.dist;
  CAM.dist=clamp(CAM.dist/factor,230,6200);
  const k=CAM.dist/before;
  CAM.x=p.x+(CAM.x-p.x)*k;
  CAM.z=p.z+(CAM.z-p.z)*k;
  CAM.follow=false;
  applyCamera();
}

function overview(){
  const aspect=CAM.width/CAM.height,t=Math.tan(GFX.camera.fov*Math.PI/360);
  Object.assign(CAM,{x:W/2,z:H/2+60,yaw:0,el:1.22,follow:false});
  CAM.dist=Math.max(W*1.16/(2*t*aspect),H*1.1/(2*t));
  applyCamera();
}

function homeView(){
  const aspect=CAM.width/CAM.height,t=Math.tan(GFX.camera.fov*Math.PI/360);
  Object.assign(CAM,{x:MAP.home.x,z:MAP.home.z,yaw:0,el:.95,follow:false});
  CAM.dist=clamp((aspect<1?620:1650)/(2*t*aspect),750,2600);
  applyCamera();
}

const PAN_KEYS={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
const TURN_KEYS={q:-1,e:1};
const HELD=new Set();

function moveCamera(dt){
  let dx=0,dz=0,turn=0;
  for(const k of HELD){
    if(PAN_KEYS[k]){dx+=PAN_KEYS[k][0];dz+=PAN_KEYS[k][1]}
    else turn+=TURN_KEYS[k];
  }
  if(turn)CAM.yaw+=Math.sign(turn)*1.7*dt;
  dx=Math.sign(dx);
  dz=Math.sign(dz);
  if(!dx&&!dz)return;
  const d=CAM.dist*.8*dt/Math.hypot(dx,dz);
  CAM.x+=(dx*Math.cos(CAM.yaw)+dz*Math.sin(CAM.yaw))*d;
  CAM.z+=(dz*Math.cos(CAM.yaw)-dx*Math.sin(CAM.yaw))*d;
  CAM.follow=false;
}

function setupControls(canvas,onTap){
  const pointers=new Map();
  let moved=false,origin=null,rotating=false;
  const local=ev=>{const r=canvas.getBoundingClientRect();return {x:ev.clientX-r.left,y:ev.clientY-r.top}};
  canvas.addEventListener("contextmenu",ev=>ev.preventDefault());
  canvas.addEventListener("pointerdown",ev=>{
    try{canvas.setPointerCapture(ev.pointerId)}catch(e){}
    const p=local(ev);
    pointers.set(ev.pointerId,p);
    if(pointers.size===1){origin=p;moved=false;rotating=ev.button===2||ev.ctrlKey}
    else moved=true;
  });
  canvas.addEventListener("pointermove",ev=>{
    const prev=pointers.get(ev.pointerId);
    if(!prev)return;
    const p=local(ev);
    if(pointers.size===2){
      const o=[...pointers.entries()].find(([id])=>id!==ev.pointerId)[1];
      const before=Math.hypot(prev.x-o.x,prev.y-o.y),after=Math.hypot(p.x-o.x,p.y-o.y);
      if(before>0&&after>0)zoomAt((p.x+o.x)/2,(p.y+o.y)/2,after/before);
      CAM.yaw+=Math.atan2(p.y-o.y,p.x-o.x)-Math.atan2(prev.y-o.y,prev.x-o.x);
    }else{
      if(!moved&&Math.hypot(p.x-origin.x,p.y-origin.y)>6)moved=true;
      if(moved){
        if(rotating){
          CAM.yaw-=(p.x-prev.x)*.005;
          CAM.el+=(p.y-prev.y)*.004;
        }else{
          const a=groundAt(prev.x,prev.y),b=groundAt(p.x,p.y);
          CAM.x+=a.x-b.x;
          CAM.z+=a.z-b.z;
          CAM.follow=false;
        }
      }
    }
    applyCamera();
    pointers.set(ev.pointerId,p);
  });
  const end=ev=>{
    if(!pointers.has(ev.pointerId))return;
    pointers.delete(ev.pointerId);
    if(ev.type==="pointerup"&&!moved&&ev.button===0){const p=local(ev);onTap(p.x,p.y)}
  };
  canvas.addEventListener("pointerup",end);
  canvas.addEventListener("pointercancel",end);
  canvas.addEventListener("wheel",ev=>{
    ev.preventDefault();
    const p=local(ev);
    zoomAt(p.x,p.y,Math.exp(-clamp(ev.deltaY*(ev.deltaMode?16:1),-240,240)*.0016));
  },{passive:false});
}
