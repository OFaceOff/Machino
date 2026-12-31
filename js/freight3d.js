"use strict";
const DIESEL={
  blue:"#1f6fc4",deck:"#1b5698",teal:"#1f9e8e",white:"#eef2f3",grey:"#a7abb0",roof:"#8c9097",seam:"#7f838a",
  grille:"#2c3036",black:"#17181b",yellow:"#f0ac1c"
};
const LOCO_LOOKS=[
  {body:PAINT.ochre,panel:PAINT.yellow},
  {body:"#2f6e4a",panel:"#e8c94a"},
  {body:"#b23a2e",panel:"#e9ebee"},
  {body:"#27518f",panel:"#f08a24"}
];
const STONE_SHADES=["#b9b4aa","#a39e94","#8f8a80","#c8c2b6"];
const ORE_SHADES=["#7a3b2a","#8f4632","#6a3024","#9c5238"];

function flank(b,points,z,color){
  for(const side of [-1,1])outward(b,points.map(([x,y])=>[x,y,side*z]),color,[0,10,0]);
}

function frontFace(b,points,x,color,dir=1){
  outward(b,points.map(([z,y])=>[x,y,z]),color,[x-dir*12,10,0]);
}

function disc(b,x,y,z,r,color,dir,seg=10){
  const pts=[];
  for(let i=0;i<seg;i++){
    const t=i/seg*Math.PI*2;
    pts.push([x,y+Math.sin(t)*r,z-Math.cos(t)*r]);
  }
  b.face(dir>0?pts:pts.reverse(),color);
}

function suburbanLoco(b,lit){
  const C=DIESEL,P=PAINT;
  bogie(b,-11,3);
  bogie(b,11,3);
  b.box(0,2.2,0,9,3,9.4,P.frame);
  b.box(0,5,0,36.6,1.3,13.6,C.deck);
  b.box(-1,6.3,0,21,8.9,9.2,C.grey);
  b.box(-1,15.2,0,21,.9,7,C.roof);
  b.box(13.2,6.3,0,7.4,9,9.6,C.blue);
  loft(b,[[9.5,15.3,16.4,4.4],[16.2,15.3,16.4,4.4,15.6]],C.blue);
  loft(b,[[16.9,6.3,15.3,4.8],[17.9,6.3,14.6,4.3]],C.blue);
  flank(b,[[-11.5,6.3],[9.5,6.3],[9.5,8.6],[-11.5,8.6]],4.66,C.blue);
  flank(b,[[9.5,6.3],[16.9,6.3],[16.9,8.6],[9.5,8.6]],4.86,C.blue);
  flank(b,[[-11.5,8.6],[3.6,8.6],[5.4,10.4],[-11.5,10.4]],4.68,C.teal);
  flank(b,[[-11.5,10.4],[5.4,10.4],[5.9,10.9],[-11.5,10.9]],4.69,C.white);
  flank(b,[[3.6,8.6],[5.4,10.4],[9.5,14.6],[9.5,15.2],[7.6,15.2],[1.8,9.4]],4.71,C.teal);
  flank(b,[[9.5,14.6],[11,16],[9.5,16],[8.6,15.2]],4.88,C.teal);
  flank(b,[[5.4,10.4],[9.5,14.6],[9.5,15.4],[4.8,10.6]],4.73,C.white);
  flank(b,[[9.5,14.6],[10.4,15.3],[9.5,15.3]],4.9,C.white);
  for(let x=-10.6;x<7;x+=2.5)flank(b,[[x,11.2],[x+.22,11.2],[x+.22,14.8],[x,14.8]],4.72,C.seam);
  for(const x of [-8.6,-6])for(let y=11.6;y<14.6;y+=.62)flank(b,[[x,y],[x+1.9,y],[x+1.9,y+.24],[x,y+.24]],4.74,C.grille);
  flank(b,[[10.2,9.4],[15,9.4],[15,13.2],[10.2,13.2]],4.9,C.grille);
  for(let y=9.9;y<13;y+=.8)flank(b,[[10.2,y],[15,y],[15,y+.16],[10.2,y+.16]],4.92,C.seam);
  b.box(-4,16.1,0,3,1.5,3,C.black);
  b.box(2.5,16.1,0,4.6,.5,5.6,C.roof);
  b.box(8,16.1,0,2,.4,2,C.seam);
  b.box(-13.6,6.3,0,4.2,9.4,12.8,C.grey);
  flank(b,[[-15.7,6.3],[-11.5,6.3],[-11.5,8.6],[-15.7,8.6]],6.46,C.blue);
  flank(b,[[-15.7,8.6],[-11.5,8.6],[-11.5,10.9],[-15.7,10.9]],6.47,C.teal);
  flank(b,[[-15.7,10.9],[-11.5,10.9],[-11.5,11.4],[-15.7,11.4]],6.48,C.white);
  loft(b,[[-16.2,15.7,17,5.2],[-11,15.7,17,5.2,-11.6]],C.roof);
  for(const z of [-6.46,6.46])for(const x of [-14.6,-12.6])lit.box(x,11.8,z,1.6,2.8,.1,P.glass);
  for(const z of [-3,3]){
    lit.box(-11.42,13,z,.1,2,3.4,P.glass);
    lit.box(-15.78,12.6,z,.1,2.2,3,P.glass);
  }
  b.box(-17,6.3,0,2.6,6.4,8.4,C.blue);
  b.box(-17,12.7,0,2.6,.6,7.4,C.roof);
  for(const z of [-2.6,2.6])b.box(-18.35,10.8,z,.15,.9,.9,P.lamp);
  for(const z of [-3.6,3.6])b.box(-18.35,8,z,.15,.8,.8,P.red);
  const arm=(y,side)=>[[side*4.3,y+2.4],[0,y],[0,y+1],[side*4.3,y+3.4]];
  for(const side of [-1,1]){
    frontFace(b,arm(6.5,side),18.02,C.white);
    frontFace(b,arm(8.3,side),18.02,C.white);
  }
  for(const z of [-.9,.9]){
    b.box(17.95,13.3,z,.3,1.6,1.5,C.black);
    b.box(18.15,13.5,z,.2,1.2,1.1,P.lamp);
  }
  for(const z of [-3.5,3.5]){
    b.box(17.95,13.9,z,.3,1.1,1.1,C.black);
    b.box(18.15,14.05,z,.2,.8,.8,P.lamp);
  }
  b.box(18.2,10.4,0,.12,2.8,.2,C.black);
  b.box(18.6,2,0,1.4,4.4,13,C.yellow);
  for(const side of [-1,1])for(let k=0;k<4;k++){
    const z=side*(.3+k*1.7),lean=side*1.5;
    frontFace(b,[[z,2.05],[z+side*.75,2.05],[z+side*.75+lean,6.35],[z+lean,6.35]].map(([w,y])=>[Math.max(-6.45,Math.min(6.45,w)),y]),19.34,C.black);
  }
  b.box(19.6,3.4,0,1,1.2,2.2,P.iron);
  for(const z of [-6.55,6.55]){
    for(let x=-10;x<=16;x+=4.3)b.box(x,6.3,z,.32,4,.32,C.black);
    b.box(3,10.2,z,26.4,.36,.36,C.black);
    b.box(17.8,6.3,z,.36,4.4,.36,C.black);
    for(const y of [2.6,4])b.box(17,y,z,2.4,.35,1,P.iron);
  }
  couplers(b);
}

function coachCar(b,lit,inside,leaves,tail){
  const C=DIESEL,P=PAINT;
  bogie(b,-12,2);
  bogie(b,12,2);
  b.box(0,2.9,0,10,2,10,P.iron);
  b.box(0,4.9,0,36.6,.9,12.6,P.frame);
  shell(b,[[-18.6,-18.6,5.6,15,6.5,1.5],[18.6,18.6,5.6,15,6.5,1.5]],C.grey,C.roof,1);
  flank(b,[[-18.6,5.8],[18.6,5.8],[18.6,7.1],[-18.6,7.1]],6.55,C.blue);
  flank(b,[[-18.6,7.1],[18.6,7.1],[18.6,7.55],[-18.6,7.55]],6.56,C.white);
  flank(b,[[-18.6,7.55],[18.6,7.55],[18.6,8.7],[-18.6,8.7]],6.57,C.teal);
  for(const side of [-1,1]){
    for(const x of metroDoorXs(0)){
      b.box(x,5.9,side*6.62,4.3,8,.08,C.seam);
      inside.box(x,6,side*6.66,3.8,7.6,.04,P.glass);
      for(const leaf of leaves){
        if(leaf.side!==side)continue;
        leaf.b.box(x+leaf.slide*.975,6,side*6.73,1.95,7.7,.05,C.grey);
        leaf.b.box(x+leaf.slide*.975,7.55,side*6.76,1.95,1.15,.03,C.teal);
        leaf.b.box(x+leaf.slide*.06,6,side*6.775,.12,7.7,.02,C.grille);
        leaf.lit.box(x+leaf.slide,9.6,side*6.785,1.1,3.2,.03,P.glass);
      }
    }
    for(const [x,count] of [[-16.3,2],[-5.8,4],[5.8,4],[16.3,2]])for(let k=0;k<count;k++){
      const wx=x+(k-(count-1)/2)*1.65;
      b.box(wx,9.3,side*6.6,1.55,3.5,.08,C.white);
      lit.box(wx,9.55,side*6.66,1.2,3,.05,P.glass);
    }
    b.box(0,13.6,side*6.45,36.6,.2,.12,C.seam);
  }
  for(const x of [-11,0,11])b.box(x,15,0,5.4,.6,5.6,C.seam);
  for(const x of [-18.9,18.9])b.box(x,6,0,1.1,7.8,6.6,"#2b2d32");
  if(tail)for(const z of [-4.8,4.8])b.box(-19,11.6,z,.3,1,1,P.red);
  couplers(b);
}

function tankCar(b,variant){
  const P=PAINT;
  const [tank,band]=[["#33363d","#e0a526"],["#d9dde2","#2f74c0"],["#3f8f86","#eef2f3"]][variant%3];
  bogie(b,-12,2);
  bogie(b,12,2);
  b.box(0,4.4,0,37,1,11.6,P.frame);
  for(const x of [-10,0,10])b.box(x,5.4,0,4,1.6,8.6,P.iron);
  b.tube(0,11,0,5.2,31,tank,0,16);
  b.tube(0,11,0,5.32,3.4,band,0,16);
  for(const d of [-1,1]){
    b.tube(d*16,11,0,4.4,1.2,tank,0,16);
    for(const z of [-5,0,5])b.box(d*18,5.4,z,.3,4.4,.3,P.rail);
    b.box(d*18,9.8,0,.3,.3,10.3,P.rail);
  }
  for(const x of [-7,7]){
    b.tube(x,11,0,5.38,.8,P.iron,0,16);
    b.cyl(x*.45,15.8,0,1.5,1.2,tank,12,band);
  }
  b.box(0,16.4,0,16,.3,3.2,P.rail);
  for(const z of [-5.7,5.7]){
    for(const x of [-1.4,1.4])b.box(x,5.4,z,.3,10.6,.3,P.hub);
    for(let y=7;y<15;y+=1.8)b.box(0,y,z,2.8,.25,.25,P.hub);
  }
  couplers(b);
}

function logCar(b){
  const P=PAINT,barks=["#6f4a2c","#80573a","#5e3f27"];
  bogie(b,-12,2);
  bogie(b,12,2);
  b.box(0,4.4,0,37,1.2,12.6,P.frame);
  for(const x of [-17,-6,6,17]){
    b.box(x,5.6,0,1.2,.8,13.4,P.iron);
    for(const z of [-6.5,6.5])b.box(x,5.6,z,.8,9.4,.8,P.iron);
  }
  const rows=[[8,[-4.5,-1.5,1.5,4.5]],[10.6,[-3,0,3]],[13.2,[-1.5,1.5]]];
  rows.forEach(([y,list],k)=>list.forEach((z,i)=>{
    const len=34-((i*3+k*5)%4),x=((i+k)%3-1)*.5,color=barks[(i+k)%3];
    b.tube(x,y,z,1.46,len,color,0,9);
    for(const d of [-1,1]){
      disc(b,x+d*(len/2+.05),y,z,1.2,"#d9b47c",d,9);
      disc(b,x+d*(len/2+.1),y,z,.45,"#b48a55",d,9);
    }
  }));
  for(const x of [-11.5,11.5])b.box(x,14.5,0,.5,.3,6,P.rail);
  couplers(b);
}

function boxCar(b,variant){
  const P=PAINT;
  const [wall,rib,door]=[["#8c3a2c","#a64e3c","#7a2f23"],["#3f5e4a","#54765f","#35503f"],["#2e5178","#41668f","#274464"]][variant%3];
  bogie(b,-12,2);
  bogie(b,12,2);
  b.box(0,4.4,0,37,1.2,12.6,P.frame);
  b.box(0,5.6,0,35.6,10,12.4,wall);
  loft(b,[[-18,15.6,16.8,6.3],[18,15.6,16.8,6.3]],"#8d8f92");
  for(let x=-16;x<=16;x+=3.2){
    if(Math.abs(x)<5.4)continue;
    for(const z of [-6.3,6.3])b.box(x,5.6,z,.45,10,.25,rib);
  }
  for(let x=-16;x<=16;x+=4)b.box(x,16.8,0,.5,.25,11,"#777a7e");
  for(const side of [-1,1]){
    b.box(0,6,side*6.34,9.6,9.2,.12,door);
    for(const x of [-4.8,0,4.8])b.box(x,6,side*6.44,.4,9.2,.1,rib);
    for(const s of [-1,1])strut(b,[s*4.6,6.3,side*6.45],[0,14.9,side*6.45],.35,rib);
    b.box(0,15.3,side*6.5,19,.3,.3,P.iron);
  }
  for(const x of [-17.9,17.9])for(let y=7;y<15;y+=1.6)b.box(x,y,3.6,.2,.3,2.6,P.hub);
  couplers(b);
}

function stoneHopper(b,load){
  hopper(b,load,0,false,{body:"#566560",rim:"#8ea19a",inner:"#6e807a"});
  coalHeap(load,5,0,STONE_SHADES);
}

function oreCar(b,load,variant){
  const P=PAINT,body=variant%2?"#4d5a68":"#6b4636",rib=variant%2?"#66758a":"#855a46";
  bogie(b,-12,2);
  bogie(b,12,2);
  b.box(0,4.4,0,37,1.2,12.6,P.frame);
  b.box(0,5.6,0,34,.6,12,P.iron);
  for(const z of [-6.2,6.2])b.box(0,5.6,z,35.4,5.4,.7,body);
  for(const x of [-17.4,17.4])b.box(x,5.6,0,.8,5.4,13,body);
  for(const z of [-6.4,6.4])b.box(0,11,z,36,.7,.9,rib);
  for(let x=-15;x<=15.1;x+=5)for(const z of [-6.65,6.65])b.box(x,5.6,z,.7,5.4,.3,rib);
  coalHeap(load,variant+2,-3.2,ORE_SHADES);
  couplers(b);
}

const PLATE_2351=()=>plateMaterial("num:2351",128,56,DIESEL.blue,"#ffffff",DIESEL.blue,46);
const EXHAUST_X={dp:-4};

function makeExhaust(group){
  const smoke=makeSmoke(group,18);
  for(const puff of smoke.puffs){
    puff.mesh.material.color.set("#4a4744");
    puff.mesh.material.emissive.set("#17161a");
  }
  return smoke;
}

function updateExhaust(smoke,car,tr,x){
  const dt=smoke.last===null?0:clamp(S.t-smoke.last,0,.15);
  smoke.last=S.t;
  if(!dt)return;
  ageSmoke(smoke,dt);
  if(!car.visible)return;
  smoke.wait-=dt;
  if(smoke.wait>0)return;
  smoke.wait=tr.v>1?clamp(9/tr.v,.14,.4):.9;
  emitPuff(smoke,car,x,tr.type==="dp"?18.5:17.2,0,tr.v>1?2:1.5,tr.v>1?3.4:2.2,12,0);
}
