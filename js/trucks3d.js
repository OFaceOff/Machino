"use strict";
const DOCKVIEW={trucks:[],bodies:{},arm:null,lift:0};

function truckGeometry(color){
  const b=new Builder();
  b.box(15.5,2,0,12,11,11.6,color);
  b.box(19.6,7.4,0,4.2,4.2,11.9,"#2b3440");
  b.box(15,13,0,9,1,10,"#f2f2f2");
  b.box(-4,3,0,36,2.2,9,"#33363b");
  b.box(-6,5.2,0,31,.8,12,"#6a6e76");
  for(const x of [-18,-11,8,18])for(const z of [-5.6,5.6])b.box(x,0,z,5,3.6,2,"#141416");
  return b.geometry();
}

function buildDock(){
  for(let i=0;i<TRUCK_MAX;i++){
    const group=new THREE.Group();
    const body=new THREE.Mesh(truckGeometry(CAR_COLORS[0]),GFX.solid);
    body.castShadow=true;
    body.receiveShadow=true;
    const load=containerMesh(BOX_COLORS[0]);
    load.position.set(-6,DOCK.bed,0);
    const lamps=new THREE.Mesh(lampGeometry(TRUCK_LEN,11),GFX.basic);
    GFX.nightOnly.push(lamps);
    lamps.visible=false;
    group.add(body,load,lamps);
    group.visible=false;
    GFX.scene.add(group);
    DOCKVIEW.trucks.push({group,body,load,color:CAR_COLORS[0]});
  }
  const arm=new Builder();
  arm.box(11,0,0,22,1.4,1.6,"#e7443c");
  for(const x of [5,11,17])arm.box(x,-.05,0,2.6,1.5,1.7,"#f4f1e6");
  DOCKVIEW.arm=arm.mesh(GFX.solid,true);
  DOCKVIEW.arm.position.set(DOCK.x-12,10,1756);
  GFX.scene.add(DOCKVIEW.arm);
}

function updateDock(dt){
  if(!DOCKVIEW.arm)return;
  const trucks=DOCK.shift===S?DOCK.trucks:[];
  DOCKVIEW.trucks.forEach((view,i)=>{
    const t=trucks[i];
    view.group.visible=!!t;
    if(!t)return;
    if(view.color!==t.color){
      view.color=t.color;
      view.body.geometry=DOCKVIEW.bodies[t.color]||(DOCKVIEW.bodies[t.color]=truckGeometry(t.color));
    }
    view.group.position.set(t.x,.6,t.z);
    view.group.rotation.y=-t.a;
    view.load.visible=!!t.load;
    if(t.load)view.load.geometry=containerGeometry(t.load);
  });
  const coming=trucks.some(t=>!t.leaving&&t.x<DOCK.x+30&&t.z>1718);
  DOCKVIEW.lift+=Math.max(-dt*2,Math.min(dt*2,(coming?1:0)-DOCKVIEW.lift));
  DOCKVIEW.arm.rotation.z=DOCKVIEW.lift*1.4;
}
