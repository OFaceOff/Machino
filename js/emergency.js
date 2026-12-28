"use strict";
const BASES={
  fire:{x:1495,z:1745,street:1800,half:19,speed:118},
  ambulance:{x:1860,z:648,street:700,half:15,speed:128}
};
const RESCUE={units:{},run:null,wait:15,turn:0};
const CURB_OFFSET=2;

function parkUnit(kind){
  const b=BASES[kind];
  return {kind,x:b.x,z:b.z,a:Math.PI/2,v:0,d:0,route:null,moving:false,crew:[]};
}

function resetRescue(){
  RESCUE.units={fire:parkUnit("fire"),ambulance:parkUnit("ambulance")};
  RESCUE.run=null;
  RESCUE.wait=15;
  RESCUE.turn=0;
  PRIORITY.on=false;
  PRIORITY.park=null;
}

function frontStreet(x,z,face){
  let best=null;
  for(const [dir,c,a,b,name] of STREETS){
    if(dir!=="h"||x<a+STREET+12||x>b-STREET-12)continue;
    const gap=(c-z)*face;
    if(gap>0&&gap<150&&(!best||gap<best.gap))best={x,z:c,gap,name};
  }
  return best;
}

const segmentAt=(x,z)=>ROADS.segs.find(s=>s.dir==="h"&&s.A.z===z&&x>=s.A.x&&x<=s.B.x);

function nodePath(from,to){
  const dist=new Map([[from,0]]),prev=new Map(),open=[from];
  while(open.length){
    open.sort((a,b)=>dist.get(a)-dist.get(b));
    const n=open.shift();
    if(n===to)break;
    for(const seg of n.arms){
      const m=seg.A===n?seg.B:seg.A,d=dist.get(n)+seg.len+2*STREET+seg.xings.length*160;
      if(!dist.has(m)||d<dist.get(m)){dist.set(m,d);prev.set(m,n);open.push(m)}
    }
  }
  if(!dist.has(to))return null;
  const path=[to];
  while(path[0]!==from)path.unshift(prev.get(path[0]));
  return {path,len:dist.get(to)};
}

function streetPoints(a,b){
  const s=segmentAt(a.x,a.z),t=segmentAt(b.x,b.z);
  if(!s||!t)return null;
  if(s===t)return [a,b];
  let best=null;
  for(const n of [s.A,s.B])for(const m of [t.A,t.B]){
    const p=nodePath(n,m);
    if(!p)continue;
    const len=p.len+Math.abs(n.x-a.x)+Math.abs(m.x-b.x);
    if(!best||len<best.len)best={len,path:p.path};
  }
  return best&&[a,...best.path.map(n=>({x:n.x,z:n.z})),b];
}

function laneShift(points){
  const clean=points.filter((p,i)=>!i||Math.hypot(p.x-points[i-1].x,p.z-points[i-1].z)>1);
  const legs=[];
  for(let i=0;i<clean.length-1;i++){
    const p=clean[i],q=clean[i+1],l=Math.hypot(q.x-p.x,q.z-p.z),dx=(q.x-p.x)/l,dz=(q.z-p.z)/l;
    legs.push({p,q,dx,dz,ox:-dz*CURB_OFFSET,oz:dx*CURB_OFFSET});
  }
  const out=[{x:legs[0].p.x+legs[0].ox,z:legs[0].p.z+legs[0].oz}];
  for(let i=1;i<legs.length;i++){
    const a=legs[i-1],b=legs[i],n=a.q;
    const turn=Math.abs(a.dx*b.dz-a.dz*b.dx)>.5;
    out.push(turn?{x:n.x+a.ox+b.ox,z:n.z+a.oz+b.oz,turn:true}:{x:n.x+b.ox,z:n.z+b.oz});
  }
  const last=legs[legs.length-1];
  out.push({x:last.q.x+last.ox,z:last.q.z+last.oz});
  return out;
}

function makeRoute(points){
  const pts=[[points[0].x,points[0].z]],slow=[];
  const add=(x,z)=>pts.push([x,z]);
  let run=0;
  for(let i=1;i<points.length;i++){
    const c=points[i];
    if(!c.turn||i===points.length-1){add(c.x,c.z);continue}
    const p=points[i-1],n=points[i+1];
    const before=Math.hypot(c.x-p.x,c.z-p.z),after=Math.hypot(n.x-c.x,n.z-c.z),r=Math.min(22,before*.5,after*.5);
    const x0=c.x+(p.x-c.x)/before*r,z0=c.z+(p.z-c.z)/before*r,x2=c.x+(n.x-c.x)/after*r,z2=c.z+(n.z-c.z)/after*r;
    add(x0,z0);
    const from=pts.length-1;
    for(let k=1;k<=8;k++){
      const u=k/8,v=1-u;
      add(v*v*x0+2*v*u*c.x+u*u*x2,v*v*z0+2*v*u*c.z+u*u*z2);
    }
    slow.push(from);
  }
  const cum=[0];
  for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  run=cum[cum.length-1];
  const route={pts,cum,len:run,slow:slow.map(i=>[cum[i],cum[i+8]]),xings:[]};
  for(const x of CROSSINGS){
    let d0=null,d1=null;
    for(let d=0;d<=route.len;d+=4){
      const p=pointAt(route,d),across=x.dir==="v"?p.x-x.c:p.z-x.c,along=x.dir==="v"?p.z:p.x;
      const inside=Math.abs(across)<ROAD&&along>x.v0-26&&along<x.v1+26;
      if(inside){if(d0===null)d0=d;d1=d}
      else if(d0!==null){route.xings.push({c:x.id,d0,d1});d0=null}
    }
    if(d0!==null)route.xings.push({c:x.id,d0,d1});
  }
  return route;
}

function routeBetween(kind,site,back){
  const b=BASES[kind],base={x:b.x,z:b.street},stop={x:site.stopX,z:site.street};
  const street=streetPoints(back?stop:base,back?base:stop);
  if(!street)return null;
  const lane=laneShift(street),door={x:b.x,z:b.z};
  if(back){
    const end=lane[lane.length-1];
    end.x=b.x;
    end.turn=true;
    lane.push(door);
  }else{
    lane[0].x=b.x;
    lane[0].turn=true;
    lane.unshift(door);
  }
  return makeRoute(lane);
}

function fireSites(){
  if(!fireSites.list)fireSites.list=CITY.houses.map(s=>{
    const f=frontStreet(s.x,s.z,s.face);
    if(!f||s.x<60||s.x>W-60||s.z<60||s.z>H-60)return null;
    const site={x:s.x,z:s.z,w:s.w,d:s.d,h:s.h,face:s.face,street:f.z,stopX:f.x,name:f.name};
    if(CROSSINGS.some(c=>Math.hypot(c.x-site.stopX,c.z-site.street)<90))return null;
    return segmentAt(site.stopX,site.street)?site:null;
  }).filter(Boolean);
  return fireSites.list;
}

function startRescue(kind,site){
  const unit=RESCUE.units[kind];
  site=site||rnd(fireSites().filter(s=>Math.hypot(s.x-BASES[kind].x,s.z-BASES[kind].street)>260));
  const route=site&&routeBetween(kind,site,false);
  if(!route)return false;
  Object.assign(unit,{route,d:0,v:0,moving:false,crew:[]});
  RESCUE.run={kind,site,unit,phase:"alarm",t:0,heat:kind==="fire"?.25:0,age:0};
  radio(kind==="fire"?"Incêndio na "+site.name+"! Os bombeiros estão saindo.":"Chamado na "+site.name+": uma pessoa passou mal. A ambulância está saindo.",kind==="fire"?"bad":"warn");
  HOOKS.beep(kind==="fire"?"siren":"call");
  return true;
}

function setPhase(run,phase){run.phase=phase;run.t=0}

function crewPlan(run){
  const {unit,site,kind}=run,front=site.z+site.face*(site.d/2);
  const door={x:unit.x,z:unit.z+(site.z>unit.z?9:-9)};
  const spots=kind==="fire"
    ?[[-22,13],[22,13],[2,22]]
    :[[-7,13],[9,13]];
  unit.crew=spots.map(([dx,dz])=>({from:{x:door.x+dx*.25,z:door.z},to:{x:site.x+dx,z:front+site.face*dz},x:door.x,z:door.z,walking:false}));
}

function moveCrew(unit,u){
  const k=Math.max(0,Math.min(1,u));
  for(const c of unit.crew){
    c.x=c.from.x+(c.to.x-c.from.x)*k;
    c.z=c.from.z+(c.to.z-c.from.z)*k;
    c.walking=k>0&&k<1;
  }
}

function driveUnit(unit,dt){
  const b=BASES[unit.kind],route=unit.route,half=b.half;
  let target=Math.min(b.speed,Math.sqrt(2*110*Math.max(0,route.len-unit.d))+4);
  for(const [a,z] of route.slow)if(unit.d>a-30&&unit.d<z)target=Math.min(target,62);
  let limit=route.len-unit.d;
  for(const x of route.xings){
    const gap=x.d0-6-half-unit.d;
    if(gap<-1||gap>200||!xingBlocked(x.c)||gap<unit.v*unit.v/520)continue;
    target=Math.min(target,Math.sqrt(2*130*Math.max(0,gap)));
    limit=Math.min(limit,Math.max(0,gap));
  }
  unit.v=target>unit.v?Math.min(target,unit.v+80*dt):Math.max(target,unit.v-300*dt);
  const move=Math.min(unit.v*dt,limit);
  unit.d+=move;
  if(limit<.3)unit.v=0;
  unit.moving=move>.01;
  const p=pointAt(route,unit.d),ahead=pointAt(route,Math.min(route.len,unit.d+10)),back=pointAt(route,Math.max(0,unit.d-10));
  unit.x=p.x;
  unit.z=p.z;
  unit.a=Math.atan2(ahead.z-back.z,ahead.x-back.x);
  return unit.d>=route.len-.3;
}

function stepRescue(dt){
  const run=RESCUE.run;
  if(!run){
    PRIORITY.on=false;
    if(S.t>=SHIFT)return;
    RESCUE.wait-=dt;
    if(RESCUE.wait<=0){
      const kind=RESCUE.turn%2?"ambulance":"fire";
      if(startRescue(kind)){RESCUE.turn++}
      RESCUE.wait=4;
    }
    return;
  }
  const {unit,site,kind}=run,fire=kind==="fire";
  run.t+=dt;
  run.age+=dt;
  if(fire&&(run.phase==="alarm"||run.phase==="go"||run.phase==="deploy"))run.heat=Math.min(1,run.heat+dt/12);
  if(run.phase==="alarm"){
    if(run.t>1.5)setPhase(run,"go");
  }else if(run.phase==="go"){
    if(driveUnit(unit,dt)){
      unit.moving=false;
      crewPlan(run);
      setPhase(run,"deploy");
      radio(fire?"Bombeiros no local: combatendo o fogo na "+site.name+".":"Paramédicos atendendo na "+site.name+".");
    }
  }else if(run.phase==="deploy"){
    moveCrew(unit,run.t/3);
    if(run.t>=3)setPhase(run,"work");
  }else if(run.phase==="work"){
    if(fire)run.heat=Math.max(0,run.heat-dt/11);
    if(run.t>=(fire?12:5)){
      run.heat=0;
      setPhase(run,"pack");
      radio(fire?"Fogo apagado na "+site.name+". Os bombeiros vão voltar.":"Paciente embarcando para o Hospital do Vale.","good");
    }
  }else if(run.phase==="pack"){
    moveCrew(unit,1-run.t/3);
    if(run.t>=3){
      unit.crew=[];
      unit.route=routeBetween(kind,site,true);
      unit.d=0;
      setPhase(run,"back");
    }
  }else if(run.phase==="back"){
    if(driveUnit(unit,dt)){
      Object.assign(unit,parkUnit(kind));
      RESCUE.run=null;
      RESCUE.wait=28+Math.random()*30;
      radio(fire?"Caminhão dos bombeiros de volta ao quartel.":"Ambulância de volta, paciente no hospital.","good");
    }
  }
  PRIORITY.on=!!RESCUE.run&&(run.phase==="go"||run.phase==="back");
  PRIORITY.x=unit.x;
  PRIORITY.z=unit.z;
  const parked=!!RESCUE.run&&(run.phase==="deploy"||run.phase==="work"||run.phase==="pack");
  PRIORITY.park=parked?{x:unit.x,z:unit.z,dx:Math.cos(unit.a)>0?1:-1,half:BASES[kind].half}:null;
}

function rescueText(){
  const run=RESCUE.run;
  if(!run)return "";
  const what=run.kind==="fire"?"Incêndio na "+run.site.name:"Ambulância: "+run.site.name;
  const fire=run.kind==="fire";
  const state={alarm:"saindo",go:"a caminho",deploy:"chegou",work:fire?"apagando o fogo":"em atendimento",pack:fire?"recolhendo":"embarcando o paciente",back:"voltando"}[run.phase];
  if((run.phase==="go"||run.phase==="back")&&!run.unit.moving&&run.unit.v<1&&run.unit.d>1)return what+" · parado na cancela";
  return what+" · "+state;
}

function countRescue(inside){
  for(const kind in RESCUE.units){
    const u=RESCUE.units[kind],half=BASES[kind].half;
    if(!u.route)continue;
    for(const x of u.route.xings)if(u.d+half>x.d0&&u.d-half<x.d1)inside[x.c]=(inside[x.c]||0)+1;
  }
}
