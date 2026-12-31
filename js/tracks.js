"use strict";
const RAILVIEW={signals:{},switches:{},reserved:{},planned:{},gates:{}};

function buildTracks(){
  const s=new Builder();
  const lines=[...Object.values(E),...STUBS,...DECO];
  for(const e of lines)s.ribbon(e.pts,0,24,.8,"#6e655a");
  for(const e of lines)for(let d=4;d<e.len;d+=8.5){
    const p=pointAt(e,d);
    s.flat(p.x,1.3,p.z,2.8,17,"#4a3828",p.a);
  }
  for(const e of lines)for(const off of [-4.6,4.6]){
    s.ribbon(e.pts,off,2.6,1.9,"#5b5048");
    s.ribbon(e.pts,off,1.3,2.5,"#c3c8cc");
  }
  for(const x of CROSSINGS){
    const seen=[];
    for(const h of x.hits){
      const p=pointAt(E[h.edge],h.d),v=x.dir==="v"?p.z:p.x;
      if(seen.some(o=>Math.abs(o-v)<12))continue;
      seen.push(v);
    }
    const lo=Math.min(...seen)-13,hi=Math.max(...seen)+13;
    const half=STREET-1;
    const [x0,x1,z0,z1]=x.dir==="v"?[x.c-half,x.c+half,lo,hi]:[lo,hi,x.c-half,x.c+half];
    s.rect(x0,z0,x1,z1,2.2,"#333237");
    for(const h of x.hits)for(const off of [-4.6,4.6]){
      const e=E[h.edge],pts=[];
      for(let d=h.d-60;d<=h.d+60;d+=6){
        const p=pointAt(e,d);
        if((x.dir==="v"?Math.abs(p.x-x.c):Math.abs(p.z-x.c))<=half)pts.push([p.x,p.z]);
      }
      if(pts.length>1)s.ribbon(pts,off,1.5,2.45,"#d3d8dc");
    }
    const edge=(a,b)=>x.dir==="v"?s.rect(x.c-half,a,x.c+half,b,2.5,"#e4bb2c"):s.rect(a,x.c-half,b,x.c+half,2.5,"#e4bb2c");
    edge(lo,lo+1.6);
    edge(hi-1.6,hi);
  }
  GFX.scene.add(s.mesh(GFX.solid,false));
}

function overlayRibbon(pts,width,y,color,opacity){
  const b=new Builder();
  b.ribbon(pts,0,width,y,"#ffffff");
  const m=new THREE.Mesh(b.geometry(),new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,fog:false}));
  m.visible=false;
  m.renderOrder=2;
  GFX.scene.add(m);
  return m;
}

function buildRouteMarks(){
  for(const id in E){
    RAILVIEW.reserved[id]=overlayRibbon(E[id].pts,7,3.2,"#4dff9c",.6);
    RAILVIEW.planned[id]=overlayRibbon(E[id].pts,3.4,3.5,"#ffd23f",.95);
  }
  for(const k in N){
    const n=N[k];
    if(!n.sw)continue;
    RAILVIEW.switches[k]=n.sw.b.map(id=>{
      const e=E[id],pts=[];
      for(let d=0;d<=Math.min(56,e.len);d+=7){
        const p=pointAt(e,e.a===k?d:e.len-d);
        pts.push([p.x,p.z]);
      }
      return overlayRibbon(pts,9,3.4,"#ffb21b",.85);
    });
  }
}

function buildSignals(){
  const post=new Builder();
  post.box(0,0,0,2.2,24,2.2,"#2b3036");
  post.box(0,24,0,7,14,6,"#15181b");
  const postGeo=post.geometry(),ball=new THREE.SphereGeometry(2.4,10,8);
  for(const id in SIGS){
    const sig=SIGS[id],g=new THREE.Group();
    const mesh=new THREE.Mesh(postGeo,GFX.solid);
    mesh.castShadow=true;
    g.add(mesh);
    const red=new THREE.Mesh(ball,new THREE.MeshBasicMaterial({color:"#ff3b30"}));
    const green=new THREE.Mesh(ball,new THREE.MeshBasicMaterial({color:"#16351f"}));
    red.position.set(0,34,0);
    green.position.set(0,28,0);
    for(const lamp of [red,green])g.add(lamp);
    const face=[];
    for(const dx of [-3.8,3.8]){
      const r2=new THREE.Mesh(ball,red.material),g2=new THREE.Mesh(ball,green.material);
      r2.position.set(dx,34,0);g2.position.set(dx,28,0);
      r2.scale.setScalar(.7);g2.scale.setScalar(.7);
      face.push(r2,g2);
    }
    for(const f of face)g.add(f);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:GFX.glowTexture,color:"#ff3b30",transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.5}));
    halo.scale.set(34,34,1);
    halo.position.set(0,31,0);
    g.add(halo);
    g.position.set(sig.x,0,sig.z);
    g.rotation.y=-sig.a;
    GFX.scene.add(g);
    RAILVIEW.signals[id]={red,green,halo,open:null};
  }
}

function buildGates(){
  const ball=new THREE.SphereGeometry(2.6,10,8);
  const post=new Builder();
  post.box(0,0,0,3,26,3,"#d7d9dc");
  post.box(0,0,0,7,8,7,"#3a3f45");
  post.flat(0,31,0,16,2.6,"#f4f4f0",.7);
  post.flat(0,31.1,0,16,2.6,"#f4f4f0",-.7);
  post.box(0,24,0,4,5,13,"#17191c");
  const postGeo=post.geometry();
  const armB=new Builder();
  const len=ROAD*2+4;
  for(let i=0;i<len;i+=7)armB.box(i+Math.min(7,len-i)/2,-1.6,0,Math.min(7,len-i),3.2,2.6,Math.floor(i/7)%2?"#f4f4f0":"#e23428");
  armB.box(-7,-3,0,9,6,4,"#4a4f56");
  const armGeo=armB.geometry();
  for(const x of CROSSINGS){
    const parts=[];
    for(const side of [-1,1]){
      const along=side<0?x.v0-23:x.v1+23;
      const lane=side<0?(x.dir==="v"?-1:1):(x.dir==="v"?1:-1);
      const curb=x.c+lane*(ROAD+3);
      const px=x.dir==="v"?curb:along,pz=x.dir==="v"?along:curb;
      const base=new THREE.Group();
      base.position.set(px,0,pz);
      base.rotation.y=x.dir==="v"?(lane<0?0:Math.PI):(lane<0?-Math.PI/2:Math.PI/2);
      const p=new THREE.Mesh(postGeo,GFX.solid);
      p.castShadow=true;
      base.add(p);
      const arm=new THREE.Mesh(armGeo,GFX.solid);
      arm.position.set(0,12,0);
      arm.rotation.z=1.42;
      arm.castShadow=true;
      base.add(arm);
      const lamps=[-4.4,4.4].map(dz=>{
        const l=new THREE.Mesh(ball,new THREE.MeshBasicMaterial({color:"#3a1210"}));
        l.position.set(0,28,dz);
        base.add(l);
        return l;
      });
      const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:GFX.glowTexture,color:"#ff2a1a",transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
      halo.scale.set(46,46,1);
      halo.position.set(0,29,0);
      halo.visible=false;
      base.add(halo);
      GFX.scene.add(base);
      parts.push({arm,lamps,halo});
    }
    RAILVIEW.gates[x.id]=parts;
  }
}

function updateRailView(time,selected){
  const planned=new Set();
  const sel=selected&&trainById(selected);
  if(sel&&S.assist&&!sel.crash){
    const p=plan(sel);
    if(p)for(const id of p.edges)planned.add(id);
  }
  for(const id in E){
    RAILVIEW.reserved[id].visible=!!S.resE[id];
    RAILVIEW.planned[id].visible=planned.has(id);
  }
  for(const k in RAILVIEW.switches)RAILVIEW.switches[k].forEach((m,i)=>m.visible=S.sw[k]===i);
  const blink=Math.floor(time*2.6)%2;
  for(const id in RAILVIEW.signals){
    const v=RAILVIEW.signals[id];
    const open=!!(S.sig[id]||S.passing[id]);
    if(v.open===open)continue;
    v.open=open;
    v.red.material.color.set(open?"#3a1412":"#ff3b30");
    v.green.material.color.set(open?"#37f07f":"#16351f");
    v.halo.material.color.set(open?"#37f07f":"#ff3b30");
    v.halo.position.y=open?28:34;
  }
  for(const x of CROSSINGS){
    const st=S.xing[x.id],ease=st.t*st.t*(3-2*st.t);
    for(const g of RAILVIEW.gates[x.id]){
      const delayed=Math.max(0,Math.min(1,(ease-.18)/.82));
      g.arm.rotation.z=(1-delayed)*1.42;
      g.lamps.forEach((l,i)=>l.material.color.set(st.on&&i===blink?"#ff2a1a":"#3a1210"));
      g.halo.visible=st.on;
      g.halo.position.z=blink?4.4:-4.4;
    }
  }
}
