"use strict";
const COPS3D={units:{},people:{cop:[],thief:[],suspect:[]},cones:[],stop:null,time:0};

function policeGeometry(){
  const b=new Builder(),white="#eef1f5",blue="#1f4b86",glass="#22303f",wheel="#141416";
  for(const x of [-7.4,7.4])for(const z of [-5,5])b.box(x,0,z,5,3.8,1.8,wheel);
  b.box(0,1.8,0,23,4.4,10.4,white);
  b.box(-.5,3.2,0,11,2.4,10.7,blue);
  b.box(8.6,6.2,0,5.4,.5,10,blue);
  b.box(-1.6,6.2,0,11.4,3.8,9.4,glass);
  b.box(-1.9,10,0,9,1,9.6,white);
  b.box(11.8,2.6,0,.8,2,8.4,"#cfd4d8");
  return b.geometry();
}

function getawayGeometry(){
  const b=new Builder(),body="#7a1f26",glass="#1b232d",wheel="#141416";
  for(const x of [-6.4,6.4])for(const z of [-5,5])b.box(x,0,z,4.6,3.6,1.8,wheel);
  b.box(0,1.6,0,20,3.8,10.2,body);
  b.box(-2,5.4,0,9.4,3.2,9,glass);
  b.box(-2.3,8.6,0,7.4,.8,9.2,body);
  b.box(-9.6,5.4,0,1,1.4,9,"#1c1c20");
  return b.geometry();
}

function addArms(mesh,color){
  const b=new Builder();
  for(const z of [-2.9,2.9]){
    b.box(0,8,z,1.3,6,1.3,color);
    b.box(0,14,z,1.4,1.4,1.4,"#d9a879");
  }
  const arms=new THREE.Mesh(b.geometry(),GFX.solid);
  arms.visible=false;
  mesh.add(arms);
  mesh.userData.arms=arms;
  return mesh;
}

function buildCop(){
  const mesh=addArms(buildPerson("#24385f","#1b2436","#16223b","#e9edf2"),"#24385f");
  const b=new Builder();
  b.box(.6,6,3.6,.6,6,.6,"#d8d8d8");
  b.box(.6,11.4,3.6,.9,4.4,4.4,"#d8322a");
  b.box(1.1,13,3.6,.3,1.2,3.2,"#ffffff");
  const paddle=new THREE.Mesh(b.geometry(),GFX.solid);
  paddle.visible=false;
  mesh.add(paddle);
  mesh.userData.paddle=paddle;
  return mesh;
}

function buildThief(){
  const mesh=addArms(buildPerson("#26262a","#3c4a63","#111114","#d7d7d2"),"#26262a");
  const b=new Builder();
  b.box(-3,3.4,0,3.6,4.4,3.8,"#b49a66");
  b.box(-3,7.8,0,1.6,1,1.8,"#8a744a");
  const bag=new THREE.Mesh(b.geometry(),GFX.solid);
  mesh.add(bag);
  return mesh;
}

function buildCone(){
  const group=new THREE.Group();
  const base=new THREE.Mesh(new THREE.BoxGeometry(4.6,.8,4.6),new THREE.MeshStandardMaterial({color:"#2a2a2e"}));
  const body=new THREE.Mesh(new THREE.ConeGeometry(1.9,7,8),new THREE.MeshStandardMaterial({color:"#ff6a14",emissive:"#4a1c00"}));
  const band=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.4,1.3,8),new THREE.MeshStandardMaterial({color:"#f4f1e6",emissive:"#33332e"}));
  base.position.y=.4;
  body.position.y=4.2;
  band.position.y=3.9;
  group.add(base,body,band);
  group.visible=false;
  GFX.scene.add(group);
  return group;
}

function buildPolice(){
  COPS3D.units.police=buildUnit(policeGeometry(),-1.9,11.8,["#ff2a1a","#2a6bff"]);
  COPS3D.units.suspect=buildUnit(getawayGeometry(),0,0,[]);
  COPS3D.people.cop=[buildCop(),buildCop()];
  COPS3D.people.thief=[buildThief()];
  COPS3D.people.suspect=[addArms(buildPerson("#c4622a","#2f3138","#2b211a","#c4622a"),"#c4622a")];
  COPS3D.cones=[0,1,2,3,4,5].map(buildCone);
}

function updatePoliceView(time){
  const run=POLICE.run;
  for(const kind in COPS3D.units){
    const view=COPS3D.units[kind],unit=POLICE.units[kind];
    view.group.visible=!!unit&&!unit.hidden;
    if(!view.group.visible)continue;
    view.group.position.set(unit.x,.6,unit.z);
    view.group.rotation.y=-unit.a;
    const busy=!!run,on=Math.floor(time*6)%2;
    view.lights.forEach((l,i)=>{
      const lit=busy&&i===on;
      l.l.visible=!busy||lit;
      l.halo.visible=lit;
    });
  }
  const used={cop:0,thief:0,suspect:0};
  for(const p of run?run.people:[]){
    const mesh=COPS3D.people[p.role][used[p.role]++];
    if(!mesh)continue;
    mesh.visible=!p.hidden;
    mesh.position.set(p.x,1+(p.walking?Math.abs(Math.sin(time*10+used[p.role]*2))*1.5:0),p.z);
    mesh.rotation.y=-p.a;
    mesh.userData.arms.visible=!!p.raised;
    if(mesh.userData.paddle){
      mesh.userData.paddle.visible=!!p.signal;
      mesh.userData.paddle.rotation.z=Math.sin(time*2.2)*.12;
    }
  }
  for(const kind in used)COPS3D.people[kind].forEach((mesh,i)=>{if(i>=used[kind])mesh.visible=false});
  const blitz=!!run&&run.type==="blitz"&&run.phase==="control";
  COPS3D.cones.forEach((cone,i)=>{
    cone.visible=blitz;
    if(!blitz)return;
    const unit=POLICE.units.police,z=run.site.street+run.dx*(ROAD+1);
    const x=i<4?unit.x-run.dx*(12+i*10):unit.x+run.dx*(18+(i-4)*10);
    cone.position.set(x,.6,i<4?run.site.street+run.dx*(ROAD-1-i*3.4):z-run.dx*(2+(i-4)*4));
  });
}
