"use strict";
const $=id=>document.getElementById(id);
const UI={paused:true,speed:1,selected:null,attract:true,audio:null,pops:[],smoke:[],rows:new Map(),marks:null,mini:null,note:null};

function setText(node,text){if(node.textContent!==text)node.textContent=text}

function beep(kind){
  if(SETTINGS.muted||!UI.audio||S.demo)return;
  const notes={switch:[[180,0,.05,"square"]],open:[[520,0,.08],[780,.08,.1]],close:[[520,0,.08],[360,.08,.1]],deny:[[140,0,.18,"sawtooth"]],call:[[660,0,.12],[880,.14,.16]],good:[[523,0,.09],[659,.09,.09],[784,.18,.18]],crash:[[90,0,.6,"sawtooth"],[60,.1,.7,"square"]],bell:[[1180,0,.16,"triangle",.035],[1560,0,.1,"sine",.02]]}[kind];
  for(const [f,at,dur,type,vol] of notes){
    const o=UI.audio.createOscillator(),g=UI.audio.createGain(),t=UI.audio.currentTime+at;
    o.type=type||"sine";
    o.frequency.value=f;
    g.gain.setValueAtTime(vol||.07,t);
    g.gain.exponentialRampToValueAtTime(.001,t+dur);
    o.connect(g).connect(UI.audio.destination);
    o.start(t);
    o.stop(t+dur);
  }
}

function drawLog(){
  const ol=$("log");
  ol.textContent="";
  for(const m of S.log){
    const li=document.createElement("li"),b=document.createElement("b");
    li.className=m.tone;
    b.textContent=m.at;
    li.append(b,say(m.msg));
    ol.append(li);
  }
}

function floating(x,z,cls,text,life){
  const el=document.createElement("div");
  el.className=cls;
  el.textContent=text;
  $("labels").append(el);
  UI.pops.push({el,x,z,t:life});
}

function puff(x,z){
  for(let i=0;i<14;i++){
    const m=new THREE.Sprite(new THREE.SpriteMaterial({map:GFX.glowTexture,color:i%3?"#5b5b60":"#ff8a2a",transparent:true,depthWrite:false}));
    m.position.set(x+(Math.random()-.5)*26,6+Math.random()*10,z+(Math.random()-.5)*26);
    GFX.scene.add(m);
    UI.smoke.push({m,t:-i*.22,v:14+Math.random()*16});
  }
}

Object.assign(HOOKS,{
  radio(){if(!S.demo)drawLog()},
  beep,
  pop(x,z,text,good){if(!S.demo)floating(x,z,"pop "+(good?"good":"bad"),text,1.9)},
  flash(x,z){if(!S.demo)floating(x,z,"flash","",1)},
  note(msg){if(S.demo)return;UI.note={msg,until:performance.now()+5000};updatePanel()},
  crash:puff
});

function mark(cls,html,action){
  const el=document.createElement(action?"button":"div");
  if(action){el.type="button";el.addEventListener("click",action)}
  el.className="mark "+cls;
  el.innerHTML=html;
  $("labels").append(el);
  return el;
}

function buildMarks(){
  const list=[];
  for(const id in SIGS){
    const sig=SIGS[id];
    const el=mark("sig",'<i></i><span>'+id+"</span>",()=>{if(!S.over){toggleSignal(sig);updatePanel()}});
    list.push({el,x:sig.x,y:44,z:sig.z,sig:id});
  }
  for(const k in N){
    const n=N[k];
    if(!n.sw)continue;
    const el=mark("amv",String(n.n),()=>{if(!S.over){toggleSwitch(k);updatePanel()}});
    list.push({el,x:n.x,y:4,z:n.z-21,amv:k,num:n.n});
  }
  for(const k in PORTALS){
    const P=PORTALS[k],n=N[P.node];
    const el=mark("portal",'<i style="background:'+P.color+'"></i><b>'+P.name+'</b><small></small>',()=>{
      const t=S.trains.find(o=>o.outside&&o.from===k);
      if(t){UI.selected=t.id;updatePanel()}
    });
    list.push({el,x:clamp(n.x,70,W-70),y:30,z:clamp(n.z,60,H-60)-48,portal:k,small:el.querySelector("small")});
  }
  list.push({el:mark("place",""),key:"placeCentral",x:2030,y:64,z:1200,place:true});
  list.push({el:mark("place",""),key:"placeJardim",x:2820,y:66,z:590,place:true});
  list.push({el:mark("place minor",""),key:"placeYard",x:3230,y:96,z:1650,place:true});
  list.push({el:mark("place minor",""),key:"placeFire",x:1495,y:62,z:1690,place:true});
  list.push({el:mark("place minor",""),key:"placeHospital",x:1860,y:62,z:580,place:true});
  list.push({el:mark("place minor",""),key:"placePolice",x:1495,y:62,z:1975,place:true});
  list.push({el:mark("closed",""),key:"closedTrack",x:0,y:34,z:0,closed:true});
  list.push({el:mark("call",""),call:rescueCall});
  list.push({el:mark("call police",""),call:policeCall});
  UI.marks=list;
}

function rescueCall(){
  const run=RESCUE.run;
  if(!run||run.phase==="pack"||run.phase==="back")return null;
  return {text:txt(run.kind==="fire"?"callFire":"callHelp"),x:run.site.x,y:run.site.h+52,z:run.site.z};
}

function policeCall(){
  const run=POLICE.run;
  if(!run||run.phase==="back"||run.phase==="pack")return null;
  if(run.type==="chase"){
    const car=POLICE.units.suspect;
    return run.phase==="arrest"?null:{text:txt("callThief"),x:car.x,y:44,z:car.z};
  }
  if(run.type==="robbery")return run.phase==="arrest"&&run.t>=2.8?null:{text:txt("callRobbery"),x:run.shop.x,y:58,z:run.shop.z};
  return {text:txt("callBlitz"),x:run.site.stopX,y:48,z:run.site.street};
}

function placeElement(el,x,y,z){
  const p=toScreen(x,y,z);
  const inside=p&&p.x>-60&&p.x<CAM.width+60&&p.y>-40&&p.y<CAM.height+40;
  el.style.display=inside?"":"none";
  if(!inside)return null;
  moveElement(el,p.x,p.y);
  return p;
}

function moveElement(el,x,y){el.style.transform="translate("+x.toFixed(1)+"px,"+y.toFixed(1)+"px) translate(-50%,-50%)"}

const REACH=120;
const boxOf=(el,p)=>({x:p.x,y:p.y,w:el.offsetWidth,h:el.offsetHeight});
const overlapArea=(a,b)=>Math.max(0,(a.w+b.w)/2+2-Math.abs(a.x-b.x))*Math.max(0,(a.h+b.h)/2+2-Math.abs(a.y-b.y));
const crowding=(box,taken)=>taken.reduce((sum,other)=>sum+overlapArea(box,other),0);

function placeClear(item,x,y,z,taken){
  const p=placeElement(item.el,x,y,z);
  if(!p)return;
  const home=boxOf(item.el,p);
  let best={box:home,side:"",cost:crowding(home,taken),rank:0};
  if(best.cost){
    for(const other of taken){
      const dx=(other.w+home.w)/2+3,dy=(other.h+home.h)/2+3;
      for(const [side,bx,by] of [["up",home.x,other.y-dy],["down",home.x,other.y+dy],["left",other.x-dx,home.y],["right",other.x+dx,home.y]]){
        const far=Math.hypot(bx-home.x,by-home.y);
        if(far>REACH)continue;
        const box={x:bx,y:by,w:home.w,h:home.h},cost=crowding(box,taken),rank=far-(side===item.side?14:0);
        if(cost<best.cost||cost===best.cost&&rank<best.rank)best={box,side,cost,rank};
      }
    }
    if(best.side)moveElement(item.el,best.box.x,best.box.y);
  }
  item.side=best.side;
  taken.push(best.box);
}

const trainTags=new Map();

function updateLabels(dt){
  $("labels").classList.toggle("far",CAM.dist>2500);
  const taken=[],portals=[];
  for(const m of UI.marks){
    if(m.call){
      const c=m.call();
      if(!c){m.el.style.display="none";continue}
      setText(m.el,c.text);
      placeElement(m.el,c.x,c.y,c.z);
      continue;
    }
    if(m.closed){
      if(!S.work){m.el.style.display="none";continue}
      const e=E[S.work.edge],p=pointAt(e,e.len-70);
      m.x=p.x;
      m.z=p.z;
      placeElement(m.el,m.x,m.y,m.z);
      continue;
    }
    if(m.sig){
      const open=!!(S.sig[m.sig]||S.passing[m.sig]);
      if(m.open!==open){m.open=open;m.el.classList.toggle("open",open)}
    }else if(m.portal){
      const t=S.trains.find(o=>o.outside&&o.from===m.portal);
      const text=t?txt("portalWaiting",t.id,PORTALS[m.portal].sig):"";
      setText(m.small,text);
      m.el.classList.toggle("waiting",!!t);
      portals.push(m);
      continue;
    }
    const p=placeElement(m.el,m.x,m.y,m.z);
    if(p&&(m.sig||m.amv))taken.push(boxOf(m.el,p));
  }
  for(const m of portals)placeClear(m,m.x,m.y,m.z,taken);
  for(const [tr,tag] of trainTags)if(!S.trains.includes(tr)){tag.el.remove();trainTags.delete(tr)}
  for(const tr of [...S.trains].sort((a,b)=>(b.id===UI.selected)-(a.id===UI.selected))){
    let tag=trainTags.get(tr);
    if(!tag){
      const el=mark("train",'<i style="background:'+PORTALS[tr.to].color+'"></i><b></b><u></u>',()=>{UI.selected=tr.id;updatePanel()});
      trainTags.set(tr,tag={el,b:el.querySelector("b"),u:el.querySelector("u")});
    }
    const view=TRAINVIEW.get(tr),head=view&&view.head;
    if(!head){tag.el.style.display="none";continue}
    const job=pendingJobs(tr)[0];
    setText(tag.b,CAM.dist>2500&&UI.selected!==tr.id?tr.id:tr.type==="mt"?tr.id+" · "+txt("tagRepair"):tr.id+" → "+PORTALS[tr.to].short+(job?" · "+(job.k==="terminal"?txt("tagYard"):job.st==="central"?"Central":"Jardim"):""));
    tag.el.classList.toggle("selected",UI.selected===tr.id);
    tag.el.classList.toggle("late",tr.left<0);
    tag.el.classList.toggle("works",tr.type==="mt");
    tag.u.style.width=tr.dwell>0&&tr.v<1?Math.min(100,tr.dwell/needOf(tr,job)*100)+"%":"0";
    placeClear(tag,head.x,58,head.z,taken);
  }
  UI.pops=UI.pops.filter(p=>{
    p.t-=dt;
    if(p.t<=0){p.el.remove();return false}
    placeElement(p.el,p.x,30+(p.el.className.startsWith("pop")?(1.9-p.t)*26:0),p.z);
    return true;
  });
  UI.smoke=UI.smoke.filter(s=>{
    s.t+=dt;
    if(s.t>3){GFX.scene.remove(s.m);s.m.material.dispose();return false}
    s.m.visible=s.t>0;
    if(s.t>0){
      s.m.position.y+=s.v*dt;
      s.m.scale.setScalar(18+s.t*26);
      s.m.material.opacity=.85*(1-s.t/3);
    }
    return true;
  });
}

function buildMinimap(){
  const canvas=$("mini"),w=canvas.width,h=canvas.height,k=w/W;
  const base=document.createElement("canvas");
  base.width=w;base.height=h;
  const g=base.getContext("2d");
  g.fillStyle="#33443a";
  g.fillRect(0,0,w,h);
  g.fillStyle="#6b7280";
  for(const [dir,c,a,b] of STREETS){
    if(dir==="h")g.fillRect(a*k,c*k-1,(b-a)*k,2);
    else g.fillRect(c*k-1,a*k,2,(b-a)*k);
  }
  g.strokeStyle="#f1ead6";
  g.lineWidth=1.3;
  for(const id in E){
    g.beginPath();
    E[id].pts.forEach((p,i)=>i?g.lineTo(p[0]*k,p[1]*k):g.moveTo(p[0]*k,p[1]*k));
    g.stroke();
  }
  UI.mini={canvas,ctx:canvas.getContext("2d"),base,k};
  const go=ev=>{
    const r=canvas.getBoundingClientRect();
    CAM.x=(ev.clientX-r.left)/r.width*W;
    CAM.z=(ev.clientY-r.top)/r.height*H;
    CAM.follow=false;
    applyCamera();
  };
  canvas.addEventListener("pointerdown",ev=>{try{canvas.setPointerCapture(ev.pointerId)}catch(e){}go(ev)});
  canvas.addEventListener("pointermove",ev=>{if(ev.buttons)go(ev)});
}

function drawMinimap(){
  const {ctx,base,k}=UI.mini;
  ctx.drawImage(base,0,0);
  if(S.work){
    ctx.strokeStyle="#ff3b30";
    ctx.lineWidth=4;
    ctx.beginPath();
    E[S.work.edge].pts.forEach((p,i)=>i?ctx.lineTo(p[0]*k,p[1]*k):ctx.moveTo(p[0]*k,p[1]*k));
    ctx.stroke();
  }
  for(const x of CROSSINGS)if(S.xing[x.id].on){ctx.fillStyle="#ff4438";ctx.fillRect(x.x*k-2.5,x.z*k-2.5,5,5)}
  for(const tr of S.trains){
    const p=tr.outside?N[PORTALS[tr.from].node]:carPos(tr,tr.s-TL/2);
    if(!p)continue;
    ctx.fillStyle=UI.selected===tr.id?"#ffd23f":TYPES[tr.type].color;
    ctx.strokeStyle="#fff";
    ctx.lineWidth=1;
    ctx.beginPath();
    ctx.arc(clamp(p.x*k,4,ctx.canvas.width-4),clamp(p.z*k,4,ctx.canvas.height-4),3.6,0,7);
    ctx.fill();
    ctx.stroke();
  }
  ctx.strokeStyle="#ffd23f";
  ctx.lineWidth=1.2;
  ctx.beginPath();
  [[0,0],[CAM.width,0],[CAM.width,CAM.height],[0,CAM.height]].forEach(([x,y],i)=>{
    const p=groundAt(x,y);
    if(i)ctx.lineTo(p.x*k,p.z*k);
    else ctx.moveTo(p.x*k,p.z*k);
  });
  ctx.closePath();
  ctx.stroke();
}

function timeText(left){
  const a=Math.ceil(Math.abs(left));
  return (left<0?"+":"")+Math.floor(a/60)+":"+String(a%60).padStart(2,"0");
}

function routeLine(tr){
  const jobs=tr.jobs.map(j=>txt(j.done?"doneJob":"needsJob",j)).join(" ");
  return PORTALS[tr.from].name+" → "+PORTALS[tr.to].name+". "+(jobs||txt("noStops"));
}

function updatePanel(){
  setText($("clock"),clockText(S.t));
  setText($("cashLabel"),txt(inSandbox()?"sandbox":"cash"));
  setText($("score"),money(inSandbox()?Infinity:BANK.money));
  setText($("done"),String(S.done));
  setText($("inc"),S.endless?String(S.inc):S.inc+"/3");
  for(const [id,row] of UI.rows)if(!trainById(id)){row.li.remove();UI.rows.delete(id)}
  for(const tr of S.trains){
    let row=UI.rows.get(tr.id);
    if(!row){
      const li=document.createElement("li");
      li.innerHTML='<button type="button"><i></i><b></b><time></time><span></span><small></small></button>';
      const btn=li.firstChild;
      btn.addEventListener("click",()=>selectTrain(tr.id,true));
      row={li,btn,i:btn.querySelector("i"),b:btn.querySelector("b"),time:btn.querySelector("time"),span:btn.querySelector("span"),small:btn.querySelector("small")};
      row.i.style.background=TYPES[tr.type].color;
      UI.rows.set(tr.id,row);
      $("list").append(li);
    }
    setText(row.b,tr.id+" · "+txt("type",tr.type));
    setText(row.time,tr.type==="mt"?"":timeText(tr.left));
    row.time.className=tr.left<0?"late":tr.left<25?"soon":"";
    setText(row.span,routeLine(tr));
    setText(row.small,statusOf(tr));
    row.btn.setAttribute("aria-pressed",String(UI.selected===tr.id));
  }
  const sel=UI.selected&&trainById(UI.selected);
  setText($("selName"),sel?sel.id+" · "+txt("type",sel.type):txt("noSelection"));
  setText($("selInfo"),sel?txt("bound",sel.to,statusOf(sel)):txt("pickTrain"));
  const locked=!sel||!!sel.crash||isRepair(sel);
  $("hold").disabled=locked;
  setText($("hold"),txt(sel&&sel.hold?"release":"hold"));
  $("rev").disabled=locked||!canReverse(sel);
  $("route").disabled=locked||!S.assist;
  $("follow").disabled=!sel||sel.outside;
  $("follow").setAttribute("aria-pressed",String(CAM.follow&&!!sel));
  $("tow").disabled=locked;
  setText($("tow"),txt("tow",money(-fine(TOW_FEE))));
  let advice="";
  if(S.assist&&!S.over){
    if(sel)advice=adviceFor(sel);
    else for(const tr of S.trains){if(tr.v<20||tr.outside){advice=adviceFor(tr);if(advice)break}}
    if(!advice&&S.spawned===0)advice=txt("firstTrain");
  }
  if(UI.note&&performance.now()<UI.note.until)advice=say(UI.note.msg);
  setText($("hint").firstElementChild,advice);
}

function selectTrain(id,look){
  UI.selected=id;
  const tr=id&&trainById(id);
  if(tr&&look){
    const p=tr.outside?N[PORTALS[tr.from].node]:carPos(tr,tr.s-TL/2);
    if(p&&!CAM.follow){
      const s=toScreen(p.x,8,p.z);
      if(!s||s.x<60||s.x>CAM.width-60||s.y<60||s.y>CAM.height-60){CAM.x=p.x;CAM.z=p.z;applyCamera()}
    }
  }
  if(!tr)CAM.follow=false;
  updatePanel();
}

function tap(px,py){
  if(S.over)return;
  let found=null,best=Infinity;
  const ppu=CAM.height/(2*Math.tan(GFX.camera.fov*Math.PI/360)*CAM.dist);
  const radius=Math.max(16,15*ppu);
  for(const tr of S.trains){
    if(tr.outside)continue;
    for(let i=0;i<carsOf(tr);i++){
      const p=carPos(tr,tr.s-(i*(TL+TG)+TL/2));
      if(!p)continue;
      const s=toScreen(p.x,9,p.z);
      if(!s)continue;
      const d=Math.hypot(s.x-px,s.y-py);
      if(d<radius&&d<best){best=d;found=tr.id}
    }
  }
  selectTrain(found,false);
}

function syncButtons(){
  $("pause").setAttribute("aria-pressed",String(UI.paused));
  setText($("pause"),txt(UI.paused?"resume":"pause"));
  document.querySelectorAll("[data-speed]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.speed)===UI.speed)));
  setText($("mute"),txt("soundBtn",!SETTINGS.muted));
  setText($("freq"),txt("freqBtn",S&&!S.demo?S.freq:SETTINGS.freq));
  $("auto").hidden=!bank().up.station;
  $("auto").setAttribute("aria-pressed",String(bank().auto));
  setText($("auto"),txt("autoBtn",bank().auto));
}

function applyLanguage(){
  document.documentElement.lang=LANGS[LANG];
  for(const node of document.querySelectorAll("[data-i18n]"))node.textContent=txt(node.dataset.i18n);
  for(const node of document.querySelectorAll("[data-i18n-label]"))node.setAttribute("aria-label",txt(node.dataset.i18nLabel));
  for(const m of UI.marks){
    if(m.key)m.el.textContent=txt(m.key);
    else if(m.sig)m.el.setAttribute("aria-label",txt("signalLabel",m.sig));
    else if(m.amv)m.el.setAttribute("aria-label",txt("switchLabel",m.num));
  }
  relabelSigns();
  drawLog();
  updatePanel();
  syncButtons();
  if(MENU.screen)showScreen(MENU.screen,"lang");
}

const selectedTrain=()=>UI.selected&&trainById(UI.selected);
function actHold(){const t=selectedTrain();if(t&&!t.crash&&!isRepair(t)){t.hold=!t.hold;updatePanel()}}
function actReverse(){const t=selectedTrain();if(t&&!isRepair(t)&&canReverse(t)){reverse(t);beep("switch");updatePanel()}}
function actRoute(){
  const t=selectedTrain();
  if(!t||!S.assist||t.crash||S.over||isRepair(t))return;
  const before=S.log[0];
  if(autoRoute(t,false)){
    const p=(!t.outside&&carPos(t,t.s-TL/2))||N[PORTALS[t.from].node];
    payFee(ROUTE_FEE,clamp(p.x,70,W-70),clamp(p.z,60,H-60));
  }else if(S.log[0]===before)radio(["nothing",t.id]);
  updatePanel();
}
function actFollow(){
  const t=selectedTrain();
  if(!t||t.outside)return;
  CAM.follow=!CAM.follow;
  if(CAM.follow){CAM.dist=Math.min(CAM.dist,900);applyCamera()}
  updatePanel();
}
function actFocus(){
  let t=selectedTrain();
  if(!t){
    let best=Infinity;
    for(const o of S.trains){
      if(o.outside)continue;
      const p=carPos(o,o.s-TL);
      const d=p?Math.hypot(p.x-CAM.x,p.z-CAM.z):Infinity;
      if(d<best){best=d;t=o}
    }
    t=t||S.trains[0];
  }
  if(!t)return;
  UI.selected=t.id;
  const p=(!t.outside&&carPos(t,t.s-TL))||N[PORTALS[t.from].node];
  Object.assign(CAM,{x:p.x,z:p.z,dist:Math.min(CAM.dist,620),follow:true});
  applyCamera();
  updatePanel();
}
function actAuto(){
  if(!bank().up.station)return;
  setAuto(!bank().auto);
  syncButtons();
  updatePanel();
}
function actTow(){
  const t=selectedTrain();
  if(!t||t.crash||isRepair(t))return;
  towTrain(t);
  UI.selected=null;
  CAM.follow=false;
  updatePanel();
}

const toggleSound=()=>setOption("muted",!SETTINGS.muted);
const cycleFrequency=()=>setOption("freq",((S&&!S.demo?S.freq:SETTINGS.freq)+1)%FREQ.length);
const togglePause=()=>{if(shiftRunning()&&$("overlay").hidden){UI.paused=!UI.paused;syncButtons()}};

function setQuality(q){
  GFX.renderer.setPixelRatio(q?Math.min(1.75,window.devicePixelRatio||1):1);
  GFX.renderer.shadowMap.enabled=!!q;
  GFX.sun.castShadow=!!q;
  GFX.scene.traverse(o=>{if(o.material)o.material.needsUpdate=true});
  resize();
  syncButtons();
  if(MENU.screen)showScreen(MENU.screen,"quality");
}

function resize(){
  const stage=$("stage");
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  CAM.width=w;
  CAM.height=h;
  GFX.renderer.setSize(w,h,false);
  GFX.camera.aspect=w/h;
  GFX.camera.updateProjectionMatrix();
  applyCamera();
}

function bindUI(){
  $("fit").onclick=overview;
  $("home").onclick=homeView;
  $("zin").onclick=()=>zoomAt(CAM.width/2,CAM.height/2,1.3);
  $("zout").onclick=()=>zoomAt(CAM.width/2,CAM.height/2,1/1.3);
  $("rot").onclick=()=>{CAM.yaw+=Math.PI/4;applyCamera()};
  $("pause").onclick=togglePause;
  $("mute").onclick=toggleSound;
  $("freq").onclick=cycleFrequency;
  $("menu").onclick=openPause;
  $("shop").onclick=openShop;
  $("auto").onclick=actAuto;
  $("hold").onclick=actHold;
  $("rev").onclick=actReverse;
  $("route").onclick=actRoute;
  $("follow").onclick=actFollow;
  $("tow").onclick=actTow;
  document.querySelectorAll("[data-speed]").forEach(b=>b.onclick=()=>{UI.speed=Number(b.dataset.speed);syncButtons()});
  addEventListener("keydown",ev=>{
    if(ev.ctrlKey||ev.metaKey||ev.altKey)return;
    const k=ev.key.toLowerCase();
    if(!$("overlay").hidden){
      if(k==="escape"){ev.preventDefault();goBack()}
      return;
    }
    if(PAN_KEYS[k]||TURN_KEYS[k]){ev.preventDefault();HELD.add(k)}
    else if(k===" "){ev.preventDefault();togglePause()}
    else if(k==="1"||k==="2"||k==="3"){UI.speed=Number(k);syncButtons()}
    else if(k==="tab"){
      if(!S.trains.length)return;
      ev.preventDefault();
      const i=S.trains.findIndex(t=>t.id===UI.selected),n=S.trains.length;
      const next=i<0?(ev.shiftKey?n-1:0):(i+(ev.shiftKey?n-1:1))%n;
      selectTrain(S.trains[next].id,true);
    }
    else if(k==="h")actHold();
    else if(k==="r")actReverse();
    else if(k==="p")actRoute();
    else if(k==="c")actFollow();
    else if(k==="m")toggleSound();
    else if(k==="l")setOption("light",(SETTINGS.light+1)%3);
    else if(k==="f")actFocus();
    else if(k==="t")overview();
    else if(k==="u")openShop();
    else if(k==="o")actAuto();
    else if(k==="v")homeView();
    else if(k==="+"||k==="=")zoomAt(CAM.width/2,CAM.height/2,1.2);
    else if(k==="-")zoomAt(CAM.width/2,CAM.height/2,1/1.2);
    else if(k==="escape"){
      if(UI.selected)selectTrain(null,false);
      else openPause();
    }
  });
  addEventListener("keyup",ev=>HELD.delete(ev.key.toLowerCase()));
  addEventListener("blur",()=>HELD.clear());
  new ResizeObserver(resize).observe($("stage"));
}
