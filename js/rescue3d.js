"use strict";
const SCENE3D={units:{},people:{fire:[],ambulance:[]},flames:[],smoke:[],fire:null,water:null,hoses:null,stretcher:null,scorch:null,site:null};
const WATER_DROPS=70;

function engineGeometry(){
  const b=new Builder(),red="#d92b1f",glass="#22303f",wheel="#141416";
  for(const x of [-13,-6,12])for(const z of [-6,6])b.box(x,0,z,6,5,2.4,wheel);
  b.box(0,2.6,0,38,2.6,11,"#33363b");
  b.box(-6,5,0,26,8.4,12,red);
  b.box(13,5,0,12,10.6,12,red);
  b.box(18.6,10.4,0,1.2,4,10.6,glass);
  b.box(13,10.6,0,7,3.6,12.3,glass);
  b.box(0,7.4,0,38.4,1.4,12.4,"#f4f1e6");
  for(let x=-16;x<4;x+=7)b.box(x,9.4,0,5,3,12.4,"#a51f16");
  for(const z of [-3.4,3.4])b.box(-4,15.4,z,32,1,1,"#cfd4d8");
  for(let x=-19;x<12;x+=3.4)b.box(x,15.5,0,.8,.7,6.8,"#cfd4d8");
  b.box(-17,13.4,0,3,2.4,8,"#8b9096");
  b.box(19.6,3,0,1,2.4,11.4,"#cfd4d8");
  return b.geometry();
}

function ambulanceGeometry(){
  const b=new Builder(),white="#f4f6f7",glass="#22303f",wheel="#141416",red="#d8322a";
  for(const x of [-9,9])for(const z of [-5.6,5.6])b.box(x,0,z,6,4.6,2.2,wheel);
  b.box(0,2.4,0,30,2,10.6,"#33363b");
  b.box(-4,4.4,0,22,11,11.6,white);
  b.box(11,4.4,0,8,7,11.6,white);
  b.box(10,11.4,0,5,3.6,11,glass);
  b.box(0,7,0,30.2,1.8,11.9,red);
  b.box(-5,9.6,0,2.4,5,12,red);
  b.box(-5,10.9,0,6.4,2.4,12.1,red);
  b.box(-4,15.4,0,9,.7,3,red);
  b.box(-4,15.45,0,3,.7,9,red);
  b.box(15.2,3,0,.8,2,10,"#cfd4d8");
  return b.geometry();
}

function buildUnit(geometry,barX,barY,colors){
  const group=new THREE.Group();
  const body=new THREE.Mesh(geometry,GFX.solid);
  body.castShadow=true;
  body.receiveShadow=true;
  group.add(body);
  const lights=colors.map((color,i)=>{
    const l=new THREE.Mesh(new THREE.BoxGeometry(3,2,4),new THREE.MeshBasicMaterial({color}));
    l.position.set(barX,barY,i?3:-3);
    group.add(l);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:GFX.glowTexture,color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.8}));
    halo.scale.set(34,34,1);
    halo.position.set(barX,barY+1,i?4:-4);
    group.add(halo);
    return {l,halo};
  });
  GFX.scene.add(group);
  return {group,lights};
}

function buildPerson(coat,legs,helmet,stripe){
  const b=new Builder();
  b.box(0,0,0,2.6,4,3.6,legs);
  b.box(0,4,0,3.2,5,4.6,coat);
  b.box(0,5.6,0,3.4,.9,4.8,stripe);
  b.box(0,9,0,2.8,2.8,2.8,"#d9a879");
  b.box(0,11.6,0,3.8,1.6,3.8,helmet);
  const mesh=new THREE.Mesh(b.geometry(),GFX.solid);
  mesh.castShadow=true;
  mesh.scale.setScalar(1.15);
  mesh.visible=false;
  GFX.scene.add(mesh);
  return mesh;
}

function buildRescue(){
  SCENE3D.units.fire=buildUnit(engineGeometry(),13,16.8,["#ff2a1a","#ffb020"]);
  SCENE3D.units.ambulance=buildUnit(ambulanceGeometry(),9,16.2,["#ff2a1a","#2a6bff"]);
  SCENE3D.people.fire=[0,1,2].map(()=>buildPerson("#3b3a34","#2b2a27","#f2c230","#e8f26a"));
  SCENE3D.people.ambulance=[0,1].map(()=>buildPerson("#f1f3f4","#2a557f","#ffffff","#d8322a"));

  const cot=new Builder();
  cot.box(0,5,0,13,1,6,"#cfd4d8");
  cot.box(-1,6,0,9,2,4.4,"#4a7fb5");
  cot.box(5,6,0,2.6,2.4,2.6,"#d9a879");
  SCENE3D.stretcher=new THREE.Mesh(cot.geometry(),GFX.solid);
  SCENE3D.stretcher.visible=false;
  GFX.scene.add(SCENE3D.stretcher);

  const fire=new THREE.Group();
  const outer=new THREE.ConeGeometry(5,17,7),inner=new THREE.ConeGeometry(2.8,10,6);
  outer.translate(0,8.5,0);
  inner.translate(0,5,0);
  const outerMat=new THREE.MeshBasicMaterial({color:"#ff6a14",transparent:true,opacity:.92});
  const innerMat=new THREE.MeshBasicMaterial({color:"#ffd93b"});
  for(let i=0;i<8;i++){
    const tongue=new THREE.Group();
    tongue.add(new THREE.Mesh(outer,outerMat));
    const core=new THREE.Mesh(inner,innerMat);
    core.position.y=1;
    core.scale.set(1.15,1,1.15);
    tongue.add(core);
    fire.add(tongue);
    SCENE3D.flames.push(tongue);
  }
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:GFX.glowTexture,color:"#ff8a2a",transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  fire.add(glow);
  fire.visible=false;
  GFX.scene.add(fire);
  SCENE3D.fire={group:fire,glow};

  for(let i=0;i<18;i++){
    const m=new THREE.Sprite(new THREE.SpriteMaterial({map:GFX.glowTexture,color:"#3a3a40",transparent:true,depthWrite:false,opacity:0}));
    m.visible=false;
    GFX.scene.add(m);
    SCENE3D.smoke.push({m,t:i/18});
  }

  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(WATER_DROPS*2*3),3));
  const water=new THREE.Points(geo,new THREE.PointsMaterial({map:GFX.glowTexture,color:"#bfe6ff",size:9,transparent:true,depthWrite:false,opacity:.95}));
  water.frustumCulled=false;
  water.visible=false;
  GFX.scene.add(water);
  SCENE3D.water=water;

  const hoses=new THREE.BufferGeometry();
  hoses.setAttribute("position",new THREE.BufferAttribute(new Float32Array(2*4*3),3));
  const line=new THREE.LineSegments(hoses,new THREE.LineBasicMaterial({color:"#e9e4d0"}));
  line.frustumCulled=false;
  line.visible=false;
  GFX.scene.add(line);
  SCENE3D.hoses=line;

  const scorch=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:GFX.glowTexture,color:"#000000",transparent:true,depthWrite:false,opacity:0}));
  scorch.rotation.x=-Math.PI/2;
  scorch.visible=false;
  GFX.scene.add(scorch);
  SCENE3D.scorch={m:scorch,life:0};
}

function updateUnits(time){
  for(const kind in SCENE3D.units){
    const view=SCENE3D.units[kind],unit=RESCUE.units[kind];
    view.group.visible=!!unit;
    if(!unit)continue;
    view.group.position.set(unit.x,.6,unit.z);
    view.group.rotation.y=-unit.a;
    const busy=!!RESCUE.run&&RESCUE.run.kind===kind;
    const on=Math.floor(time*5)%2;
    view.lights.forEach((l,i)=>{
      const lit=busy&&i===on;
      l.l.visible=!busy||lit;
      l.halo.visible=lit;
    });
  }
}

function updateCrewView(time){
  const run=RESCUE.run;
  for(const kind in SCENE3D.people){
    const crew=run&&run.kind===kind?run.unit.crew:[];
    SCENE3D.people[kind].forEach((mesh,i)=>{
      const c=crew[i];
      mesh.visible=!!c;
      if(!c)return;
      mesh.position.set(c.x,1+(c.walking?Math.abs(Math.sin(time*9+i*2))*1.4:0),c.z);
      mesh.rotation.y=-Math.atan2(run.site.z-c.z,run.site.x-c.x);
    });
  }
  const carrying=!!run&&run.kind==="ambulance"&&run.unit.crew.length===2&&(run.phase==="pack"||run.phase==="work");
  SCENE3D.stretcher.visible=carrying;
  if(carrying){
    const [a,b]=run.unit.crew;
    SCENE3D.stretcher.position.set((a.x+b.x)/2,run.phase==="pack"?1:-3.5,(a.z+b.z)/2);
  }
}

function updateFireView(time,dt){
  const run=RESCUE.run,burning=!!run&&run.kind==="fire";
  const heat=burning?run.heat:0;
  if(burning&&SCENE3D.site!==run.site){
    SCENE3D.site=run.site;
    for(const s of SCENE3D.smoke){s.on=true;s.dx=(Math.random()-.5)*20;s.dz=(Math.random()-.5)*14}
  }
  const site=SCENE3D.site,{group,glow}=SCENE3D.fire;
  group.visible=heat>.01;
  if(group.visible){
    group.position.set(site.x,0,site.z);
    SCENE3D.flames.forEach((f,i)=>{
      const col=i%4,row=i<4?-1:1;
      const x=(col-1.5)*(site.w/4.2),z=row*site.d*.24;
      const lean=Math.max(0,1-Math.abs(z)/((site.d+5)/2));
      f.position.set(x,site.h+13*lean-2,z);
      const flick=.75+.25*Math.sin(time*11+i*1.7)+.18*Math.sin(time*23+i*3.1);
      const k=heat*(1.05+(i%3)*.3);
      f.scale.set(k*1.2,Math.max(.01,k*flick*1.35),k*1.2);
      f.rotation.y=time*2+i;
    });
    glow.position.set(0,site.h+12,0);
    glow.scale.setScalar(Math.max(1,heat*(110+Math.sin(time*13)*14)));
    glow.material.opacity=.55*heat;
  }
  const steaming=burning&&(run.phase==="work"||run.phase==="pack");
  const amount=burning?Math.max(heat,steaming?.35:0):0;
  for(const s of SCENE3D.smoke){
    s.t+=dt*.22;
    if(s.t>=1){
      s.t-=1;
      s.on=amount>.05;
      s.dx=(Math.random()-.5)*20;
      s.dz=(Math.random()-.5)*14;
    }
    s.m.visible=!!s.on&&!!site&&burning;
    if(!s.m.visible)continue;
    s.m.position.set(site.x+(s.dx||0)+s.t*34,site.h+14+s.t*120,site.z+(s.dz||0)-s.t*12);
    s.m.scale.setScalar(24+s.t*66);
    s.m.material.color.set(heat<.25&&steaming?"#b9bec4":"#3a3a40");
    s.m.material.opacity=.95*(1-s.t*s.t)*Math.min(1,amount+.4);
  }
  const scorch=SCENE3D.scorch;
  if(burning&&run.heat>.6)scorch.life=45;
  else scorch.life=Math.max(0,scorch.life-dt);
  scorch.m.visible=!!site&&scorch.life>0;
  if(scorch.m.visible){
    scorch.m.position.set(site.x,1.9,site.z);
    scorch.m.scale.set(site.w*2.1,site.d*2.1,1);
    scorch.m.material.opacity=.7*Math.min(1,scorch.life/10);
  }
  updateWater(time);
}

function updateWater(time){
  const run=RESCUE.run;
  const spraying=!!run&&run.kind==="fire"&&run.phase==="work"&&run.unit.crew.length===3;
  SCENE3D.water.visible=spraying;
  SCENE3D.hoses.visible=!!run&&run.kind==="fire"&&run.unit.crew.length===3;
  if(!SCENE3D.hoses.visible)return;
  const {unit,site}=run,hoses=SCENE3D.hoses.geometry.attributes.position,drops=SCENE3D.water.geometry.attributes.position;
  for(let j=0;j<2;j++){
    const c=unit.crew[j],mid={x:(unit.x+c.x)/2+(j?8:-8),z:(unit.z+c.z)/2};
    hoses.setXYZ(j*4,unit.x,4,unit.z);
    hoses.setXYZ(j*4+1,mid.x,1.6,mid.z);
    hoses.setXYZ(j*4+2,mid.x,1.6,mid.z);
    hoses.setXYZ(j*4+3,c.x,8,c.z);
    if(!spraying)continue;
    const tx=site.x+(j?1:-1)*site.w*.2+Math.sin(time*2.3+j*2)*site.w*.18,tz=site.z,ty=site.h+9;
    for(let i=0;i<WATER_DROPS;i++){
      const u=(i/WATER_DROPS+time*1.4)%1,spread=u*3.5;
      drops.setXYZ(j*WATER_DROPS+i,
        c.x+(tx-c.x)*u+Math.sin(i*12.9+time*9)*spread,
        10+(ty-10)*u+Math.sin(Math.PI*u)*24+Math.sin(i*7.3)*spread*.6,
        c.z+(tz-c.z)*u+Math.cos(i*4.1+time*7)*spread);
    }
  }
  hoses.needsUpdate=true;
  drops.needsUpdate=true;
}

function updateRescue(time,dt){
  updateUnits(time);
  updateCrewView(time);
  updateFireView(time,dt);
}
