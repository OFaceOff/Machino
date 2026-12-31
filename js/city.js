"use strict";
const RAILHASH=new Map();
(function(){
  const add=(x,z)=>{
    const k=Math.floor(x/60)+":"+Math.floor(z/60);
    let l=RAILHASH.get(k);
    if(!l)RAILHASH.set(k,l=[]);
    l.push([x,z]);
  };
  const lines=[...Object.values(E),...STUBS];
  for(const e of lines)for(let d=0;d<=e.len;d+=8){const p=pointAt(e,d);add(p.x,p.z)}
})();

function nearRail(x,z,r){
  const i=Math.floor(x/60),j=Math.floor(z/60);
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
    const l=RAILHASH.get(a+":"+b);
    if(l)for(const p of l)if((p[0]-x)**2+(p[1]-z)**2<r*r)return true;
  }
  return false;
}

function rectNearRail(x0,z0,x1,z1,pad){
  for(let x=x0;;x+=20){
    const px=Math.min(x,x1);
    for(let z=z0;;z+=20){
      const pz=Math.min(z,z1);
      if(nearRail(px,pz,pad))return true;
      if(pz>=z1)break;
    }
    if(px>=x1)break;
  }
  return false;
}

function onStreet(x,z,pad){
  for(const [dir,c,a,b] of STREETS){
    const across=dir==="h"?z-c:x-c,along=dir==="h"?x:z;
    const lo=a===0?-MARGIN:a-20,hi=b===(dir==="h"?W:H)?b+MARGIN:b+20;
    if(Math.abs(across)<STREET+pad&&along>lo-pad&&along<hi+pad)return true;
  }
  return false;
}

const RESERVED=[
  [1430,955,2620,1426],[2700,200,2960,900],[2480,1496,3520,1764],[3150,2112,3510,2288],
  [696,476,924,664],[1366,476,1624,664],[1696,1836,2024,2044],[996,1836,1294,2044],[1700,925,2020,1030],[1440,1662,1552,1766],[1802,546,1920,666],[1440,1952,1552,2046]
];
const reserved=(x0,z0,x1,z1)=>RESERVED.some(r=>x0<r[2]&&x1>r[0]&&z0<r[3]&&z1>r[1]);

const CITY={trees:[],lamps:[],crowds:[],parkSpots:[],houses:[],shops:[],yardStock:[]};

const SIGNS=[["PADARIA PÃO QUENTE","#8c3b22"],["FARMÁCIA VIDA","#1f7a4a"],["MERCADO BOA HORA","#c0392b"],["CAFÉ DA ESTAÇÃO","#4a2f1f"],["DISCOS & CIA","#2c3e70"],["LIVRARIA TRILHOS","#5b3a78"],["LANCHONETE DO ZÉ","#d2691e"],["FLORICULTURA","#2e7d5b"],["SORVETERIA POLAR","#1f6f9a"],["BARBEARIA NAVALHA","#333a45"],["PAPELARIA SOL","#b8860b"],["AÇOUGUE CENTRAL","#99261f"],["PET SHOP AMIGO","#0f766e"],["PIZZARIA FORNALHA","#a5331d"],["BANCA DO VALE","#3d5a2a"],["HOTEL MIRANTE","#23395b"],["CENTRAL DO VALE","#1c2733"],["ESTAÇÃO JARDIM","#1c2733"],["PORTO NOVO CARGAS","#14505c"],["OFICINA DO TREM","#5a4a3a"],["BOMBEIROS","#a5261d"],["HOSPITAL DO VALE","#1d5f8a"],["DELEGACIA","#1b3a6b"],["ENTRADA DE CARGAS","#14505c"]];
const SIGN_HEIGHT=Math.ceil(SIGNS.length/2)*64;
let signAtlas=null;

function buildSignAtlas(){
  signAtlas=canvasTexture(1024,SIGN_HEIGHT,paintSigns);
}

function relabelSigns(){
  if(!signAtlas)return;
  paintSigns(signAtlas.image.getContext("2d"));
  signAtlas.needsUpdate=true;
}

function paintSigns(g){
  const names=txt("signs");
  SIGNS.forEach(([text,bg],i)=>{
    const x=(i%2)*512,y=Math.floor(i/2)*64;
    g.fillStyle=bg;
    g.fillRect(x,y,512,64);
    g.strokeStyle="#f4e7c5";
    g.lineWidth=4;
    g.strokeRect(x+5,y+5,502,54);
    g.fillStyle="#fff6dd";
    g.font="700 36px 'Bahnschrift','DIN Alternate','Arial Narrow',sans-serif";
    g.textAlign="center";
    g.textBaseline="middle";
    g.fillText(names?names[i]:text,x+256,y+34,480);
  });
}

function signQuad(b,index,cx,cy,cz,w,h,nx,nz){
  const tx=nz,tz=-nx,hw=w/2;
  const u0=(index%2)*.5,u1=u0+.5,v1=1-Math.floor(index/2)*64/SIGN_HEIGHT,v0=v1-64/SIGN_HEIGHT;
  const p=(s,t)=>[cx+tx*s+nx*.6,cy+t,cz+tz*s+nz*.6];
  b.face([p(-hw,-h/2),p(hw,-h/2),p(hw,h/2),p(-hw,h/2)],"#ffffff",[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
}

const layer={};

function faces(x,z,w,d){
  return [
    {nx:0,nz:1,cx:x,cz:z+d/2,len:w},{nx:0,nz:-1,cx:x,cz:z-d/2,len:w},
    {nx:1,nz:0,cx:x+w/2,cz:z,len:d},{nx:-1,nz:0,cx:x-w/2,cz:z,len:d}
  ];
}

function wallQuad(b,f,off,y,w,h,color,lift){
  const tx=f.nz,tz=-f.nx;
  const p=(s,t)=>[f.cx+tx*(off+s)+f.nx*lift,y+t,f.cz+tz*(off+s)+f.nz*lift];
  b.face([p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h)],color);
}

function windowsOn(x,z,w,d,y0,floors,fh,style){
  for(const f of faces(x,z,w,d)){
    const cols=Math.max(1,Math.floor((f.len-6)/(style.gap||13)));
    const step=(f.len-6)/cols;
    for(let k=0;k<floors;k++)for(let i=0;i<cols;i++){
      const off=-(f.len-6)/2+step*(i+.5),r=srand();
      const b=r<.2?layer.warm:r<.34?layer.amber:r<.42?layer.cool:layer.dark;
      wallQuad(layer.solid,f,off,y0+k*fh+2.2,(style.ww||6)+1.6,(style.wh||7)+1.6,style.frame,.25);
      wallQuad(b,f,off,y0+k*fh+3,(style.ww||6),(style.wh||7),"#ffffff",.5);
    }
  }
}

const BRICKS=["#a4513a","#8f4436","#b4664a","#c0825c","#7f5a4c","#d1a77c","#b9ac97","#6f7f8c","#9a6a58","#cdbfa3","#85493f","#a86f45"];
const ROOFS=["#4c4a4d","#5b5551","#3f434a","#6a6259","#54555a"];
const TILES=["#b05a37","#9c4a32","#c26b3f","#7d4436","#8a5a48","#5d6673"];

function roofStuff(x,y,z,w,d){
  const s=layer.solid;
  const n=1+Math.floor(srand()*3);
  for(let i=0;i<n;i++){
    const ax=x+sr(-w/2+9,w/2-9),az=z+sr(-d/2+9,d/2-9);
    s.box(ax,y,az,9,4,7,"#c4c8c8");
    s.cyl(ax,y+4,az,2.6,1,"#3a3d40",8);
  }
  if(srand()<.45){
    const tx=x+sr(-w/4,w/4),tz=z+sr(-d/4,d/4);
    for(const [dx,dz] of [[-4,-4],[4,-4],[-4,4],[4,4]])s.box(tx+dx,y,tz+dz,1.2,7,1.2,"#3c3a38");
    s.cyl(tx,y+7,tz,7,9,"#8a6a4a",12,"#6e5138");
    s.cone(tx,y+16,tz,7.6,4,"#4d3b2b",12);
  }
  if(srand()<.3)s.box(x+sr(-w/4,w/4),y,z-d/2+10,14,9,11,"#8d857a",0,"#5d5750");
}

function block(x,z,w,d,face,floors,color){
  const s=layer.solid,fh=14,h=floors*fh+4,roof=spick(ROOFS);
  s.box(x,0,z,w,h,d,color,0,roof);
  for(const f of faces(x,z,w,d)){
    wallQuad(s,f,0,h-3,f.len+1.4,3,"#e2d8c4",.7);
    wallQuad(s,f,0,0,f.len+.6,3,"#4a403a",.6);
  }
  s.box(x,h,z-d/2+1,w,2.6,2,color);
  s.box(x,h,z+d/2-1,w,2.6,2,color);
  s.box(x-w/2+1,h,z,2,2.6,d-4,color);
  s.box(x+w/2-1,h,z,2,2.6,d-4,color);
  const shop=face&&srand()<.62;
  windowsOn(x,z,w,d,shop?fh+2:2,shop?floors-1:floors,fh,{frame:"#e9e1d0"});
  roofStuff(x,h,z,w,d);
  if(shop){
    const f=faces(x,z,w,d)[face<0?1:0];
    const sign=Math.floor(srand()*16);
    wallQuad(layer.warm,f,0,2,f.len-12,9,"#ffffff",.5);
    for(let i=0;i<=Math.floor((f.len-12)/14);i++)wallQuad(s,f,-(f.len-12)/2+i*14,2,1.6,9,"#3b2f28",.8);
    const aw=f.len-8,color2=SIGNS[sign][1],nz=f.nz;
    const z0=f.cz,y=13;
    const pa=[x-aw/2,y,z0],pb=[x+aw/2,y,z0],pc=[x+aw/2,y-3.5,z0+nz*8],pd=[x-aw/2,y-3.5,z0+nz*8];
    s.face(nz>0?[pd,pc,pb,pa]:[pa,pb,pc,pd],color2);
    signQuad(layer.signs,sign,x,18,z0,Math.min(aw,52),7.5,0,nz);
    CITY.shops.push({x,z:z0,face:nz,name:SIGNS[sign][0]});
  }
}

function house(x,z,w,d,face){
  const s=layer.solid;
  const wall=spick(["#e8dcc0","#d9b48a","#c9d3cf","#e2c6a6","#f0e6d2","#b7c4a8","#d8a48f"]);
  const hw=Math.min(w-14,44),hd=Math.min(d-22,34),h=14+(srand()<.3?12:0);
  s.box(x,0,z,hw,h,hd,wall);
  s.gable(x,h,z,hw+4,hd+5,13,spick(TILES),wall);
  windowsOn(x,z,hw,hd,1,h>14?2:1,13,{frame:"#f6f1e4",gap:14});
  wallQuad(s,faces(x,z,hw,hd)[face<0?1:0],hw/4,0,6,10,"#6b4530",.8);
  CITY.houses.push({x,z,w:hw,d:hd,h,face:face<0?-1:1});
  if(srand()<.5)s.box(x-hw/4,h+4,z-4,5,13,5,"#8a5b48");
  s.box(x-w/2+2,0,z,1.6,5,d-6,"#d8cfbc");
  s.box(x+w/2-2,0,z,1.6,5,d-6,"#d8cfbc");
  for(let i=0;i<2;i++)if(srand()<.7)CITY.trees.push([x+spick([-1,1])*sr(w/2-12,w/2-7),z+sr(-d/3,d/3),sr(.55,.85)]);
}

function warehouse(x,z,w,d,h){
  const s=layer.solid;
  const color=spick(["#8f979d","#a59b8b","#7d8a86","#9c7b66"]);
  s.box(x,0,z,w,h,d,color);
  s.gable(x,h,z,w+3,d+3,9,"#5f666d",color);
  for(let i=-w/2+10;i<w/2-4;i+=14)s.box(x+i,h+.5,z,1.5,6,d*.55,"#7c848b");
  for(let i=-w/2+16;i<w/2-10;i+=26)wallQuad(s,faces(x,z,w,d)[0],i,0,16,h*.7,"#4b5157",.6);
  for(let i=-w/2+16;i<w/2-10;i+=26)wallQuad(layer.cool,faces(x,z,w,d)[0],i,h*.78,8,4,"#ffffff",.6);
}

function lot(x0,z0,x1,z1,face,kind){
  const w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2;
  if(w<34||d<34||reserved(x0,z0,x1,z1)||onStreet(x,z,Math.min(w,d)/2-4)||rectNearRail(x0,z0,x1,z1,26))return false;
  if(kind==="house")house(x,z,w,d,face);
  else if(kind==="warehouse")warehouse(x,z,w-6,d-8,sr(22,34));
  else{
    const center=Math.hypot(x-1900,(z-1200)*1.4);
    const floors=center<900?2+Math.floor(srand()*(srand()<.12?7:4)):1+Math.floor(srand()*3);
    block(x,z,w-5,d-6,face,Math.max(1,floors),spick(BRICKS));
  }
  return true;
}

function fillSpot(x,z){
  if(reserved(x-10,z-10,x+10,z+10)||onStreet(x,z,4)||nearRail(x,z,30))return;
  CITY.trees.push([x,z,sr(.65,1.15)]);
}

function kindAt(x,z){
  if(z>2000&&x>2460)return "warehouse";
  if(x>2440&&z>1430&&z<1820)return "warehouse";
  if(x>2440&&z>960&&z<1430)return srand()<.6?"warehouse":"block";
  if(x<660||(x<960&&z>1500)||z>2340||z<110||x>3540)return "house";
  if(x>2440&&z<900&&x<3560)return srand()<.55?"house":"block";
  return srand()<.14?"house":"block";
}

function fillCells(){
  const xs=[-MARGIN+30,220,660,960,1330,1660,2060,2440,2780,3120,3530,W+MARGIN-30];
  const zs=[-MARGIN+30,-290,130,440,700,900,1180,1460,1800,2080,2320,2620,H+MARGIN-30];
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
    const x0=xs[i]+STREET+3,x1=xs[i+1]-STREET-3,z0=zs[j]+STREET+3,z1=zs[j+1]-STREET-3;
    if(x1-x0<40||z1-z0<40)continue;
    const inside=x0>-20&&x1<W+20&&z0>-20&&z1<H+20;
    const depth=Math.min(74,(z1-z0)>=150?(z1-z0)/2-8:z1-z0);
    const rows=z1-z0>=150?[[z0,z0+depth,-1],[z1-depth,z1,1]]:[[z0,z1,1]];
    for(const [a,b,face] of rows){
      let x=x0;
      while(x1-x>=40){
        let w=sr(56,96);
        if(x1-x-w<44)w=x1-x;
        const kind=inside?kindAt(x+w/2,(a+b)/2):(srand()<.7?"house":"block");
        if(!inside&&srand()<.35){
          for(let k=0;k<4;k++)fillSpot(x+sr(0,w),sr(a,b));
        }else if(!lot(x,a,x+w,b,face,kind)){
          for(let k=0;k<3;k++)fillSpot(x+sr(0,w),sr(a,b));
        }
        x+=w;
      }
    }
    if(rows.length>1){
      const gz0=z0+depth+6,gz1=z1-depth-6;
      if(gz1-gz0>10)for(let x=x0+14;x<x1-10;x+=30){
        const z=sr(gz0,gz1);
        if(gz1-gz0>50&&srand()<.3&&!reserved(x-14,z-8,x+14,z+8)&&!nearRail(x,z,34))CITY.parkSpots.push([x,z,Math.PI/2]);
        else fillSpot(x,z);
      }
    }
  }
}

function buildGroundAndStreets(){
  const s=layer.solid,paint=layer.paint;
  s.rect(-3400,-3400,W+3400,H+3400,-1,"#566d43");
  const xs=[220,660,960,1330,1660,2060,2440,3120,3530],zs=[130,440,700,900,1460,1800,2080,2320];
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
    const x0=xs[i],x1=xs[i+1],z0=zs[j],z1=zs[j+1];
    if(z0===900)continue;
    const kind=kindAt((x0+x1)/2,(z0+z1)/2);
    s.rect(x0,z0,x1,z1,0,kind==="house"?"#62794a":kind==="warehouse"?"#77736a":"#85827a");
  }
  for(let i=0;i<900;i++){
    const x=sr(-MARGIN,W+MARGIN),z=sr(-MARGIN,H+MARGIN);
    if(!onStreet(x,z,14))s.flat(x,.12,z,sr(14,46),sr(14,40),spick(["#5f7548","#6c8251","#566a41","#6b7a52"]),sr(0,3));
  }
  s.rect(1440,962,2600,1428,.2,"#617948");
  s.rect(1796,1028,2264,1372,.3,"#948c7e");
  s.rect(2475,166,3085,866,.24,"#617948");
  s.rect(2766,426,2874,752,.34,"#948c7e");
  s.rect(2480,1496,3520,1766,.22,"#80766a");

  for(const [dir,c,a,b] of STREETS){
    const lo=a===0?-MARGIN:a,hi=b===(dir==="h"?W:H)?b+MARGIN:b;
    if(dir==="h")s.rect(lo-20,c-ROAD,hi+20,c+ROAD,.6,"#3d3e43");
    else s.rect(c-ROAD,lo-20,c+ROAD,hi+20,.61,"#3d3e43");
  }
  const walk=(x0,z0,x1,z1)=>s.box((x0+x1)/2,0,(z0+z1)/2,x1-x0,1.3,z1-z0,"#a39d91",0,"#b0aa9d");
  const strip=(dir,c,from,to,side)=>{
    const p=c+side*(ROAD+WALK/2);
    if(to-from<2)return;
    if(dir==="h")walk(from,p-WALK/2,to,p+WALK/2);
    else walk(p-WALK/2,from,p+WALK/2,to);
  };
  for(const seg of ROADS.segs){
    const p=seg.dir==="h"?seg.A.x:seg.A.z,q=seg.dir==="h"?seg.B.x:seg.B.z,c=seg.dir==="h"?seg.A.z:seg.A.x;
    for(const side of [-1,1])strip(seg.dir,c,p+STREET,q-STREET,side);
    for(let d=p+STREET+8;d<q-STREET-14;d+=26){
      if(seg.dir==="h")paint.rect(d,c-.8,d+13,c+.8,.9,"#d9b13b");
      else paint.rect(c-.8,d,c+.8,d+13,.9,"#d9b13b");
    }
    for(const side of [-1,1])for(const end of [0,1]){
      const e=end?q-STREET-1:p+STREET+1,sign=end?-1:1;
      const node=end?seg.B:seg.A;
      if(node.edge||node.arms.length<3)continue;
      const lane=side*ROAD/2;
      const incoming=end?1:-1;
      const half=(seg.dir==="h"?incoming:-incoming)*ROAD/2;
      if(side<0)continue;
      if(seg.dir==="h")paint.rect(e-1.4,c+half-9.4,e+1.4,c+half+9.4,.92,"#e8e6df");
      else paint.rect(c+half-9.4,e-1.4,c+half+9.4,e+1.4,.92,"#e8e6df");
      const at=e+sign*24,fwd=incoming;
      const P=(u,v)=>seg.dir==="h"?[at+u,.93,c+half+v]:[c+half+v,.93,at+u];
      const flip=(seg.dir==="h")===(fwd>0);
      const tri=[P(fwd*9,0),P(fwd*2,-4),P(fwd*2,4)],bar=[P(-fwd*8,-1.2),P(-fwd*8,1.2),P(fwd*2,1.2),P(fwd*2,-1.2)];
      paint.face(seg.dir==="h"?(fwd>0?[tri[0],tri[1],tri[2]]:[tri[0],tri[1],tri[2]]):[tri[0],tri[2],tri[1]],"#e8e6df");
      paint.face(flip?bar:bar.slice().reverse(),"#e8e6df");
    }
  }
  for(const n of ROADS.nodes.values()){
    if(n.edge)continue;
    const has=(ax,az)=>n.arms.some(g=>{const o=g.A===n?1:-1;return g.ux*o===ax&&g.uz*o===az});
    for(const sx of [-1,1])for(const sz of [-1,1])walk(n.x+(sx<0?-STREET:ROAD),n.z+(sz<0?-STREET:ROAD),n.x+(sx<0?-ROAD:STREET),n.z+(sz<0?-ROAD:STREET));
    for(const [ax,az] of [[1,0],[-1,0],[0,1],[0,-1]]){
      if(!has(ax,az)){
        if(ax)walk(n.x+(ax<0?-STREET:ROAD),n.z-ROAD,n.x+(ax<0?-ROAD:STREET),n.z+ROAD);
        else walk(n.x-ROAD,n.z+(az<0?-STREET:ROAD),n.x+ROAD,n.z+(az<0?-ROAD:STREET));
      }else if(n.arms.length>=3){
        for(let k=-ROAD+3;k<ROAD-2;k+=6.4){
          if(ax)paint.rect(n.x+ax*28-4,n.z+k,n.x+ax*28+4,n.z+k+3.4,.95,"#e6e4dc");
          else paint.rect(n.x+k,n.z+az*28-4,n.x+k+3.4,n.z+az*28+4,.95,"#e6e4dc");
        }
      }
    }
  }
  for(const x of CROSSINGS){
    for(const side of [-1,1]){
      const at=side<0?x.v0-33:x.v1+33,lane=side<0?(x.dir==="v"?-1:1):(x.dir==="v"?1:-1);
      const mid=x.c+lane*ROAD/2;
      if(x.dir==="v")paint.rect(mid-9.4,at-1.6,mid+9.4,at+1.6,.97,"#f2f0e8");
      else paint.rect(at-1.6,mid-9.4,at+1.6,mid+9.4,.97,"#f2f0e8");
      const c=side<0?at-22:at+22;
      for(const t of [-1,1]){
        const px=x.dir==="v"?mid:c,pz=x.dir==="v"?c:mid;
        paint.flat(px,.98+t*.01,pz,24,2.6,"#f2f0e8",t*.6+(x.dir==="v"?Math.PI/2:0));
      }
    }
  }
}

function buildStreetNames(group){
  const cache=new Map(),counts={};
  for(const seg of ROADS.segs){
    const name=STREETS[seg.si][4];
    counts[seg.si]=(counts[seg.si]||0)+1;
    if(seg.len<200||counts[seg.si]%3!==2)continue;
    if(seg.xings.length)continue;
    let tex=cache.get(name);
    if(!tex){
      tex=canvasTexture(512,64,g=>{
        g.font="700 40px 'Bahnschrift','DIN Alternate','Arial Narrow',sans-serif";
        g.textAlign="center";
        g.textBaseline="middle";
        g.fillStyle="rgba(235,232,222,.82)";
        g.fillText(name.toUpperCase(),256,34,500);
      });
      cache.set(name,tex);
    }
    const m=new THREE.Mesh(new THREE.PlaneGeometry(112,14),new THREE.MeshLambertMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));
    const mid=STREET+seg.len/2;
    m.rotation.x=-Math.PI/2;
    if(seg.dir==="v")m.rotation.z=Math.PI/2;
    m.position.set(seg.A.x+seg.ux*mid+(seg.dir==="v"?9:0),1.1,seg.A.z+seg.uz*mid+(seg.dir==="h"?9:0));
    group.add(m);
  }
}

function crowdAt(station,edge,x0,x1,z0,z1,n){
  const people=[];
  for(let i=0;i<n;i++)people.push({x:sr(x0,x1),z:sr(z0,z1),color:spick(["#d8403a","#2f6fd6","#efe7d8","#2f9d62","#e6b52c","#4a5060","#d9779f","#7a4fb5"]),phase:srand()*6});
  CITY.crowds.push({station,edge,people,gone:0});
}

function buildStations(){
  const s=layer.solid;
  const platform=(x0,z0,x1,z1)=>{
    s.box((x0+x1)/2,0,(z0+z1)/2,x1-x0,4,z1-z0,"#a79f90",0,"#c3bcad");
    layer.paint.rect(x0+3,z0+2.5,x1-3,z0+4.5,4.2,"#e4bb2c");
    layer.paint.rect(x0+3,z1-4.5,x1-3,z1-2.5,4.2,"#e4bb2c");
  };
  const canopy=(x,z,w,d,color)=>{
    for(const dx of [-w/2+4,w/2-4])for(const dz of [-d/2+6,d/2-6])s.box(x+dx,4,z+dz,2,18,2,"#3d4a55");
    s.box(x,22,z,w,2.4,d,color);
    for(let i=-w/2+8;i<w/2-4;i+=12)s.box(x+i,24.4,z,1.4,1,d,"#d8d2c4");
  };
  platform(1842,1052,2218,1128);
  platform(1842,1154,2218,1246);
  platform(1842,1272,2218,1348);
  canopy(1885,1090,62,46,"#8d3f33");
  canopy(2178,1090,62,46,"#8d3f33");
  canopy(1885,1310,62,46,"#8d3f33");
  canopy(2178,1310,62,46,"#8d3f33");
  s.box(2030,4,1200,170,28,52,"#b9734d",0,"#565058");
  s.gable(2030,32,1200,174,56,14,"#6d3a35","#b9734d");
  windowsOn(2030,1200,170,52,6,2,12,{frame:"#efe5d0",gap:15,ww:6,wh:7});
  s.box(1922,4,1200,32,58,32,"#c4805a",0,"#4e4a50");
  s.cone(1922,62,1200,24,22,"#4d6a62",4,Math.PI/4);
  for(const f of faces(1922,1200,32,32)){
    wallQuad(layer.warm,f,0,42,15,15,"#ffffff",.5);
    wallQuad(s,f,0,48.5,1.6,7,"#2a2420",.9);
    wallQuad(s,f,3,48.5,7,1.6,"#2a2420",.9);
  }
  signQuad(layer.signs,16,2040,29,1227,92,10,0,1);
  signQuad(layer.signs,16,2040,29,1173,92,10,0,-1);
  crowdAt("central","p1",1910,2150,1056,1072,12);
  crowdAt("central","p2",1910,2150,1108,1124,12);
  crowdAt("central","p3",1910,2150,1276,1292,12);
  crowdAt("central","p4",1910,2150,1328,1344,12);

  s.rect(1704,928,2016,1028,.5,"#b6ab97");
  for(let x=1716;x<2010;x+=25)layer.paint.rect(x,930,x+1.4,966,.7,"#e8e6df");
  for(let x=1728;x<2000;x+=25)if(srand()<.7)CITY.parkSpots.push([x,948,Math.PI/2,srand()<.6?"#e6b52c":null]);
  for(let x=1712;x<2012;x+=36)CITY.trees.push([x,1010,.7]);
  for(let x=1730;x<2000;x+=60)CITY.lamps.push([x,985]);

  platform(2782,442,2858,738);
  canopy(2820,475,44,56,"#3f6b5a");
  canopy(2820,705,44,56,"#3f6b5a");
  s.box(2820,4,590,46,28,92,"#e0c9a0",0,"#6d5a4c");
  s.gable(2820,32,590,96,52,18,"#a5503a","#e0c9a0",Math.PI/2);
  windowsOn(2820,590,46,92,8,1,15,{frame:"#f6efdd",gap:16,ww:7,wh:9});
  signQuad(layer.signs,17,2820,24,636,42,6,0,1);
  signQuad(layer.signs,17,2843,26,590,70,9,1,0);
  signQuad(layer.signs,17,2797,26,590,70,9,-1,0);
  crowdAt("jardim","p5",2784,2795,500,660,10);
  crowdAt("jardim","p6",2845,2856,500,660,10);
}

function greenery(x0,z0,x1,z1,step,skip){
  for(let x=x0;x<x1;x+=step)for(let z=z0;z<z1;z+=step){
    const px=x+sr(-step*.3,step*.3),pz=z+sr(-step*.3,step*.3);
    if(srand()<.45||nearRail(px,pz,30)||onStreet(px,pz,6))continue;
    if(skip.some(r=>px>r[0]&&px<r[2]&&pz>r[1]&&pz<r[3]))continue;
    CITY.trees.push([px,pz,sr(.45,.85)]);
  }
}

function buildGrounds(){
  const s=layer.solid;
  greenery(1450,975,2590,1425,34,[[1780,1010,2280,1390],[1696,920,2024,1032],[1496,1316,1566,1372],[2446,1044,2516,1100]]);
  greenery(2482,176,3080,860,40,[[2740,400,2900,780]]);
  for(const [x,z] of [[1530,1345],[2482,1072],[2720,1100],[980,1270]]){
    s.box(x,0,z,44,18,28,"#c9bda4");
    s.gable(x,18,z,48,32,10,"#8d4535","#c9bda4");
    wallQuad(layer.warm,faces(x,z,44,28)[0],8,6,9,7,"#ffffff",.5);
    wallQuad(s,faces(x,z,44,28)[0],-10,0,7,12,"#4d3b2b",.6);
  }
  for(const x of [1848,1950,2016,2082,2212])for(const z of [1090,1310])CITY.lamps.push([x,z]);
  const colors=["#b0452f","#2d6f8f","#c98a1e","#4a7d46","#8a8f96"];
  for(let x=2520;x<2700;x+=46)for(const z of [1530,1568,1606]){
    if(srand()<.35||nearRail(x,z,38))continue;
    s.box(x,0,z,38,13,15,spick(colors));
    if(srand()<.3)s.box(x,13,z,38,13,15,spick(colors));
  }
  for(let i=0;i<60;i++){
    const x=sr(2500,3480),z=sr(1505,1760);
    if(nearRail(x,z,30)||(x>3030&&x<3420)||(x>2500&&x<2625&&z>1650))continue;
    const w=sr(7,16),h=sr(3,8),d=sr(7,12),color=spick(["#8a6a45","#9b7c52","#6d6a63","#5b4a39"]),a=sr(0,3);
    if(x<3445)s.box(x,0,z,w,h,d,color,a);
  }
}

function buildYard(){
  const s=layer.solid;
  const colors=["#b0452f","#2d6f8f","#c98a1e","#4a7d46","#8a8f96","#7a3b6d"];
  for(const z of [1600,1680]){
    s.box(3230,0,z,400,3,38,"#9b9588",0,"#aaa497");
    for(let x=3060;x<3130;x+=42){
      if(srand()<.2)continue;
      const color=spick(colors);
      CITY.yardStock.push({x,row:z,z:z+sr(-4,4),level:0,color});
      if(srand()<.35)CITY.yardStock.push({x,row:z,z,level:1,color:spick(colors)});
    }
  }
  for(const z of [1560,1640,1720]){
    s.box(3452,0,z,7,9,20,"#c23b30");
    s.box(3452,9,z,8,3,22,"#efe9dc");
  }
  block(2560,1700,92,60,0,2,"#b4664a");
  signQuad(layer.signs,19,2560,22,1730,70,9,0,1);
  for(let x=2680;x<2900;x+=44)s.cyl(x,0,1722,14,26,"#b8bcbc",14,"#8b9193");
  for(let x=3040;x<3440;x+=66)CITY.lamps.push([x,1752]);
  buildTruckGate();
}

function buildTruckGate(){
  const s=layer.solid,x=3470;
  s.rect(x-12,1494,x+12,1766,.3,"#4a4b50");
  for(const [z0,z1] of [[1479,1496],[1764,1781]])s.rect(x-12,z0,x+30,z1,1.38,"#4a4b50");
  for(const z of [1604,1668])s.rect(x-11,z,x+11,z+2,.34,"#d9b13b");
  s.box(x+18,0,1728,10,13,16,"#e4ddcb");
  s.box(x+18,13,1728,13,2,19,"#8d4535");
  wallQuad(layer.warm,faces(x+18,1728,10,16)[0],0,5,8,5,"#ffffff",.5);
  s.box(x-13,0,1756,3,11,3,"#33363b");
  for(const side of [-25,25])s.box(x+side,0,1764,2,34,2,"#33363b");
  signQuad(layer.signs,23,x,29,1764,50,9,0,1);
}

const clearOfGate=([x,z])=>!(x>3440&&x<3505&&(z>1466&&z<1500||z>1758&&z<1800));

function roofSign(b,index,cx,cy,cz,w,h){
  const u0=(index%2)*.5,u1=u0+.5,v1=1-Math.floor(index/2)*64/SIGN_HEIGHT,v0=v1-64/SIGN_HEIGHT;
  b.face([[cx-w/2,cy,cz+h/2],[cx+w/2,cy,cz+h/2],[cx+w/2,cy,cz-h/2],[cx-w/2,cy,cz-h/2]],"#ffffff",[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
}

function buildServices(){
  const s=layer.solid,paint=layer.paint;
  const bay=(x,z,w,d)=>{
    s.rect(x-w/2,z,x+w/2,z+d,.7,"#8b8a86");
    paint.rect(x-w/2+2,z+1,x-w/2+3.4,z+d,.9,"#e4bb2c");
    paint.rect(x+w/2-3.4,z+1,x+w/2-2,z+d,.9,"#e4bb2c");
  };
  bay(1495,1724,52,42);
  s.box(1495,0,1696,92,34,56,"#b23a2c",0,"#8d3128");
  s.box(1495,34,1724,94,3,3,"#e9ddc7");
  s.box(1495,34,1668,94,3,3,"#e9ddc7");
  for(const x of [1449,1541])s.box(x,34,1696,3,3,58,"#e9ddc7");
  roofSign(layer.signs,20,1486,34.6,1700,66,13);
  const fire=faces(1495,1696,92,56)[0];
  for(const off of [-22,22]){
    wallQuad(s,fire,off,0,34,22,"#e9e4da",.5);
    wallQuad(s,fire,off,0,30,20,"#4b2521",.8);
    for(let y=4;y<19;y+=4)wallQuad(s,fire,off,y,30,.8,"#7d3a32",1);
  }
  signQuad(layer.signs,20,1495,29,1724,64,9,0,1);
  s.box(1530,34,1680,18,27,18,"#b23a2c",0,"#e9ddc7");
  s.cone(1530,61,1680,14,10,"#5a2a24",4,Math.PI/4);

  bay(1860,626,40,40);
  s.box(1860,0,588,108,44,70,"#e8ecee",0,"#b9c2c8");
  const hosp=faces(1860,588,108,70)[0];
  windowsOn(1860,588,108,70,16,2,13,{frame:"#c9d4da",gap:16,ww:7,wh:7});
  wallQuad(s,hosp,0,0,28,13,"#37505f",.7);
  s.box(1860,18,629,40,2,12,"#1d5f8a");
  signQuad(layer.signs,21,1860,39,623,58,8.5,0,1);
  s.box(1860,44,588,26,1,26,"#ffffff");
  s.box(1860,45,588,20,.6,6,"#d8322a");
  s.box(1860,45,588,6,.6,20,"#d8322a");

  bay(1495,2019,44,27);
  s.box(1495,0,1994,92,30,50,"#d9dde3",0,"#3c5f94");
  s.box(1495,22,1994,93,6,51,"#1f4b86");
  const post=faces(1495,1994,92,50)[0];
  windowsOn(1495,1994,92,50,4,1,12,{frame:"#f2f4f6",gap:18,ww:8,wh:8});
  wallQuad(s,post,0,0,20,16,"#1c2c40",1);
  roofSign(layer.signs,22,1495,30.6,1994,66,13);
  signQuad(layer.signs,22,1495,25,2020.4,52,7.5,0,1);
  s.box(1530,30,1980,2,22,2,"#59616a");
  s.box(1530,52,1980,5,4,5,"#c3342b");
}

function buildParks(){
  const s=layer.solid,paint=layer.paint;
  const lawn=(x0,z0,x1,z1)=>{
    s.rect(x0,z0,x1,z1,.3,"#5f8a44");
    for(const f of [-1,1]){
      const a=Math.atan2((z1-z0)*f,x1-x0),len=Math.hypot(x1-x0,z1-z0)-8;
      s.flat((x0+x1)/2,.45+f*.01,(z0+z1)/2,len,12,"#c9b48c",a);
    }
    for(let x=x0+14;x<x1;x+=34){CITY.trees.push([x,z0+10,sr(.8,1.1)]);CITY.trees.push([x,z1-10,sr(.8,1.1)])}
    for(let z=z0+44;z<z1-30;z+=34){CITY.trees.push([x0+10,z,sr(.8,1.1)]);CITY.trees.push([x1-10,z,sr(.8,1.1)])}
    CITY.lamps.push([x0+55,(z0+z1)/2],[x1-55,(z0+z1)/2]);
  };
  lawn(696,476,924,664);
  lawn(1366,476,1624,664);
  s.cyl(810,0,570,30,4,"#cbbfa5",8,"#d9cdb2");
  for(let i=0;i<8;i++){const a=i*Math.PI/4;s.box(810+Math.cos(a)*24,4,570+Math.sin(a)*24,2.4,22,2.4,"#f1ead8")}
  s.cone(810,26,570,34,16,"#8d3f33",8);
  s.cyl(1495,0,570,32,5,"#bdb6a6",16,"#c9c2b2");
  s.cyl(1495,5,570,27,1,"#4f9fc4",16);
  s.cyl(1495,5,570,6,14,"#d5cfc0",10);
  s.cyl(1495,19,570,11,2,"#d5cfc0",12,"#6fb8d8");

  s.rect(1696,1836,2024,2044,.3,"#4f8f46");
  for(let i=0;i<8;i++)if(i%2)s.rect(1712+i*37,1852,1749+i*37,2028,.35,"#579b4d");
  const line=(x0,z0,x1,z1)=>paint.rect(x0,z0,x1,z1,.6,"#eef2e8");
  line(1712,1852,2008,1854);line(1712,2026,2008,2028);line(1712,1852,1714,2028);line(2006,1852,2008,2028);line(1859,1852,1861,2028);
  for(const x of [1712,1968]){line(x,1896,x+40,1898);line(x,1982,x+40,1984);line(x===1712?x+38:x,1896,x===1712?x+40:x+2,1984)}
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2;paint.flat(1860+Math.cos(a)*26,.62,1940+Math.sin(a)*26,7,1.8,"#eef2e8",a+Math.PI/2)}
  for(const x of [1706,2014]){
    s.box(x,0,1920,2,12,2,"#f4f4f0");s.box(x,0,1960,2,12,2,"#f4f4f0");s.box(x,12,1940,2,2,42,"#f4f4f0");
  }
  for(const x of [1704,2016])for(const z of [1844,2036]){s.box(x,0,z,3,56,3,"#59616a");s.box(x,56,z,9,6,5,"#e9ecef");CITY.lamps.push([x,z,58])}

  s.rect(996,1836,1294,2044,.3,"#8f8878");
  s.box(1140,0,1910,74,48,112,"#e9dfc8",0,"#8a4a3a");
  s.gable(1140,48,1910,116,80,30,"#9b4d38","#e9dfc8",Math.PI/2);
  s.box(1140,0,1976,32,92,32,"#efe6d0",0,"#d8cfb8");
  s.cone(1140,92,1976,23,44,"#8d4535",4,Math.PI/4);
  s.box(1140,134,1976,2,16,2,"#3a3430");
  s.box(1140,143,1976,10,2,2,"#3a3430");
  windowsOn(1140,1910,74,112,8,1,30,{frame:"#b9a98a",gap:22,ww:8,wh:20});
  wallQuad(s,faces(1140,1976,32,32)[0],0,0,14,26,"#6b4530",.8);
  wallQuad(layer.warm,faces(1140,1976,32,32)[0],0,58,12,14,"#ffffff",.6);
  for(const x of [1020,1045,1240,1270])for(const z of [1860,1915,1970,2025])CITY.trees.push([x,z,sr(.75,1)]);
  for(const x of [1085,1195])CITY.lamps.push([x,2025]);
}

function buildPort(group){
  const s=layer.solid;
  const water=new THREE.Mesh(new THREE.PlaneGeometry(344,170),new THREE.MeshLambertMaterial({color:"#2f6d86"}));
  water.rotation.x=-Math.PI/2;
  water.position.set(3330,.7,2200);
  water.receiveShadow=true;
  group.add(water);
  for(const [x,z,w,d] of [[3330,2112,356,8],[3330,2288,356,8],[3155,2200,8,184],[3505,2200,8,184]])s.box(x,0,z,w,4,d,"#8d877b");
  s.box(3250,0,2150,110,3.4,12,"#7a5c3e");
  s.box(3420,0,2250,110,3.4,12,"#7a5c3e");
  const boat=(x,z,a,c)=>{
    s.box(x,.7,z,56,7,18,c,a,"#d8d2c4");
    s.box(x-Math.cos(a)*10,7.7,z-Math.sin(a)*10,18,9,12,"#eceff1",a);
    s.box(x+Math.cos(a)*14,7.7,z+Math.sin(a)*14,1.4,22,1.4,"#555a60");
  };
  boat(3250,2176,0,"#b0392f");
  boat(3400,2222,Math.PI,"#2a557f");
  signQuad(layer.signs,18,3250,26,2100,90,12,0,-1);
}

function buildMargins(){
  const s=layer.solid;
  for(let i=0;i<1400;i++){
    const x=sr(-1500,W+1500),z=sr(-1500,H+1500);
    if(x>-MARGIN&&x<W+MARGIN&&z>-MARGIN&&z<H+MARGIN)continue;
    CITY.trees.push([x,z,sr(.9,1.8)]);
  }
  for(let i=0;i<700;i++)fillSpot(sr(-MARGIN,W+MARGIN),sr(-MARGIN,H+MARGIN));
}

function buildStreetFurniture(){
  for(const seg of ROADS.segs){
    let side=1,k=0;
    for(let d=STREET+16;d<seg.len+STREET-10;d+=34){
      const x=seg.A.x+seg.ux*d,z=seg.A.z+seg.uz*d;
      if(seg.xings.some(q=>d-STREET>q.s0-22&&d-STREET<q.s1+22))continue;
      if(k%3===0){
        side*=-1;
        CITY.lamps.push([x-seg.uz*side*23,z+seg.ux*side*23]);
      }else for(const s of [-1,1]){
        const tx=x-seg.uz*s*33,tz=z+seg.ux*s*33;
        if(srand()<.34&&!nearRail(tx,tz,28)&&!reserved(tx-6,tz-6,tx+6,tz+6))CITY.trees.push([tx,tz,sr(.55,.8)]);
      }
      k++;
    }
  }
}

function instanceTrees(group){
  const trunk=new Builder();
  trunk.cyl(0,0,0,1.6,9,"#5d432c",6);
  const crown=new THREE.IcosahedronGeometry(9,1),small=new THREE.IcosahedronGeometry(9,0);
  const count=CITY.trees.length;
  const trunks=new THREE.InstancedMesh(trunk.geometry(),GFX.solid,count);
  const crowns=new THREE.InstancedMesh(crown,new THREE.MeshLambertMaterial({flatShading:true}),count);
  const tops=new THREE.InstancedMesh(small,new THREE.MeshLambertMaterial({flatShading:true}),count);
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),sc=new THREE.Vector3(),color=new THREE.Color();
  const greens=["#3f6b32","#4f7d38","#35602f","#5b8a3c","#47753f","#6a8f3a","#2f5a35"];
  CITY.trees.forEach(([x,z,k],i)=>{
    e.set(0,srand()*6,0);
    q.setFromEuler(e);
    m.compose(v.set(x,0,z),q,sc.set(k,k,k));
    trunks.setMatrixAt(i,m);
    m.compose(v.set(x,14*k,z),q,sc.set(k,k*.85,k));
    crowns.setMatrixAt(i,m);
    const g=spick(greens);
    crowns.setColorAt(i,color.set(g));
    m.compose(v.set(x+3*k,20*k,z-2*k),q,sc.set(k*.62,k*.62,k*.62));
    tops.setMatrixAt(i,m);
    tops.setColorAt(i,color.set(g).multiplyScalar(1.18));
  });
  for(const mesh of [trunks,crowns,tops]){
    mesh.castShadow=mesh!==trunks;
    mesh.receiveShadow=true;
    mesh.frustumCulled=false;
    group.add(mesh);
  }
}

function instanceLamps(group){
  const post=new Builder();
  post.box(0,0,0,1.4,23,1.4,"#2f343a");
  post.box(0,23,0,5,2,5,"#2f343a");
  const bulb=new THREE.SphereGeometry(2,8,6);
  const list=CITY.lamps,n=list.length;
  const posts=new THREE.InstancedMesh(post.geometry(),GFX.solid,n);
  const bulbs=new THREE.InstancedMesh(bulb,litMaterial("#d8d4c6","#ffcf7a"),n);
  const pool=new THREE.PlaneGeometry(92,92);
  pool.rotateX(-Math.PI/2);
  const poolMat=new THREE.MeshBasicMaterial({map:GFX.glowTexture,color:"#ffb65c",transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
  const pools=new THREE.InstancedMesh(pool,poolMat,n);
  const m=new THREE.Matrix4(),points=[];
  list.forEach(([x,z,h],i)=>{
    const y=h||22;
    m.makeTranslation(x,0,z);
    posts.setMatrixAt(i,m);
    m.makeTranslation(x,y+(h?3:0),z);
    bulbs.setMatrixAt(i,m);
    m.makeTranslation(x,1.7+(i%7)*.04,z);
    pools.setMatrixAt(i,m);
    points.push(x,y+1,z);
  });
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  const haloMat=new THREE.PointsMaterial({map:GFX.glowTexture,color:"#ffd08a",size:34,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
  const halo=new THREE.Points(geo,haloMat);
  addGlow(pools,poolMat,.5);
  addGlow(halo,haloMat,.85);
  for(const o of [posts,bulbs,pools,halo]){o.frustumCulled=false;group.add(o)}
}

function buildCity(){
  const group=new THREE.Group();
  buildSignAtlas();
  Object.assign(layer,{solid:new Builder(),paint:new Builder(),signs:new Builder(),warm:new Builder(),amber:new Builder(),cool:new Builder(),dark:new Builder()});
  buildGroundAndStreets();
  buildStations();
  buildGrounds();
  buildYard();
  buildParks();
  buildServices();
  buildStreetFurniture();
  fillCells();
  buildPort(group);
  buildMargins();
  const signMat=new THREE.MeshLambertMaterial({map:signAtlas,emissive:"#ffffff",emissiveMap:signAtlas,emissiveIntensity:0});
  GFX.emitters.push(signMat);
  group.add(
    layer.solid.mesh(GFX.solid,true),
    layer.paint.mesh(GFX.solid,false),
    layer.signs.mesh(signMat,false),
    layer.warm.mesh(litMaterial("#53616b","#ffc466"),false,false),
    layer.amber.mesh(litMaterial("#4d5961","#ff9d45"),false,false),
    layer.cool.mesh(litMaterial("#5a6b7a","#cfe6ff"),false,false),
    layer.dark.mesh(new THREE.MeshLambertMaterial({color:"#40515f"}),false)
  );
  buildStreetNames(group);
  CITY.trees=CITY.trees.filter(clearOfGate);
  CITY.lamps=CITY.lamps.filter(clearOfGate);
  instanceTrees(group);
  instanceLamps(group);
  GFX.scene.add(group);
}
