"use strict";
const LIFE={};

function lampGeometry(len,w){
  const b=new Builder();
  for(const z of [-w/2+2,w/2-2]){
    b.box(len/2+.2,3.4,z,.8,1.8,2.4,"#fff2b8");
    b.box(-len/2-.2,3.4,z,.8,1.8,2.2,"#ff3a2c");
  }
  return b.geometry();
}

function instanced(group,geo,material,count,shadow){
  const m=new THREE.InstancedMesh(geo,material,count);
  m.count=0;
  m.frustumCulled=false;
  m.castShadow=!!shadow;
  m.receiveShadow=true;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(m);
  return m;
}

function tinted(group,geo,count){
  const m=instanced(group,geo,LIFE.paintMat,count,true);
  m.setColorAt(0,new THREE.Color("#ffffff"));
  return m;
}

function buildLife(){
  const g=new THREE.Group();
  const MAX=190;
  LIFE.models={};
  LIFE.paintMat=GFX.solid.clone();
  LIFE.trimMat=GFX.solid.clone();
  for(const model in CAR_SIZES){
    const geo=carModelGeometry(model);
    LIFE.models[model]={geo,paint:tinted(g,geo.paint,MAX),trim:instanced(g,geo.trim,LIFE.trimMat,MAX,true),lamps:instanced(g,carLampGeometry(model),GFX.basic,MAX)};
    GFX.nightOnly.push(LIFE.models[model].lamps);
  }
  const beam=new THREE.PlaneGeometry(52,30);
  beam.rotateX(-Math.PI/2);
  beam.translate(34,0,0);
  const beamMat=new THREE.MeshBasicMaterial({map:GFX.glowTexture,color:"#ffe7b0",transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
  LIFE.beams=instanced(g,beam,beamMat,MAX);
  addGlow(LIFE.beams,beamMat,.42);

  LIFE.police=buildUnit(policeModel());
  LIFE.police.group.scale.setScalar(.84);

  const body=new THREE.CylinderGeometry(1.9,2.1,5.4,7);
  body.translate(0,3.6,0);
  const head=new THREE.SphereGeometry(1.7,8,6);
  head.translate(0,7.9,0);
  LIFE.bodies=instanced(g,body,new THREE.MeshLambertMaterial(),360,true);
  LIFE.heads=instanced(g,head,new THREE.MeshLambertMaterial(),360);

  const node=[...ROADS.nodes.values()].filter(n=>!n.edge&&n.arms.length>=3);
  LIFE.lights=[];
  const poles=new Builder();
  for(const n of node)for(const seg of n.arms){
    const out=seg.A===n?1:-1,dx=-seg.ux*out,dz=-seg.uz*out;
    const x=n.x-dx*33-dz*24,z=n.z-dz*33+dx*24;
    poles.box(x,0,z,1.6,21,1.6,"#2d3238");
    poles.box(x,20,z,4.4,7,4.4,"#17191c");
    LIFE.lights.push({node:n,axis:seg.dir,x,z,dx,dz,state:""});
  }
  g.add(poles.mesh(GFX.solid,true));
  const lamp=new THREE.SphereGeometry(1.7,8,6);
  LIFE.lamps=instanced(g,lamp,new THREE.MeshBasicMaterial(),LIFE.lights.length);
  LIFE.lamps.count=LIFE.lights.length;
  const m=new THREE.Matrix4(),c=new THREE.Color("#222222");
  LIFE.lights.forEach((l,i)=>{
    m.makeTranslation(l.x-l.dx*2.4,23.6,l.z-l.dz*2.4);
    LIFE.lamps.setMatrixAt(i,m);
    LIFE.lamps.setColorAt(i,c);
  });

  buildParked(g);
  GFX.scene.add(g);
}

const PARKED_MIX=["hatch","sedan","suv","hatch","pickup","sedan","van","suv","hatch"];
const TAXI_SPOT="#e6b52c";

function buildParked(group){
  const m=new THREE.Matrix4(),c=new THREE.Color();
  const q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),one=new THREE.Vector3(1,1,1),v=new THREE.Vector3();
  const lots={};
  CITY.parkSpots.forEach(([x,z,a,color],i)=>{
    const model=color===TAXI_SPOT?"taxi":PARKED_MIX[(i*5+2)%PARKED_MIX.length];
    const turn=srand()<.5?0:Math.PI,tint=color||spick(CAR_COLORS);
    (lots[model]=lots[model]||[]).push({x,z,a:-a+turn,color:model==="taxi"?TAXI_COLOR:tint});
  });
  for(const model in lots){
    const list=lots[model],geo=LIFE.models[model].geo;
    const paintMesh=tinted(group,geo.paint,list.length),trimMesh=instanced(group,geo.trim,LIFE.trimMat,list.length,true);
    list.forEach((spot,i)=>{
      q.setFromAxisAngle(up,spot.a);
      m.compose(v.set(spot.x,.6,spot.z),q,one);
      paintMesh.setMatrixAt(i,m);
      trimMesh.setMatrixAt(i,m);
      paintMesh.setColorAt(i,c.set(spot.color));
    });
    paintMesh.count=trimMesh.count=list.length;
  }
}

const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion(),tmpV=new THREE.Vector3(),tmpS=new THREE.Vector3(1,1,1),tmpUp=new THREE.Vector3(0,1,0),tmpC=new THREE.Color();

function place(mesh,i,x,y,z,a,scale=1){
  tmpQ.setFromAxisAngle(tmpUp,-a);
  tmpM.compose(tmpV.set(x,y,z),tmpQ,tmpS.set(scale,scale,scale));
  mesh.setMatrixAt(i,tmpM);
}

function paint(mesh,i,color){
  mesh.setColorAt(i,tmpC.set(color));
}

function commit(mesh,count){
  mesh.count=count;
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
}

function doorSpots(train){
  const view=TRAINVIEW.get(train),spots=[];
  if(!view)return spots;
  for(const car of view.cars){
    if(!car.visible||!car.userData.doorXs)continue;
    const sin=Math.sin(car.rotation.y),cos=Math.cos(car.rotation.y);
    for(const x of car.userData.doorXs)for(const side of [-7.4,7.4])spots.push({x:car.position.x+x*cos+side*sin,z:car.position.z-x*sin+side*cos});
  }
  return spots;
}

function updatePeople(time,dt){
  let i=0;
  const skin=["#f0c8a0","#c98f65","#8a5a3b","#e3b08a"];
  for(const w of walkers){
    const bob=w.moving===false?0:Math.abs(Math.sin(time*w.v*.45+w.phase))*.9;
    place(LIFE.bodies,i,w.x,1.2+bob,w.z,0);
    place(LIFE.heads,i,w.x,1.2+bob,w.z,0);
    paint(LIFE.bodies,i,w.color);
    paint(LIFE.heads,i,skin[i%4]);
    i++;
  }
  for(const c of CITY.crowds){
    const train=S.trains.find(t=>PASSENGER[t.type]&&!t.outside&&t.dwell>0&&t.path[t.path.length-1].e===c.edge);
    const doors=train?doorSpots(train):[];
    c.gone=train?Math.min(1,c.gone+dt/3):0;
    const count=c.people.length;
    c.people.forEach((p,k)=>{
      if(p.wait>0){
        if(!train)p.wait-=dt;
        return;
      }
      if(i>=360)return;
      let x=p.x,z=p.z,door=null,near=90;
      for(const d of doors){
        const far=Math.hypot(d.x-x,d.z-z);
        if(far<near){near=far;door=d}
      }
      if(door){
        const u=Math.min(1,c.gone*2);
        x+=(door.x-x)*u;
        z+=(door.z-z)*u;
        if(c.gone>.5+k/count*.5){p.wait=3+k/count*11;return}
      }
      place(LIFE.bodies,i,x,4.2,z,0);
      place(LIFE.heads,i,x,4.2,z,0);
      paint(LIFE.bodies,i,p.color);
      paint(LIFE.heads,i,skin[k%4]);
      i++;
    });
  }
  commit(LIFE.bodies,i);
  commit(LIFE.heads,i);
}

function updateLife(time,dt){
  const count={};
  let beams=0;
  cars.forEach((car,index)=>{
    const model=LIFE.models[car.model],i=count[car.model]=(count[car.model]??-1)+1;
    const scale=index===LIFE.policeIndex?0:1;
    place(model.paint,i,car.x,.6,car.z,car.a,scale);
    place(model.trim,i,car.x,.6,car.z,car.a,scale);
    place(model.lamps,i,car.x,.6,car.z,car.a);
    paint(model.paint,i,car.color);
    place(LIFE.beams,beams++,car.x,1.5,car.z,car.a);
  });
  for(const name in LIFE.models){
    const model=LIFE.models[name],total=(count[name]??-1)+1;
    commit(model.paint,total);
    commit(model.trim,total);
    commit(model.lamps,total);
  }
  commit(LIFE.beams,beams);
  if(!cars[LIFE.policeIndex]||cars[LIFE.policeIndex].kind!=="car"){
    const sedan=cars.findIndex(c=>c.model==="sedan");
    LIFE.policeIndex=sedan>=0?sedan:cars.findIndex(c=>c.kind==="car");
  }
  const cop=cars[LIFE.policeIndex];
  LIFE.police.group.visible=!!cop;
  if(cop){
    LIFE.police.group.position.set(cop.x,.6,cop.z);
    LIFE.police.group.rotation.y=-cop.a;
    const on=Math.floor(time*3)%2;
    LIFE.police.lights.forEach((l,i)=>l.l.visible=i===on);
  }
  updatePeople(time,dt);
  let changed=false;
  LIFE.lights.forEach((l,i)=>{
    const state=lightState(l.node,l.axis,trafficClock);
    if(state===l.state)return;
    l.state=state;
    changed=true;
    paint(LIFE.lamps,i,state==="g"?"#35e27a":state==="y"?"#ffc93a":"#ff3b30");
  });
  if(changed)LIFE.lamps.instanceColor.needsUpdate=true;
}
