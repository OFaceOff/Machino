"use strict";
const LAKE_VIEW={ready:false,gantry:null,stones:null,sparks:null,workers:null,lifts:{},clock:0,boats:[],ducks:[],blades:null};
const PLOT={shop:[440,1650,1300,2320],quarry:[2690,175,3425,520]};

function insidePoly(pts,x,z){
  let inside=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [xi,zi]=pts[i],[xj,zj]=pts[j];
    if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)inside=!inside;
  }
  return inside;
}

function growPoly(pts,d){
  const cx=pts.reduce((a,p)=>a+p[0],0)/pts.length,cz=pts.reduce((a,p)=>a+p[1],0)/pts.length;
  return pts.map(([x,z])=>{
    const dx=x-cx,dz=z-cz,l=Math.hypot(dx,dz)||1;
    return [x+dx/l*d,z+dz/l*d];
  });
}

function fillPoly(b,pts,y,color){
  const contour=pts.map(([x,z])=>new THREE.Vector2(x,z));
  for(const tri of THREE.ShapeUtils.triangulateShape(contour,[])){
    let [p,q,r]=tri.map(i=>[pts[i][0],y,pts[i][1]]);
    if((q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2])<0)[q,r]=[r,q];
    b.face([p,q,r],color);
  }
}

const keep=(x0,z0,x1,z1)=>RESERVED.push([x0,z0,x1,z1]);

function putHouse(x,z,w,d,face){
  if(onStreet(x,z,-2)||rectNearRail(x-w/2,z-d/2,x+w/2,z+d/2,18)||reserved(x-w/2+3,z-d/2+3,x+w/2-3,z+d/2-3))return false;
  house(x,z,w,d,face);
  keep(x-w/2,z-d/2,x+w/2,z+d/2);
  const colors=["#e0556a","#f2c43d","#ffffff","#c46fd0","#f08a3c"];
  for(let i=0;i<7;i++)layer.solid.box(x-18+i*6,0,z+(face<0?-1:1)*(d/2-5),2.6,2.6+srand()*1.6,2.6,spick(colors));
  return true;
}

function putShop(x,z,face,floors){
  const w=60,d=46;
  if(rectNearRail(x-w/2,z-d/2,x+w/2,z+d/2,18))return;
  const before=CITY.shops.length;
  for(let i=0;i<6&&CITY.shops.length===before;i++){
    const state=[layer.solid,layer.warm,layer.amber,layer.cool,layer.dark,layer.signs].map(b=>[b,b.pos.length,b.idx.length,b.n]);
    block(x,z,w,d,face,floors,spick(BRICKS));
    if(CITY.shops.length===before&&i<5)for(const [b,p,k,n] of state){
      b.pos.length=b.nor.length=b.col.length=p;
      b.uv.length=p/3*2;
      b.idx.length=k;
      b.n=n;
    }
  }
  keep(x-w/2,z-d/2,x+w/2,z+d/2);
}

function fence(x0,z0,x1,z1,color){
  const s=layer.solid,len=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(len/16));
  const a=Math.atan2(z1-z0,x1-x0);
  for(let i=0;i<n;i++){
    const t=(i+.5)/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;
    if(nearRail(x,z,26)||onStreet(x,z,2))continue;
    const h=len/n/2;
    s.box(x-Math.cos(a)*h,0,z-Math.sin(a)*h,2,10,2,color);
    s.box(x,6.5,z,len/n,1.4,1,color,a);
    s.box(x,3,z,len/n,1.4,1,color,a);
  }
}

function signBoard(index,x,z,w,h,y){
  const s=layer.solid;
  for(const dx of [-w/2+4,w/2-4])s.box(x+dx,0,z-1.4,2.4,y+h/2,2.4,"#4d3b2b");
  s.box(x,y-h/2-1,z-1,w+2,h+2,1.4,"#e9dfc8");
  signQuad(layer.signs,index,x,y,z,w,h,0,1);
}

function lakeGround(){
  const s=layer.solid;
  s.rect(-3400,-3400,W+3400,H+3400,-1,"#5b7a42");
  for(let i=0;i<1500;i++){
    const x=sr(-MARGIN,W+MARGIN),z=sr(-MARGIN,H+MARGIN);
    s.flat(x,-.7+srand()*.3,z,sr(18,58),sr(16,50),spick(["#648346","#6d8b4b","#55743d","#718a4c","#5f7f45"]),sr(0,3));
  }
  s.rect(40,520,1380,1100,.05,"#6f8a4e");
  s.rect(40,1270,1380,1600,.08,"#6f8a4e");
  s.rect(...PLOT.shop.slice(0,2),PLOT.shop[2],PLOT.shop[3],.2,"#8d857a");
  s.rect(...PLOT.quarry.slice(0,2),PLOT.quarry[2],PLOT.quarry[3]+170,.22,"#9d998f");
  for(let i=0;i<260;i++){
    const x=sr(450,1290),z=sr(1660,2310);
    s.flat(x,.26+srand()*.05,z,sr(5,16),sr(5,14),spick(["#837b70","#979086","#7a7368"]),sr(0,3));
  }
}

function lakeWater(group){
  const s=layer.solid,lake=MAP.lake;
  fillPoly(s,growPoly(lake,24),-.45,"#d9c690");
  fillPoly(s,growPoly(lake,10),-.3,"#c3b07e");
  const water=new Builder();
  fillPoly(water,lake,0,"#3f83ab");
  fillPoly(water,growPoly(lake,-34),.08,"#367396");
  fillPoly(water,growPoly(lake,-110),.16,"#2f6789");
  const mesh=water.mesh(new THREE.MeshPhongMaterial({vertexColors:true,shininess:70,specular:"#8fb6cc"}),false);
  group.add(mesh);
  for(let i=0;i<150;i++){
    const x=sr(1660,2340),z=sr(520,1850);
    if(insidePoly(lake,x,z)&&insidePoly(lake,x+16,z)&&!nearRail(x,z,30))layer.paint.rect(x,z,x+sr(7,18),z+1.3,.22,"#7fb4cf");
  }
  for(const [x,z] of growPoly(lake,17))for(let i=0;i<7;i++){
    const px=x+sr(-34,34),pz=z+sr(-34,34);
    if(insidePoly(lake,px,pz)||nearRail(px,pz,24))continue;
    if(srand()<.5)s.cone(px,-.4,pz,1.6,sr(7,13),"#6f8f3c",5);
    else s.box(px,-.4,pz,sr(4,10),sr(2,6),sr(4,9),spick(["#9a968c","#b0aca0","#837f76"]),sr(0,3));
  }
}

function lakeBridges(){
  const s=layer.solid,shore=growPoly(MAP.lake,22);
  for(const id in E){
    const e=E[id];
    let run=[];
    const flush=()=>{
      if(run.length>3){
        const pts=run.map(p=>[p.x,p.z]);
        s.ribbon(pts,0,33,.74,"#8c8478");
        for(const side of [-16.5,16.5]){
          s.ribbon(pts,side,3,1.4,"#6d665c");
          s.ribbon(pts,side,2.2,11,"#9c3f31");
          for(let i=0;i<run.length;i+=3){
            const p=run[i],x=p.x-Math.sin(p.a)*side,z=p.z+Math.cos(p.a)*side;
            s.box(x,.7,z,2.2,10.3,2.2,"#8a342a",p.a);
          }
        }
        for(let i=2;i<run.length;i+=7){
          const p=run[i];
          s.box(p.x,-1,p.z,11,1.6,44,"#b9b3a5",p.a,"#cfc9ba");
        }
      }
      run=[];
    };
    for(let d=0;d<=e.len+.1;d+=8){
      const p=pointAt(e,d);
      if(insidePoly(shore,p.x,p.z))run.push(p);
      else flush();
    }
    flush();
  }
}

function lakeChurch(x,z){
  const s=layer.solid;
  s.box(x,0,z-22,58,40,88,"#f6f2e8");
  s.gable(x,40,z-22,92,66,26,"#b5523a","#f6f2e8",Math.PI/2);
  s.box(x,0,z+30,28,80,24,"#f6f2e8",0,"#2f5d8a");
  s.cone(x,80,z+30,22,32,"#2f5d8a",4,Math.PI/4);
  s.box(x,110,z+30,1.8,14,1.8,"#3a3430");
  s.box(x,118,z+30,8,1.8,1.8,"#3a3430");
  const tower=faces(x,z+30,28,24)[0];
  wallQuad(s,tower,0,0,14,22,"#2f5d8a",.7);
  wallQuad(s,tower,0,42,9,14,"#2f5d8a",.7);
  wallQuad(layer.warm,tower,0,62,10,10,"#ffffff",.8);
  for(const y of [38,77])wallQuad(s,tower,0,y,29,2,"#2f5d8a",.9);
  windowsOn(x,z-22,58,88,8,1,26,{frame:"#2f5d8a",gap:21,ww:7,wh:17});
  keep(x-34,z-70,x+34,z+46);
}

function lakeSquare(){
  const s=layer.solid;
  s.rect(596,656,884,864,.3,"#5f9a46");
  s.rect(596,808,884,826,.36,"#d8c9a2");
  s.rect(731,768,749,864,.37,"#d8c9a2");
  s.rect(690,762,792,808,.38,"#d8c9a2");
  lakeChurch(740,728);
  s.cyl(650,0,790,23,5,"#cfc4ad",8,"#ddd3bd");
  for(let i=0;i<8;i++){const a=i*Math.PI/4;s.box(650+Math.cos(a)*19,5,790+Math.sin(a)*19,2,19,2,"#f4efe2")}
  s.cone(650,24,790,27,15,"#2f7a5a",8);
  s.box(650,38,790,2,6,2,"#c9a63a");
  s.cyl(834,0,790,19,4.5,"#bdb6a6",14,"#cfc8b8");
  s.cyl(834,4.5,790,15,.6,"#4f9fc4",14);
  s.cyl(834,4.5,790,3,11,"#d5cfc0",8);
  s.cyl(834,15,790,6,1.6,"#d5cfc0",10,"#7cc4e0");
  for(const [x,z] of [[700,840],[780,840],[630,840],[850,840],[690,745],[800,745]]){
    s.box(x,0,z,18,3.4,5,"#8a5a36");
    s.box(x,3.4,z-2.4,18,5,1.4,"#8a5a36");
  }
  const flowers=["#e0556a","#f2c43d","#ffffff","#c46fd0"];
  for(const [fx,fz] of [[700,785],[780,785],[640,740],[840,740]]){
    s.box(fx,0,fz,30,1.6,14,"#6b4a30");
    for(let i=0;i<22;i++)s.box(fx+sr(-13,13),1.6,fz+sr(-5,5),2.4,sr(2,4),2.4,spick(flowers));
  }
  const ipe=["#e9c32b","#d96aa6","#9a6fc4","#e9c32b"];
  let k=0;
  for(const [x,z] of [[614,678],[650,672],[690,676],[800,676],[838,672],[868,680],[612,730],[868,735],[610,850],[668,852],[815,852],[868,850]])CITY.trees.push([x,z,sr(.95,1.15),ipe[k++%4]]);
  for(const x of [620,700,780,860])CITY.lamps.push([x,800]);
  keep(590,652,890,868);
}

function lakeTown(){
  lakeSquare();
  for(const x of [278,348,418,488,628,698,768,838,906,978,1048,1118])putHouse(x+sr(-3,3),552,66,56,1);
  for(const x of [296,400,512,632,748,864,980])putHouse(x+sr(-10,10),440,70,56,1);
  for(const x of [292,362,432,494])putHouse(x,692,66,56,-1);
  for(const x of [292,362,494])putHouse(x,830,66,56,1);
  putShop(430,830,1,2);
  for(const x of [990,1062])putHouse(x,692,66,56,-1);
  putShop(1134,692,-1,2);
  putShop(990,830,1,1);
  putHouse(1062,830,66,56,1);
  putShop(1134,830,1,2);
  for(const x of [66,134])for(const [z,f] of [[552,1],[692,-1],[830,1],[1430,1],[1562,-1]])putHouse(x,z,66,56,f);
  for(const x of [296,440,512,600,686,772,858,944,1160])putHouse(x+sr(-4,4),1430,66,56,1);
  putShop(1232,1430,1,2);
  putShop(1312,1430,1,1);
  for(const x of [300,520,610,700,1010,1100,1190,1310])putHouse(x+sr(-5,5),1562,68,56,-1);
  putShop(806,1562,-1,2);
  putShop(896,1562,-1,1);
  for(const x of [2500,2580,2660,2740])putHouse(x+sr(-4,4),950,68,56,-1);
  putShop(2834,950,-1,2);
  putShop(2916,950,-1,1);
  for(const x of [3010,3100,3190,3290,3380,3500])putHouse(x+sr(-4,4),950,70,56,-1);
  for(const x of [2500,2586,2672,2756,2840])putHouse(x+sr(-4,4),1440,68,54,1);
  for(const x of [3040,3130,3220])putHouse(x+sr(-4,4),1440,68,54,1);
  for(const x of [2500,2590,2680])putHouse(x+sr(-4,4),1562,70,56,-1);
  putShop(2772,1562,-1,2);
  for(const x of [2480,2640,2800,2960,3120])putHouse(x+sr(-12,12),2150,76,58,1);
  for(const x of [2504,2600,2700,2800,2910,3330,3440])putHouse(x+sr(-8,8),822,70,56,1);
}

function lakeStation(){
  const s=layer.solid;
  const platform=(z0,z1)=>{
    s.box(980,0,(z0+z1)/2,340,4,z1-z0,"#ab9f8b",0,"#cdc4b0");
    layer.paint.rect(813,z0+2,1147,z0+3.6,4.2,"#e4bb2c");
    layer.paint.rect(813,z1-3.6,1147,z1-2,4.2,"#e4bb2c");
  };
  platform(1089,1109);
  platform(1132,1188);
  platform(1212,1268);
  for(const z of [1166,1248]){
    for(const x of [912,970,1028])for(const dz of [-8,8])s.box(x,4,z+dz,1.6,14,1.6,"#2e4a3f");
    s.box(970,18,z,140,2,22,"#9b4a35");
    s.box(970,20,z,140,2,7,"#8a3f2e");
    for(let x=904;x<1040;x+=9)s.box(x,15.6,z+10.6,5,2.6,.8,"#efe6d0");
  }
  signQuad(layer.signs,24,970,12,1177,62,6.5,0,1);
  for(const x of [826,860,1090,1128])for(const z of [1148,1228]){
    s.box(x,4,z,14,3,5,"#7a5538");
    s.box(x,7,z-2.4,14,4,1.2,"#7a5538");
  }
  for(const x of [826,1130])for(const z of [1094,1170,1250])CITY.lamps.push([x,z]);
  s.box(902,0,1053,116,28,42,"#ecd9a6");
  s.box(902,0,1053,119,6,45,"#8c3b22");
  s.gable(902,28,1053,128,56,20,"#9b4a35","#ecd9a6");
  s.box(826,0,1053,28,54,28,"#ecd9a6",0,"#8c3b22");
  s.cone(826,54,1053,22,18,"#9b4a35",4,Math.PI/4);
  wallQuad(layer.warm,faces(826,1053,28,28)[0],0,36,11,11,"#ffffff",.6);
  windowsOn(902,1053,116,42,8,1,18,{frame:"#8c3b22",gap:19,ww:8,wh:11});
  wallQuad(s,faces(902,1053,116,42)[0],0,0,14,19,"#5a3b28",.9);
  s.box(902,20,1080,124,2,14,"#8c3b22");
  signQuad(layer.signs,24,902,25,1087.6,100,9,0,1);
  signQuad(layer.signs,24,902,24,1031,100,9,0,-1);
  s.rect(774,940,1190,1089,.3,"#a8a092");
  for(let x=776;x<=990;x+=28)layer.paint.rect(x,948,x+1.4,990,.7,"#e8e6df");
  for(let x=790;x<990;x+=28)if(srand()<.55)CITY.parkSpots.push([x,969,Math.PI/2]);
  for(const x of [790,850,910,970,1140])CITY.trees.push([x,1010,.65]);
  for(const x of [780,880,980,1150])CITY.lamps.push([x,1000]);
  keep(770,934,1195,1275);
  crowdAt("lagoa","p1",850,1110,1095,1104,9);
  crowdAt("lagoa","p1",850,1110,1138,1146,6);
  crowdAt("lagoa","p2",850,1110,1174,1182,7);
  crowdAt("lagoa","p2",850,1110,1218,1226,9);
}

function lakeServices(){
  const s=layer.solid,paint=layer.paint;
  const bay=(x,z0,w,z1)=>{
    s.rect(x-w/2,z0,x+w/2,z1,.7,"#8b8a86");
    paint.rect(x-w/2+2,z0+1,x-w/2+3.4,z1,.9,"#e4bb2c");
    paint.rect(x+w/2-3.4,z0+1,x+w/2-2,z1,.9,"#e4bb2c");
  };
  bay(420,934,56,962);
  s.box(420,0,994,92,34,62,"#b23a2c",0,"#8d3128");
  s.box(420,34,963,94,3,3,"#e9ddc7");
  s.box(420,34,1025,94,3,3,"#e9ddc7");
  for(const off of [-22,22]){
    const f=faces(420,994,92,62)[1];
    wallQuad(s,f,off,0,34,22,"#e9e4da",.5);
    wallQuad(s,f,off,0,30,20,"#4b2521",.8);
  }
  s.box(452,34,1006,18,28,18,"#b23a2c",0,"#e9ddc7");
  s.cone(452,62,1006,14,10,"#5a2a24",4,Math.PI/4);
  roofSign(layer.signs,20,408,34.6,996,60,12);
  signQuad(layer.signs,20,420,27,1025,70,9,0,1);
  signQuad(layer.signs,20,420,28,963,60,8,0,-1);
  keep(372,934,468,1030);

  bay(1060,934,40,962);
  s.box(1060,0,994,92,30,62,"#eef2f3",0,"#b9c6cc");
  windowsOn(1060,994,92,62,8,1,14,{frame:"#1d5f8a",gap:20,ww:8,wh:9});
  wallQuad(s,faces(1060,994,92,62)[1],0,0,18,17,"#37505f",1);
  s.box(1060,30,994,28,1,28,"#ffffff");
  s.box(1060,31,994,22,.6,7,"#d8322a");
  s.box(1060,31,994,7,.6,22,"#d8322a");
  signQuad(layer.signs,29,1060,23,1025,70,9,0,1);
  signQuad(layer.signs,29,1060,24,963,60,8,0,-1);
  keep(1014,934,1106,1030);

  bay(1040,1442,44,1468);
  s.box(1040,0,1413,92,30,56,"#d9dde3",0,"#3c5f94");
  s.box(1040,22,1413,93,6,57,"#1f4b86");
  windowsOn(1040,1413,92,56,4,1,12,{frame:"#f2f4f6",gap:18,ww:8,wh:8});
  wallQuad(s,faces(1040,1413,92,56)[0],0,0,20,16,"#1c2c40",1);
  roofSign(layer.signs,22,1040,30.6,1413,66,13);
  signQuad(layer.signs,22,1040,25,1442.4,52,7.5,0,1);
  s.box(1076,30,1398,2,22,2,"#59616a");
  s.box(1076,52,1398,5,4,5,"#c3342b");
  keep(994,1384,1086,1470);
}

function floodPole(x,z,h){
  const s=layer.solid;
  s.box(x,0,z,5,2,5,"#8d9298");
  s.box(x,0,z,2.6,h,2.6,"#59616a");
  s.box(x,h,z,9,6,5,"#e9ecef");
  CITY.lamps.push([x,z,h]);
}

function lakeWorkshop(){
  const s=layer.solid,[x0,z0,x1,z1]=PLOT.shop;
  fence(x0,z0,x1,z0,"#5d6268");
  fence(x0,z1,x1,z1,"#5d6268");
  fence(x0,z0,x0,z1,"#5d6268");
  fence(x1,z0,x1,z1,"#5d6268");
  s.box(690,0,1990,156,36,74,"#b4664a");
  s.gable(690,36,1990,166,86,24,"#5f666d","#b4664a");
  for(const face of faces(690,1990,156,74).slice(0,2)){
    for(const off of [-46,46]){
      wallQuad(s,face,off,0,36,28,"#e9e4da",.5);
      wallQuad(s,face,off,0,32,26,"#3a3d42",.8);
    }
    wallQuad(layer.warm,face,0,12,20,10,"#ffffff",.6);
  }
  signQuad(layer.signs,26,690,26,2027.6,104,11,0,1);
  signQuad(layer.signs,26,690,26,1952.4,104,11,0,-1);
  roofSign(layer.signs,26,690,61,1990,118,14);
  s.box(628,36,1976,12,36,12,"#8a5b48");
  s.box(628,72,1976,14,3,14,"#6b4530");
  for(const zs of Object.values(MAP.shop.z)){
    for(const x of [790,950]){
      for(const dz of [-18,18])s.box(x,0,zs+dz,3.4,34,3.4,"#59616a");
      s.box(x,34,zs,3.4,3,39,"#59616a");
    }
    for(const dz of [-18,18])s.box(870,34,zs+dz,166,3,3,"#e4a81f");
    layer.paint.rect(832,zs-6.4,908,zs+6.4,1.05,"#2b2926");
    for(const x of [MAP.shop.x-25,MAP.shop.x+25])for(const dz of [-10.5,10.5]){
      s.box(x,0,zs+dz,6,1.2,6,"#3a3c40");
      s.box(x,1.2,zs+dz,3,25,3,"#f2b21b");
      for(let y=4;y<24;y+=5)s.box(x,y,zs+dz,3.2,1.4,3.2,"#2b2c2f");
      s.box(x,26.2,zs+dz,4,2,4,"#c8342c");
    }
  }
  const wheelset=(x,z)=>{
    s.tube(x,5.4,z,1,19,"#3a3d40",Math.PI/2,8);
    for(const dz of [-8,8])s.tube(x,5.4,z+dz,5.2,2.4,"#6a4a38",Math.PI/2,12);
  };
  for(let i=0;i<5;i++)wheelset(995+i*14,1968);
  for(let i=0;i<3;i++)wheelset(1000+i*14,2014);
  for(let i=0;i<14;i++)s.cyl(850+sr(-34,34),0,1990+sr(-22,22),4,9,spick(["#2d6f8f","#b0452f","#c98a1e","#4a7d46"]),9);
  for(let i=0;i<12;i++)s.box(1100+sr(-30,30),0,1990+sr(-28,28),sr(8,18),sr(5,12),sr(8,16),spick(["#8a6a45","#9b7c52","#6d6a63"]),sr(0,3));
  for(const [x,z] of [[470,1700],[1270,1700],[470,2280],[1270,2280],[870,1835],[870,2150],[560,1990],[1210,1990]])floodPole(x,z,40);
  signBoard(27,870,2266,128,12,18);
  signBoard(26,540,1678,96,12,20);
}

function hauledRoad(x){
  const s=layer.solid,gravel="#776d5f",rut="#625a4e",{load}=QUARRY.road;
  s.rect(x-13,158,x+13,load+12,.95,gravel);
  s.rect(x-10,load-34,x+74,load+4,.93,gravel);
  s.rect(x-13,158,x+13,175,1.38,gravel);
  for(const dx of [-7,7])s.rect(x+dx-2,176,x+dx+2,load,.99,rut);
  for(let z=180;z<load-40;z+=18)for(const side of [-1,1])s.box(x+side*14.5,0,z,3,2.6,5,"#b6babb",sr(-.3,.3));
  keep(x-24,140,x+24,load+14);
}

function lakeQuarry(group){
  const s=layer.solid,rock=["#9ea4a9","#888e93","#b6babb","#7b8288","#a6a7a3"];
  const drive=QUARRY.road.x,cut=27;
  for(let level=0;level<3;level++){
    const z=205+level*56,h=58-level*19;
    for(const [from,to] of [[2715,drive-cut],[drive+cut,3405]]){
      const count=Math.max(1,Math.round((to-from)/46)),step=(to-from)/count;
      for(let k=0;k<count;k++)s.box(from+(k+.5)*step,0,z+(2-level)*2+sr(-4,4),step+.4,h+sr(-4,5),58,spick(rock),0,spick(rock));
    }
  }
  for(let x=2705;x<3420;x+=34){
    if(Math.abs(x-drive)<62)continue;
    s.box(x+sr(-6,6),0,180+sr(-8,8),sr(36,56),sr(62,92),sr(24,40),spick(rock),sr(-.4,.4));
  }
  for(const side of [-1,1]){
    s.box(drive+side*36,0,182,18,66,30,spick(rock),side*.12);
    for(let z=196;z<340;z+=24)s.box(drive+side*sr(24,28),0,z+sr(-6,6),sr(7,12),sr(6,16),sr(9,15),spick(rock),sr(0,3));
  }
  hauledRoad(drive);
  for(let i=0;i<150;i++){
    const x=sr(2710,3410),z=sr(372,505);
    if(!nearRail(x,z,24)&&quarryClear(x,z))s.box(x,0,z,sr(3,10),sr(2,7),sr(3,10),spick(rock),sr(0,3));
  }
  for(const [x,z,r,h] of [[3388,402,24,22],[3385,500,18,14]])s.cone(x,0,z,r,h,spick(rock),9);
  s.box(2735,0,490,40,22,30,"#c9b79a");
  s.gable(2735,22,490,46,36,13,"#8a4b3a","#c9b79a");
  wallQuad(s,faces(2735,490,40,30)[0],10,0,9,15,"#4d3b2b",.6);
  wallQuad(layer.warm,faces(2735,490,40,30)[0],-8,8,8,6,"#ffffff",.6);
  signBoard(25,3285,455,142,14,40);
  for(const [x,z] of [[2720,452],[3010,462],[3200,482],[3395,470]])floodPole(x,z,44);
  buildQuarryMachines(group);
}

const HERD_AREA=[1486,2056,2356,2168];

function cowParts(white){
  const coat=white?"#f2efe8":"#8a5a38",mark=white?"#2f2b28":"#4f311d";
  const body=new Builder(),head=new Builder(),leg=new Builder();
  body.box(0,5,0,15,8,8,coat);
  body.box(-3,13,0,6,.3,6,mark);
  for(const side of [-1,1])body.box(side*2,6.6,side*4.05,5,4.6,.2,mark);
  body.box(-7.9,6,0,.8,6.4,.8,coat);
  body.box(-7.9,4.4,0,1.2,1.8,1.2,mark);
  body.box(-3,3.8,0,4,1.4,4,"#e6b3a6");
  head.box(2,-2,0,4.6,4.4,4,coat);
  head.box(6,-2,0,6,6,5,coat);
  head.box(9.6,-2,0,1.4,2.8,3.8,"#e6b3a6");
  for(const z of [-3.2,3.2])head.box(5,2.4,z,1.8,1.2,1.8,mark);
  for(const z of [-1.7,1.7])head.box(6,4,z,.9,2,.9,"#efe8d8");
  leg.box(0,-5.4,0,2,5.4,2,coat);
  leg.box(0,-5.4,0,2.1,1.2,2.1,"#2f2b28");
  return {body:body.geometry(),head:head.geometry(),leg:leg.geometry()};
}

function wanderCow(cow){
  const [x0,z0,x1,z1]=HERD_AREA;
  let x=clamp(cow.x+(Math.random()<.5?-1:1)*(50+Math.random()*170),x0,x1);
  if(Math.abs(x-cow.x)<40)x=clamp(cow.x*2-x+(cow.x<(x0+x1)/2?90:-90),x0,x1);
  Object.assign(cow,{walk:true,tx:x,tz:z0+Math.random()*(z1-z0),timer:26});
}

function makeHerd(group,cows){
  const parts=[true,false].map(white=>{
    const geo=cowParts(white),count=cows.filter(c=>c.white===white).length;
    const make=(g,n)=>{
      const m=new THREE.InstancedMesh(g,GFX.solid,Math.max(1,n));
      m.count=n;
      m.castShadow=true;
      m.frustumCulled=false;
      group.add(m);
      return m;
    };
    return {body:make(geo.body,count),head:make(geo.head,count),leg:make(geo.leg,count*4),used:0};
  });
  const list=cows.map((c,i)=>{
    const part=parts[c.white?0:1];
    const cow={x:c.x,z:c.z,a:i%2?c.a+Math.PI:c.a,part,slot:part.used++,walk:false,timer:Math.random()*5,speed:10+Math.random()*5,stride:Math.random()*6,pitch:-1.25,phase:Math.random()*6,tx:c.x,tz:c.z};
    if(i%3)wanderCow(cow);
    cow.pitch=cow.walk?.12:-1.25;
    return cow;
  });
  return {list,parts,clock:0,base:new THREE.Matrix4(),local:new THREE.Matrix4(),world:new THREE.Matrix4()};
}

function updateCows(time){
  const herd=LAKE_VIEW.herd,dt=clamp(time-herd.clock,0,.1),list=herd.list;
  const [x0,z0,x1,z1]=HERD_AREA,{base,local,world}=herd;
  herd.clock=time;
  for(const cow of list){
    cow.timer-=dt;
    if(!cow.walk){
      if(cow.timer<=0)wanderCow(cow);
      continue;
    }
    const dx=cow.tx-cow.x,dz=cow.tz-cow.z;
    if(Math.hypot(dx,dz)<6||cow.timer<=0){
      cow.walk=false;
      cow.timer=3+Math.random()*5;
      continue;
    }
    let turn=Math.atan2(dz,dx)-cow.a;
    turn=Math.atan2(Math.sin(turn),Math.cos(turn));
    cow.a+=clamp(turn,-dt*2.2,dt*2.2);
    const pace=cow.speed*Math.max(0,Math.cos(turn));
    cow.x+=Math.cos(cow.a)*pace*dt;
    cow.z+=Math.sin(cow.a)*pace*dt;
    cow.stride+=dt*cow.speed*.5;
  }
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
    const a=list[i],b=list[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    if(d>=22||d<.01)continue;
    const push=(22-d)*Math.min(.5,dt*3)/d;
    a.x-=dx*push;a.z-=dz*push;
    b.x+=dx*push;b.z+=dz*push;
  }
  for(const cow of list){
    cow.x=clamp(cow.x,x0,x1);
    cow.z=clamp(cow.z,z0,z1);
    cow.pitch+=((cow.walk?.12:-1.25)-cow.pitch)*Math.min(1,dt*3);
    const {part,slot}=cow,bob=cow.walk?Math.abs(Math.cos(cow.stride))*.4:0;
    base.makeRotationY(-cow.a).setPosition(cow.x,bob,cow.z);
    part.body.setMatrixAt(slot,base);
    local.makeRotationZ(cow.pitch+(cow.walk?0:Math.sin(time*5+cow.phase)*.05)).setPosition(6.5,11,0);
    part.head.setMatrixAt(slot,world.multiplyMatrices(base,local));
    const swing=cow.walk?Math.sin(cow.stride)*.5:0;
    let k=slot*4;
    for(const lx of [-5,5])for(const lz of [-2.8,2.8]){
      local.makeRotationZ(lx*lz>0?swing:-swing).setPosition(lx,5.4,lz);
      part.leg.setMatrixAt(k++,world.multiplyMatrices(base,local));
    }
  }
  for(const part of herd.parts)for(const mesh of [part.body,part.head,part.leg])mesh.instanceMatrix.needsUpdate=true;
}

function floresStation(){
  const s=layer.solid,mark=seed,flowers=["#e0556a","#f2c43d","#ffffff","#c46fd0","#f08a3c"];
  s.box(660,0,295,440,4,66,"#ab9f8b",0,"#cdc4b0");
  layer.paint.rect(443,264,877,265.6,4.2,"#e4bb2c");
  layer.paint.rect(443,324.4,877,326,4.2,"#e4bb2c");
  for(const cx of [600,730]){
    for(const dx of [-38,38])for(const dz of [-11,11])s.box(cx+dx,4,295+dz,1.8,18,1.8,"#2e4a3f");
    s.box(cx,22,295,90,2.2,32,"#a8506a");
    s.box(cx,24.2,295,90,1.6,8,"#8d4058");
    for(let x=cx-39;x<=cx+39;x+=11.1)for(const dz of [-16.4,16.4])s.box(x,19.6,295+dz,6,2.6,.8,"#efe6d0");
  }
  for(const x of [600,730,828]){
    s.box(x,4,295,14,3,5,"#7a5538");
    s.box(x,7,292.6,14,4,1.2,"#7a5538");
  }
  for(const x of [524,665,800,856]){
    s.box(x,4,295,22,3,8,"#8a5b48");
    for(let i=0;i<7;i++)s.box(x-9+i*3,7,295+(i%2?1.6:-1.6),2.6,2.4+i*5%4*.4,2.6,flowers[(i+x)%5]);
  }
  for(const x of [506,665,842,872])CITY.lamps.push([x,308]);
  s.rect(438,176,768,234,.3,"#b6ab97");
  s.box(690,0,204,116,26,38,"#f1dfc4");
  s.box(690,0,204,119,5,41,"#7d4a6c");
  s.gable(690,26,204,126,50,17,"#a8506a","#f1dfc4");
  windowsOn(690,204,116,38,8,1,18,{frame:"#7d4a6c",gap:19,ww:8,wh:11});
  wallQuad(s,faces(690,204,116,38)[0],0,0,11,16,"#5d3a2a",.9);
  s.box(690,22.8,229.8,84,9,1,"#e9dfc8");
  signQuad(layer.signs,30,690,27.3,230.4,80,7.4,0,1);
  for(let i=0;i<24;i++){
    const x=636+i*4.7;
    if(Math.abs(x-690)>9)s.box(x,0,227,3,2.4+i*7%5*.3,3,flowers[i%5]);
  }
  s.box(450,28,248,16,2.2,80,"#7a5c52",0,"#a08a7c");
  for(const dx of [-7.6,7.6])s.box(450+dx,30.2,248,.9,5,80,"#7d4a6c");
  for(const z of [214,282])for(const dx of [-6,6])s.box(450+dx,0,z,2.2,28,2.2,"#5a4038");
  for(let i=0;i<9;i++){
    s.box(460.5+i*5,0,214,5.1,30.2-(i+1)*3,13,"#a08a7c");
    s.box(460.5+i*5,4,282,5.1,26.2-(i+1)*2.6,13,"#a08a7c");
  }
  crowdAt("flores","nm1",520,860,316,323,9);
  crowdAt("flores","ns2",520,860,267,274,9);
  keep(432,176,884,334);
  seed=mark;
}

function lakeCountry(group){
  const s=layer.solid;
  const field=(x0,z0,x1,z1,soil,crop,h)=>{
    s.rect(x0,z0,x1,z1,.2,soil);
    for(let z=z0+7;z<z1-4;z+=13)s.box((x0+x1)/2,0,z,x1-x0-10,h,5,crop);
    keep(x0-6,z0-6,x1+6,z1+6);
  };
  field(1472,330,1700,470,"#8a6a45","#4f8a35",3);
  field(2080,200,2370,330,"#9a7a4a","#d4ae45",4.4);
  field(2080,350,2370,470,"#8a6a45","#6a9a3a",3.4);
  field(1470,2290,1900,2390,"#9a7a4a","#d4ae45",4.4);
  field(1930,2290,2370,2390,"#8a6a45","#4f8a35",3);
  field(2470,2290,3000,2390,"#8a6a45","#6a9a3a",3.4);
  field(3040,2290,3460,2390,"#9a7a4a","#d4ae45",4.4);
  s.box(1800,0,250,96,36,62,"#a5352a");
  s.gable(1800,36,250,104,72,26,"#6a6f76","#a5352a");
  const barn=faces(1800,250,96,62)[0];
  wallQuad(s,barn,0,0,30,28,"#f1ead8",.5);
  wallQuad(s,barn,0,0,25,25,"#7a2a22",.8);
  wallQuad(layer.warm,barn,-32,14,10,9,"#ffffff",.6);
  wallQuad(layer.warm,barn,32,14,10,9,"#ffffff",.6);
  s.cyl(1878,0,246,19,62,"#c9ccd0",14,"#aeb2b7");
  s.cone(1878,62,246,20,14,"#8a9096",14);
  putHouse(1930,400,76,60,1);
  keep(1745,210,1905,290);
  s.cone(1600,0,240,17,68,"#e9e2d0",10);
  s.cyl(1600,50,240,8,18,"#d8cfb8",10);
  s.cone(1600,68,240,11,10,"#8d4535",10);
  keep(1575,215,1625,265);
  const blades=new Builder();
  blades.box(0,4,0,8,42,1.4,"#f4f0e4");
  blades.box(0,-46,0,8,42,1.4,"#f4f0e4");
  blades.box(25,-4,0,42,8,1.4,"#f4f0e4");
  blades.box(-25,-4,0,42,8,1.4,"#f4f0e4");
  blades.box(0,-4,1,8,8,2,"#6b4530");
  LAKE_VIEW.blades=blades.mesh(GFX.solid,true);
  LAKE_VIEW.blades.position.set(1600,60,253);
  group.add(LAKE_VIEW.blades);
  fence(1462,322,1710,322,"#d8cfbc");
  fence(1462,478,1710,478,"#d8cfbc");
  fence(1462,2036,2390,2036,"#d8cfbc");
  fence(1462,2186,2390,2186,"#d8cfbc");
  fence(1462,2036,1462,2186,"#d8cfbc");
  fence(2380,2036,2380,2186,"#d8cfbc");
  const herd=[];
  for(let i=0;i<16;i++){
    const x=sr(1490,2360),z=sr(2055,2170),a=sr(-.6,.6);
    if(onStreet(x,z,8)||nearRail(x,z,32))continue;
    herd.push({x,z,a,white:srand()<.65});
  }
  LAKE_VIEW.herd=makeHerd(group,herd);
  keep(1455,2030,2395,2192);
  const pier=(x,z,len)=>{
    s.box(x,-.6,z-len/2,16,2.4,len,"#8a6a45");
    for(let k=0;k<len;k+=14)for(const dx of [-8,8])s.box(x+dx,-1,z-k,2.4,7,2.4,"#5d432c");
  };
  pier(1830,1880,82);
  pier(2150,544,-64);
}

function lakeMoving(group){
  LAKE_VIEW.boats=[];
  LAKE_VIEW.ducks=[];
  const boat=(cx,cz,rx,rz,speed,hull,sail)=>{
    const b=new Builder();
    b.box(0,0,0,34,6,13,hull,0,"#d8c8a4");
    b.box(20,0,0,9,6,7,hull);
    b.box(-6,6,0,11,7,9,"#eceff1");
    if(sail){
      b.box(6,6,0,1.4,34,1.4,"#5d432c");
      b.face([[6,12,0],[-14,13,0],[6,39,0]],"#f6f1e4");
      b.face([[6,12,0],[6,39,0],[-14,13,0]],"#f6f1e4");
    }else b.box(8,6,0,4,8,4,"#d8403a");
    const m=b.mesh(GFX.solid,true);
    group.add(m);
    LAKE_VIEW.boats.push({m,cx,cz,rx,rz,speed,phase:srand()*6});
  };
  boat(2000,900,210,90,.055,"#b0392f",true);
  boat(2000,1500,190,120,-.045,"#2a557f",false);
  boat(1990,620,150,34,.07,"#3f7a52",false);
  for(const [cx,cz,n] of [[1810,1700,5],[2180,1040,4]])for(let i=0;i<n;i++){
    const b=new Builder(),color=i?"#f2c94c":"#f4f4f0",k=i?.7:1;
    b.box(0,0,0,9*k,4*k,6*k,color);
    b.box(4*k,4*k,0,4*k,4*k,4*k,color);
    b.box(7*k,5*k,0,3*k,1.6*k,2.4*k,"#e8842c");
    const m=b.mesh(GFX.solid,false);
    group.add(m);
    LAKE_VIEW.ducks.push({m,cx,cz,lag:i*.34});
  }
  LAKE_VIEW.sparks=new THREE.InstancedMesh(new THREE.BoxGeometry(1.5,1.5,1.5),new THREE.MeshBasicMaterial({color:"#ffd35a"}),40);
  LAKE_VIEW.sparks.frustumCulled=false;
  LAKE_VIEW.sparks.count=0;
  group.add(LAKE_VIEW.sparks);
  LAKE_VIEW.workers=WORKER_ROUTES.map((route,i)=>{
    const w=shopWorker(i);
    Object.assign(w,{route,next:1,x:route[0][0],z:route[0][1],wait:srand()*3,job:null,turn:0,stride:srand()*6});
    group.add(w.body);
    return w;
  });
  LAKE_VIEW.lifts={};
  for(const [id,zs] of Object.entries(MAP.shop.z))LAKE_VIEW.lifts[id]=shopDeck(group,zs);
}

const WORKER_ROUTES=[
  [[800,1942],[905,1942],[905,1952],[800,1952]],
  [[985,2044],[780,2044],[780,2036],[985,2036]],
  [[790,1862],[950,1862],[950,1850],[790,1850]],
  [[950,2122],[790,2122],[790,2134],[950,2134]],
  [[646,2046],[742,2046],[778,1990],[778,2040]],
  [[1060,1945],[1150,1945],[1150,2036],[1060,2036]],
  [[972,1942],[972,2036],[944,2036],[944,1942]]
];

function shopWorker(i){
  const body=new THREE.Group(),trunk=new Builder(),hat=i%3===0?"#f4f4f0":"#f2c43d";
  trunk.box(0,6,0,4.4,7,5.4,"#f08a24");
  trunk.box(0,8.2,0,4.6,1,5.6,"#f6f1da");
  trunk.box(0,13,0,3.6,3.6,3.6,"#d9a47a");
  trunk.box(0,16.6,0,5,2,5,hat);
  trunk.box(1.6,16.6,0,3.4,.6,4.4,hat);
  body.add(trunk.mesh(GFX.solid,true));
  const limb=(x,y,z,build)=>{
    const b=new Builder();
    build(b);
    const m=b.mesh(GFX.solid,true);
    m.position.set(x,y,z);
    body.add(m);
    return m;
  };
  const legs=[-1.3,1.3].map(z=>limb(0,6,z,b=>{
    b.box(0,-6,0,2.6,6,2.2,"#2c4a78");
    b.box(.5,-6,0,3.4,1.4,2.3,"#2b2c2f");
  }));
  const arms=[-3.4,3.4].map((z,k)=>limb(0,12.4,z,b=>{
    b.box(0,-5.6,0,1.8,5.8,1.6,"#f08a24");
    b.box(0,-7,0,1.6,1.5,1.5,"#d9a47a");
    if(k===1&&i%2===0){
      b.box(0,-10,0,4.4,3,2.2,"#c8342c");
      b.box(0,-7.2,0,2.4,.5,.6,"#3a3c40");
    }
  }));
  body.scale.setScalar(.72);
  return {body,legs,arms};
}

function shopDeck(group,zs){
  const b=new Builder(),deck=new THREE.Group();
  b.box(0,0,0,46,1.4,15,"#4a4d55");
  for(const z of [-7.6,7.6])for(let k=0;k<12;k++)b.box(-21+k*3.82,0,z,3.82,1.4,.3,k%2?"#f2b21b":"#222328");
  for(const z of [-4.7,4.7])b.box(0,1.4,z,46,.5,1,"#b4b9c0");
  for(const x of [-25,25])for(const dz of [-10.5,10.5]){
    b.box(x,-.8,dz,4.8,3.2,4.8,"#c98c10");
    b.box(x-Math.sign(x)*1.6,0,dz*.8,3,1.4,4,"#59616a");
  }
  deck.add(b.mesh(GFX.solid,true));
  deck.position.set(MAP.shop.x,1,zs);
  const steel=new THREE.MeshLambertMaterial({color:"#d4d9de"}),shaft=new THREE.CylinderGeometry(1.5,1.5,1,10);
  const pistons=[];
  for(const dx of [-16,16])for(const dz of [-3,3]){
    const m=new THREE.Mesh(shaft,steel);
    m.position.set(MAP.shop.x+dx,1,zs+dz);
    m.castShadow=true;
    m.visible=false;
    group.add(m);
    pistons.push(m);
  }
  group.add(deck);
  return {deck,pistons,height:0};
}

function lakeNature(){
  for(let i=0;i<2600;i++)fillSpot(sr(0,W),sr(0,H));
}

function buildLakeScenery(group){
  RESERVED=[];
  const shore=growPoly(MAP.lake,46);
  const [sx0,sz0,sx1,sz1]=PLOT.shop,[qx0,qz0,qx1,qz1]=PLOT.quarry;
  TREE_MASK=(x,z)=>insidePoly(shore,x,z)||x>sx0-14&&x<sx1+14&&z>sz0-14&&z<sz1+14||x>qx0-14&&x<qx1+14&&z>qz0-20&&z<qz1+20;
  lakeGround();
  lakeWater(group);
  lakeBridges();
  buildStreets();
  lakeStation();
  floresStation();
  lakeServices();
  lakeWorkshop();
  lakeQuarry(group);
  lakeCountry(group);
  lakeTown();
  lakeMoving(group);
  buildStreetFurniture();
  CITY.lamps=CITY.lamps.filter(([x,z])=>Math.abs(x-QUARRY.road.x)>28||z>200);
  lakeNature();
  buildMargins();
  LAKE_VIEW.ready=true;
}

const sparkMatrix=new THREE.Matrix4();

function updateScenery(time){
  if(!LAKE_VIEW.ready)return;
  for(const b of LAKE_VIEW.boats){
    const a=b.phase+time*b.speed;
    b.m.position.set(b.cx+Math.cos(a)*b.rx,.2+Math.sin(time*1.6+b.phase)*.5,b.cz+Math.sin(a)*b.rz);
    b.m.rotation.y=-Math.atan2(Math.cos(a)*b.rz*b.speed,-Math.sin(a)*b.rx*b.speed);
  }
  for(const d of LAKE_VIEW.ducks){
    const a=time*.12-d.lag;
    d.m.position.set(d.cx+Math.cos(a)*62,.3+Math.sin(time*3+d.lag*9)*.3,d.cz+Math.sin(a*1.7)*34);
    d.m.rotation.y=-Math.atan2(Math.cos(a*1.7)*34*1.7,-Math.sin(a)*62);
  }
  LAKE_VIEW.blades.rotation.z=time*.55;
  updateDigger(time);
  updateQuarry(time);
  updateHauler(time);
  updateShopFloor(time);
  updateCows(time);
}

function walkTo(w,x,z,dt){
  const dx=x-w.x,dz=z-w.z,d=Math.hypot(dx,dz),step=34*dt;
  if(d<=step){w.x=x;w.z=z;return true}
  w.x+=dx/d*step;
  w.z+=dz/d*step;
  w.turn=Math.atan2(-dz,dx);
  w.stride+=dt*9;
  return false;
}

function animateWorker(w,mode,time){
  const swing=mode==="walk"?Math.sin(w.stride)*.6:0;
  w.legs[0].rotation.z=swing;
  w.legs[1].rotation.z=-swing;
  w.arms[0].rotation.z=mode==="work"?1.1+Math.sin(time*9+w.stride)*.55:-swing*.8;
  w.arms[1].rotation.z=mode==="work"?.9:swing*.8;
  w.body.position.set(w.x,.9+(mode==="walk"?Math.abs(Math.cos(w.stride))*.5:0),w.z);
  w.body.rotation.y=w.turn;
}

function updateShopFloor(time){
  const sparks=LAKE_VIEW.sparks,dt=clamp(time-LAKE_VIEW.clock,0,.1),heights={},jobs=[];
  LAKE_VIEW.clock=time;
  let n=0;
  for(const tr of S.trains){
    const p=shopProgress(tr);
    if(p<.02||p>=SHOP_PHASES[2])continue;
    const id=tr.path[tr.path.length-1].e,view=TRAINVIEW.get(tr);
    if(!view||!MAP.shop.z[id])continue;
    const zs=MAP.shop.z[id],height=shopLift(p);
    heights[id]=height;
    jobs.push({key:id+":a",x:MAP.shop.x+12,z:zs+14.5,face:Math.PI/2},{key:id+":b",x:MAP.shop.x-14,z:zs-14.5,face:-Math.PI/2});
    if(p<SHOP_PHASES[1])continue;
    for(let i=0;i<20&&n<sparks.instanceMatrix.count;i++){
      const u=(time*1.9+i*.137)%1,a=i*2.4;
      sparkMatrix.makeTranslation(MAP.shop.x+12+Math.cos(a)*u*9,5+height+Math.sin(u*Math.PI)*7-u*6,zs+7+Math.sin(a)*u*7);
      sparks.setMatrixAt(n++,sparkMatrix);
    }
  }
  sparks.count=n&&Math.sin(time*7)>-.6?n:0;
  sparks.instanceMatrix.needsUpdate=true;
  for(const [id,lift] of Object.entries(LAKE_VIEW.lifts)){
    lift.height=heights[id]||0;
    lift.deck.position.y=1+lift.height;
    for(const m of lift.pistons){
      m.visible=lift.height>.2;
      m.scale.y=Math.max(.1,lift.height);
      m.position.y=1+lift.height/2;
    }
  }
  const workers=LAKE_VIEW.workers;
  for(const w of workers)if(w.job&&!jobs.some(j=>j.key===w.job.key))w.job=null;
  for(const job of jobs){
    if(workers.some(w=>w.job&&w.job.key===job.key))continue;
    const free=workers.filter(w=>!w.job).sort((a,b)=>Math.hypot(a.x-job.x,a.z-job.z)-Math.hypot(b.x-job.x,b.z-job.z))[0];
    if(free)free.job=job;
  }
  for(const w of workers){
    let mode="idle";
    if(w.job){
      if(walkTo(w,w.job.x,w.job.z,dt)){w.turn=w.job.face;mode="work"}
      else mode="walk";
    }else if(w.wait>0)w.wait-=dt;
    else{
      const [x,z]=w.route[w.next];
      mode="walk";
      if(walkTo(w,x,z,dt*.6)){
        w.next=(w.next+1)%w.route.length;
        w.wait=Math.random()<.4?1+Math.random()*3:0;
      }
    }
    animateWorker(w,mode,time);
  }
}
