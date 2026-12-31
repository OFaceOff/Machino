"use strict";
const AUTO_TICK=.5,AUTO_REVERSE=35,AUTO_TOW=70,AUTO_REFUSE=240,AUTO_LIMIT=6;

const holds=edge=>E[edge].kind!=="track";
const dropDone=(jobs,edge)=>jobs.filter(j=>!jobMatches(j,E[edge]));

function restingPlace(tr){
  const last=tr.path[tr.path.length-1];
  let e=E[last.e],node=toNode(last),jobs=dropDone(pendingJobs(tr),e.id);
  for(let k=0;k<20;k++){
    const sig=SIG_AT[e.id+":"+node];
    if(sig&&!(k===0&&last.passed)&&!S.sig[sig.id])break;
    if(N[node].t==="portal")return null;
    const nx=N[node].t?null:nextEdge(node,e.id);
    if(!nx||nx==="blocked")break;
    e=E[nx];
    node=other(e,node);
    jobs=dropDone(jobs,nx);
  }
  return {edge:e.id,node,jobs,goal:PORTALS[tr.to].node,repair:isRepair(tr)};
}

function canFinish(train,blocked,turnsBack){
  const queue=[{node:train.node,from:train.edge,jobs:train.jobs}],seen=new Set();
  const push=(node,from,jobs)=>{
    const key=node+" "+from+" "+jobs.length;
    if(seen.has(key))return;
    seen.add(key);
    queue.push({node,from,jobs});
  };
  while(queue.length){
    const q=queue.shift(),n=N[q.node];
    if(!q.jobs.length&&q.node===train.goal)return true;
    let options=[];
    if(n.sw)options=q.from===n.sw.c?n.sw.b:[n.sw.c];
    else if(!n.t)options=ADJ[q.node].filter(x=>x!==q.from);
    for(const nx of options)if(!blocked.has(nx))push(other(E[nx],q.node),nx,dropDone(q.jobs,nx));
    if(E[q.from].kind==="terminal"||turnsBack&&holds(q.from))push(other(E[q.from],q.node),q.from,q.jobs);
  }
  return false;
}

function everyoneCanLeave(trains){
  let rest=trains,moved=true;
  while(moved&&rest.length){
    moved=false;
    for(const t of rest){
      const blocked=new Set(rest.filter(o=>o!==t&&holds(o.edge)).map(o=>o.edge));
      if(S.work&&!t.repair)blocked.add(S.work.edge);
      if(!canFinish(t,blocked,!canFinish(t,new Set(),false)))continue;
      rest=rest.filter(o=>o!==t);
      moved=true;
      break;
    }
  }
  return !rest.length;
}

function avoidsGridlock(tr,sig){
  const others=S.trains.filter(t=>t!==tr&&!t.crash&&(!t.outside||S.sig[PORTALS[t.from].sig])).map(restingPlace).filter(Boolean);
  const r=trace(sig),edge=r.edges[r.edges.length-1];
  if(!edge)return true;
  const node=other(E[edge],r.nodes[r.nodes.length-1]);
  const after=N[node].t==="portal"?others:[...others,{edge,node,jobs:r.edges.reduce(dropDone,pendingJobs(tr)),goal:PORTALS[tr.to].node,repair:false}];
  if(everyoneCanLeave(after))return true;
  const here=!tr.outside&&restingPlace(tr);
  return !everyoneCanLeave(here?[...others,here]:others);
}

function routeSafely(tr){
  const n=nextStep(tr);
  if(!n)return !!plan(tr,true)&&canReverse(tr)&&reverse(tr);
  if(!n.signal)return false;
  const last=tr.path[tr.path.length-1];
  if(pendingJobs(tr).some(j=>jobMatches(j,E[last.e])))return false;
  if(n.turns.some(k=>S.resN[k]||spans(k)))return false;
  for(const k of n.turns)S.sw[k]=1-S.sw[k];
  if(clearFor(tr,n.signal)&&avoidsGridlock(tr,n.signal)&&!openSignal(n.signal))return true;
  for(const k of n.turns)S.sw[k]=1-S.sw[k];
  return false;
}

const waiting=tr=>tr.v<1&&!tr.hold&&!(tr.dwell>0);
const full=()=>S.trains.filter(t=>!t.outside&&!isRepair(t)).length>=AUTO_LIMIT;

function stepDispatcher(dt){
  if(!autoOn())return;
  S.usedAuto=true;
  S.autoThink=(S.autoThink||0)+dt;
  if(S.autoThink<AUTO_TICK)return;
  S.autoThink=0;
  let stuck=null;
  for(const tr of [...S.trains]){
    if(tr.type==="mt"||tr.crash)continue;
    if(tr.outside&&full()){tr.wait=0;continue}
    if(routeSafely(tr)){tr.wait=0;continue}
    tr.wait=waiting(tr)?(tr.wait||0)+AUTO_TICK:0;
    if(tr.wait>=AUTO_REVERSE&&tr.wait<AUTO_REVERSE+AUTO_TICK&&canReverse(tr)&&plan(tr,true))reverse(tr);
    if(tr.wait>=(tr.outside?AUTO_REFUSE:AUTO_TOW)&&(!stuck||tr.wait>stuck.wait))stuck=tr;
  }
  if(!stuck)return;
  towTrain(stuck,stuck.outside?"entryRefused":"autoTow");
  for(const tr of S.trains)if(tr.wait)tr.wait=Math.max(0,tr.wait-20);
}
