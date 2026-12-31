"use strict";
const W=3600,H=2400,MARGIN=560;
const TL=38,TG=3,TW=14;
const ROAD=20,WALK=14,STREET=ROAD+WALK;

const MAPS={vale:VALLEY_MAP,lagoa:LAKE_MAP};
const MAP_ID=(()=>{
  let id="";
  if(typeof location!=="undefined"){const m=/[#&]map=(\w+)/.exec(location.hash||"");if(m)id=m[1]}
  if(!MAPS[id])try{id=JSON.parse(localStorage.getItem("machino-settings")||"{}").map}catch(e){}
  return MAPS[id]?id:"vale";
})();
const MAP=MAPS[MAP_ID];
const N=MAP.nodes,EDGE_DEFS=MAP.edges,SIG_DEFS=MAP.signals;
const PORTALS=MAP.portals,DESTS=MAP.dests,STATIONS=MAP.stations,STREETS=MAP.streets;

const E={},ADJ={};

function makeLine(x1,z1,x2,z2,c){
  const pts=[];
  const n=c?48:Math.max(2,Math.ceil(Math.hypot(x2-x1,z2-z1)/10));
  for(let i=0;i<=n;i++){
    const t=i/n,u=1-t;
    if(c)pts.push([u*u*u*x1+3*u*u*t*c[0]+3*u*t*t*c[2]+t*t*t*x2,u*u*u*z1+3*u*u*t*c[1]+3*u*t*t*c[3]+t*t*t*z2]);
    else pts.push([x1+(x2-x1)*t,z1+(z2-z1)*t]);
  }
  const cum=[0];
  for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  return {pts,cum,len:cum[cum.length-1]};
}

for(const [id,a,b,c,kind,name,station] of EDGE_DEFS){
  E[id]=Object.assign(makeLine(N[a].x,N[a].z,N[b].x,N[b].z,c),{id,a,b,kind:kind||"track",name:name||"",station:station||""});
  (ADJ[a]=ADJ[a]||[]).push(id);
  (ADJ[b]=ADJ[b]||[]).push(id);
}

const STUBS=Object.values(PORTALS).map(({node})=>{
  const {x,z}=N[node];
  const out=x<=0?[x-MARGIN,z,x,z]:x>=W?[x,z,x+MARGIN,z]:z<=0?[x,z-MARGIN,x,z]:[x,z,x,z+MARGIN];
  return makeLine(...out);
});

const DECO=(MAP.deco||[]).map(([x1,z1,x2,z2,c])=>makeLine(x1,z1,x2,z2,c));

function pointAt(edge,d){
  const {pts,cum}=edge;
  d=Math.max(0,Math.min(edge.len,d));
  let lo=0,hi=cum.length-1;
  while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=d)lo=m;else hi=m}
  const span=cum[hi]-cum[lo]||1,t=(d-cum[lo])/span;
  const x1=pts[lo][0],z1=pts[lo][1],x2=pts[hi][0],z2=pts[hi][1];
  return {x:x1+(x2-x1)*t,z:z1+(z2-z1)*t,a:Math.atan2(z2-z1,x2-x1)};
}

const SIGS={},SIG_AT={};
for(const [id,edge,node] of SIG_DEFS){
  const e=E[edge],fwd=e.b===node,p=pointAt(e,fwd?e.len-10:10),a=fwd?p.a:p.a+Math.PI;
  SIGS[id]={id,edge,node,a,x:p.x-Math.sin(a)*16,z:p.z+Math.cos(a)*16};
  SIG_AT[edge+":"+node]=SIGS[id];
}

const CROSSINGS=[],XHITS={};
STREETS.forEach(([dir,c,a,b,name],si)=>{
  const hits=[];
  for(const id in E){
    const {pts,cum}=E[id];
    for(let i=0;i<pts.length-1;i++){
      const u=(dir==="v"?pts[i][0]:pts[i][1])-c,w=(dir==="v"?pts[i+1][0]:pts[i+1][1])-c;
      if(!((u<=0&&w>0)||(u>0&&w<=0)))continue;
      const t=u/(u-w);
      const v=dir==="v"?pts[i][1]+(pts[i+1][1]-pts[i][1])*t:pts[i][0]+(pts[i+1][0]-pts[i][0])*t;
      if(v>a&&v<b)hits.push({edge:id,d:cum[i]+(cum[i+1]-cum[i])*t,v});
    }
  }
  hits.sort((p,q)=>p.v-q.v);
  let group=null;
  for(const h of hits){
    if(!group||h.v-group.v1>110){
      group={id:"X"+(CROSSINGS.length+1),st:si,name,dir,c,v0:h.v,v1:h.v,hits:[]};
      CROSSINGS.push(group);
    }
    group.v1=h.v;
    group.hits.push(h);
    (XHITS[h.edge]=XHITS[h.edge]||[]).push({c:group.id,d:h.d});
  }
});
for(const x of CROSSINGS){
  const mid=(x.v0+x.v1)/2;
  x.x=x.dir==="v"?x.c:mid;
  x.z=x.dir==="v"?mid:x.c;
}
