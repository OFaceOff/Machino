"use strict";
const TRAINVIEW=new Map();
const GEO={};
const DOOR_TIME=.8,DOOR_TRAVEL=1.9;
const DOOR_SIDES=MAP.doorSides;
const PASSENGER={px:true,dp:true};

function carVariant(tr,role,i,n,seedNo){
  if(tr.type==="px")return (tr.livery||0)+(role==="mid"&&i===2&&n>4?METRO.length:0);
  if(tr.type==="ex")return i===1?1:0;
  if(role==="head")return tr.livery||0;
  if(tr.type==="cg"&&role==="mid")return (seedNo*7+i*5)%3+(seedNo%2?0:3);
  if(tr.type==="tk")return (seedNo+(i%3===0?1:0))%3;
  if(tr.type==="bx")return (seedNo+i)%3;
  if(tr.type==="ore")return seedNo%2;
  return 0;
}

function buildTrainView(tr){
  if(!GFX.trainGlass){
    GFX.trainGlass=litMaterial("#5b83a8","#ffd27a");
    GFX.trainEdge=new THREE.LineBasicMaterial({color:"#141519",transparent:true,opacity:0});
    GFX.doorInside=litMaterial("#22252b","#c9a46a");
  }
  const n=carsOf(tr),group=new THREE.Group(),cars3d=[];
  const extras=tr.type==="bb"?{rods:[],smoke:makeSmoke(group)}:null;
  const seedNo=Number(tr.id.split(" ")[1]),boxes=tr.box?[]:null;
  for(let i=0;i<n;i++){
    const role=extras?["head","rear","tender"][i]||(i===n-1?"coachTail":"coach"):i===0?"head":boxes?"flat":i===n-1&&tr.type!=="cg"?"tail":"mid";
    const model=carModel(tr.type,role,carVariant(tr,role,i,n,seedNo));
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
      car.userData.load=load;
    }
    if(model.glow)car.add(new THREE.Mesh(model.glow,GFX.basic));
    if(model.inside)car.add(new THREE.Mesh(model.inside,GFX.doorInside));
    car.userData.doorXs=model.doorXs;
    car.userData.leaves=model.leaves.map((leaf,k)=>{
      const part=new THREE.Group();
      const panel=new THREE.Mesh(leaf.body,GFX.solid);
      panel.receiveShadow=true;
      part.add(panel,new THREE.Mesh(leaf.lit,GFX.trainGlass));
      part.userData={slide:leaf.slide,side:k<2?-1:1};
      car.add(part);
      return part;
    });
    if(extras)dressSteamCar(car,role,extras);
    if(tr.type==="dp"&&role==="head")car.add(plate(PLATE_2351(),4.6,2,18.08,12.6,2.8,Math.PI/2));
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
  const exhaust=MAP.exhaust&&!extras&&!["px","ex","mt"].includes(tr.type)?makeExhaust(group):null;
  GFX.scene.add(group);
  return {group,cars:cars3d,boxes,extras,exhaust,beam,ring,head:null};
}

function disposeTrainView(v){
  GFX.scene.remove(v.group);
  v.beam.material.dispose();
  v.beam.geometry.dispose();
  v.ring.material.dispose();
  v.ring.geometry.dispose();
  for(const smoke of [v.extras&&v.extras.smoke,v.exhaust])if(smoke)for(const puff of smoke.puffs)puff.mesh.material.dispose();
}

function trainPose(tr,i){
  const centre=tr.s-(i*(TL+TG)+TL/2);
  const front=carPos(tr,centre+TL*.33),back=carPos(tr,centre-TL*.33);
  if(!front||!back)return null;
  return {x:(front.x+back.x)/2,z:(front.z+back.z)/2,a:Math.atan2(front.z-back.z,front.x-back.x)};
}

function doorOpening(tr){
  if(!PASSENGER[tr.type]||tr.crash||tr.outside||tr.v>=1||!(tr.dwell>0))return 0;
  const e=E[tr.path[tr.path.length-1].e];
  const job=pendingJobs(tr).find(j=>jobMatches(j,e));
  if(!job||e.kind!=="platform")return 0;
  const left=needOf(tr,job)-tr.dwell;
  const u=clamp(Math.min(tr.dwell,left-.2)/DOOR_TIME,0,1);
  return u*u*(3-2*u);
}

function moveDoors(car,edge,open){
  const r=car.rotation.y,sides=DOOR_SIDES[edge]||[];
  for(const part of car.userData.leaves){
    const {side,slide}=part.userData;
    const faces=sides.some(([x,z])=>side*(Math.sin(r)*x+Math.cos(r)*z)>.5);
    part.position.x=faces?slide*DOOR_TRAVEL*open:0;
  }
}

function shopProgress(tr){
  if(tr.crash||tr.outside||!(tr.dwell>0))return -1;
  const e=E[tr.path[tr.path.length-1].e];
  if(e.kind!=="depot")return -1;
  const job=pendingJobs(tr).find(j=>j.k==="shop");
  return job?clamp(tr.dwell/needOf(tr,job),0,1):-1;
}

const LIFT_HEIGHT=12;

function shopLift(p){
  const park=SHOP_PHASES[1],back=SHOP_PHASES[2];
  if(p<park||p>=back)return 0;
  const q=(p-park)/(back-park);
  return LIFT_HEIGHT*ease(clamp(q/.24,0,1))*ease(clamp((1-q)/.24,0,1));
}

function shopPose(tr,home,p,dir){
  const e=E[tr.path[tr.path.length-1].e],zp=home.z,zs=MAP.shop.z[e.id];
  const from=home.x,turn=MAP.shop.out[dir],join=turn-dir*MAP.shop.run,[,leave,park,back,couple]=[0,...SHOP_PHASES];
  const mid=leave+(park-leave)*.4,ret=back+(couple-back)*.6,gap=from+dir*3;
  const tip=dir*Math.max(dir*(turn+dir*MAP.shop.past),dir*gap);
  let x;
  if(p<leave)x=from+(gap-from)*ease(p/leave);
  else if(p<mid)x=gap+(tip-gap)*ease((p-leave)/(mid-leave));
  else if(p<park)x=tip+(MAP.shop.x-tip)*ease((p-mid)/(park-mid));
  else if(p<back)x=MAP.shop.x;
  else if(p<ret)x=MAP.shop.x+(tip-MAP.shop.x)*ease((p-back)/(ret-back));
  else if(p<couple)x=tip+(gap-tip)*ease((p-ret)/(couple-ret));
  else x=gap+(from-gap)*ease((p-couple)/(1-couple));
  const side=p>=mid&&p<ret,u=side?clamp((x-turn)/(join-turn),0,1):0;
  const slope=side?(zs-zp)*6*u*(1-u)/(join-turn):0;
  return {x,z:zp+(zs-zp)*ease(u),a:(Math.cos(home.a)>0?0:Math.PI)+Math.atan(slope)};
}

function wagonFill(tr,i,n){
  if(tr.loaded)return 1;
  if(!(tr.dwell>0)||E[tr.path[tr.path.length-1].e].kind!=="quarry")return 0;
  return clamp(tr.dwell/loadTime()*(n-1)-(tr.flip?i:i-1),0,1);
}

function setFill(car,k){
  const load=car.userData.load;
  if(!load)return;
  load.visible=k>.02;
  load.scale.y=Math.max(.02,k);
  load.position.y=13.4*(1-load.scale.y);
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
    const n=v.cars.length,open=doorOpening(tr),edge=tr.path[tr.path.length-1].e,shop=shopProgress(tr);
    for(let i=0;i<n;i++){
      const model=v.cars[tr.flip?n-1-i:i];
      let p=trainPose(tr,i);
      model.visible=!!p;
      if(!p)continue;
      if(!v.head)v.head=p;
      if(shop>=0&&model===v.cars[0]){
        const next=trainPose(tr,tr.flip?i-1:i+1);
        if(next)p=shopPose(tr,p,shop,p.x>next.x?1:-1);
      }
      if(tr.type==="st"&&model!==v.cars[0])setFill(model,wagonFill(tr,i,n));
      model.position.set(p.x,1.2+(shop>=0&&model===v.cars[0]?shopLift(shop):0),p.z);
      model.rotation.y=-p.a+(tr.flip?Math.PI:0);
      if(tr.crash)model.rotation.y+=(i%2?.22:-.18);
      moveDoors(model,edge,open);
    }
    if(v.extras){
      turnRods(v.extras.rods,tr.s);
      updateSmoke(v.extras.smoke,v.cars[0],tr);
    }
    if(v.exhaust)updateExhaust(v.exhaust,v.cars[0],tr,EXHAUST_X[tr.type]||-1.8);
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
