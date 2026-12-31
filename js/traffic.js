"use strict";
const ROADS={nodes:new Map(),lanes:[],segs:[]};
const CAR_KINDS=[{k:"car",v:62},{k:"car",v:56},{k:"car",v:68},{k:"truck",v:48},{k:"bus",v:46}];
const CAR_SIZES={hatch:17,sedan:20,taxi:20,suv:20,pickup:22,van:22,truck:30,bus:40};
const CAR_MIX=[["hatch",.3],["sedan",.22],["suv",.18],["taxi",.15],["pickup",.09],["van",.06]];
const TAXI_COLOR="#f2c012";
const CAR_COLORS=["#d8403a","#2f6fd6","#e9e9e4","#2f9d62","#e6b52c","#8c8f96","#33383f","#19a0a8","#c9732f","#7a4fb5"];
const cars=[],turners=[],walkers=[];
const PRIORITY={spots:[],parks:[],check:null,blockers:[]};
const nearPriority=(x,z,r)=>PRIORITY.spots.some(p=>(x-p.x)**2+(z-p.z)**2<r*r);
let trafficClock=0;

function roadNode(x,z){
  const key=x+","+z;
  let n=ROADS.nodes.get(key);
  if(!n){
    n={x,z,arms:[],outs:[],inside:[],edge:x<=0||x>=W||z<=0||z>=H,off:((x*7+z*13)/97)%22};
    ROADS.nodes.set(key,n);
  }
  return n;
}

(function buildRoads(){
  STREETS.forEach(([dir,c,a,b],si)=>{
    const cuts=new Set([a,b]);
    for(const [d2,c2,a2,b2] of STREETS)if(d2!==dir&&c2>=a&&c2<=b&&c>=a2&&c<=b2)cuts.add(c2);
    const list=[...cuts].sort((p,q)=>p-q);
    for(let i=0;i<list.length-1;i++){
      const p=list[i],q=list[i+1];
      const A=dir==="h"?roadNode(p,c):roadNode(c,p),B=dir==="h"?roadNode(q,c):roadNode(c,q);
      const seg={A,B,dir,si,len:q-p-2*STREET,ux:dir==="h"?1:0,uz:dir==="h"?0:1,xings:[]};
      if(seg.len<10)continue;
      A.arms.push(seg);
      B.arms.push(seg);
      for(const x of CROSSINGS)if(x.st===si&&x.v0>p&&x.v1<q)seg.xings.push({c:x.id,s0:x.v0-p-STREET-26,s1:x.v1-p-STREET+26});
      ROADS.segs.push(seg);
      for(const sign of [1,-1]){
        const from=sign>0?A:B,to=sign>0?B:A,dx=seg.ux*sign,dz=seg.uz*sign;
        const lead=from.edge?-140:STREET,trail=to.edge?-140:STREET;
        const x0=from.x+dx*lead-dz*ROAD/2,z0=from.z+dz*lead+dx*ROAD/2;
        const x1=to.x-dx*trail-dz*ROAD/2,z1=to.z-dz*trail+dx*ROAD/2;
        const len=Math.abs(x1-x0)+Math.abs(z1-z0);
        const shift=from.edge?STREET+140:0;
        const xings=seg.xings.map(x=>sign>0?{c:x.c,s0:x.s0+shift,s1:x.s1+shift}:{c:x.c,s0:seg.len-x.s1+shift,s1:seg.len-x.s0+shift});
        const lane={from,to,x0,z0,dx,dz,len,dir,cars:[],xings,seg};
        ROADS.lanes.push(lane);
        from.outs.push(lane);
      }
    }
  });
})();

function lightState(node,axis,t){
  if(node.arms.length<3)return "g";
  const p=(t+node.off)%22;
  if(axis==="v")return p<9?"g":p<11?"y":"r";
  return p>=11&&p<20?"g":p>=20?"y":"r";
}

function pickNext(lane){
  const node=lane.to,opts=node.outs.filter(o=>!(o.dx===-lane.dx&&o.dz===-lane.dz));
  if(!opts.length)return node.outs[0];
  const straight=opts.find(o=>o.dx===lane.dx&&o.dz===lane.dz);
  if(straight&&Math.random()<.58)return straight;
  return rnd(opts);
}

const turnOf=(a,b)=>a.dx===b.dx&&a.dz===b.dz?"S":(b.dx===-a.dz&&b.dz===a.dx?"R":"L");

function conflicts(a,b){
  if(a.dx===b.dx&&a.dz===b.dz)return false;
  if(a.dx===-b.dx&&a.dz===-b.dz)return a.turn==="L"||b.turn==="L";
  return true;
}

function roomOn(next,car){
  let free=next.len;
  const last=next.cars[next.cars.length-1];
  if(last)free=last.s-last.len;
  for(const t of turners)if(t.next===next)free-=t.len+6;
  return free>car.len+8;
}

function mayEnter(car,lane,t){
  const node=lane.to;
  if(nearPriority(node.x,node.z,150))return false;
  if(lightState(node,lane.dir,t)!=="g")return false;
  if(!car.next)car.next=pickNext(lane);
  const me={dx:lane.dx,dz:lane.dz,turn:turnOf(lane,car.next)};
  if(node.inside.some(o=>conflicts(me,o.move)))return false;
  return roomOn(car.next,car);
}

function pickModel(){
  let r=Math.random();
  for(const [model,share] of CAR_MIX)if((r-=share)<0)return model;
  return CAR_MIX[0][0];
}

function makeCar(){
  const r=Math.random(),kind=r<.82?CAR_KINDS[Math.floor(Math.random()*3)]:r<.93?CAR_KINDS[3]:CAR_KINDS[4];
  const model=kind.k==="car"?pickModel():kind.k;
  const color=model==="bus"?rnd(["#e8c233","#2f6fd6"]):model==="taxi"?TAXI_COLOR:rnd(CAR_COLORS);
  return {kind:kind.k,model,len:CAR_SIZES[model],vmax:kind.v*(.9+Math.random()*.2),v:0,s:0,color,lane:null,next:null,turn:null,still:0,x:0,z:0,a:0};
}

function placeCar(car){
  const starts=ROADS.lanes.filter(l=>l.from.edge);
  for(let i=0;i<20;i++){
    const lane=rnd(starts),last=lane.cars[lane.cars.length-1];
    if(last&&last.s-last.len<car.len+20)continue;
    Object.assign(car,{lane,s:0,v:car.vmax*.6,next:null,turn:null,still:0});
    lane.cars.push(car);
    return true;
  }
  return false;
}

const parking=[];

function seedTraffic(count,people){
  for(const l of ROADS.lanes)l.cars.length=0;
  for(const n of ROADS.nodes.values())n.inside.length=0;
  cars.length=turners.length=walkers.length=parking.length=0;
  let guard=0;
  while(cars.length<count&&guard++<count*20){
    const lane=rnd(ROADS.lanes),car=makeCar();
    const s=car.len+Math.random()*(lane.len-car.len-4);
    if(lane.xings.some(x=>s>x.s0-12&&s-car.len<x.s1+12))continue;
    if(lane.cars.some(o=>s>o.s-o.len-14&&s-car.len<o.s+14))continue;
    Object.assign(car,{lane,s,v:car.vmax*.5});
    lane.cars.push(car);
    lane.cars.sort((a,b)=>b.s-a.s);
    cars.push(car);
  }
  const segs=ROADS.segs;
  for(let i=0;i<people;i++){
    const seg=rnd(segs);
    walkers.push({seg,side:Math.random()<.5?1:-1,s:Math.random()*seg.len,dir:Math.random()<.5?1:-1,v:11+Math.random()*9,hop:null,color:rnd(["#d8403a","#2f6fd6","#efe7d8","#2f9d62","#e6b52c","#3a3f4a","#d9779f","#7a4fb5"]),x:0,z:0,phase:Math.random()*6});
    walkerPos(walkers[i]);
  }
  stepTraffic(0);
}

function xingBlocked(id){const st=S.xing[id];return st.on||st.t>.25}

function carTarget(car,lane,index,t){
  let stop=Infinity;
  const lead=lane.cars[index-1];
  if(lead)stop=lead.s-lead.len-6-car.s;
  if(!lane.to.edge&&lane.len-car.s<150&&!mayEnter(car,lane,t))stop=Math.min(stop,lane.len-1-car.s);
  for(const x of lane.xings){
    const line=x.s0-4;
    if(car.s>line+1||line-car.s>160)continue;
    const room=!lead||lead.s-lead.len>x.s1+car.len+8;
    if(xingBlocked(x.c)||!room){stop=Math.min(stop,line-car.s);car.waitX=true}
  }
  car.yield=nearPriority(car.x,car.z,135)&&!lane.xings.some(x=>car.s>x.s0-12&&car.s-car.len<x.s1+12);
  if(car.yield)stop=Math.min(stop,6);
  return Math.min(stop,checkStop(car,lane),blockerStop(car,lane));
}

function blockerStop(car,lane){
  let stop=Infinity;
  for(const b of PRIORITY.blockers){
    const dx=b.x-lane.x0,dz=b.z-lane.z0,along=dx*lane.dx+dz*lane.dz;
    if(Math.abs(dz*lane.dx-dx*lane.dz)<9&&along>car.s)stop=Math.min(stop,Math.max(0,along-28-car.s));
  }
  return stop;
}

function checkStop(car,lane){
  const c=PRIORITY.check;
  car.held=false;
  if(!c||car.checked===c.id||lane.dir!=="h"||lane.dx!==c.dx||Math.abs(lane.z0-c.z)>4)return Infinity;
  const gap=(c.x-lane.x0-lane.dx*car.s)*lane.dx;
  if(gap<-3||gap>150)return Infinity;
  car.held=true;
  return Math.max(0,gap);
}

function dodgeOffset(car){
  const l=car.lane;
  let out=0;
  for(const p of PRIORITY.parks){
    if(l.dir!=="h"||l.dx!==p.dx||Math.abs(l.z0-p.z)>12)continue;
    const gap=Math.abs(car.x-p.x)-p.half-car.len/2-4;
    const side=p.side*Math.max(0,Math.min(1,1-gap/30));
    if(Math.abs(side)>Math.abs(out))out=side;
  }
  return out;
}

function stepCars(dt){
  const t=trafficClock;
  for(const lane of ROADS.lanes){
    for(let i=0;i<lane.cars.length;i++){
      const car=lane.cars[i];
      car.waitX=false;
      const stop=Math.max(0,carTarget(car,lane,i,t));
      const target=Math.min(car.vmax,Math.sqrt(2*95*stop));
      car.v=target>car.v?Math.min(target,car.v+48*dt):Math.max(target,car.v-260*dt);
      const move=Math.min(car.v*dt,stop);
      car.s+=move;
      if(stop<.3)car.v=0;
      car.still=car.v<1&&!car.waitX&&!car.yield&&!car.held?car.still+dt:0;
      if(car.held&&car.v<1&&stop<4){
        car.checking=(car.checking||0)+dt;
        if(car.checking>1.6){car.checked=PRIORITY.check.id;car.checking=0}
      }
      car.pull=Math.max(0,Math.min(1,(car.pull||0)+(car.yield?dt*2.5:-dt*1.5)));
    }
    const front=lane.cars[0];
    if(!front)continue;
    if(lane.to.edge){
      if(front.s>=lane.len-.5){lane.cars.shift();if(!placeCar(front))parking.push(front)}
    }else if(front.s>=lane.len-1.5&&mayEnter(front,lane,t)){
      lane.cars.shift();
      const next=front.next,node=lane.to;
      const x0=lane.x0+lane.dx*lane.len,z0=lane.z0+lane.dz*lane.len,x2=next.x0,z2=next.z0;
      const straight=next.dx===lane.dx&&next.dz===lane.dz;
      const cx=straight?(x0+x2)/2:lane.dir==="h"?x2:x0,cz=straight?(z0+z2)/2:lane.dir==="h"?z0:z2;
      const move={dx:lane.dx,dz:lane.dz,turn:turnOf(lane,next)};
      front.turn={x0,z0,cx,cz,x2,z2,u:0,len:Math.max(20,Math.hypot(cx-x0,cz-z0)+Math.hypot(x2-cx,z2-cz))*.92,node,move};
      front.next=next;
      node.inside.push(front);
      front.move=move;
      turners.push(front);
    }else if(front.still>50){
      lane.cars.shift();
      if(!placeCar(front))parking.push(front);
    }
  }
  for(let i=turners.length-1;i>=0;i--){
    const car=turners[i],c=car.turn;
    car.v=Math.min(car.vmax*.8,car.v+60*dt);
    c.u+=Math.max(14,car.v)*dt/c.len;
    if(c.u>=1){
      turners.splice(i,1);
      c.node.inside.splice(c.node.inside.indexOf(car),1);
      car.lane=car.next;
      car.next=null;
      car.turn=null;
      car.s=0;
      car.lane.cars.push(car);
    }
  }
  if(parking.length&&placeCar(parking[parking.length-1]))parking.pop();
  for(const car of cars){
    if(car.turn){
      const c=car.turn,u=c.u,v=1-u;
      car.x=v*v*c.x0+2*v*u*c.cx+u*u*c.x2;
      car.z=v*v*c.z0+2*v*u*c.cz+u*u*c.z2;
      car.a=Math.atan2(2*v*(c.cz-c.z0)+2*u*(c.z2-c.cz),2*v*(c.cx-c.x0)+2*u*(c.x2-c.cx));
    }else{
      const l=car.lane,d=car.s-car.len/2;
      const want=dodgeOffset(car),now=car.dodge||0;
      car.dodge=now+Math.max(-dt*30,Math.min(dt*30,want-now));
      const side=(car.pull||0)*4.5+car.dodge;
      car.x=l.x0+l.dx*d-l.dz*side;
      car.z=l.z0+l.dz*d+l.dx*side;
      car.a=Math.atan2(l.dz,l.dx);
    }
  }
}

const SIDE=ROAD+WALK/2+1;

function walkerPos(w){
  if(w.hop){
    const h=w.hop,u=h.u;
    w.x=h.x0+(h.x1-h.x0)*u;
    w.z=h.z0+(h.z1-h.z0)*u;
    return;
  }
  const s=w.seg,d=STREET+w.s;
  w.x=s.A.x+s.ux*d-s.uz*w.side*SIDE;
  w.z=s.A.z+s.uz*d+s.ux*w.side*SIDE;
}

function walkerTurn(w){
  const seg=w.seg,node=w.dir>0?seg.B:seg.A,dir=w.dir;
  if(node.edge){w.dir*=-1;return}
  const sx=-seg.uz*w.side,sz=seg.ux*w.side;
  const options=[];
  const straight=node.arms.find(o=>o!==seg&&o.dir===seg.dir);
  if(straight&&(node.arms.length<3||lightState(node,seg.dir,trafficClock)==="g"&&lightState(node,seg.dir,trafficClock+4)==="g"))options.push({seg:straight,side:w.side,s:dir>0?0:straight.len,dir});
  for(const o of node.arms){
    if(o.dir===seg.dir)continue;
    const out=o.A===node?1:-1;
    if(o.ux*out!==sx||o.uz*out!==sz)continue;
    const wantx=-seg.ux*dir,wantz=-seg.uz*dir;
    const side=(-o.uz)*wantx+o.ux*wantz>0?1:-1;
    options.push({seg:o,side,s:out>0?0:o.len,dir:out});
  }
  if(!options.length){w.dir*=-1;return}
  const pick=rnd(options),x0=w.x,z0=w.z;
  Object.assign(w,{seg:pick.seg,side:pick.side,s:pick.s,dir:pick.dir});
  walkerPos(w);
  const x1=w.x,z1=w.z;
  w.hop={x0,z0,x1,z1,u:0,len:Math.max(4,Math.hypot(x1-x0,z1-z0))};
  w.x=x0;
  w.z=z0;
}

function stepWalkers(dt){
  for(const w of walkers){
    if(w.hop){
      w.hop.u+=w.v*dt/w.hop.len;
      if(w.hop.u>=1)w.hop=null;
    }else{
      let go=w.v*dt;
      for(const x of w.seg.xings){
        const line=w.dir>0?x.s0:x.s1;
        const ahead=(line-w.s)*w.dir;
        if(ahead>=-.5&&ahead<go+1&&xingBlocked(x.c))go=Math.max(0,Math.min(go,ahead));
      }
      w.s+=go*w.dir;
      w.moving=go>0;
      if(w.s>w.seg.len){w.s=w.seg.len;walkerPos(w);walkerTurn(w)}
      else if(w.s<0){w.s=0;walkerPos(w);walkerTurn(w)}
    }
    walkerPos(w);
  }
}

function countInside(){
  const inside={};
  for(const lane of ROADS.lanes){
    if(!lane.xings.length)continue;
    for(const car of lane.cars)for(const x of lane.xings)if(car.s>x.s0&&car.s-car.len<x.s1)inside[x.c]=(inside[x.c]||0)+1;
  }
  for(const w of walkers){
    if(w.hop)continue;
    for(const x of w.seg.xings)if(w.s>x.s0+2&&w.s<x.s1-2)inside[x.c]=(inside[x.c]||0)+1;
  }
  countRescue(inside);
  TRAFFIC.inside=inside;
}

function stepTraffic(dt){
  if(dt>0){trafficClock+=dt;stepCars(dt);stepWalkers(dt)}
  else for(const car of cars){
    if(car.turn)continue;
    const l=car.lane,d=car.s-car.len/2;
    car.x=l.x0+l.dx*d;
    car.z=l.z0+l.dz*d;
    car.a=Math.atan2(l.dz,l.dx);
  }
  countInside();
}
