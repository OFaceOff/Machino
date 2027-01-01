"use strict";
const QUARRY={
  digger:{x:2800,z:420,s:.85},
  rubble:{x:2764,z:388},
  pile:{x:2851,z:442,r:30,h:28},
  road:{x:2842,street:140,load:384,s:.72,scoops:4},
  belt:{from:[2880,464],z:512,y:54,x0:2975,x1:3300},
  rest:2990
};
const QUARRY_ROCK=["#8b8175","#9a948a","#7c766c","#a7a197"];
const DIG_CYCLE=[
  [0,0,54,30,.5],
  [.9,0,58,12,1.25],
  [1.9,0,45,12,-.1],
  [2.5,0,42,17,-.85],
  [3.3,0,42,44,-.85],
  [4.7,1,54,50,-.85],
  [5.2,1,57,49,-.5],
  [5.9,1,58,49,2.1],
  [6.5,1,57,49,2.1],
  [7.9,0,54,30,.5]
];
const DIGGER={ready:false,clock:0,last:0,stock:.6,upper:null,boom:null,stick:null,bucket:null,load:null,rams:[],falling:null,pile:null,belt:null,yaw:[0,0],loading:null,progress:0,feeding:false,target:"pile"};
const HAUL={state:"load",s:0,v:0,load:2,wait:0,clear:false,x:0,z:0,a:-Math.PI/2,body:null,layers:[],lamps:null,clock:0};
const quarryMatrix=new THREE.Matrix4();

const quarryClear=(x,z)=>{
  const q=QUARRY,[bx,bz]=q.belt.from;
  if(Math.abs(x-q.road.x)<22&&z<q.road.load+30||x>q.road.x-10&&x<q.road.x+74&&z>350&&z<386)return false;
  if(Math.hypot(x-q.digger.x,z-q.digger.z)<32||Math.hypot(x-q.pile.x,z-q.pile.z)<q.pile.r+6)return false;
  const dx=q.belt.x0-bx,dz=q.belt.z-bz,t=clamp(((x-bx)*dx+(z-bz)*dz)/(dx*dx+dz*dz),0,1);
  return Math.hypot(x-bx-dx*t,z-bz-dz*t)>9;
};

function prism(b,pts,z0,z1,color){
  const contour=pts.map(([x,y])=>new THREE.Vector2(x,y));
  for(const tri of THREE.ShapeUtils.triangulateShape(contour,[])){
    const [p,q,r]=tri.map(i=>pts[i]);
    const front=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])>0?[p,q,r]:[p,r,q];
    b.face(front.map(v=>[v[0],v[1],z1]),color);
    b.face(front.slice().reverse().map(v=>[v[0],v[1],z0]),color);
  }
  const area=pts.reduce((a,[x,y],i)=>{const [u,v]=pts[(i+1)%pts.length];return a+x*v-u*y},0);
  const ring=area>0?pts:pts.slice().reverse();
  ring.forEach((p,i)=>{
    const q=ring[(i+1)%ring.length];
    b.face([[p[0],p[1],z1],[p[0],p[1],z0],[q[0],q[1],z0],[q[0],q[1],z1]],color);
  });
}

function panel(b,pts,color){
  b.face(pts,color);
  b.face(pts.slice().reverse(),color);
}

function hydraulic(parent){
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,1,8),new THREE.MeshLambertMaterial({color:"#3a3c40"}));
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,1,8),new THREE.MeshLambertMaterial({color:"#d4d9de"}));
  barrel.castShadow=rod.castShadow=true;
  parent.add(barrel,rod);
  return (a,b,z)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),turn=Math.atan2(dy,dx)-Math.PI/2;
    barrel.position.set(a[0]+dx*.3,a[1]+dy*.3,z);
    rod.position.set(a[0]+dx*.72,a[1]+dy*.72,z);
    barrel.scale.y=len*.6;
    rod.scale.y=len*.56;
    barrel.rotation.z=rod.rotation.z=turn;
  };
}

function diggerBase(){
  const b=new Builder(),dark="#2b2c2f";
  for(const z of [-12,12]){
    const out=Math.sign(z);
    b.box(0,0,z,32,9,8,dark);
    for(const x of [-16,16]){
      b.tube(x,4.5,z,4.5,8,dark,Math.PI/2,14);
      b.tube(x,4.5,z+out*4.3,2.6,.6,"#8d9298",Math.PI/2,10);
    }
    for(const x of [-7,0,7])b.tube(x,3.2,z+out*4.2,2,.6,"#6c7075",Math.PI/2,8);
    for(let x=-16;x<=16;x+=4)b.box(x,9,z,2.2,.8,8.8,"#4b4d52");
    for(let x=-14;x<=14;x+=4)b.box(x,-.2,z,2,.6,8.8,"#4b4d52");
  }
  b.box(0,3.5,0,24,5.5,17,"#3a3c40");
  b.cyl(0,9,0,10,2.5,"#55585e",16);
  return b.mesh(GFX.solid,true);
}

function diggerUpper(){
  const b=new Builder(),main="#f2b21b",shade="#c98c10",dark="#2f3033",glass="#3f6078",metal="#9aa0a6";
  b.box(-4,0,0,34,4,26,main);
  b.box(-21,1,0,6,13,26,shade);
  b.box(-25,2,0,2.4,10,20,shade);
  for(let z=-9;z<=9;z+=4.5)b.box(-26.4,2,z,.5,3,2.4,dark);
  b.box(-11,4,5.5,14,9,14,main,0,"#f7c43a");
  for(let x=-16;x<=-7;x+=2.2)b.box(x,6,12.7,1.1,5,.5,dark);
  b.box(6,4,-8.5,13,4,9,main);
  b.box(6,8,-8.5,11.8,10,8,glass);
  for(const x of [0,12])for(const z of [-12.6,-4.4])b.box(x,8,z,.9,10,.9,main);
  b.box(6,13,-12.7,12,.7,.4,main);
  b.box(6,18,-8.5,14,1.8,10,main,0,"#f7c43a");
  b.cyl(9,19.8,-8.5,1.1,1.6,"#ff8a1f",8);
  b.cyl(-12,13,-7,1.3,8,dark,10);
  b.cyl(-12,21,-7,1.7,1,metal,10);
  for(const x of [-18,-10,-2])b.box(x,13,12.4,.5,4.5,.5,dark);
  b.box(-10,17.2,12.4,17,.5,.5,dark);
  b.box(3,4,8,11,2,9,"#4b4d52");
  b.box(9,3,1.6,5,5,1.2,dark);
  b.box(9,3,6.4,5,5,1.2,dark);
  return b.mesh(GFX.solid,true);
}

function diggerArm(){
  const boom=new Builder(),stick=new Builder(),bucket=new Builder(),load=new Builder(),main="#f2b21b",shade="#c98c10",dark="#3a3c40";
  prism(boom,[[-2,-3],[15,3],[34,-2.2],[35,1.8],[17,11],[0,4]],-2.5,2.5,main);
  boom.tube(0,0,0,2.2,7,dark,Math.PI/2,10);
  boom.tube(16,7,0,1.4,6,dark,Math.PI/2,8);
  prism(stick,[[-6,0],[-1,-3],[26,-1.4],[26,1.6],[2,3.4],[-5,3]],-1.9,1.9,main);
  stick.tube(0,0,0,2,6,dark,Math.PI/2,10);
  stick.tube(26,0,0,1.5,13,dark,Math.PI/2,10);
  const shell=[[-1,1],[2,-2],[3,-6.5],[0,-10],[-5,-11],[-11,-9]];
  for(const [z0,z1] of [[4.8,6],[-6,-4.8]])prism(bucket,shell,z0,z1,shade);
  for(let i=0;i<shell.length-1;i++){
    const p=shell[i],q=shell[i+1];
    panel(bucket,[[p[0],p[1],-4.8],[q[0],q[1],-4.8],[q[0],q[1],4.8],[p[0],p[1],4.8]],i===0?main:shade);
  }
  for(const z of [-3.6,0,3.6])prism(bucket,[[-10.2,-9.9],[-14.6,-8.2],[-10.8,-7.8]],z-.8,z+.8,"#d4d9de");
  for(let i=0;i<16;i++)load.box(sr(-7.5,0),sr(-8.5,-4),sr(-3.4,3.4),sr(2.6,4.4),sr(2,3.6),sr(2.6,4),spick(QUARRY_ROCK),sr(0,3));
  return {boom:boom.mesh(GFX.solid,true),stick:stick.mesh(GFX.solid,true),bucket:bucket.mesh(GFX.solid,true),load:load.mesh(GFX.solid,true)};
}

function buildDigger(group){
  const {x,z,s}=QUARRY.digger,body=new THREE.Group(),upper=new THREE.Group(),base=diggerBase(),arm=diggerArm();
  base.rotation.y=-.35;
  upper.position.y=11.5;
  upper.add(diggerUpper(),arm.boom,arm.stick,arm.bucket);
  arm.bucket.add(arm.load);
  arm.boom.position.set(9,6,3);
  body.add(base,upper);
  body.position.set(x,0,z);
  body.scale.setScalar(s);
  group.add(body);
  const aim=p=>Math.atan2(-(p.z-z),p.x-x);
  const bed={x:QUARRY.road.x,z:QUARRY.road.load+12};
  Object.assign(DIGGER,{upper,boom:arm.boom,stick:arm.stick,bucket:arm.bucket,load:arm.load,yaw:[aim(QUARRY.rubble),aim(QUARRY.pile),aim(bed)]});
  DIGGER.rams=[hydraulic(upper),hydraulic(upper),hydraulic(upper),hydraulic(upper)];
  DIGGER.falling=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.1,0),new THREE.MeshLambertMaterial({color:"#8f877b",flatShading:true}),18);
  DIGGER.falling.frustumCulled=false;
  DIGGER.falling.count=0;
  group.add(DIGGER.falling);
  poseDigger(0);
}

function diggerKey(t){
  let i=0;
  while(i<DIG_CYCLE.length-2&&t>=DIG_CYCLE[i+1][0])i++;
  const a=DIG_CYCLE[i],b=DIG_CYCLE[i+1];
  let u=clamp((t-a[0])/(b[0]-a[0]),0,1);
  u=u*u*(3-2*u);
  return [1,2,3,4].map(k=>a[k]+(b[k]-a[k])*u);
}

function poseDigger(t){
  const [swing,reachOut,y,tilt]=diggerKey(t),truck=DIGGER.target==="truck";
  const r=reachOut-(truck?8*swing:0),L1=34,L2=26,dx=r-9,dy=y-17.5;
  const d=clamp(Math.hypot(dx,dy),L1-L2+.5,L1+L2-.5);
  const lift=Math.atan2(dy,dx)+Math.acos(clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1));
  const elbow=[9+Math.cos(lift)*L1,6+Math.sin(lift)*L1];
  const reach=Math.atan2(y-11.5-elbow[1],r-elbow[0]);
  const tip=[elbow[0]+Math.cos(reach)*L2,elbow[1]+Math.sin(reach)*L2];
  const yaw=DIGGER.yaw[0]+(DIGGER.yaw[truck?2:1]-DIGGER.yaw[0])*swing;
  const on=(o,a,px,py)=>[o[0]+Math.cos(a)*px-Math.sin(a)*py,o[1]+Math.sin(a)*px+Math.cos(a)*py];
  DIGGER.upper.rotation.y=yaw;
  DIGGER.boom.rotation.z=lift;
  DIGGER.stick.position.set(elbow[0],elbow[1],3);
  DIGGER.stick.rotation.z=reach;
  DIGGER.bucket.position.set(tip[0],tip[1],3);
  DIGGER.bucket.rotation.z=tilt;
  const foot=[16,3],mid=on([9,6],lift,16,7);
  DIGGER.rams[0](foot,mid,-.8);
  DIGGER.rams[1](foot,mid,6.8);
  DIGGER.rams[2](on([9,6],lift,18,11.5),on(elbow,reach,-5.5,1.5),3);
  DIGGER.rams[3](on(elbow,reach,8,4.2),on(tip,tilt,1.6,.4),3);
  DIGGER.load.visible=t>1.6&&t<5.55;
  return {yaw,tip};
}

function updateDigger(time){
  const dt=clamp(time-DIGGER.last,0,.1);
  DIGGER.last=time;
  const before=DIGGER.clock,end=DIG_CYCLE[DIG_CYCLE.length-1][0];
  DIGGER.clock=(before+dt)%end;
  if(before<3.3&&DIGGER.clock>=3.3)DIGGER.target=HAUL.state==="load"&&HAUL.load<QUARRY.road.scoops?"truck":"pile";
  const t=DIGGER.clock,{yaw,tip}=poseDigger(t),{x,z,s}=QUARRY.digger,pile=QUARRY.pile,truck=DIGGER.target==="truck";
  if(before<5.9&&t>=5.9){
    if(truck)HAUL.load=Math.min(QUARRY.road.scoops,HAUL.load+1);
    else DIGGER.stock=Math.min(1,DIGGER.stock+.09);
  }
  const size=.55+.45*DIGGER.stock,falling=DIGGER.falling,pouring=t>5.35&&t<6.6;
  falling.count=pouring?falling.instanceMatrix.count:0;
  if(pouring){
    const px=x+Math.cos(yaw)*(tip[0]+7)*s,pz=z-Math.sin(yaw)*(tip[0]+7)*s,top=(11.5+tip[1]-6)*s;
    const ground=truck?(17+HAUL.load*3.2)*QUARRY.road.s:Math.max(2,pile.h*DIGGER.stock*(1-Math.hypot(px-pile.x,pz-pile.z)/(pile.r*size)));
    for(let i=0;i<falling.count;i++){
      const u=clamp((t-5.35-i*.045)/.5,0,1),spread=Math.sin(i*5.1)*4,depth=Math.cos(i*3.3)*4;
      const k=u>0&&u<1?1:.001;
      quarryMatrix.makeScale(k,k,k);
      quarryMatrix.setPosition(px+spread*u,top+(ground-top)*u*u,pz+depth*u);
      falling.setMatrixAt(i,quarryMatrix);
    }
    falling.instanceMatrix.needsUpdate=true;
  }
  DIGGER.pile.scale.set(size,DIGGER.stock,size);
}

function buildPile(group){
  const b=new Builder(),{x,z,r,h}=QUARRY.pile,seg=16,rings=4;
  const ring=[];
  for(let i=0;i<rings;i++){
    const row=[];
    for(let k=0;k<seg;k++){
      const a=-k/seg*Math.PI*2,wide=r*(1-i/rings)*(i?sr(.88,1.1):sr(.95,1.08));
      row.push([Math.cos(a)*wide,i?h*i/rings*sr(.88,1.08):0,Math.sin(a)*wide]);
    }
    ring.push(row);
  }
  for(let i=0;i<rings;i++)for(let k=0;k<seg;k++){
    const a=ring[i][k],c=ring[i][(k+1)%seg];
    if(i===rings-1)b.face([a,c,[0,h,0]],spick(QUARRY_ROCK));
    else{
      const d=ring[i+1][(k+1)%seg],e=ring[i+1][k];
      b.face([a,c,d],spick(QUARRY_ROCK));
      b.face([a,d,e],spick(QUARRY_ROCK));
    }
  }
  for(let i=0;i<80;i++){
    const t=srand()**1.4*.92,a=sr(0,6.29),wide=r*(1-t)*sr(.92,1.06);
    b.box(Math.cos(a)*wide,Math.max(0,h*t-1.6),Math.sin(a)*wide,sr(2.6,6),sr(2,4.4),sr(2.6,6),spick(QUARRY_ROCK),sr(0,3));
  }
  DIGGER.pile=b.mesh(GFX.solid,true);
  DIGGER.pile.position.set(x,0,z);
  group.add(DIGGER.pile);
}

function buildRubble(){
  const s=layer.solid,{x,z}=QUARRY.rubble;
  for(let i=0;i<70;i++){
    const a=sr(0,6.29),d=Math.sqrt(srand())*17,size=sr(3,8);
    s.box(x+Math.cos(a)*d,Math.max(0,(17-d)*.45*srand()),z+Math.sin(a)*d,size,size*sr(.55,.85),size*sr(.7,1.2),spick(QUARRY_ROCK),sr(0,3));
  }
}

function buildHauler(group){
  const b=new Builder(),main="#f2b21b",shade="#c98c10",dark="#2b2c2f",metal="#9aa0a6",glass="#3f6078";
  for(const z of [-6,6])b.box(-2,8,z,56,3,2.6,dark);
  for(const x of [19,-9,-25])b.box(x,6,0,3,3,19,dark);
  const wheel=(x,z,w)=>{
    const out=Math.sign(z);
    b.tube(x,7.5,z,7.5,w,"#1e1f22",Math.PI/2,16);
    b.tube(x,7.5,z+out*(w/2+.2),4,.6,metal,Math.PI/2,12);
    b.tube(x,7.5,z+out*(w/2+.6),1.5,.6,dark,Math.PI/2,8);
  };
  for(const side of [-1,1]){
    wheel(19,side*11.5,6);
    wheel(-9,side*11,8);
    wheel(-25,side*11,8);
    b.box(19,16,side*11.5,18,1.8,7,shade);
    b.box(12,6,side*13,5,1,3,"#4b4d52");
    b.box(12,20,side*11.15,8.5,7.5,.4,glass);
    b.box(12,11.5,side*11.15,.5,16,.3,shade);
    b.box(21,23,side*13.4,.8,5.5,2.2,dark);
    b.box(20,27,side*12.2,.6,.6,2.6,dark);
    b.box(30.7,7.6,side*10,.5,2.4,3.4,"#ffe9a8");
    b.box(-33,3,side*11,.8,8,8,dark);
    b.box(-33.4,11.5,side*8,.5,2,3,"#d5392f");
  }
  b.box(29.5,6.5,0,2.4,4.8,27,"#4b4d52");
  b.box(24.5,11,0,9,9,15,main);
  b.box(29.2,11.6,0,.4,7.4,11.6,dark);
  for(const y of [13,15,17])b.box(29.5,y,0,.3,.7,11,metal);
  prism(b,[[6,11],[20,11],[20,19.5],[16.5,30],[6,30]],-11,11,main);
  panel(b,[[20.05,20.5,-9.6],[20.05,20.5,9.6],[17.15,29.2,9.6],[17.15,29.2,-9.6]].map(([x,y,z])=>[x+.25,y,z]),glass);
  b.box(11,30,0,12,1.2,22.6,shade);
  b.cyl(9,31.2,6,1,1.4,"#ff8a1f",8);
  b.cyl(3.6,11,10,1.6,24,"#4b4d52",10);
  b.box(-15,11.5,0,36,1.8,19,shade);
  for(const side of [-1,1]){
    panel(b,[[-33,13,side*9.6],[2,13,side*9.6],[2,28,side*14],[-36,28,side*14]],main);
    for(const x of [-26,-16,-6])panel(b,[[x-.9,13,side*9.95],[x+.9,13,side*9.95],[x+.9,28,side*14.35],[x-.9,28,side*14.35]],shade);
    b.box(-17,27.2,side*14,39,1.6,1.6,"#f7c43a");
  }
  panel(b,[[2,13,-9.6],[2,13,9.6],[2,32,14],[2,32,-14]],main);
  panel(b,[[-33,13,-9.6],[-33,13,9.6],[-36,28,14],[-36,28,-14]],shade);
  b.box(8,32,0,13,1.6,27,main,0,"#f7c43a");
  const body=new THREE.Group();
  body.add(b.mesh(GFX.solid,true));
  HAUL.layers=[];
  for(let k=0;k<QUARRY.road.scoops;k++){
    const fill=new Builder(),base=13+k*3.2;
    fill.box(-16,base,0,30+k,3.2,17+k*2.4,"#8b8175");
    for(let i=0;i<30;i++){
      const x=sr(-29,-3),z=sr(-8.5-k,8.5+k),heap=(1-Math.abs(z)/12)*(1-Math.abs(x+16)/20);
      fill.box(x,base+2+Math.max(0,heap)*3.5*srand(),z,sr(3,6),sr(2.4,4.2),sr(3,6),spick(QUARRY_ROCK),sr(0,3));
    }
    const layerMesh=fill.mesh(GFX.solid,true);
    body.add(layerMesh);
    HAUL.layers.push(layerMesh);
  }
  HAUL.lamps=new THREE.Mesh(lampGeometry(62,24),GFX.basic);
  HAUL.lamps.position.set(-3,4,0);
  GFX.nightOnly.push(HAUL.lamps);
  HAUL.lamps.visible=false;
  body.add(HAUL.lamps);
  body.scale.setScalar(QUARRY.road.s);
  group.add(body);
  HAUL.body=body;
  showHauler();
}

function haulRoutes(){
  const {x,street,load}=QUARRY.road,east=W+MARGIN-20,lane=street+ROAD/2,back=street-ROAD/2;
  const join=parts=>{
    const pts=[],cum=[0];
    for(const part of parts)for(const p of part.pts)if(!pts.length||Math.hypot(p[0]-pts[pts.length-1][0],p[1]-pts[pts.length-1][1])>.01)pts.push(p);
    for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    return {pts,cum,len:cum[cum.length-1]};
  };
  return {
    out:join([makeLine(x,load,x,188),makeLine(x,188,x+40,lane,[x,lane+16,x+16,lane]),makeLine(x+40,lane,east,lane)]),
    back:join([makeLine(east,back,x+40,back),makeLine(x+40,back,x,170,[x+16,back,x,146]),makeLine(x,170,x,340),makeLine(x,340,x+44,368,[x,358,x+14,368])]),
    reverse:join([makeLine(x+44,368,x,load,[x+12,368,x,368])])
  };
}
const HAUL_ROUTES=haulRoutes();

function showHauler(){
  const h=HAUL;
  if(h.state==="load")Object.assign(h,{x:QUARRY.road.x,z:QUARRY.road.load,a:-Math.PI/2});
  h.body.visible=h.state!=="away"&&h.x<W+MARGIN-34;
  h.body.position.set(h.x,.9,h.z);
  h.body.rotation.y=-h.a;
  h.layers.forEach((m,i)=>m.visible=i<h.load);
}

const haulLane=(dx,z)=>ROADS.lanes.filter(l=>l.dir==="h"&&l.dx===dx&&Math.abs(l.z0-z)<1);

function haulClear(from,to){
  const z=QUARRY.road.street+ROAD/2;
  return !haulLane(1,z).some(l=>l.cars.some(c=>c.x>from&&c.x<to));
}

function haulGap(dx){
  const z=QUARRY.road.street+dx*ROAD/2;
  let stop=Infinity;
  if(Math.abs(HAUL.z-z)>6)return stop;
  for(const l of haulLane(dx,z))for(const c of l.cars){
    const ahead=(c.x-HAUL.x)*dx;
    if(ahead>0&&ahead<220)stop=Math.min(stop,Math.max(0,ahead-c.len/2-30));
  }
  return stop;
}

function driveHauler(dt){
  const h=HAUL,{x,street}=QUARRY.road;
  if(h.state==="load"){
    const busy=DIGGER.target==="truck"&&DIGGER.clock>=3.3&&DIGGER.clock<6.8;
    if(h.load>=QUARRY.road.scoops&&!busy)Object.assign(h,{state:"out",s:0,v:0,clear:false});
    return;
  }
  if(h.state==="away"){
    h.wait-=dt;
    if(h.wait<=0)Object.assign(h,{state:"back",s:0,v:70,load:0,clear:false},pointAt(HAUL_ROUTES.back,0));
    return;
  }
  const route=HAUL_ROUTES[h.state],top=h.state==="reverse"?20:Math.abs(h.z-street)<ROAD?78:46;
  let stop=h.state==="out"?Infinity:route.len-h.s;
  if(h.state==="out"&&!h.clear){
    const gate=QUARRY.road.load-184-h.s;
    if(gate<40&&haulClear(x-130,x+80))h.clear=true;
    else stop=Math.min(stop,Math.max(0,gate));
  }
  if(h.state==="back"&&!h.clear){
    const gate=W+MARGIN-20-(x+54)-h.s;
    if(gate<60&&haulClear(x-120,x+50))h.clear=true;
    else stop=Math.min(stop,Math.max(0,gate));
  }
  if(h.state==="out")stop=Math.min(stop,haulGap(1));
  if(h.state==="back")stop=Math.min(stop,haulGap(-1));
  h.v=Math.min(top,h.v+40*dt,Math.sqrt(2*60*stop));
  h.s=Math.min(route.len,h.s+Math.min(h.v*dt,stop));
  Object.assign(h,pointAt(route,h.s));
  if(h.state==="reverse")h.a+=Math.PI;
  if(h.s<route.len-.5)return;
  if(h.state==="out")Object.assign(h,{state:"away",wait:12+Math.random()*14,load:0});
  else Object.assign(h,{state:h.state==="back"?"reverse":"load",s:0,v:0});
}

function updateHauler(time){
  if(!HAUL.body)return;
  const dt=clamp(time-HAUL.clock,0,.1);
  HAUL.clock=time;
  if(dt>0)driveHauler(dt);
  showHauler();
  const onStreet=(HAUL.state==="out"||HAUL.state==="back")&&Math.abs(HAUL.z-QUARRY.road.street)<ROAD;
  PRIORITY.blockers=onStreet?[HAUL]:[];
}

function buildConveyor(group){
  const s=layer.solid,{from:[fx,fz],z,y,x0,x1}=QUARRY.belt,steel="#7b8288",rubber="#2b2c2f";
  const span=(a,b)=>{
    const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,nx=-dz/l*4.4,nz=dx/l*4.4;
    const at=(p,k,h)=>[p[0]+nx*k,p[1]+h,p[2]+nz*k];
    panel(s,[at(a,-1,0),at(b,-1,0),at(b,1,0),at(a,1,0)],rubber);
    for(const k of [-1.15,1.15])panel(s,[at(a,k,-2.4),at(b,k,-2.4),at(b,k,.8),at(a,k,.8)],"#c98c10");
  };
  const a=[fx,4,fz],b=[x0,y,z],c=[x1,y,z];
  span(a,b);
  span(b,c);
  for(const t of [.4,.72,1]){
    const px=fx+(x0-fx)*t,pz=fz+(z-fz)*t,py=4+(y-4)*t;
    for(const dz of [-4,4])s.box(px,0,pz+dz,1.8,py-2,1.8,steel);
    s.box(px,py*.55,pz,1.2,1.2,9,steel);
  }
  for(let px=x0+54;px<=x1;px+=54){
    for(const dz of [-4,4])s.box(px,0,z+dz,1.8,y-2,1.8,steel);
    s.box(px,y*.55,z,1.2,1.2,9,steel);
  }
  s.box(x1+4,y-4,z,8,8,11,"#c98c10");
  s.box(fx,0,fz,13,7,13,"#59616a",0,"#3a3c40");
  DIGGER.belt=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9,0),new THREE.MeshLambertMaterial({color:"#8f877b",flatShading:true}),34);
  DIGGER.belt.frustumCulled=false;
  DIGGER.belt.count=0;
  group.add(DIGGER.belt);
}

function buildGantry(group){
  const g=new THREE.Group(),b=new Builder(),frame="#d99a16",duct="#8b8175";
  for(const dx of [-15,15])for(const dz of [-18,18])b.box(dx,0,dz,3,44,3,frame);
  for(const dx of [-15,15])b.box(dx,44,0,4,4,40,frame);
  for(const dz of [-18,18])b.box(0,44,dz,34,4,4,frame);
  b.box(0,34,0,24,11,18,duct,0,"#6f675c");
  b.box(0,28,0,11,6,10,"#4a4c50");
  const top=[[-5,53,-27],[5,53,-27],[5,58,-27],[-5,58,-27]],low=[[-5,44,-8],[5,44,-8],[5,49,-8],[-5,49,-8]];
  for(let i=0;i<4;i++)panel(b,[top[i],top[(i+1)%4],low[(i+1)%4],low[i]],i===2?"#6f675c":duct);
  g.add(b.mesh(GFX.solid,true));
  g.position.set(QUARRY.rest,0,540);
  group.add(g);
  LAKE_VIEW.gantry=g;
  LAKE_VIEW.stones=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2,0),new THREE.MeshLambertMaterial({color:"#8b8175",flatShading:true}),22);
  LAKE_VIEW.stones.frustumCulled=false;
  LAKE_VIEW.stones.count=0;
  group.add(LAKE_VIEW.stones);
}

function buildQuarryMachines(group){
  buildRubble();
  buildPile(group);
  buildDigger(group);
  buildHauler(group);
  buildConveyor(group);
  buildGantry(group);
}

function updateQuarry(time){
  const tr=S.trains.find(t=>!t.outside&&!t.crash&&!t.loaded&&t.dwell>0&&t.path[t.path.length-1].e==="load");
  const view=tr&&TRAINVIEW.get(tr),g=LAKE_VIEW.gantry,stones=LAKE_VIEW.stones;
  let target=QUARRY.rest,pouring=false;
  if(view){
    const progress=tr.dwell/loadTime(),n=view.cars.length,k=progress*(n-1);
    const i=Math.min(n-2,Math.floor(k))+(tr.flip?0:1),car=view.cars[tr.flip?n-1-i:i];
    if(car&&car.visible){target=car.position.x;pouring=k<n-1}
    if(DIGGER.loading===tr.id)DIGGER.stock=Math.max(.35,DIGGER.stock-Math.max(0,progress-DIGGER.progress)*.55);
    DIGGER.loading=tr.id;
    DIGGER.progress=progress;
  }else DIGGER.loading=null;
  g.position.x+=(target-g.position.x)*.12;
  const above=pouring&&Math.abs(target-g.position.x)<22;
  stones.count=above?stones.instanceMatrix.count:0;
  for(let i=0;i<stones.count;i++){
    const u=(time*2.6+i/stones.count)%1;
    quarryMatrix.makeTranslation(g.position.x+Math.sin(i*7.3)*3.4,28-u*12,540+Math.cos(i*4.1)*3.4);
    stones.setMatrixAt(i,quarryMatrix);
  }
  stones.instanceMatrix.needsUpdate=true;
  const belt=DIGGER.belt,{from:[fx,fz],z,y,x0}=QUARRY.belt;
  belt.count=above?belt.instanceMatrix.count:0;
  const rise=Math.hypot(x0-fx,z-fz),run=Math.max(0,g.position.x-x0),total=rise+run;
  for(let i=0;i<belt.count;i++){
    const d=((time*60+i*total/belt.count)%total),w=Math.sin(i*4.7)*1.8;
    if(d<rise){const u=d/rise;quarryMatrix.makeTranslation(fx+(x0-fx)*u,5.4+(y-4)*u,fz+(z-fz)*u+w)}
    else quarryMatrix.makeTranslation(x0+d-rise,y+1.4,z+w);
    belt.setMatrixAt(i,quarryMatrix);
  }
  belt.instanceMatrix.needsUpdate=true;
}
