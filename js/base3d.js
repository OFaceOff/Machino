"use strict";
const RGB=new Map();
function rgb(c){
  let v=RGB.get(c);
  if(!v){const k=new THREE.Color(c);v=[k.r,k.g,k.b];RGB.set(c,v)}
  return v;
}

let seed=20261;
function srand(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646}
const sr=(a,b)=>a+srand()*(b-a);
const spick=a=>a[Math.floor(srand()*a.length)];

class Builder{
  constructor(){this.pos=[];this.nor=[];this.col=[];this.uv=[];this.idx=[];this.n=0}
  face(pts,color,uvs){
    const a=pts[0],b=pts[1],c=pts[2];
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const l=Math.hypot(nx,ny,nz)||1;
    nx/=l;ny/=l;nz/=l;
    const k=rgb(color);
    pts.forEach((p,i)=>{
      this.pos.push(p[0],p[1],p[2]);
      this.nor.push(nx,ny,nz);
      this.col.push(k[0],k[1],k[2]);
      const t=uvs?uvs[i]:[0,0];
      this.uv.push(t[0],t[1]);
    });
    for(let i=1;i<pts.length-1;i++)this.idx.push(this.n,this.n+i,this.n+i+1);
    this.n+=pts.length;
  }
  corners(x,z,w,d,a){
    const c=Math.cos(a),s=Math.sin(a),hw=w/2,hd=d/2;
    return [[-hw,-hd],[-hw,hd],[hw,hd],[hw,-hd]].map(([u,v])=>[x+u*c-v*s,z+u*s+v*c]);
  }
  box(x,y,z,w,h,d,color,a=0,top){
    const p=this.corners(x,z,w,d,a),y1=y+h;
    this.face(p.map(q=>[q[0],y1,q[1]]),top||color);
    for(let i=0;i<4;i++){
      const q=p[i],r=p[(i+1)%4];
      this.face([[q[0],y,q[1]],[r[0],y,r[1]],[r[0],y1,r[1]],[q[0],y1,q[1]]],color);
    }
  }
  flat(x,y,z,w,d,color,a=0){
    this.face(this.corners(x,z,w,d,a).map(q=>[q[0],y,q[1]]),color);
  }
  rect(x0,z0,x1,z1,y,color){
    this.face([[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]],color);
  }
  ribbon(pts,off,width,y,color){
    const sides=pts.map((p,i)=>{
      const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
      const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;
      return [[p[0]+nx*(off-width/2),y,p[1]+nz*(off-width/2)],[p[0]+nx*(off+width/2),y,p[1]+nz*(off+width/2)]];
    });
    for(let i=0;i<sides.length-1;i++)this.face([sides[i][0],sides[i][1],sides[i+1][1],sides[i+1][0]],color);
  }
  cyl(x,y,z,r,h,color,seg=10,top){
    const ring=[];
    for(let i=0;i<seg;i++){const a=-i/seg*Math.PI*2;ring.push([x+Math.cos(a)*r,z+Math.sin(a)*r])}
    for(let i=0;i<seg;i++){
      const p=ring[i],q=ring[(i+1)%seg];
      this.face([[p[0],y,p[1]],[q[0],y,q[1]],[q[0],y+h,q[1]],[p[0],y+h,p[1]]],color);
    }
    this.face(ring.map(p=>[p[0],y+h,p[1]]),top||color);
  }
  cone(x,y,z,r,h,color,seg=10,phase=0){
    for(let i=0;i<seg;i++){
      const a=phase-i/seg*Math.PI*2,b=phase-(i+1)/seg*Math.PI*2;
      this.face([[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],[x,y+h,z]],color);
    }
  }
  tube(x,y,z,r,len,color,a=0,seg=10){
    const c=Math.cos(a),s=Math.sin(a),h=len/2;
    const at=(u,t)=>{const v=Math.cos(t)*r;return [x+u*c-v*s,y+Math.sin(t)*r,z+u*s+v*c]};
    const front=[],back=[];
    for(let i=0;i<seg;i++){
      const t0=i/seg*Math.PI*2,t1=(i+1)/seg*Math.PI*2;
      this.face([at(-h,t0),at(h,t0),at(h,t1),at(-h,t1)],color);
      front.push(at(h,t0));
      back.push(at(-h,t0));
    }
    this.face(front.reverse(),color);
    this.face(back,color);
  }
  gable(x,y,z,w,d,h,roof,wall,a=0){
    const p=this.corners(x,z,w,d,a);
    const c=Math.cos(a),s=Math.sin(a);
    const r0=[x-w/2*c,y+h,z-w/2*s],r1=[x+w/2*c,y+h,z+w/2*s];
    const q=p.map(v=>[v[0],y,v[1]]);
    this.face([q[1],q[2],r1,r0],roof);
    this.face([q[3],q[0],r0,r1],roof);
    this.face([q[0],q[1],r0],wall);
    this.face([q[2],q[3],r1],wall);
  }
  geometry(){
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(this.pos,3));
    g.setAttribute("normal",new THREE.Float32BufferAttribute(this.nor,3));
    g.setAttribute("color",new THREE.Float32BufferAttribute(this.col,3));
    g.setAttribute("uv",new THREE.Float32BufferAttribute(this.uv,2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
  mesh(material,cast,receive=true){
    const m=new THREE.Mesh(this.geometry(),material);
    m.castShadow=!!cast;
    m.receiveShadow=receive;
    return m;
  }
}

function canvasTexture(w,h,paint){
  const c=document.createElement("canvas");
  c.width=w;c.height=h;
  paint(c.getContext("2d"),w,h);
  const t=new THREE.CanvasTexture(c);
  t.anisotropy=8;
  return t;
}

const GFX={};

function setupGraphics(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(1.75,window.devicePixelRatio||1));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color("#8fa6b8");
  scene.fog=new THREE.Fog("#8fa6b8",4200,9500);
  const camera=new THREE.PerspectiveCamera(34,1.6,20,16000);
  const hemi=new THREE.HemisphereLight("#dfeaff","#6a6550",.62);
  const sun=new THREE.DirectionalLight("#fff0d4",.8);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-.0006;
  sun.shadow.normalBias=1.2;
  scene.add(hemi,sun,sun.target);
  const glowTexture=canvasTexture(128,128,g=>{
    const r=g.createRadialGradient(64,64,2,64,64,62);
    r.addColorStop(0,"rgba(255,255,255,1)");
    r.addColorStop(.35,"rgba(255,255,255,.45)");
    r.addColorStop(1,"rgba(255,255,255,0)");
    g.fillStyle=r;
    g.fillRect(0,0,128,128);
  });
  Object.assign(GFX,{renderer,scene,camera,hemi,sun,glowTexture,
    solid:new THREE.MeshLambertMaterial({vertexColors:true}),
    basic:new THREE.MeshBasicMaterial({vertexColors:true}),
    night:0,glows:[],emitters:[],nightOnly:[]});
  return GFX;
}

function litMaterial(glassColor,glow){
  const m=new THREE.MeshLambertMaterial({color:glassColor,emissive:glow,emissiveIntensity:0});
  GFX.emitters.push(m);
  return m;
}

const LIGHT_KEYS=[
  {p:0,sun:"#fff3da",si:.82,sky:"#dcebff",ground:"#6d6852",hi:.62,bg:"#a9c4d6"},
  {p:.5,sun:"#ffae62",si:.78,sky:"#e3b3a6",ground:"#54402f",hi:.6,bg:"#b98a83"},
  {p:1,sun:"#8aa2e6",si:.36,sky:"#6c80bb",ground:"#2b3148",hi:.76,bg:"#141b30"}
];

function setDaylight(p){
  if(Math.abs(p-GFX.night)<.004&&GFX.lit)return;
  GFX.night=p;
  GFX.lit=true;
  const i=p<.5?0:1,a=LIGHT_KEYS[i],b=LIGHT_KEYS[i+1],t=(p-a.p)/(b.p-a.p);
  const mix=(k,target)=>target.set(a[k]).lerp(new THREE.Color(b[k]),t);
  mix("sun",GFX.sun.color);
  mix("sky",GFX.hemi.color);
  mix("ground",GFX.hemi.groundColor);
  mix("bg",GFX.scene.background);
  GFX.scene.fog.color.copy(GFX.scene.background);
  GFX.sun.intensity=a.si+(b.si-a.si)*t;
  GFX.hemi.intensity=a.hi+(b.hi-a.hi)*t;
  const glow=Math.max(0,Math.min(1,(p-.25)/.6));
  for(const m of GFX.emitters)m.emissiveIntensity=glow;
  for(const g of GFX.glows){g.material.opacity=glow*g.base;g.object.visible=glow>.02}
  for(const o of GFX.nightOnly)o.visible=glow>.15;
}

function addGlow(object,material,base){
  GFX.glows.push({object,material,base});
  material.opacity=0;
  object.visible=false;
}
