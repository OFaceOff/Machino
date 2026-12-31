"use strict";
const FLEET={material:null};
const DECAL_GAP=.06;

function liveryMaterial(){
  if(!FLEET.material){
    const map=new THREE.TextureLoader().load(LIVERY.src);
    map.anisotropy=8;
    FLEET.material=new THREE.MeshLambertMaterial({map});
  }
  return FLEET.material;
}

function decal(b,name,pts){
  const [x,y,w,h]=LIVERY.faces[name],[width,height]=LIVERY.size;
  const u0=x/width,u1=(x+w)/width,v0=1-(y+h)/height,v1=1-y/height;
  b.face(pts,"#ffffff",[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
}

function decalFlank(b,name,x0,x1,y0,y1,z){
  const s=z+Math.sign(z)*DECAL_GAP,[a,c]=z>0?[x0,x1]:[x1,x0];
  decal(b,name,[[a,y0,s],[c,y0,s],[c,y1,s],[a,y1,s]]);
}

function decalEnd(b,name,x,z0,z1,y0,y1,dir){
  const s=x+dir*DECAL_GAP,[a,c]=dir>0?[z1,z0]:[z0,z1];
  decal(b,name,[[s,y0,a],[s,y0,c],[s,y1,c],[s,y1,a]]);
}

function decalTop(b,name,x0,x1,z0,z1,y,view){
  const pts={
    side:[[x0,z1],[x1,z1],[x1,z0],[x0,z0]],
    front:[[x1,z1],[x1,z0],[x0,z0],[x0,z1]],
    rear:[[x0,z0],[x0,z1],[x1,z1],[x1,z0]]
  }[view];
  decal(b,name,pts.map(([x,z])=>[x,y+DECAL_GAP,z]));
}

function rideWheels(b,xs,reach,size,hubs){
  for(const x of xs)for(const side of [-1,1]){
    b.box(x,0,side*reach,size,size,2.6,"#121316");
    if(!hubs)continue;
    const z=side*(reach+1.35),q=size*.22;
    b.box(x,size/2-q,z,q*2,q*2,.2,"#9a9da2");
    b.box(x-q/2,size/2-q,z+side*.08,q,q,.2,"#62666d");
    b.box(x+q/2,size/2,z+side*.08,q,q,.2,"#62666d");
  }
}

function fireModel(){
  const b=new Builder(),d=new Builder(),red="#b81d18",dark="#26282d",steel="#9a96a0";
  rideWheels(b,[11.4,-7,-13.6],5.4,5.6,true);
  b.box(0,2.2,0,37,2.2,10,dark);
  b.box(19.7,2.2,0,1.8,2.8,12.6,"#a9adb3");
  for(const z of [-4.6,4.6])b.box(20.65,2.9,z,.2,1.4,2,"#f3f1e8");
  b.box(12.75,4,0,12.5,11,12,red);
  b.box(6,4,0,1,8.5,11,dark);
  b.box(-6.75,4,0,24.5,9.6,12.6,red);
  decalFlank(d,"fireCabLeft",6.5,19,4,15,-6);
  decalFlank(d,"fireCabRight",6.5,19,4,15,6);
  decalEnd(d,"fireFront",19,-6,6,4,15,1);
  decalFlank(d,"fireBody",-19,5.5,4,13.6,-6.3);
  decalFlank(d,"fireBody",-19,5.5,4,13.6,6.3);
  decalEnd(d,"fireRear",-19,-6.3,6.3,4,13.6,-1);
  for(const side of [-1,1]){
    b.box(18.4,9,side*6.9,.9,4.2,.8,dark);
    b.box(18.4,12.6,side*6.4,.5,.5,1,dark);
  }
  b.box(-6.75,13.6,0,23,.8,11,"#9c1712");
  for(const x of [-15.6,-10,-4.4,1.2])b.box(x,14.4,0,4.4,.7,8.6,red);
  for(const x of [-17.2,2.8])b.box(x,14.4,0,2.4,2.2,9,"#55565d");
  for(const z of [-3.8,3.8])b.box(-6.5,16.6,z,30,1,1.1,steel);
  for(let x=-20.4;x<8;x+=3.5)b.box(x,16.7,0,1,.7,6.8,steel);
  b.box(10.8,15,0,3.8,.6,11.6,dark);
  return {body:b.geometry(),skin:d.geometry(),banks:[
    {color:"#ff2a1a",halo:[11,17,-4],lamps:[[10.8,16.4,-4.2,3.2,1.6,2.8,"#ff2a1a"],[10.8,16.4,-1.4,3.2,1.6,2.8,"#ffb521"],[17.2,15.9,4,1.8,1.8,1.8,"#e3231b"]]},
    {color:"#ff5a3a",halo:[11,17,4],lamps:[[10.8,16.4,1.4,3.2,1.6,2.8,"#f2efe8"],[10.8,16.4,4.2,3.2,1.6,2.8,"#ff2a1a"],[17.2,15.9,-4,1.8,1.8,1.8,"#2a55e8"]]}
  ]};
}

function ambulanceModel(){
  const b=new Builder(),d=new Builder(),white="#f0f2f4",red="#c8291d",dark="#141a26";
  rideWheels(b,[10.4,-9],5.1,5.4,false);
  b.box(0,1.8,0,29.6,1.8,10,"#2a2d33");
  b.box(15.5,2.2,0,1.2,2,11.8,"#9ea3aa");
  b.box(12.75,3,0,4.5,6,11.4,white);
  b.box(8.05,3,0,4.9,8.5,11.6,white);
  b.box(8.6,9,0,5.6,4.8,11,dark);
  b.box(-4.7,3.5,0,20.6,12,12,white);
  b.box(-4.7,15.5,0,21,1.4,12.2,red);
  for(const side of [-1,1]){
    decalFlank(d,"ambHood",10.5,15,3,9,side*5.7);
    decalFlank(d,"ambCab",5.6,10.5,3,11.5,side*5.8);
    decalFlank(d,"ambBox",-15,5.6,3.5,15.5,side*6);
    for(const x of [-13.6,-4.7,4.2])b.box(x,14,side*6.15,1.2,1.2,.2,"#8f1712");
    b.box(10.9,7.8,side*6.5,.8,3.2,.8,"#1b1e24");
  }
  decalEnd(d,"ambFront",15,-5.7,5.7,3,9,1);
  decalEnd(d,"ambRear",-15,-6,6,3.5,15.5,-1);
  decalTop(d,"ambRoof",-12.9,3.5,-4.3,4.3,16.9,"side");
  return {body:b.geometry(),skin:d.geometry(),banks:[
    {color:"#2a6bff",halo:[8.6,16,-4],lamps:[[8.6,15.1,-2.9,3.6,2.6,3.6,"#2a6bff"]]},
    {color:"#ff2a1a",halo:[8.6,16,4],lamps:[[8.6,15.1,2.9,3.6,2.6,3.6,"#ff2a1a"]]}
  ]};
}

function policeModel(){
  const b=new Builder(),d=new Builder(),white="#eef1f5",glass="#10161f";
  rideWheels(b,[7.2,-7.2],4.7,4.4,false);
  b.box(0,1.8,0,24,4.8,10.4,white);
  b.box(12.4,2,0,.9,1.6,9.6,"#9ea3aa");
  b.box(-12.4,2,0,.9,1.6,9.6,"#2a2d33");
  decalFlank(d,"pmLeft",-12,12,1.8,6.6,-5.2);
  decalFlank(d,"pmRight",-12,12,1.8,6.6,5.2);
  decalEnd(d,"pmFront",12,-5.2,5.2,1.8,6.6,1);
  decalEnd(d,"pmRear",-12,-5.2,5.2,1.8,6.6,-1);
  decalTop(d,"pmHood",4,12,-5.2,5.2,6.6,"front");
  decalTop(d,"pmTrunk",-12,-6.5,-5.2,5.2,6.6,"rear");
  b.box(-1.25,6.6,0,10.5,4,9.4,glass);
  b.box(4.4,6.6,0,.8,2,9.2,glass);
  for(const x of [-6.2,-1.4,3.7])for(const z of [-4.75,4.75])b.box(x,6.6,z,.7,4,.14,white);
  b.box(-1.5,10.6,0,9.4,1.2,9.8,white);
  return {body:b.geometry(),skin:d.geometry(),banks:[
    {color:"#ff2a1a",halo:[-1.5,13,3.5],lamps:[[-1.5,12.6,2.4,3.2,1.8,3.2,"#ff2a1a"]]},
    {color:"#2a6bff",halo:[-1.5,13,-3.5],lamps:[[-1.5,12.6,-2.4,3.2,1.8,3.2,"#2a6bff"]]}
  ]};
}

function buildUnit(model){
  const group=new THREE.Group();
  const body=new THREE.Mesh(model.body,GFX.solid);
  body.castShadow=true;
  body.receiveShadow=true;
  group.add(body);
  if(model.skin){
    const skin=new THREE.Mesh(model.skin,liveryMaterial());
    skin.receiveShadow=true;
    group.add(skin);
  }
  const lights=(model.banks||[]).map(bank=>{
    const l=new THREE.Group();
    for(const [x,y,z,w,h,d,color] of bank.lamps){
      const lamp=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color}));
      lamp.position.set(x,y,z);
      l.add(lamp);
    }
    group.add(l);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:GFX.glowTexture,color:bank.color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.8}));
    halo.scale.set(34,34,1);
    halo.position.set(...bank.halo);
    halo.visible=false;
    group.add(halo);
    return {l,halo};
  });
  GFX.scene.add(group);
  return {group,lights};
}
