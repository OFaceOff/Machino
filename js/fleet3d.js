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

function fireModel(){
  const b=new Builder(),d=new Builder(),red="#b81d18",dark="#26282d",steel="#9a96a0";
  carWheel(b,11.4,6.1,2.6);
  for(const x of [-13.6,-7])carWheel(b,x,6.4,2.6);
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
  carWheel(b,11.6,5.9,2.45);
  carWheel(b,-9.4,6.1,2.45);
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

function decalMap(b,name,pts,map){
  const [x,y,w,h]=LIVERY.faces[name],[width,height]=LIVERY.size;
  b.face(pts,"#ffffff",pts.map(p=>{
    const [u,v]=map(p);
    return [(x+u*w)/width,1-(y+v*h)/height];
  }));
}

function alloyWheel(b,x,hw,r){
  const silver="#cfd4da";
  for(const s of [-1,1]){
    b.tube(x,r,s*(hw-.4),r,1.7,CAR_TYRE,Math.PI/2,14);
    b.tube(x,r,s*(hw+.47),r*.66,.1,"#2b2e33",Math.PI/2,14);
    const z=s*(hw+.56),at=(a,k)=>[x+Math.cos(a)*r*k,r+Math.sin(a)*r*k,z];
    for(let i=0;i<14;i++)strut(b,at(i/14*Math.PI*2,.62),at((i+1)/14*Math.PI*2,.62),.3,silver);
    for(let i=0;i<5;i++)strut(b,[x,r,z],at(Math.PI/2+i/5*Math.PI*2,.62),.55,silver);
    b.tube(x,r,s*(hw+.68),r*.2,.2,"#e8ebef",Math.PI/2,8);
  }
}

function archTrim(b,x,hw,r,color){
  const from=-.25,step=(Math.PI-2*from)/10;
  for(const s of [-1,1])for(let i=0;i<10;i++){
    const ring=z=>[[i,r+.18],[i,r+.85],[i+1,r+.85],[i+1,r+.18]].map(([k,d])=>[x+Math.cos(from+k*step)*d,r+Math.sin(from+k*step)*d,z]);
    hull(b,ring(s*(hw-.1)),ring(s*(hw+.3)),color);
  }
}

function policeModel(){
  const b=new Builder(),d=new Builder();
  const blue="#1a84cc",black="#17181c",silver="#c9ced4",hw=5.6,r=2.7;
  const profile=[[-12,2.2],[12,2.2],[12.2,5],[11.4,6.6],[5,8],[-11.6,8.4],[-12,7.4]];
  extrudeProfile(b,profile,hw,blue);
  for(const s of [-1,1]){
    const side=profile.map(([x,y])=>[x,y,s*(hw+DECAL_GAP)]);
    if(s<0)side.reverse();
    decalMap(d,s<0?"pmSideL":"pmSideR",side,([x,y])=>[(s<0?12.2-x:x+12.2)/24.4,(8.6-y)/6.4]);
  }
  decalMap(d,"pmHood",[[11.4,6.67,hw],[11.4,6.67,-hw],[5,8.07,-hw],[5,8.07,hw]],([x,,z])=>[(hw-z)/(2*hw),(x-5)/6.4]);
  const tail=-12-DECAL_GAP;
  decalMap(d,"pmTail",[[tail,2.2,-hw],[tail,2.2,hw],[tail,7.4,hw],[tail,7.4,-hw]],([,y,z])=>[(z+hw)/(2*hw),(7.4-y)/5.2]);

  const roof={x0:-11.7,x1:5.1,x2:-10.4,x3:1.7,y0:7.9,y1:11.8,w0:5.4,w1:4.7};
  cabin(b,b,blue,roof,[.3,.62]);
  for(const s of [-1,1]){
    strut(b,[roof.x0+.25,roof.y0+.2,s*roof.w0],[roof.x2+.25,roof.y1,s*roof.w1],.95,blue);
    strut(b,[-6.66,8.1,s*roof.w0],[-6.77,roof.y1,s*roof.w1],.75,blue);
    strut(b,[roof.x0+.4,8.55,s*5.34],[roof.x1-.4,8.3,s*5.34],.4,black);
    strut(b,[roof.x2+.3,11.65,s*(roof.w1+.06)],[roof.x3-.1,11.65,s*(roof.w1+.06)],.4,black);
    strut(b,[-9.4,13.05,s*4],[.6,13.05,s*4],.55,black);
    strut(b,[-10,12.3,s*4],[-9.2,13.05,s*4],.55,black);
    strut(b,[1.4,12.3,s*4],[.4,13.05,s*4],.55,black);
    strut(b,[4.7,8.2,s*5.4],[4.3,8.5,s*6.2],.45,black);
    b.box(4.1,8,s*6.4,1,1.25,.9,black);
    b.box(0,1.6,s*(hw+.12),8.8,1.3,.36,black);
    b.box(12.15,4.1,s*4.35,.4,1.15,1.9,"#e6ebf0");
    b.box(11.6,4.5,s*(hw+.08),1.2,.7,.1,"#e6ebf0");
    b.box(12.83,2.1,s*4.4,.15,.6,1.2,"#9aa0a8");
    b.box(-12.12,5.3,s*4.85,.3,1.7,1.1,"#d6322a");
  }

  b.box(12.1,1.6,0,1.4,2.1,hw*2+.2,black);
  b.box(12.85,1.7,0,.2,.7,5,silver);
  b.box(12.2,3.75,0,.35,1.5,6.4,"#101114");
  for(const y of [4.05,4.7])b.box(12.42,y,0,.12,.24,6,silver);
  b.box(12.88,2.35,0,.12,1,3.8,"#f2f3f5");
  b.box(12.9,3.05,0,.14,.3,3.8,"#1f3f9e");
  b.box(-12,1.6,0,1.4,1.6,hw*2+.2,black);

  for(const x of [-7.7,7.7]){
    archTrim(b,x,hw,r,black);
    alloyWheel(b,x,hw,r);
  }

  b.box(-8.6,12.4,-3,.18,2.8,.18,black);
  for(const z of [-3.6,3.6])b.box(-1.4,12.4,z,1.2,.9,.6,black);
  b.box(-1.4,13.25,0,2.2,.3,9.4,black);
  b.box(-1.4,13.55,2.7,1.7,.65,3.7,"#1c3f86");
  b.box(-1.4,13.55,-2.7,1.7,.65,3.7,"#7a1a14");
  b.box(-1.4,13.55,0,1.7,.6,1.6,"#3a3e46");
  return {body:b.geometry(),skin:d.geometry(),banks:[
    {color:"#ff2a1a",halo:[-1.4,14.5,-2.8],lamps:[[-1.4,13.9,-2.7,1.9,.75,3.9,"#ff2a1a"]]},
    {color:"#2a6bff",halo:[-1.4,14.5,2.8],lamps:[[-1.4,13.9,2.7,1.9,.75,3.9,"#2a7dff"]]}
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
