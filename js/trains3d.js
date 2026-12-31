"use strict";
const TRAINVIEW=new Map();
const GEO={};

function buildTrainView(tr){
  if(!GFX.trainGlass){
    GFX.trainGlass=litMaterial("#5b83a8","#ffd27a");
    GFX.trainEdge=new THREE.LineBasicMaterial({color:"#141519",transparent:true,opacity:0});
  }
  const n=carsOf(tr),group=new THREE.Group(),cars3d=[];
  const extras=tr.type==="bb"?{digits:[],figures:[],rods:[],forward:true,smoke:makeSmoke(group)}:null;
  const seedNo=Number(tr.id.split(" ")[1]),boxes=tr.box?[]:null;
  for(let i=0;i<n;i++){
    const role=extras?["head","rear","tender"][i]||"digit":i===0?"head":boxes?"flat":i===n-1&&tr.type!=="cg"?"tail":"mid";
    const variant=tr.type==="px"?(tr.livery||0)+(role==="mid"&&i===2&&n>4?METRO.length:0):tr.type==="cg"&&role==="mid"?(seedNo*7+i*5)%3+(seedNo%2?0:3):tr.type==="ex"&&i===1?1:0;
    const model=carModel(tr.type,role,variant);
    const car=new THREE.Group();
    const body=new THREE.Mesh(model.body,GFX.solid);
    body.castShadow=true;
    body.receiveShadow=true;
    car.add(body);
    car.add(new THREE.LineSegments(model.edges,GFX.trainEdge));
    if(model.lit)car.add(new THREE.Mesh(model.lit,GFX.trainGlass));
    if(model.load){
      const load=new THREE.Mesh(model.load,GFX.solid);
      load.castShadow=true;
      load.receiveShadow=true;
      car.add(load);
    }
    if(model.glow)car.add(new THREE.Mesh(model.glow,GFX.basic));
    if(extras)dressSteamCar(car,role,extras);
    if(role==="flat"){
      const color=BOX_COLORS[(seedNo*3+i*5)%BOX_COLORS.length];
      const mesh=containerMesh(color);
      mesh.position.y=5.4;
      car.add(mesh);
      boxes.push({mesh,car,color});
    }
    group.add(car);
    cars3d.push(car);
  }
  const beamMat=new THREE.MeshBasicMaterial({map:GFX.glowTexture,color:"#fff0c0",transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
  const beamGeo=new THREE.PlaneGeometry(90,44);
  beamGeo.rotateX(-Math.PI/2);
  const beam=new THREE.Mesh(beamGeo,beamMat);
  group.add(beam);
  const ringMat=new THREE.MeshBasicMaterial({color:"#ffd23f",transparent:true,opacity:.95,depthWrite:false});
  const ringGeo=new THREE.RingGeometry(20,25,32);
  ringGeo.rotateX(-Math.PI/2);
  const ring=new THREE.Mesh(ringGeo,ringMat);
  ring.visible=false;
  group.add(ring);
  GFX.scene.add(group);
  return {group,cars:cars3d,boxes,extras,beam,ring,head:null};
}

function disposeTrainView(v){
  GFX.scene.remove(v.group);
  v.beam.material.dispose();
  v.beam.geometry.dispose();
  v.ring.material.dispose();
  v.ring.geometry.dispose();
  if(v.extras)for(const puff of v.extras.smoke.puffs)puff.mesh.material.dispose();
}

function trainPose(tr,i){
  const centre=tr.s-(i*(TL+TG)+TL/2);
  const front=carPos(tr,centre+TL*.33),back=carPos(tr,centre-TL*.33);
  if(!front||!back)return null;
  return {x:(front.x+back.x)/2,z:(front.z+back.z)/2,a:Math.atan2(front.z-back.z,front.x-back.x)};
}

function updateTrains(selected){
  for(const [tr,v] of TRAINVIEW)if(!S.trains.includes(tr)){disposeTrainView(v);TRAINVIEW.delete(tr)}
  const glow=Math.max(0,Math.min(1,(GFX.night-.25)/.6));
  if(GFX.trainEdge){
    GFX.trainEdge.opacity=clamp((1350-CAM.dist)/650,0,.6);
    GFX.trainEdge.visible=GFX.trainEdge.opacity>.02;
  }
  for(const tr of S.trains){
    let v=TRAINVIEW.get(tr);
    if(!v)TRAINVIEW.set(tr,v=buildTrainView(tr));
    v.group.visible=!tr.outside;
    v.head=null;
    if(tr.outside)continue;
    const n=v.cars.length;
    for(let i=0;i<n;i++){
      const model=v.cars[tr.flip?n-1-i:i];
      const p=trainPose(tr,i);
      model.visible=!!p;
      if(!p)continue;
      model.position.set(p.x,1.2,p.z);
      model.rotation.y=-p.a+(tr.flip?Math.PI:0);
      if(tr.crash)model.rotation.y+=(i%2?.22:-.18);
      if(!v.head)v.head=p;
    }
    if(v.extras){
      orderDigits(v.extras);
      turnRods(v.extras.rods,tr.s);
      updateSmoke(v.extras.smoke,v.cars[0],tr);
    }
    const h=v.head;
    v.beam.visible=!!h&&glow>.05;
    v.ring.visible=!!h&&selected===tr.id;
    if(h){
      v.beam.position.set(h.x+Math.cos(h.a)*62,3,h.z+Math.sin(h.a)*62);
      v.beam.rotation.y=-h.a;
      v.beam.material.opacity=.55*glow;
      v.ring.position.set(h.x,3.8,h.z);
    }
  }
}
