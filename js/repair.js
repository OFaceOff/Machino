"use strict";
TYPES.mt={name:"Reparos",code:"RP",cars:2,vmax:62,points:0,budget:1e9,color:"#f07a1a",need:0};
const WORK_TIME=36,WORK_PATIENCE=80,WORK_FIRST=50,WORK_TRACKS=["loop1","loop2","p1","p2","p3","p4"];

const isRepair=tr=>!!tr&&tr.type==="mt";
const fem=edge=>E[edge].kind==="platform";
const theTrack=edge=>(fem(edge)?"a ":"o ")+E[edge].name;
const inTrack=edge=>(fem(edge)?"na ":"no ")+E[edge].name;
const toTrack=edge=>(fem(edge)?"a caminho da ":"a caminho do ")+E[edge].name;
const shutText=edge=>fem(edge)?"interditada":"interditado";

function pathOf(tr){
  const out=new Set();
  if(tr.outside&&!S.sig[PORTALS[tr.from].sig])return out;
  const last=tr.path[tr.path.length-1];
  let e=E[last.e],node=toNode(last);
  if(tr.outside)out.add(e.id);
  for(let k=0;k<20;k++){
    const sig=SIG_AT[e.id+":"+node];
    if(sig&&!(k===0&&last.passed)&&!S.sig[sig.id])break;
    const nx=N[node].t?null:nextEdge(node,e.id);
    if(!nx||nx==="blocked")break;
    e=E[nx];
    node=other(e,node);
    out.add(nx);
  }
  return out;
}

function claimedPaths(except){
  const out=new Set();
  for(const t of S.trains)if(t!==except&&!t.crash)for(const e of pathOf(t))out.add(e);
  return out;
}

function clearFor(tr,sig){
  const r=trace(sig);
  if(isEntry(sig))r.edges.unshift(sig.edge);
  const taken=claimedPaths(tr);
  if(r.edges.some(e=>taken.has(e)||occupied(e,tr)||S.resE[e]&&S.resE[e].tr!==tr.id))return false;
  if(r.nodes.some(n=>N[n].sw&&(S.resN[n]&&S.resN[n].tr!==tr.id||spans(n,tr))))return false;
  return !r.flips.some(n=>facingTraffic(n,tr));
}

function repairSignal(sig){
  const tr=S.trains.find(isRepair);
  if(!tr)return false;
  const last=tr.path[tr.path.length-1];
  if(SIG_AT[last.e+":"+toNode(last)]!==sig)return false;
  return !S.trains.some(t=>{
    if(t===tr||t.outside)return false;
    const l=t.path[t.path.length-1];
    return l.e===last.e&&l.d===last.d;
  });
}

function closedReason(sig,edges){
  const w=S.work;
  if(!w||!edges.includes(w.edge)||repairSignal(sig))return "";
  return theTrack(w.edge)+" está "+shutText(w.edge)+" para manutenção";
}

function spawnRepair(){
  const free=["O","L"].filter(k=>!S.trains.some(t=>t.outside&&t.from===k));
  const taken=claimedPaths(null);
  const edges=WORK_TRACKS.filter(e=>!occupied(e)&&!S.resE[e]&&!taken.has(e));
  if(!free.length||!edges.length)return false;
  const from=rnd(free),to=from==="O"?"L":"O",edge=rnd(edges),T=TYPES.mt,id=T.code+" "+S.serial++;
  S.trains.push({id,type:"mt",from,to,jobs:[{k:"work",edge,done:false}],box:false,unloaded:false,dwell:0,hold:false,outside:true,flip:false,v:0,s:0,path:[{e:PORTALS[from].entry,d:1,start:0,passed:false}],budget:T.budget,left:T.budget,crash:0,think:0,idle:0});
  S.work={edge,id};
  S.workWait=75+Math.random()*50;
  radio("Manutenção programada: "+theTrack(edge)+" fica "+shutText(edge)+" até o trem de reparos "+id+" terminar o serviço.","warn");
  HOOKS.note("Manutenção: "+theTrack(edge)+" fica "+shutText(edge)+" por um tempo.");
  HOOKS.beep("call");
  return true;
}

function driveRepair(tr,dt){
  const working=tr.dwell>0&&tr.v<1;
  tr.idle=tr.v>1||working?0:tr.idle+dt;
  if(tr.idle>WORK_PATIENCE){
    radio("Trem de reparos "+tr.id+" recolhido para liberar o tráfego.","warn");
    removeTrain(tr);
    S.work=null;
    return;
  }
  tr.think+=dt;
  if(tr.think<.5)return;
  tr.think=0;
  if(tr.v>20||working)return;
  const last=tr.path[tr.path.length-1];
  if(pendingJobs(tr).some(j=>jobMatches(j,E[last.e])))return;
  const n=nextStep(tr);
  if(!n||!n.signal)return;
  const taken=claimedPaths(tr);
  if(n.turns.some(k=>S.resN[k]&&S.resN[k].tr!==tr.id||spans(k,tr)||[...taken].some(e=>E[e].a===k||E[e].b===k)))return;
  for(const k of n.turns)S.sw[k]=1-S.sw[k];
  if(!clearFor(tr,n.signal)||openSignal(n.signal))for(const k of n.turns)S.sw[k]=1-S.sw[k];
}

function stepRepair(dt){
  const tr=S.trains.find(isRepair);
  if(!tr){
    S.work=null;
    if(S.t>=SHIFT-150)return;
    S.workWait-=dt;
    if(S.workWait<=0&&!spawnRepair())S.workWait=6;
    return;
  }
  if(tr.crash){S.work=null;return}
  driveRepair(tr,dt);
}
