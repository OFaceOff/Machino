"use strict";
const ACC=36,DEC=62,SHIFT=600,APPROACH=430,ALIGN_RANGE=340,FACING_RANGE=520,UNLOAD_TIME=18;
const TYPES={
  px:{name:"Passageiro",code:"PX",cars:4,vmax:90,points:100,budget:100,color:"#2f74d0",need:6},
  ex:{name:"Expresso",code:"EX",cars:4,vmax:125,points:150,budget:70,color:"#c93a30",need:0},
  cg:{name:"Carga",code:"CG",cars:7,vmax:66,points:140,budget:140,color:"#e0921f",need:8}
};

const HOOKS={radio(){},beep(){},pop(){},flash(){},crash(){},note(){}};
let S=null;
const TRAFFIC={inside:{}};

const rnd=a=>a[Math.floor(Math.random()*a.length)];
const other=(e,node)=>e.a===node?e.b:e.a;
const toNode=el=>el.d>0?E[el.e].b:E[el.e].a;
const lenOf=tr=>TYPES[tr.type].cars*(TL+TG)-TG;
const trainById=id=>S.trains.find(t=>t.id===id);

function newState(assist){
  const sw={},xing={};
  for(const k in N)if(N[k].sw)sw[k]=0;
  for(const x of CROSSINGS)xing[x.id]={t:0,on:false,hold:0,block:0};
  return {assist,t:0,score:0,done:0,inc:0,trains:[],sw,sig:{},passing:{},resE:{},resN:{},crane:null,xing,work:null,workWait:WORK_FIRST,next:1,serial:101,spawned:0,over:false,log:[]};
}

function clockText(t){
  const m=Math.floor(990+t*.3);
  return String(Math.floor(m/60)%24).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
}

function radio(text,tone){
  S.log.unshift({at:clockText(S.t),text,tone:tone||""});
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
      radio(tr.id+" ajustou o AMV "+N[node].n+" para passar.");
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
  if(S.assist){
    if(r.edges.some(e=>S.resE[e]))return "outra rota aberta usa esse trecho";
    if(r.edges.some(e=>occupied(e)))return "há um trem na via à frente";
    const busy=r.nodes.find(n=>N[n].sw&&(S.resN[n]||spans(n)))||r.flips.find(n=>facingTraffic(n));
    if(busy)return "o AMV "+N[busy].n+" está em uso";
    for(const e of r.edges)S.resE[e]={sig:sig.id,tr:null};
    for(const n of r.nodes)if(!S.resN[n])S.resN[n]={sig:sig.id,tr:null};
  }
  const turned=[];
  for(const n of r.flips)if(S.assist||(!spans(n)&&!facingTraffic(n))){S.sw[n]=1-S.sw[n];turned.push(N[n].n)}
  S.sig[sig.id]=true;
  radio("Sinal "+sig.id+" aberto"+(turned.length?" (AMV "+turned.join(" e ")+" ajustado)":"")+".");
  HOOKS.beep("open");
  return "";
}

function toggleSignal(sig){
  if(S.passing[sig.id]&&!S.sig[sig.id]){
    HOOKS.note("Sinal "+sig.id+": o trem está passando, ele fecha sozinho em seguida.");
    return true;
  }
  if(S.sig[sig.id]){
    S.sig[sig.id]=false;
    release(r=>r.sig===sig.id&&!r.tr);
    radio("Sinal "+sig.id+" fechado.");
    HOOKS.beep("close");
    return true;
  }
  const why=openSignal(sig);
  if(!why)return true;
  const text="Sinal "+sig.id+" não abriu: "+why+".";
  HOOKS.note(text);
  return deny(sig.x,sig.z,text);
}

function toggleSwitch(node){
  const n=N[node];
  if(spans(node))return deny(n.x,n.z,"AMV "+n.n+" ocupado por um trem.");
  if(S.assist&&S.resN[node])return deny(n.x,n.z,"AMV "+n.n+" travado por uma rota aberta.");
  S.sw[node]=1-S.sw[node];
  HOOKS.beep("switch");
  return true;
}

function canReverse(tr){
  if(tr.crash||tr.outside||tr.v>.5||tr.path.length!==1)return false;
  const el=tr.path[0],e=E[el.e];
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
  S.score+=n;
  HOOKS.pop(x,z,(n>0?"+":"")+n,n>0);
}

const pendingJobs=tr=>tr.jobs.filter(j=>!j.done);
const jobMatches=(j,e)=>j.k==="work"?e.id===j.edge:j.k==="terminal"?e.kind==="terminal":e.kind==="platform"&&e.station===j.st;
const jobText=j=>j.k==="work"?"fazer manutenção "+inTrack(j.edge):j.k==="terminal"?"descarregar no pátio":"parar na "+(j.st==="central"?"Central":"Estação Jardim");
const needOf=(tr,j)=>j&&j.k==="work"?WORK_TIME:j&&j.k==="terminal"?UNLOAD_TIME:TYPES[tr.type].need;

function exitTrain(tr,key){
  const T=TYPES[tr.type],node=N[PORTALS[key].node];
  if(tr.type==="mt"){
    radio("Trem de reparos "+tr.id+" deixou a área.");
    removeTrain(tr);
    return;
  }
  let pts;
  if(key!==tr.to){pts=-80;radio(tr.id+" saiu para "+PORTALS[key].name+", mas o destino era "+PORTALS[tr.to].name+".","bad");HOOKS.beep("deny")}
  else if(pendingJobs(tr).length){pts=-60;radio(tr.id+" foi embora sem "+jobText(pendingJobs(tr)[0])+".","bad");HOOKS.beep("deny")}
  else{
    pts=tr.left>0?T.points+Math.round(tr.left/2):Math.round(T.points/2);
    S.done++;
    radio(tr.id+" chegou a "+PORTALS[key].name+(tr.left>0?" no horário.":" com atraso."),"good");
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
    st.block=blocking?st.block+dt:0;
    if(st.block>25){
      st.block=0;
      addScore(-15,x.x,x.z);
      radio("Moradores reclamam: trem parado na passagem da "+x.name+".","bad");
    }
  }
}

const crossingSafe=id=>S.xing[id].t>=1&&!TRAFFIC.inside[id];

function stepTrain(tr,dt){
  const T=TYPES[tr.type],L=lenOf(tr);
  if(tr.outside){
    const entry=PORTALS[tr.from];
    if(!S.sig[entry.sig]||leaving(entry.entry)||(S.assist&&occupied(entry.entry)))return;
    if(reach(tr,APPROACH).some(h=>h.dist<130&&!crossingSafe(h.c)))return;
    tr.outside=false;
    tr.v=T.vmax*.7;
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
        if(job.k==="terminal"){S.crane=null;tr.unloaded=true;reverse(tr);radio(tr.id+" teve os containers descarregados e já inverteu o sentido. Aguardando sinal.")}
        else if(job.k==="work"){S.work=null;radio("Reparos concluídos: "+theTrack(job.edge)+" está liberad"+(fem(job.edge)?"a":"o")+".","good")}
        else radio(tr.id+" embarque concluído na "+e.name+".");
        HOOKS.beep("call");
        return;
      }
    }
  }
  let target=tr.hold?0:Math.min(T.vmax,Math.sqrt(2*DEC*dist));
  if(!tr.hold&&dist>.01&&target<10)target=10;
  tr.v=target>tr.v?Math.min(target,tr.v+ACC*dt):Math.max(target,tr.v-DEC*2*dt);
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

function checkCrashes(){
  const clouds=S.trains.map(tr=>{
    const pts=[];
    if(tr.outside)return pts;
    for(let d=tr.s-lenOf(tr);d<=tr.s;d+=9){const p=carPos(tr,d);if(p)pts.push(p)}
    return pts;
  });
  for(let i=0;i<S.trains.length;i++)for(let j=i+1;j<S.trains.length;j++){
    const a=S.trains[i],b=S.trains[j];
    if(a.crash||b.crash)continue;
    const hit=clouds[i].find(p=>clouds[j].some(q=>(p.x-q.x)**2+(p.z-q.z)**2<120));
    if(!hit)continue;
    a.crash=b.crash=5;
    a.v=b.v=0;
    S.inc++;
    addScore(-300,hit.x,hit.z);
    radio("Colisão entre "+a.id+" e "+b.id+"! Via interditada.","bad");
    HOOKS.crash(hit.x,hit.z);
    HOOKS.beep("crash");
  }
}

const station=st=>({k:"platform",st,done:false});

function spawn(){
  const free=Object.keys(PORTALS).filter(k=>!S.trains.some(t=>t.outside&&t.from===k));
  if(!free.length)return false;
  let type,from,to;
  const script=[["px","O","L"],["px","A","O"],["ex","L","O"],["cg","O","O"]][S.spawned];
  if(script){
    [type,from,to]=script;
    if(!free.includes(from))return false;
  }else{
    from=rnd(free);
    const r=Math.random();
    type=r<.48?"px":r<.68?"ex":"cg";
    to=rnd(DESTS[from]);
  }
  const jobs=[];
  let extra=0;
  if(type==="px"){
    if(!script&&S.t>200&&Math.random()<.14){to=from;extra+=45}
    jobs.push(station("central"));
    if(from==="A"||to==="A"){jobs.push(station("jardim"));extra+=20}
  }
  if(type==="cg"&&(from==="O"||from==="S"||from==="N")&&(script||Math.random()<.55)){
    if(!script)to=rnd(["O","S","N"]);
    jobs.push({k:"terminal",done:false});
    extra+=110;
  }
  const T=TYPES[type],id=T.code+" "+S.serial++,budget=T.budget+extra;
  S.trains.push({id,type,from,to,jobs,box:jobs.some(j=>j.k==="terminal"),unloaded:false,dwell:0,hold:false,outside:true,flip:false,v:0,s:0,path:[{e:PORTALS[from].entry,d:1,start:0,passed:false}],budget,left:budget,crash:0});
  S.spawned++;
  radio(id+" pede entrada em "+PORTALS[from].name+" ("+PORTALS[from].sig+"), destino "+PORTALS[to].name+(to===from?" (ida e volta)":"")+(jobs.length?", para "+jobs.map(jobText).join(" e "):"")+".");
  HOOKS.beep("call");
  return true;
}

function step(dt){
  if(S.over)return;
  S.t+=dt;
  if(S.t<SHIFT){
    S.next-=dt;
    const cap=Math.min(8,3+Math.floor(S.t/90));
    if(S.next<=0){
      if(S.trains.filter(t=>t.type!=="mt").length<cap&&spawn())S.next=S.spawned<4?16:Math.max(10,22-S.t/40)+Math.random()*6;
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
  checkCrashes();
  if(S.inc>=3||(S.t>=SHIFT&&(!S.trains.some(t=>t.type!=="mt")||S.t>=SHIFT+120))){S.over=true;HOOKS.beep("call")}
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
  return j?jobText(j):"seguir para "+PORTALS[tr.to].name;
}

function adviceFor(tr){
  if(tr.crash)return "";
  if(tr.type==="mt")return "";
  if(tr.outside&&S.sig[PORTALS[tr.from].sig])return "";
  if(tr.hold)return tr.id+" está segurado. Use Liberar para ele seguir.";
  const last=tr.path[tr.path.length-1],e=E[last.e];
  if(tr.dwell>0&&tr.v<1)return tr.id+(e.kind==="terminal"?": o guindaste está descarregando no "+e.name+".":" embarcando na "+e.name+".");
  const n=nextStep(tr);
  if(!n)return plan(tr,true)?tr.id+": para chegar a "+PORTALS[tr.to].name+", inverta o sentido quando ele parar.":"";
  const turns=n.turns.map(k=>"AMV "+N[k].n);
  if(turns.length)return tr.id+" precisa "+goalText(tr)+": vire "+turns.join(", ")+(n.signal?" e abra o sinal "+n.signal.id+".":".");
  if(n.signal)return tr.id+" precisa "+goalText(tr)+": abra o sinal "+n.signal.id+".";
  return "";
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
  if(locked){if(!quiet)deny(N[locked].x,N[locked].z,"Rota de "+tr.id+": AMV "+N[locked].n+" em uso. Tente daqui a pouco.");return false}
  if(quiet){
    for(const k of n.turns)S.sw[k]=1-S.sw[k];
    if(!openSignal(n.signal))return true;
    for(const k of n.turns)S.sw[k]=1-S.sw[k];
    return false;
  }
  for(const k of n.turns)toggleSwitch(k);
  return toggleSignal(n.signal);
}

function statusOf(tr){
  if(tr.crash)return "Acidentado";
  if(tr.outside)return "Aguardando entrada em "+PORTALS[tr.from].name+" (sinal "+PORTALS[tr.from].sig+")";
  if(tr.hold)return "Segurado pelo controle";
  const last=tr.path[tr.path.length-1],e=E[last.e],to=toNode(last);
  if(tr.type==="mt"&&tr.dwell>0&&tr.v<1)return "Trabalhando "+inTrack(e.id)+" ("+Math.floor(tr.dwell/WORK_TIME*100)+"%)";
  if(tr.dwell>0&&tr.v<1)return e.kind==="terminal"?"Descarregando no "+e.name+" ("+Math.min(6,Math.floor(tr.dwell/UNLOAD_TIME*6))+" de 6 containers)":"Embarcando na "+e.name;
  if(e.kind==="terminal"&&S.crane&&S.crane!==tr.id&&pendingJobs(tr).some(j=>j.k==="terminal")&&tr.v<.5)return "Esperando o guindaste";
  const work=tr.type==="mt"&&pendingJobs(tr)[0];
  if(tr.v>.5)return work?"Em movimento, "+toTrack(work.edge):e.name?"Passando por "+e.name:"Em movimento";
  const sig=SIG_AT[last.e+":"+to];
  if(sig&&!last.passed&&!S.sig[sig.id])return "Aguardando no sinal "+sig.id;
  if(N[to].sw&&nextEdge(to,last.e)==="blocked")return "Esperando o AMV "+N[to].n+" liberar";
  if(reach(tr,120).some(h=>!crossingSafe(h.c)))return "Esperando a cancela fechar";
  return "Parado";
}
