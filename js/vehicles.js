"use strict";
const LIFE={};

function carGeometry(kind,special){
  const b=new Builder();
  const glass="#2b3440",wheel="#141416";
  const wheels=(len,w)=>{for(const x of [-len/2+4,len/2-4])for(const z of [-w/2,w/2])b.box(x,0,z,4.4,3.2,1.8,wheel)};
  if(kind==="car"){
    b.box(0,1.6,0,19,3.6,10,"#ffffff");
    b.box(-1.2,5.2,0,10,3.2,9.2,glass);
    b.box(-1.6,8.4,0,8,.9,9.2,special==="police"?"#2a2d33":"#f2f2f2");
    wheels(19,10);
  }else if(kind==="truck"){
    b.box(10,1.8,0,9,9,11,"#ffffff");
    b.box(12.4,6.4,0,4.4,3.4,11.3,glass);
    b.box(-6,2.6,0,21,11,11.6,"#d9d6cc");
    wheels(30,11);
  }else{
    b.box(0,1.8,0,40,10,11.4,"#ffffff");
    for(let x=-16;x<15;x+=6.4)b.box(x,6.6,0,4.6,3.6,11.8,glass);
    b.box(18.6,5.4,0,3,4.6,11.7,glass);
    b.box(0,11.8,0,36,1,10,"#f4f1e6");
    wheels(40,11.4);
  }
  return b.geometry();
}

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

function buildLife(){
  const g=new THREE.Group();
  const MAX=190;
  LIFE.kinds={};
  for(const [kind,len] of [["car",19],["truck",30],["bus",40]]){
    LIFE.kinds[kind]={body:instanced(g,carGeometry(kind),GFX.solid,MAX,true),lamps:instanced(g,lampGeometry(len,kind==="car"?10:11),GFX.basic,MAX)};
    GFX.nightOnly.push(LIFE.kinds[kind].lamps);
  }
  const beam=new THREE.PlaneGeometry(52,30);
  beam.rotateX(-Math.PI/2);
  beam.translate(34,0,0);
  const beamMat=new THREE.MeshBasicMaterial({map:GFX.glowTexture,color:"#ffe7b0",transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
  LIFE.beams=instanced(g,beam,beamMat,MAX);
  addGlow(LIFE.beams,beamMat,.42);

  const police=new THREE.Group();
  const red=new THREE.Mesh(new THREE.BoxGeometry(3,1.8,3.6),new THREE.MeshBasicMaterial({color:"#ff2a2a"}));
  const blue=new THREE.Mesh(new THREE.BoxGeometry(3,1.8,3.6),new THREE.MeshBasicMaterial({color:"#2a6bff"}));
  red.position.set(-1.6,10.2,-2);
  blue.position.set(-1.6,10.2,2);
  police.add(red,blue);
  g.add(police);
  LIFE.police={group:police,red,blue};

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

  const extra=CITY.parkSpots;
  LIFE.parked=instanced(g,LIFE.kinds.car.body.geometry,GFX.solid,extra.length,true);
  const q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),one=new THREE.Vector3(1,1,1),v=new THREE.Vector3();
  extra.forEach(([x,z,a,color],i)=>{
    q.setFromAxisAngle(up,-a+(srand()<.5?0:Math.PI));
    m.compose(v.set(x,.6,z),q,one);
    LIFE.parked.setMatrixAt(i,m);
    LIFE.parked.setColorAt(i,c.set(color||spick(CAR_COLORS)));
  });
  LIFE.parked.count=extra.length;
  GFX.scene.add(g);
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
    const platform=E[c.edge];
    const boarding=S.trains.some(t=>!t.outside&&t.dwell>0&&t.path[t.path.length-1].e===c.edge);
    c.gone=boarding?Math.min(1,c.gone+dt/3):Math.max(0,c.gone-dt/14);
    const count=c.people.length;
    c.people.forEach((p,k)=>{
      if(i>=360||(!boarding&&k/count<c.gone))return;
      let x=p.x,z=p.z;
      if(boarding){
        const u=Math.min(1,c.gone*2);
        const toX=c.station==="jardim"?platform.pts[0][0]:x;
        const toZ=c.station==="jardim"?z:platform.pts[0][1];
        x+=(toX-x)*u*.92;
        z+=(toZ-z)*u*.92;
        if(c.gone>.5+k/count*.5)return;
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
  const count={car:0,truck:0,bus:0};
  let beams=0;
  cars.forEach((car,index)=>{
    const k=LIFE.kinds[car.kind],i=count[car.kind]++;
    place(k.body,i,car.x,.6,car.z,car.a);
    place(k.lamps,i,car.x,.6,car.z,car.a);
    paint(k.body,i,index===LIFE.policeIndex?"#eef0f4":car.color);
    place(LIFE.beams,beams++,car.x,1.5,car.z,car.a);
  });
  for(const kind in LIFE.kinds){
    commit(LIFE.kinds[kind].body,count[kind]);
    commit(LIFE.kinds[kind].lamps,count[kind]);
  }
  commit(LIFE.beams,beams);
  if(!cars[LIFE.policeIndex]||cars[LIFE.policeIndex].kind!=="car")LIFE.policeIndex=cars.findIndex(c=>c.kind==="car");
  const cop=cars[LIFE.policeIndex];
  LIFE.police.group.visible=!!cop;
  if(cop){
    LIFE.police.group.position.set(cop.x,.6,cop.z);
    LIFE.police.group.rotation.y=-cop.a;
    const on=Math.floor(time*3)%2;
    LIFE.police.red.visible=!on;
    LIFE.police.blue.visible=!!on;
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
