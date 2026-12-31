"use strict";
const DOCK={x:3470,load:1640,bed:6,inZ:1790,outZ:1470,turn:18,street:3530,trucks:[],shift:null,wait:2};
const TRUCK_LEN=44,TRUCK_GAP=10,TRUCK_SPEED=64,TRUCK_ACC=46,TRUCK_BRAKE=80,TRUCK_MAX=4;

const DOCK_PATH=(function(){
  const {x,inZ,outZ,turn:r}=DOCK,far=W+MARGIN-24,pts=[[far,inZ]],cum=[0];
  const arc=(cx,cz,from,to)=>{
    for(let i=0;i<=10;i++){
      const a=from+(to-from)*i/10;
      pts.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r]);
    }
  };
  arc(x+r,inZ-r,Math.PI/2,Math.PI);
  arc(x+r,outZ+r,Math.PI,Math.PI*1.5);
  pts.push([far,outZ]);
  for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  return {pts,cum,len:cum[cum.length-1],far};
})();

const DOCK_AT=(function(){
  const {x,inZ,outZ,turn:r,street,load}=DOCK,{far,len}=DOCK_PATH;
  const corner=far-x-r+r*Math.PI/2;
  const inside=z=>corner+inZ-r-z;
  return {
    enter:far-(street+STREET+TRUCK_LEN/2+2),
    entered:corner,
    bay:inside(load-6),
    gate:inside(outZ+r+TRUCK_LEN/2+8),
    left:len-(far-(street+STREET+TRUCK_LEN/2))
  };
})();

const emptyTrucks=()=>DOCK.trucks.filter(t=>!t.cargo).length;
const waitingTruck=()=>DOCK.trucks.find(t=>!t.cargo&&t.v<1&&Math.abs(t.s-DOCK_AT.bay)<1);
const dockNode=z=>ROADS.nodes.get(DOCK.street+","+z);
const laneFrom=(node,dx)=>ROADS.lanes.find(l=>l.dir==="h"&&l.dx===dx&&Math.abs(l.z0-(node.z+dx*ROAD/2))<1&&(dx<0?l.from===node:l.to===node));

function crossingClear(node){
  return !node.inside.length&&!nearPriority(node.x,node.z,150)&&lightState(node,"h",trafficClock)==="g"&&lightState(node,"h",trafficClock+2)!=="r";
}

function entryClear(){
  const node=dockNode(1800),lane=laneFrom(node,-1);
  return crossingClear(node)&&!(lane&&lane.cars.some(c=>c.s-c.len<40));
}

function exitClear(){
  const node=dockNode(1460),lane=laneFrom(node,1);
  return crossingClear(node)&&!(lane&&lane.cars.some(c=>lane.x0+c.s>DOCK.x-110));
}

function claimCrossing(truck,z,dx){
  const node=dockNode(z),pass={move:{dx,dz:0,turn:"S"}};
  node.inside.push(pass);
  truck.pass={node,pass};
}

function freeCrossing(truck){
  if(!truck.pass)return;
  const {node,pass}=truck.pass,i=node.inside.indexOf(pass);
  if(i>=0)node.inside.splice(i,1);
  truck.pass=null;
}

function moveTruck(truck){
  Object.assign(truck,pointAt(DOCK_PATH,truck.s));
}

function resetDock(){
  for(const t of DOCK.trucks)freeCrossing(t);
  DOCK.trucks.length=0;
  DOCK.shift=S;
  DOCK.wait=2;
}

function spawnTruck(dt,stock){
  DOCK.wait-=dt;
  const last=DOCK.trucks[DOCK.trucks.length-1];
  if(DOCK.wait>0||DOCK.trucks.length>=TRUCK_MAX||stock<=emptyTrucks()||last&&last.s<TRUCK_LEN+TRUCK_GAP)return;
  const truck={s:0,v:TRUCK_SPEED,cargo:null,load:null,pass:null,entered:false,leaving:false,color:rnd(CAR_COLORS),x:0,z:0,a:0};
  moveTruck(truck);
  DOCK.trucks.push(truck);
  DOCK.wait=4;
}

function driveTruck(truck,ahead,dt){
  let stop=DOCK_PATH.len-truck.s+TRUCK_LEN;
  if(ahead)stop=Math.min(stop,ahead.s-TRUCK_LEN-TRUCK_GAP-truck.s);
  if(!truck.entered){
    const gap=DOCK_AT.enter-truck.s,room=!ahead||ahead.s-TRUCK_LEN-TRUCK_GAP>=DOCK_AT.entered;
    if(gap<30&&room&&entryClear()){truck.entered=true;claimCrossing(truck,1800,-1)}
    else stop=Math.min(stop,gap);
  }
  if(!truck.cargo)stop=Math.min(stop,DOCK_AT.bay-truck.s);
  else if(!truck.leaving){
    const gap=DOCK_AT.gate-truck.s;
    if(gap<30&&exitClear()){truck.leaving=true;claimCrossing(truck,1460,1)}
    else stop=Math.min(stop,gap);
  }
  stop=Math.max(0,stop);
  truck.v=Math.min(TRUCK_SPEED,truck.v+TRUCK_ACC*dt,Math.sqrt(2*TRUCK_BRAKE*stop));
  truck.s+=Math.min(truck.v*dt,stop);
  if(stop<.3){
    truck.s+=stop;
    truck.v=0;
  }
  if(truck.entered&&!truck.leaving&&truck.s>=DOCK_AT.entered)freeCrossing(truck);
  if(truck.leaving&&truck.s>=DOCK_AT.left)freeCrossing(truck);
  moveTruck(truck);
}

function stepTrucks(dt,stock=yardCount()){
  if(!MAP.yard)return;
  if(DOCK.shift!==S)resetDock();
  PRIORITY.blockers=DOCK.trucks;
  if(dt<=0)return;
  spawnTruck(dt,stock);
  DOCK.trucks.forEach((t,i)=>driveTruck(t,DOCK.trucks[i-1],dt));
  while(DOCK.trucks.length&&DOCK.trucks[0].s>=DOCK_PATH.len-1){
    freeCrossing(DOCK.trucks[0]);
    DOCK.trucks.shift();
  }
}
