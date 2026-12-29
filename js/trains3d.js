"use strict";
const TRAINVIEW=new Map();
const GEO={};

function bogies(b){
  for(const x of [-TL/2+7,TL/2-7]){
    b.box(x,1.6,0,9,3,11,"#24262a");
    for(const z of [-5,5])b.box(x,1.2,z,7,2.6,1.4,"#111214");
  }
}

function carModel(type,role,variant){
  const key=type+role+variant;
  if(GEO[key])return GEO[key];
  const b=new Builder(),lit=new Builder(),L=TL,w=TW;
  bogies(b);
  const sideWindows=(x0,x1,y,h,step)=>{
    for(let x=x0;x<x1;x+=step)for(const z of [-w/2-.15,w/2+.15])lit.box(x,y,z,step*.66,h,.5,"#ffffff");
  };
  const nose=(dir,y0,y1,len,body,glass)=>{
    const x0=dir*(L/2-len),x1=dir*L/2,h=w/2;
    const a=[x0,y1,-h],c=[x0,y1,h],d=[x1,y0+(y1-y0)*.35,h-2.4],e=[x1,y0+(y1-y0)*.35,-h+2.4];
    const f=[x0,y0,-h],g=[x0,y0,h],i=[x1,y0,h-2.4],j=[x1,y0,-h+2.4];
    const face=(pts,color)=>b.face(dir>0?pts:pts.slice().reverse(),color);
    face([a,c,d,e],glass);
    face([e,d,i,j],body);
    face([c,g,i,d],body);
    face([f,a,e,j],body);
  };
  if(type==="mt"){
    repairCar(b,lit,role);
  }else if(type==="px"){
    const body="#e9ebee",stripe="#2f74d0";
    const lead=role==="head",tail=role==="tail";
    const x0=tail?-L/2+7:-L/2,x1=lead?L/2-7:L/2;
    const mid=(x0+x1)/2,len=x1-x0;
    b.box(mid,3.6,0,len,9.6,w,body);
    b.box(mid,4.6,0,len+.2,2,w+.4,stripe);
    b.box(mid,13.2,0,len-2,1.6,w-3,"#8a929c");
    b.box(mid,14.6,0,len*.45,1.4,w-7,"#6b737d");
    sideWindows(x0+4,x1-3,8,3.6,5.6);
    if(lead)nose(1,3.6,13.2,7,stripe,"#22303f");
    if(tail)nose(-1,3.6,13.2,7,stripe,"#22303f");
  }else if(type==="ex"){
    const body="#c3342b",silver="#d9dde1";
    const lead=role==="head",tail=role==="tail";
    const x0=tail?-L/2+12:-L/2,x1=lead?L/2-12:L/2;
    const mid=(x0+x1)/2,len=x1-x0;
    b.box(mid,3.6,0,len,4,w,body);
    b.box(mid,7.6,0,len,5,w,silver);
    b.box(mid,12.6,0,len,1.8,w-2,body);
    b.box(mid,14.4,0,len-6,1,w-6,"#5d646c");
    sideWindows(x0+3,x1-2,8.4,3,4.4);
    if(lead)nose(1,3.6,14.4,12,body,"#1d2733");
    if(tail)nose(-1,3.6,14.4,12,body,"#1d2733");
  }else if(role==="head"){
    const body="#e0921f";
    b.box(0,3.6,0,L,2.4,w,"#33363b");
    b.box(-6,6,0,L-13,8.4,w-3,body);
    b.box(L/2-7,6,0,11,11,w,body);
    b.box(L/2-7,17,0,12,1.2,w,"#3b3e44");
    b.box(L/2-1.4,11.6,0,.8,4,w-3,"#22303f");
    for(const z of [-w/2-.15,w/2+.15])lit.box(L/2-7,11.6,z,6,4,.5,"#ffffff");
    b.box(L/2+.2,3.6,0,1.2,4,w,"#f2c230");
    for(let x=-L/2+6;x<L/2-16;x+=6)b.box(x,14.4,0,3,.8,w-6,"#55585e");
    b.cyl(-6,14.4,0,2.4,2.4,"#2c2e32",8);
  }else if(role==="flat"){
    b.box(0,3.6,0,L,1.8,w-1,"#35373c");
    for(const x of [-L/2+2,L/2-2])b.box(x,5.4,0,1.6,1.4,w-1,"#c98a1e");
    for(const z of [-w/2+1,w/2-1])b.box(0,5,z,L-4,.6,1,"#55585e");
  }else{
    const colors=["#8f3b2e","#2e6485","#3f7449","#8a8d93","#a9641f","#6d4a82"];
    const c=colors[variant%colors.length];
    b.box(0,3.6,0,L,1.8,w-1,"#35373c");
    if(variant%3===0){
      b.box(0,5.4,0,L-3,10,w-.6,c);
      for(let x=-L/2+4;x<L/2-3;x+=4)b.box(x,5.8,0,.8,9.2,w,"#4a3a36");
      b.box(0,15.4,0,L-5,.8,w-3,"#c9c5bb");
    }else if(variant%3===1){
      b.tube(0,11,0,5.8,L-5,"#c9ccd1",0,12);
      for(const x of [-10,10])b.box(x,5.4,0,4,3,w-4,"#55585e");
      b.cyl(0,16.2,0,2.4,1.8,"#3b3e44",8);
      b.box(0,10.4,0,1.4,1.4,w-1,c);
    }else{
      b.box(0,5.4,0,L-4,7,w,c);
      for(let i=0;i<5;i++)b.cone(-12+i*6,12.4,(i%2?1.6:-1.6),5,3.4,"#26282b",7);
    }
  }
  GEO[key]={body:b.geometry(),lit:lit.n?lit.geometry():null};
  return GEO[key];
}

function buildTrainView(tr){
  if(!GFX.trainGlass)GFX.trainGlass=litMaterial("#33475c","#ffd27a");
  const n=TYPES[tr.type].cars,group=new THREE.Group(),cars3d=[];
  const seedNo=Number(tr.id.split(" ")[1]),boxes=tr.box?[]:null;
  for(let i=0;i<n;i++){
    const role=i===0?"head":boxes?"flat":i===n-1&&tr.type!=="cg"?"tail":"mid";
    const model=carModel(tr.type,role,tr.type==="cg"&&role==="mid"?(seedNo*7+i*5)%12:0);
    const car=new THREE.Group();
    const body=new THREE.Mesh(model.body,GFX.solid);
    body.castShadow=true;
    body.receiveShadow=true;
    car.add(body);
    if(model.lit)car.add(new THREE.Mesh(model.lit,GFX.trainGlass));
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
  return {group,cars:cars3d,boxes,beam,ring,head:null};
}

function disposeTrainView(v){
  GFX.scene.remove(v.group);
  v.beam.material.dispose();
  v.beam.geometry.dispose();
  v.ring.material.dispose();
  v.ring.geometry.dispose();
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
