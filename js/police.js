"use strict";
const POLICE={units:{},run:null,wait:50,last:"",serial:0};
const POLICE_SCENES=["chase","robbery","blitz"];

function resetPolice(){
  const suspect=parkUnit("suspect");
  suspect.hidden=true;
  POLICE.units={police:parkUnit("police"),suspect};
  POLICE.run=null;
  POLICE.wait=between(35,70);
  POLICE.last="";
}

const patrolSegments=()=>patrolSegments.list||(patrolSegments.list=ROADS.segs.filter(s=>!s.xings.length&&!s.A.edge&&!s.B.edge&&s.A.x>200&&s.B.x<W-60&&s.A.z>100&&s.B.z<H-60));
const middle=s=>({x:(s.A.x+s.B.x)/2,z:(s.A.z+s.B.z)/2});

function wanderRoute(){
  const usable=patrolSegments(),allowed=new Set(usable),flat=usable.filter(s=>s.dir==="h");
  for(let tries=0;tries<60;tries++){
    let seg=rnd(flat);
    const forward=Math.random()<.5;
    let node=forward?seg.B:seg.A,len=seg.len/2;
    const points=[middle(seg)],seen=new Set([forward?seg.A:seg.B]);
    for(let i=0;i<14;i++){
      seen.add(node);
      points.push({x:node.x,z:node.z});
      const options=node.arms.filter(o=>o!==seg&&allowed.has(o)&&!seen.has(o.A===node?o.B:o.A));
      if(!options.length)break;
      const straight=options.find(o=>o.dir===seg.dir);
      seg=straight&&Math.random()<.45?straight:rnd(options);
      node=seg.A===node?seg.B:seg.A;
      if(len>1100&&seg.dir==="h"){
        const stop=middle(seg);
        points.push(stop);
        return {route:makeRoute(laneShift(points)),stop};
      }
      len+=seg.len+2*STREET;
    }
  }
  return null;
}

function shopSites(){
  if(!shopSites.list)shopSites.list=CITY.shops.map(shop=>{
    const f=frontStreet(shop.x,shop.z,shop.face);
    if(!f||shop.x<200||shop.x>W-200)return null;
    const seg=segmentAt(shop.x,f.z);
    if(!seg)return null;
    const dirs=[1,-1].filter(d=>{const end=shop.x+d*96;return segmentAt(end,f.z)===seg&&end>seg.A.x+STREET+8&&end<seg.B.x-STREET-8});
    if(!dirs.length)return null;
    if(CROSSINGS.some(c=>Math.hypot(c.x-shop.x,c.z-f.z)<170))return null;
    return {x:shop.x,z:shop.z,face:shop.face,name:shop.name,street:f.z,dirs};
  }).filter(Boolean);
  return shopSites.list;
}

const person=(role,x,z)=>({role,x,z,a:0,walking:false,hidden:false});

function moveTo(p,from,to,u){
  const k=Math.max(0,Math.min(1,u));
  p.x=from.x+(to.x-from.x)*k;
  p.z=from.z+(to.z-from.z)*k;
  p.walking=k>0&&k<1;
  if(p.walking)p.a=Math.atan2(to.z-from.z,to.x-from.x);
}

const sideOf=(unit,right,along)=>({x:unit.x-Math.sin(unit.a)*right+Math.cos(unit.a)*(along||0),z:unit.z+Math.cos(unit.a)*right+Math.sin(unit.a)*(along||0)});

function startChase(run){
  const plan=wanderRoute();
  if(!plan)return false;
  const {police,suspect}=POLICE.units;
  Object.assign(suspect,{route:plan.route,d:70,v:80,hidden:false,moving:true});
  Object.assign(police,{route:plan.route,d:0,v:0,moving:true});
  placeUnit(suspect);
  placeUnit(police);
  Object.assign(run,{phase:"chase",stop:plan.stop,people:[]});
  return true;
}

function stepChase(run,dt){
  const {police,suspect}=POLICE.units;
  if(run.phase==="chase"||run.phase==="stop"){
    const arrived=run.phase==="stop"||driveUnit(suspect,dt);
    if(arrived&&run.phase==="chase"){setPhase(run,"stop");suspect.moving=false;suspect.v=0}
    const left=suspect.route.len-suspect.d,gap=left<220?36:72+Math.sin(run.age*1.3)*24;
    const before=police.d;
    police.d=Math.min(Math.max(police.d,suspect.d-gap),police.d+175*dt);
    police.v=dt>0?(police.d-before)/dt:0;
    police.moving=police.d>before+.01;
    placeUnit(police);
    if(run.phase==="stop"&&police.d>=suspect.d-36.5){
      police.moving=false;
      setPhase(run,"arrest");
      run.people=[person("cop",police.x,police.z),person("cop",police.x,police.z),person("suspect",suspect.x,suspect.z)];
    }
  }else if(run.phase==="arrest"){
    const [a,b,s]=run.people,t=run.t;
    const car=sideOf(police,9,2),door=sideOf(suspect,11,2),behind=sideOf(suspect,11,-8),ahead=sideOf(suspect,11,10);
    s.hidden=t<1.8;
    s.raised=t>=1.8&&t<2.8;
    if(t<2.8){
      moveTo(a,car,behind,t/1.8);
      moveTo(b,car,ahead,t/1.8);
      s.x=door.x;s.z=door.z;s.a=police.a+Math.PI;
    }else{
      const u=(t-2.8)/2.2;
      moveTo(s,door,car,u);
      moveTo(a,behind,sideOf(police,9,-10),u);
      moveTo(b,ahead,sideOf(police,9,12),u);
    }
    if(t>=5.4){
      run.people=[];
      const route=routeBetween("police",{stopX:police.x,street:run.stop.z},true);
      if(!route)return false;
      Object.assign(police,{route,d:0,v:0});
      setPhase(run,"back");
    }
  }else if(run.phase==="back"){
    if(run.t>7)suspect.hidden=true;
    if(driveUnit(police,dt)&&suspect.hidden)return false;
  }
  return true;
}

function startRobbery(run){
  const b=BASES.police,list=shopSites().filter(s=>s.face>0&&Math.hypot(s.x-b.x,s.street-b.street)>420);
  if(!list.length)return false;
  const shop=rnd(list),dir=rnd(shop.dirs),walk=shop.street-shop.face*(ROAD+7);
  const site={stopX:shop.x+dir*74,street:shop.street};
  const route=routeBetween("police",site,false);
  if(!route)return false;
  Object.assign(POLICE.units.police,{route,d:0,v:0,moving:false});
  const door={x:shop.x,z:shop.z+shop.face*4},corner={x:shop.x,z:walk},end={x:shop.x+dir*96,z:walk};
  Object.assign(run,{phase:"go",shop,site,door,corner,end,people:[person("thief",door.x,door.z)]});
  return true;
}

function thiefPath(run,t){
  const thief=run.people[0],first=Math.hypot(run.corner.x-run.door.x,run.corner.z-run.door.z),second=Math.hypot(run.end.x-run.corner.x,run.end.z-run.corner.z),d=Math.max(0,t)*19;
  if(d<first)moveTo(thief,run.door,run.corner,d/first);
  else moveTo(thief,run.corner,run.end,(d-first)/second);
}

function stepRobbery(run,dt){
  const police=POLICE.units.police;
  if(run.phase==="go"){
    thiefPath(run,run.age);
    if(run.age>.5&&driveUnit(police,dt)){
      police.moving=false;
      setPhase(run,"arrest");
      const thief=run.people[0];
      run.caught={x:thief.x,z:thief.z};
      run.people=[thief,person("cop",police.x,police.z),person("cop",police.x,police.z)];
    }
  }else if(run.phase==="arrest"){
    const [thief,a,b]=run.people,t=run.t,car=sideOf(police,-run.shop.face*Math.sign(Math.cos(police.a)||1)*11);
    const left={x:run.caught.x-11,z:run.caught.z},right={x:run.caught.x+11,z:run.caught.z};
    thief.raised=t<2.8;
    thief.walking=false;
    if(t<2.8){
      moveTo(a,car,left,t/2);
      moveTo(b,car,right,t/2);
      thief.a=Math.atan2(car.z-thief.z,car.x-thief.x);
    }else{
      const u=(t-2.8)/2.4;
      moveTo(thief,run.caught,car,u);
      moveTo(a,left,{x:car.x-9,z:car.z},u);
      moveTo(b,right,{x:car.x+9,z:car.z},u);
    }
    if(t>=5.8){
      run.people=[];
      const route=routeBetween("police",run.site,true);
      if(!route)return false;
      Object.assign(police,{route,d:0,v:0});
      setPhase(run,"back");
    }
  }else if(run.phase==="back"){
    if(driveUnit(police,dt))return false;
  }
  return true;
}

function startBlitz(run){
  const b=BASES.police,list=patrolSegments().filter(s=>s.dir==="h"&&s.len>200&&Math.hypot(middle(s).x-b.x,s.A.z-b.street)>320);
  if(!list.length)return false;
  const spot=middle(rnd(list)),site={stopX:spot.x,street:spot.z};
  const route=routeBetween("police",site,false);
  if(!route)return false;
  Object.assign(POLICE.units.police,{route,d:0,v:0,moving:false});
  Object.assign(run,{phase:"go",site,people:[],dx:1,shift:0,id:++POLICE.serial});
  return true;
}

function curbUnit(run){
  const police=POLICE.units.police,end=pointAt(police.route,police.route.len);
  police.x=end.x;
  police.z=end.z+(run.site.street+run.dx*(ROAD/2+5)-end.z)*run.shift;
}

function stepBlitz(run,dt){
  const police=POLICE.units.police;
  if(run.phase==="go"){
    if(driveUnit(police,dt)){
      police.moving=false;
      run.dx=Math.cos(police.a)>=0?1:-1;
      police.a=run.dx>0?0:Math.PI;
      setPhase(run,"setup");
    }
  }else if(run.phase==="setup"){
    run.shift=Math.min(1,run.t/1.2);
    curbUnit(run);
    if(run.t>=1.2){
      const z=run.site.street+run.dx*(ROAD+2),line=police.x-run.dx*46;
      const officer=person("cop",line,z),partner=person("cop",police.x+run.dx*2,run.site.street+run.dx*(ROAD+7));
      officer.a=partner.a=-run.dx*Math.PI/2;
      officer.signal=true;
      run.people=[officer,partner];
      run.line=line;
      setPhase(run,"control");
    }
  }else if(run.phase==="control"){
    if(run.t>=30){run.people=[];setPhase(run,"pack")}
  }else if(run.phase==="pack"){
    run.shift=Math.max(0,1-run.t/1.2);
    curbUnit(run);
    if(run.t>=1.2){
      const route=routeBetween("police",run.site,true);
      if(!route)return false;
      Object.assign(police,{route,d:0,v:0});
      setPhase(run,"back");
    }
  }else if(run.phase==="back"){
    if(driveUnit(police,dt))return false;
  }
  return true;
}

const POLICE_START={chase:startChase,robbery:startRobbery,blitz:startBlitz};
const POLICE_STEP={chase:stepChase,robbery:stepRobbery,blitz:stepBlitz};

function startPolice(type){
  const run={type,phase:"",t:0,age:0,people:[]};
  if(!POLICE_START[type](run))return false;
  POLICE.run=run;
  return true;
}

function endPolice(){
  const suspect=parkUnit("suspect");
  suspect.hidden=true;
  POLICE.units.suspect=suspect;
  POLICE.units.police=parkUnit("police");
  POLICE.run=null;
  POLICE.wait=between(60,120);
}

function stepPolice(dt){
  const run=POLICE.run;
  if(!run){
    if(!S.endless&&S.t>=SHIFT)return;
    POLICE.wait-=dt;
    if(POLICE.wait<=0){
      const type=rnd(POLICE_SCENES.filter(t=>t!==POLICE.last));
      if(startPolice(type))POLICE.last=type;
      POLICE.wait=4;
    }
    return;
  }
  run.t+=dt;
  run.age+=dt;
  if(!POLICE_STEP[run.type](run,dt)||run.age>110)endPolice();
}

function policePriority(spots,parks){
  const run=POLICE.run;
  if(!run)return;
  const {police,suspect}=POLICE.units,driving=run.phase==="go"||run.phase==="back"||run.phase==="chase"||run.phase==="stop";
  const park=(unit,side)=>parks.push({x:unit.x,z:unit.z,dx:Math.cos(unit.a)>0?1:-1,half:BASES[unit.kind].half,side});
  if(driving)spots.push({x:police.x,z:police.z});
  if(run.type==="chase"){
    if(run.phase==="chase"||run.phase==="stop")spots.push({x:suspect.x,z:suspect.z});
    else if(!suspect.hidden)park(suspect,5.5);
    if(run.phase==="arrest")park(police,5.5);
  }else if(run.type==="robbery"){
    if(run.phase==="arrest")park(police,5.5);
  }else if(!driving){
    parks.push({x:police.x,z:run.site.street+run.dx*(ROAD/2),dx:run.dx,half:BASES.police.half,side:-7.5});
    if(run.phase==="control")PRIORITY.check={x:run.line,z:run.site.street+run.dx*ROAD/2,dx:run.dx,id:run.id};
  }
}
