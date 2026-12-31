"use strict";
const ACC=36,DEC=62,SHIFT=600,APPROACH=430,ALIGN_RANGE=340,FACING_RANGE=520,UNLOAD_TIME=36,QUARRY_TIME=26,SHOP_TIME=34;
const SHOP_PHASES=[.08,.36,.66,.93],LOCO_PAINTS=4;
const JOB_KIND={terminal:"terminal",load:"quarry",shop:"depot"};
const TYPES={
  px:{code:"PX",cars:4,vmax:90,points:100,budget:100,color:"#2f74d0",need:6},
  ex:{code:"EX",cars:4,vmax:125,points:150,budget:70,color:"#c93a30",need:0},
  cg:{code:"CG",cars:7,vmax:66,points:140,budget:140,color:"#e0921f",need:8},
  bb:{code:"EP",cars:7,vmax:62,points:300,budget:180,color:"#e8c24a",need:0},
  dp:{code:"PD",cars:4,vmax:76,points:130,budget:160,color:"#1c6fd1",need:6,sizes:[3,6]},
  st:{code:"BR",cars:5,vmax:62,points:160,budget:175,color:"#8f969f",need:0,sizes:[4,6]},
  ore:{code:"MN",cars:6,vmax:56,points:170,budget:170,color:"#b5603a",need:0,sizes:[5,7]},
  tk:{code:"TQ",cars:5,vmax:64,points:150,budget:160,color:"#3f8f86",need:0,sizes:[4,6]},
  lg:{code:"MD",cars:5,vmax:62,points:140,budget:160,color:"#8a5a33",need:0,sizes:[4,6]},
  bx:{code:"BX",cars:5,vmax:68,points:140,budget:155,color:"#a5432f",need:0,sizes:[4,6]}
};
const LIVERY_COUNT=2,SPECIAL_WINDOW=[70,420];

const FREQ=[{id:"low",gap:1.75,base:2,max:5,every:150},{id:"normal",gap:1,base:3,max:8,every:90},{id:"high",gap:.76,base:3,max:9,every:75},{id:"rush",gap:.55,base:5,max:9,every:60}];

const HOOKS={radio(){},beep(){},pop(){},flash(){},crash(){},note(){}};
let S=null;
const TRAFFIC={inside:{}};

const rnd=a=>a[Math.floor(Math.random()*a.length)];
const other=(e,node)=>e.a===node?e.b:e.a;
const toNode=el=>el.d>0?E[el.e].b:E[el.e].a;
const carsOf=tr=>tr.cars||TYPES[tr.type].cars;
const lenOf=tr=>carsOf(tr)*(TL+TG)-TG;
const shortTrain=()=>3+Math.floor(Math.random()*4);
const PASSENGER_SIZES=[2,3,4,5,6,7];
function passengerSize(){
  S.lastSize=rnd(PASSENGER_SIZES.filter(n=>n!==S.lastSize));
  return S.lastSize;
}
function sizeOf(type){
  const range=MAP.sizes&&MAP.sizes[type]||TYPES[type].sizes;
  return range?range[0]+Math.floor(Math.random()*(range[1]-range[0]+1)):TYPES[type].cars;
}
const trainById=id=>S.trains.find(t=>t.id===id);

function newState(assist,freq=1,endless=false,sandbox=false){
  const sw={},xing={};
  for(const k in N)if(N[k].sw)sw[k]=0;
  for(const x of CROSSINGS)xing[x.id]={t:0,on:false,hold:0,block:0};
  return {map:MAP_ID,assist,endless,sandbox,freq,freqPeak:freq,t:0,score:0,done:0,inc:0,trains:[],sw,sig:{},passing:{},resE:{},resN:{},crane:null,xing,work:null,workWait:WORK_FIRST,next:1,serial:101,spawned:0,special:SPECIAL_WINDOW[0]+Math.random()*(SPECIAL_WINDOW[1]-SPECIAL_WINDOW[0]),over:false,log:[]};
}

function clockText(t){
  const m=Math.floor(990+t*.3);
  return String(Math.floor(m/60)%24).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
}

function setFrequency(freq){
  S.freq=freq;
  S.freqPeak=Math.max(S.freqPeak,freq);
  S.next=Math.min(S.next,16*FREQ[freq].gap);
}

function radio(msg,tone){
  S.log.unshift({at:clockText(S.t),msg,tone:tone||""});
  if(S.log.length>30)S.log.pop();
  HOOKS.radio();
}

function nextEdge(node,from){
  const n=N[node];
  if(n.sw){
    if(from===n.sw.c)return n.sw.b[S.sw[node]];
    return n.sw.b.indexOf(from)===S.sw[node]?n.sw.c:"blocked";
  }
  if(n.t)return null;
  return ADJ[node].find(e=>e!==from)||null;
}

function occupies(tr,edgeId){
  if(tr.outside)return false;
  const tail=tr.s-lenOf(tr);
  return tr.path.some(el=>el.e===edgeId&&el.start<=tr.s&&el.start+E[el.e].len>=tail);
}
const occupied=(edgeId,except)=>S.trains.some(t=>t!==except&&occupies(t,edgeId));
const leaving=edgeId=>S.trains.some(t=>{
  if(t.outside)return false;
  const el=t.path[t.path.length-1];
  return el.e===edgeId&&N[toNode(el)].t==="portal"&&t.s>el.start+E[edgeId].len-30;
});

function spans(node,except){
  return S.trains.some(tr=>{
    if(tr.outside||tr===except)return false;
    const tail=tr.s-lenOf(tr);
    for(let i=1;i<tr.path.length;i++){
      const d=tr.path[i].start;
      if(d>tail-10&&d<tr.s+10&&toNode(tr.path[i-1])===node)return true;
    }
    const last=tr.path[tr.path.length-1];
    return toNode(last)===node&&last.start+E[last.e].len-tr.s<8;
  });
}

function trace(sig){
  let node=sig.node,from=sig.edge;
  const edges=[],nodes=[],flips=[];
  for(let i=0;i<40;i++){
    nodes.push(node);
    let nx=nextEdge(node,from);
    if(nx===null)break;
    if(nx==="blocked"){flips.push(node);nx=N[node].sw.c}
    edges.push(nx);
    const far=other(E[nx],node);
    if(SIG_AT[nx+":"+far])break;
    node=far;
    from=nx;
  }
  return {edges,nodes,flips};
}

function facingTraffic(node,except){
  return S.trains.some(tr=>{
    if(tr===except||tr.crash||(tr.outside&&!S.sig[PORTALS[tr.from].sig]))return false;
    const last=tr.path[tr.path.length-1];
    let e=E[last.e],at=toNode(last),left=last.start+e.len-tr.s;
    for(let k=0;k<12&&left<FACING_RANGE;k++){
      if(at===node)return e.id===N[node].sw.c;
      const sig=SIG_AT[e.id+":"+at];
      if(sig&&!(k===0&&last.passed)&&!S.sig[sig.id])return false;
      const nx=N[at].t?null:nextEdge(at,e.id);
      if(!nx||nx==="blocked")return false;
      e=E[nx];
      at=other(e,at);
      left+=e.len;
    }
    return false;
  });
}

function alignAhead(tr){
  if(tr.hold)return;
  const last=tr.path[tr.path.length-1];
  let e=E[last.e],node=toNode(last),left=last.start+e.len-tr.s;
  for(let k=0;k<10&&left<ALIGN_RANGE;k++){
    const sig=SIG_AT[e.id+":"+node];
    if(sig&&!(k===0&&last.passed)&&!S.sig[sig.id])return;
    if(N[node].t)return;
    let nx=nextEdge(node,e.id);
    if(nx==="blocked"){
      const res=S.resN[node],common=N[node].sw.c;
      if((res&&res.tr!==tr.id)||spans(node,tr)||occupied(common,tr)||facingTraffic(node,tr))return;
      S.sw[node]=1-S.sw[node];
      S.resN[node]={sig:"",tr:tr.id};
      radio(["autoSwitch",tr.id,N[node].n]);
      HOOKS.beep("switch");
      nx=common;
    }
    e=E[nx];
    node=other(e,node);
    left+=e.len;
  }
}

function release(test){
  for(const table of [S.resE,S.resN])for(const k in table)if(test(table[k]))delete table[k];
}

function deny(x,z,why){
  HOOKS.flash(x,z);
  radio(why,"bad");
  HOOKS.beep("deny");
  return false;
}

const isEntry=sig=>Object.values(PORTALS).some(p=>p.sig===sig.id);

function openSignal(sig){
  const r=trace(sig);
  if(isEntry(sig))r.edges.unshift(sig.edge);
  const closed=closedReason(sig,r.edges);
  if(closed)return closed;
  if(guarded()){
    if(r.edges.some(e=>S.resE[e]))return ["whyRoute"];
    if(r.edges.some(e=>occupied(e)))return ["whyTrain"];
    const busy=r.nodes.find(n=>N[n].sw&&(S.resN[n]||spans(n)))||r.flips.find(n=>facingTraffic(n));
    if(busy)return ["whySwitch",N[busy].n];
    for(const e of r.edges)S.resE[e]={sig:sig.id,tr:null};
    for(const n of r.nodes)if(!S.resN[n])S.resN[n]={sig:sig.id,tr:null};
  }
  const turned=[];
  for(const n of r.flips)if(guarded()||(!spans(n)&&!facingTraffic(n))){S.sw[n]=1-S.sw[n];turned.push(N[n].n)}
  S.sig[sig.id]=true;
  radio(["opened",sig.id,turned]);
  HOOKS.beep("open");
  return "";
}

function reserveOpen(){
  for(const id in S.sig){
    if(!S.sig[id])continue;
    const sig=SIGS[id],r=trace(sig);
    if(isEntry(sig))r.edges.unshift(sig.edge);
    for(const e of r.edges)if(!S.resE[e])S.resE[e]={sig:id,tr:null};
    for(const n of r.nodes)if(!S.resN[n])S.resN[n]={sig:id,tr:null};
  }
}

function toggleSignal(sig){
  if(S.passing[sig.id]&&!S.sig[sig.id]){
    HOOKS.note(["passing",sig.id]);
    return true;
  }
  if(S.sig[sig.id]){
    S.sig[sig.id]=false;
    release(r=>r.sig===sig.id&&!r.tr);
    radio(["closedSig",sig.id]);
    HOOKS.beep("close");
    return true;
  }
  const why=openSignal(sig);
  if(!why)return true;
  const msg=["denied",sig.id,why];
  HOOKS.note(msg);
  return deny(sig.x,sig.z,msg);
}

function toggleSwitch(node){
  const n=N[node];
  if(spans(node))return deny(n.x,n.z,["switchBusy",n.n]);
  if(guarded()&&S.resN[node])return deny(n.x,n.z,["switchLocked",n.n]);
  S.sw[node]=1-S.sw[node];
  HOOKS.beep("switch");
  return true;
}

function canReverse(tr){
  if(tr.crash||tr.outside||tr.v>.5||tr.path.length!==1)return false;
  const el=tr.path[0],e=E[el.e];
  if(tr.dwell>0&&pendingJobs(tr).some(j=>j.k==="shop"&&jobMatches(j,e)))return false;
  return e.kind!=="track"&&tr.s-lenOf(tr)>=el.start-.5&&tr.s<=el.start+e.len;
}

function reverse(tr){
  if(!canReverse(tr))return false;
  const el=tr.path[0],e=E[el.e];
  tr.s=e.len-(tr.s-el.start-lenOf(tr));
  tr.path=[{e:el.e,d:-el.d,start:0,passed:false}];
  tr.v=0;
  tr.flip=!tr.flip;
  release(r=>r.tr===tr.id);
  for(const id in S.passing)if(S.passing[id].tr===tr.id)delete S.passing[id];
  return true;
}

function removeTrain(tr){
  release(r=>r.tr===tr.id);
  S.trains=S.trains.filter(t=>t!==tr);
}

function addScore(n,x,z){
  if(n<0)n=fine(n);
  S.score+=n;
  if(!S.demo)bankAdd(n);
  HOOKS.pop(x,z,(n>0?"+":"")+money(n),n>0);
}

function payFee(n,x,z){
  S.score-=n;
  if(!S.demo)bankAdd(-n);
  HOOKS.pop(x,z,money(-n),false);
}

function towTrain(tr,message){
  const p=(!tr.outside&&carPos(tr,tr.s-TL/2))||N[PORTALS[tr.from].node];
  addScore(-TOW_FEE,clamp(p.x,70,W-70),clamp(p.z,60,H-60));
  radio([message||(tr.outside?"entryRefused":"towed"),tr.id],"bad");
  removeTrain(tr);
}

const pendingJobs=tr=>tr.jobs.filter(j=>!j.done);
const jobMatches=(j,e)=>j.k==="work"?e.id===j.edge:j.k==="platform"?e.kind==="platform"&&e.station===j.st:e.kind===JOB_KIND[j.k];
const jobText=j=>txt("job",j);
const needOf=(tr,j)=>!j||j.k==="platform"?TYPES[tr.type].need*turnaround():j.k==="work"?workTime():j.k==="terminal"?unloadTime():j.k==="load"?loadTime():shopTime();

function exitTrain(tr,key){
  const T=TYPES[tr.type],node=N[PORTALS[key].node];
  if(tr.type==="mt"){
    radio(["repairLeft",tr.id]);
    removeTrain(tr);
    return;
  }
  let pts;
  if(key!==tr.to){pts=-80;radio(["wrongExit",tr.id,key,tr.to],"bad");HOOKS.beep("deny")}
  else if(pendingJobs(tr).length){pts=-60;radio(["missed",tr.id,pendingJobs(tr)[0]],"bad");HOOKS.beep("deny")}
  else{
    pts=tr.left>0?T.points+Math.round(tr.left/2):Math.round(T.points/2);
    pts=Math.round(pts*(1+.15*perk("fares"))*(tr.type==="bb"&&perk("sponsor")?2:1));
    S.done++;
    radio(["arrived",tr.id,key,tr.left>0],"good");
    HOOKS.beep("good");
  }
  addScore(pts,node.x,node.z);
  removeTrain(tr);
}

function reach(tr,limit){
  const out=[];
  if(tr.crash)return out;
  if(tr.outside&&!S.sig[PORTALS[tr.from].sig])return out;
  const last=tr.path[tr.path.length-1];
  let e=E[last.e],d=last.d,node=toNode(last),local=tr.s-last.start,base=0;
  const L=lenOf(tr),jobs=pendingJobs(tr);
  if(tr.hold)limit=Math.min(limit,tr.v*tr.v/(2*DEC*2)+12);
  for(let k=0;k<14;k++){
    let stop=Infinity;
    const sig=SIG_AT[e.id+":"+node];
    if(sig&&!(k===0&&last.passed)&&!S.sig[sig.id])stop=e.len-10;
    const job=jobs.find(j=>jobMatches(j,e));
    if(job)stop=Math.min(stop,job.k==="terminal"?e.len-10:(e.len+L)/2);
    if(N[node].t==="buffer")stop=Math.min(stop,e.len-10);
    const hits=XHITS[e.id];
    if(hits)for(const h of hits){
      const hl=d>0?h.d:e.len-h.d,dist=base+hl-local;
      if(dist>-40&&dist<=limit&&hl-40<stop)out.push({c:h.c,dist});
    }
    if(stop<Infinity)break;
    base+=e.len-local;
    if(base>limit)break;
    const nx=N[node].t?null:nextEdge(node,e.id);
    if(!nx||nx==="blocked")break;
    e=E[nx];
    d=e.a===node?1:-1;
    node=other(e,node);
    local=0;
  }
  return out;
}

function covers(tr,x){
  if(tr.outside)return false;
  const tail=tr.s-lenOf(tr);
  for(const el of tr.path){
    const hits=XHITS[el.e];
    if(!hits)continue;
    for(const h of hits){
      if(h.c!==x)continue;
      const pos=el.start+(el.d>0?h.d:E[el.e].len-h.d);
      if(pos>=tail-44&&pos<=tr.s+44)return true;
    }
  }
  return false;
}

function updateCrossings(dt){
  const near=new Set();
  for(const tr of S.trains)for(const h of reach(tr,APPROACH))near.add(h.c);
  for(const x of CROSSINGS){
    const st=S.xing[x.id];
    let need=near.has(x.id),blocking=false;
    for(const tr of S.trains)if(covers(tr,x.id)){need=true;if(tr.v<2)blocking=true}
    st.hold=need?.5:Math.max(0,st.hold-dt);
    st.on=need||st.hold>0;
    st.t=st.on?Math.min(1,st.t+dt/2.2):Math.max(0,st.t-dt/1.6);
    st.age=st.on?(st.age||0)+dt:0;
    st.block=blocking?st.block+dt:0;
    if(st.block>25){
      st.block=0;
      addScore(-15,x.x,x.z);
      radio(["complaint",x.name],"bad");
    }
  }
}

const crossingSafe=id=>S.xing[id].t>=1&&!TRAFFIC.inside[id];

function obstacleAhead(tr){
  const range=tr.v*tr.v/(4*DEC)+70,head=carPos(tr,tr.s);
  if(!head)return Infinity;
  const cloud=[],order=S.trains.indexOf(tr);
  S.trains.forEach((o,i)=>{
    if(o===tr||o.outside)return;
    const p=carPos(o,o.s);
    if(!p||Math.hypot(p.x-head.x,p.z-head.z)>range+lenOf(o)+120)return;
    cloud.push(p,...bodyPoints(o));
    if(i<order&&o.v>1)cloud.push(...pointsAhead(o,o.v*o.v/(4*DEC)+24).map(a=>a.p));
  });
  if(!cloud.length)return Infinity;
  const hit=pointsAhead(tr,range).find(a=>cloud.some(q=>(a.p.x-q.x)**2+(a.p.z-q.z)**2<150));
  return hit?hit.k:Infinity;
}

function pointsAhead(tr,range){
  const out=[],last=tr.path[tr.path.length-1];
  let e=E[last.e],d=last.d,node=toNode(last),local=tr.s-last.start;
  for(let k=8;k<=range;k+=8){
    local+=8;
    while(local>e.len){
      const nx=N[node].t?null:nextEdge(node,e.id);
      if(!nx||nx==="blocked")return out;
      local-=e.len;
      e=E[nx];
      d=e.a===node?1:-1;
      node=other(e,node);
    }
    out.push({k,p:pointAt(e,d>0?local:e.len-local)});
  }
  return out;
}

function stepTrain(tr,dt){
  const T=TYPES[tr.type],L=lenOf(tr),boost=speedBoost(tr);
  if(tr.outside){
    const entry=PORTALS[tr.from];
    if(!S.sig[entry.sig]||leaving(entry.entry)||(guarded()&&occupied(entry.entry)))return;
    if(reach(tr,APPROACH).some(h=>h.dist<130&&!crossingSafe(h.c)))return;
    tr.outside=false;
    tr.v=T.vmax*boost*.7;
  }
  alignAhead(tr);
  let el=tr.path[tr.path.length-1],e=E[el.e];
  let end=el.start+e.len,to=toNode(el);
  const sig=SIG_AT[el.e+":"+to],sp=end-10;
  let dist=Infinity;
  if(sig&&!el.passed&&!S.sig[sig.id])dist=Math.max(0,sp-tr.s);
  if(N[to].t==="buffer"||nextEdge(to,el.e)==="blocked")dist=Math.min(dist,Math.max(0,sp-tr.s));
  for(const h of reach(tr,300)){
    const stop=h.dist-44;
    if(stop>=-2&&!crossingSafe(h.c))dist=Math.min(dist,Math.max(0,stop));
  }
  const job=pendingJobs(tr).find(j=>jobMatches(j,e));
  if(job){
    const jp=job.k==="terminal"?sp:el.start+(e.len+L)/2;
    const jd=Math.max(0,jp-tr.s);
    dist=Math.min(dist,jd);
    if(jd<.5&&tr.v<.5){
      if(job.k==="terminal"){
        const owner=S.crane&&trainById(S.crane);
        if(!owner||!pendingJobs(owner).some(j=>j.k==="terminal"))S.crane=tr.id;
      }
      if(job.k!=="terminal"||S.crane===tr.id)tr.dwell+=dt;
      if(tr.dwell>=needOf(tr,job)){
        job.done=true;
        tr.dwell=0;
        if(job.k==="terminal"){S.crane=null;tr.unloaded=true;reverse(tr);radio(["unloaded",tr.id])}
        else if(job.k==="work"){S.work=null;radio(["repaired",job.edge],"good")}
        else if(job.k==="load"){tr.loaded=true;radio(["loaded",tr.id],"good")}
        else if(job.k==="shop")radio(["serviced",tr.id],"good");
        else radio(["boarded",tr.id,e.id]);
        HOOKS.beep("call");
        return;
      }
    }
  }
  tr.braked=false;
  if(perk("brakes")){
    const free=Math.max(0,obstacleAhead(tr)-16);
    if(free<dist){dist=free;tr.braked=true}
  }
  let target=tr.hold?0:Math.min(T.vmax*boost,Math.sqrt(2*DEC*dist));
  if(!tr.hold&&dist>.01&&target<10)target=10;
  tr.v=target>tr.v?Math.min(target,tr.v+ACC*boost*dt):Math.max(target,tr.v-DEC*2*dt);
  if(tr.v>1&&S.crane===tr.id)S.crane=null;
  const move=Math.min(tr.v*dt,dist);
  tr.s+=move;
  if(move>=dist)tr.v=0;
  if(sig&&!el.passed&&S.sig[sig.id]&&tr.s>=sp){
    el.passed=true;
    S.sig[sig.id]=false;
    S.passing[sig.id]={tr:tr.id,s:sp};
    for(const table of [S.resE,S.resN])for(const k in table)if(table[k].sig===sig.id&&!table[k].tr)table[k].tr=tr.id;
  }
  while(tr.s>end){
    if(N[to].t==="portal")break;
    const nx=N[to].t?null:nextEdge(to,el.e);
    if(!nx||nx==="blocked"){tr.s=end;tr.v=0;break}
    el={e:nx,d:E[nx].a===to?1:-1,start:end,passed:false};
    tr.path.push(el);
    end=el.start+E[nx].len;
    to=toNode(el);
  }
  while(tr.path.length>1&&tr.path[0].start+E[tr.path[0].e].len<tr.s-L-1){
    const old=tr.path.shift(),node=toNode(old);
    if(S.resE[old.e]&&S.resE[old.e].tr===tr.id)delete S.resE[old.e];
    if(S.resN[node]&&S.resN[node].tr===tr.id)delete S.resN[node];
  }
  if(N[to].t==="portal"&&tr.s-L>end+240){
    const key=Object.keys(PORTALS).find(k=>PORTALS[k].node===to);
    exitTrain(tr,key);
  }
}

function carPos(tr,d){
  const first=tr.path[0];
  if(d<first.start){
    const e=E[first.e],from=first.d>0?e.a:e.b;
    if(N[from].t!=="portal")return null;
    const p=pointAt(e,first.d>0?0:e.len),a=p.a+(first.d<0?Math.PI:0),k=d-first.start;
    return {x:p.x+Math.cos(a)*k,z:p.z+Math.sin(a)*k,a};
  }
  for(let i=tr.path.length-1;i>=0;i--){
    const el=tr.path[i];
    if(d>=el.start){
      const e=E[el.e],local=d-el.start;
      if(local>e.len&&N[toNode(el)].t!=="portal")return null;
      const p=pointAt(e,el.d>0?local:e.len-local);
      if(el.d<0)p.a+=Math.PI;
      if(local>e.len){p.x+=Math.cos(p.a)*(local-e.len);p.z+=Math.sin(p.a)*(local-e.len)}
      return p;
    }
  }
  return null;
}

function bodyPoints(tr){
  const pts=[];
  if(tr.outside)return pts;
  for(let d=tr.s-lenOf(tr);d<=tr.s;d+=9){const p=carPos(tr,d);if(p)pts.push(p)}
  return pts;
}

function checkCrashes(){
  const clouds=S.trains.map(bodyPoints);
  for(let i=0;i<S.trains.length;i++)for(let j=i+1;j<S.trains.length;j++){
    const a=S.trains[i],b=S.trains[j];
    if(a.crash||b.crash)continue;
    const hit=clouds[i].find(p=>clouds[j].some(q=>(p.x-q.x)**2+(p.z-q.z)**2<120));
    if(!hit)continue;
    a.crash=b.crash=5;
    a.v=b.v=0;
    S.inc++;
    addScore(-300,hit.x,hit.z);
    radio(["crash",a.id,b.id],"bad");
    HOOKS.crash(hit.x,hit.z);
    HOOKS.beep("crash");
  }
}

function spawn(){
  const free=Object.keys(PORTALS).filter(k=>!S.trains.some(t=>t.outside&&t.from===k));
  if(!free.length)return false;
  let type,from,to;
  const script=MAP.script[S.spawned];
  if(script){
    [type,from,to]=script;
    if(!free.includes(from))return false;
  }else{
    from=rnd(free);
    type=S.t>=S.special&&!S.trains.some(t=>t.type==="bb")?"bb":MAP.pick(from);
    to=rnd(DESTS[from]);
  }
  const order=MAP.order(type,from,to,!!script,S.t>200);
  const {jobs,extra,box}=order;
  to=order.to;
  const T=TYPES[type],id=type==="bb"?T.code+" 2027":T.code+" "+S.serial++,budget=T.budget+extra;
  const cars=type==="px"?passengerSize():type==="ex"?shortTrain():sizeOf(type),livery=type==="px"?Math.floor(Math.random()*LIVERY_COUNT):MAP.paintedLocos?Math.floor(Math.random()*LOCO_PAINTS):0;
  S.trains.push({id,type,cars,livery,from,to,jobs,box,unloaded:false,loaded:false,dwell:0,hold:false,outside:true,flip:false,v:0,s:0,path:[{e:PORTALS[from].entry,d:1,start:0,passed:false}],budget,left:budget,crash:0});
  S.spawned++;
  if(type==="bb"){
    S.special=perk("sponsor")?S.t+200+Math.random()*80:S.endless?S.t+480+Math.random()*240:1e9;
    radio(["special",id,from,to],"good");
  }else radio(["request",id,from,to,jobs]);
  HOOKS.beep("call");
  return true;
}

function step(dt){
  if(S.over)return;
  S.t+=dt;
  if(S.endless||S.t<SHIFT){
    S.next-=dt;
    const f=FREQ[S.freq],cap=Math.max(2,Math.min(f.max,f.base+Math.floor(S.t/f.every))+MAP.capacity);
    if(S.next<=0){
      if(S.trains.filter(t=>t.type!=="mt").length<cap&&spawn())S.next=(S.spawned<4?16:Math.max(10,22-S.t/40)+Math.random()*6)*f.gap;
      else S.next=2;
    }
  }
  for(const id in S.passing){
    const p=S.passing[id],t=trainById(p.tr);
    if(!t||t.s-lenOf(t)>p.s)delete S.passing[id];
  }
  updateCrossings(dt);
  for(const tr of [...S.trains]){
    if(tr.crash){tr.crash-=dt;if(tr.crash<=0)removeTrain(tr);continue}
    tr.left-=dt;
    stepTrain(tr,dt);
  }
  stepRepair(dt);
  stepDispatcher(dt);
  checkCrashes();
  if(!S.endless&&(S.inc>=3||(S.t>=SHIFT&&(!S.trains.some(t=>t.type!=="mt")||S.t>=SHIFT+120)))){S.over=true;HOOKS.beep("call")}
}

function plan(tr,reversed){
  let last=tr.path[tr.path.length-1];
  if(reversed)last={e:last.e,d:-last.d};
  const all=pendingJobs(tr);
  if(all.some(j=>j.k==="terminal"&&jobMatches(j,E[last.e])))return {edges:[],turns:[]};
  const jobs=all.filter(j=>!jobMatches(j,E[last.e]));
  const goal=PORTALS[tr.to].node;
  const ahead=SIG_AT[last.e+":"+toNode(last)];
  const mine=r=>r.tr===tr.id||(!r.tr&&ahead&&r.sig===ahead.id);
  const closed=tr.type!=="mt"&&S.work&&S.work.edge;
  for(const [avoid,shut] of [[true,true],[false,true],[false,false]]){
    const queue=[{node:toNode(last),from:last.e,edges:[],turns:[]}],seen=new Set();
    while(queue.length){
      const q=queue.shift(),n=N[q.node];
      if(!jobs.length&&q.node===goal)return q;
      let options=[];
      if(n.sw)options=q.from===n.sw.c?[n.sw.b[S.sw[q.node]],n.sw.b[1-S.sw[q.node]]]:[n.sw.c];
      else if(!n.t)options=ADJ[q.node].filter(x=>x!==q.from);
      for(const nx of options){
        if(seen.has(q.node+nx))continue;
        seen.add(q.node+nx);
        if(shut&&nx===closed)continue;
        if(avoid&&E[nx].kind!=="track"&&(S.resE[nx]&&!mine(S.resE[nx])||S.trains.some(t=>t!==tr&&occupies(t,nx))))continue;
        let turns=q.turns;
        if(n.sw&&q.from===n.sw.c&&n.sw.b.indexOf(nx)!==S.sw[q.node])turns=[...turns,{node:q.node,at:q.edges.length}];
        const found={node:other(E[nx],q.node),from:nx,edges:[...q.edges,nx],turns};
        if(jobs.some(j=>jobMatches(j,E[nx])))return found;
        queue.push(found);
      }
    }
  }
  return null;
}

function nextStep(tr){
  const p=plan(tr);
  if(!p)return null;
  const last=tr.path[tr.path.length-1];
  const sig=SIG_AT[last.e+":"+toNode(last)];
  const needSignal=sig&&!last.passed&&!S.sig[sig.id]?sig:null;
  let limit=p.edges.length;
  for(let i=0,node=toNode(last);i<p.edges.length;i++){
    node=other(E[p.edges[i]],node);
    if(SIG_AT[p.edges[i]+":"+node]){limit=i+1;break}
  }
  return {plan:p,signal:needSignal,turns:p.turns.filter(x=>x.at<limit).map(x=>x.node)};
}

function goalText(tr){
  const j=pendingJobs(tr)[0];
  return j?jobText(j):txt("head",tr.to);
}

function adviceFor(tr){
  if(tr.crash)return "";
  if(tr.type==="mt")return "";
  if(tr.outside&&S.sig[PORTALS[tr.from].sig])return "";
  if(tr.hold)return txt("held",tr.id);
  const last=tr.path[tr.path.length-1],e=E[last.e];
  if(tr.dwell>0&&tr.v<1)return txt(e.kind==="terminal"?"craneNow":e.kind==="quarry"?"loadingNow":e.kind==="depot"?"shopNow":"boardingNow",tr.id,e.id);
  const n=nextStep(tr);
  if(!n)return plan(tr,true)?txt("reverseHint",tr.id,tr.to):"";
  if(!n.turns.length&&!n.signal)return "";
  return txt("advice",tr.id,goalText(tr),n.turns.map(k=>N[k].n),n.signal&&n.signal.id);
}

function autoRoute(tr,quiet){
  if(tr.crash||tr.type==="mt")return false;
  const n=nextStep(tr);
  if(!n){
    if(plan(tr,true)&&canReverse(tr))return reverse(tr);
    return false;
  }
  if(!n.signal)return false;
  const last=tr.path[tr.path.length-1];
  if(pendingJobs(tr).some(j=>jobMatches(j,E[last.e])))return false;
  const locked=n.turns.find(k=>S.resN[k]||spans(k));
  if(locked){if(!quiet)deny(N[locked].x,N[locked].z,["routeBusy",tr.id,N[locked].n]);return false}
  if(quiet){
    for(const k of n.turns)S.sw[k]=1-S.sw[k];
    if(!openSignal(n.signal))return true;
    for(const k of n.turns)S.sw[k]=1-S.sw[k];
    return false;
  }
  for(const k of n.turns)toggleSwitch(k);
  return toggleSignal(n.signal);
}

const shopPhase=p=>SHOP_PHASES.filter(k=>p>=k).length;

function statusOf(tr){
  if(tr.crash)return txt("crashed");
  if(tr.outside)return txt("waitingEntry",tr.from);
  if(tr.hold)return txt("heldStatus");
  if(tr.braked&&tr.v<1)return txt("braked");
  const last=tr.path[tr.path.length-1],e=E[last.e],to=toNode(last);
  if(tr.type==="mt"&&tr.dwell>0&&tr.v<1)return txt("working",e.id,Math.min(100,Math.floor(tr.dwell/workTime()*100)));
  if(tr.dwell>0&&tr.v<1){
    if(e.kind==="terminal")return txt("unloading",e.id,Math.min(6,Math.floor(tr.dwell/unloadTime()*6)));
    if(e.kind==="quarry")return txt("loadingStatus",Math.min(100,Math.floor(tr.dwell/loadTime()*100)));
    if(e.kind==="depot")return txt("shopStatus",shopPhase(tr.dwell/shopTime()));
    return txt("boarding",e.id);
  }
  if(e.kind==="terminal"&&S.crane&&S.crane!==tr.id&&pendingJobs(tr).some(j=>j.k==="terminal")&&tr.v<.5)return txt("waitCrane");
  const work=tr.type==="mt"&&pendingJobs(tr)[0];
  if(tr.v>.5)return work?txt("heading",work.edge):e.name?txt("passingBy",e.id):txt("moving");
  const sig=SIG_AT[last.e+":"+to];
  if(sig&&!last.passed&&!S.sig[sig.id])return txt("atSignal",sig.id);
  if(N[to].sw&&nextEdge(to,last.e)==="blocked")return txt("waitSwitch",N[to].n);
  if(reach(tr,120).some(h=>!crossingSafe(h.c)))return txt("waitGate");
  return txt("stopped");
}
