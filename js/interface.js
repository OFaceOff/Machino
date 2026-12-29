"use strict";
const $=id=>document.getElementById(id);
const UI={paused:true,speed:1,muted:false,selected:null,attract:true,audio:null,light:0,quality:1,pops:[],smoke:[],rows:new Map(),marks:null,mini:null,note:null};
const LIGHT_NAMES=["Luz: auto","Luz: dia","Luz: noite"];

function setText(node,text){if(node.textContent!==text)node.textContent=text}

function beep(kind){
  if(UI.muted||!UI.audio)return;
  const notes={switch:[[180,0,.05,"square"]],open:[[520,0,.08],[780,.08,.1]],close:[[520,0,.08],[360,.08,.1]],deny:[[140,0,.18,"sawtooth"]],call:[[660,0,.12],[880,.14,.16]],good:[[523,0,.09],[659,.09,.09],[784,.18,.18]],crash:[[90,0,.6,"sawtooth"],[60,.1,.7,"square"]],bell:[[1180,0,.16,"triangle",.035],[1560,0,.1,"sine",.02]],siren:[[740,0,.24,"triangle",.045],[560,.26,.24,"triangle",.045]]}[kind];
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
    li.append(b,m.text);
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
  radio:drawLog,
  beep,
  pop(x,z,text,good){floating(x,z,"pop "+(good?"good":"bad"),text,1.9)},
  flash(x,z){floating(x,z,"flash","",1)},
  note(text){UI.note={text,until:performance.now()+5000};updatePanel()},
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
    el.setAttribute("aria-label","Sinal "+id);
    list.push({el,x:sig.x,y:44,z:sig.z,sig:id});
  }
  for(const k in N){
    const n=N[k];
    if(!n.sw)continue;
    const el=mark("amv",String(n.n),()=>{if(!S.over){toggleSwitch(k);updatePanel()}});
    el.setAttribute("aria-label","Desvio AMV "+n.n);
    list.push({el,x:n.x,y:4,z:n.z-21,amv:k});
  }
  for(const k in PORTALS){
    const P=PORTALS[k],n=N[P.node];
    const el=mark("portal",'<i style="background:'+P.color+'"></i><b>'+P.name+'</b><small></small>',()=>{
      const t=S.trains.find(o=>o.outside&&o.from===k);
      if(t){UI.selected=t.id;updatePanel()}
    });
    list.push({el,x:clamp(n.x,70,W-70),y:30,z:clamp(n.z,60,H-60)-48,portal:k,small:el.querySelector("small")});
  }
  list.push({el:mark("place","Central do Vale"),x:2030,y:64,z:1200,place:true});
  list.push({el:mark("place","Estação Jardim"),x:2820,y:66,z:590,place:true});
  list.push({el:mark("place minor","Pátio de cargas"),x:3230,y:96,z:1650,place:true});
  list.push({el:mark("place minor","Bombeiros"),x:1495,y:62,z:1690,place:true});
  list.push({el:mark("place minor","Hospital"),x:1860,y:62,z:580,place:true});
  list.push({el:mark("place minor","Delegacia"),x:1495,y:62,z:1975,place:true});
  list.push({el:mark("closed","Via interditada"),x:0,y:34,z:0,closed:true});
  list.push({el:mark("call","Fogo!"),call:rescueCall});
  list.push({el:mark("call police","Assalto!"),call:policeCall});
  UI.marks=list;
}

function rescueCall(){
  const run=RESCUE.run;
  if(!run||run.phase==="pack"||run.phase==="back")return null;
  return {text:run.kind==="fire"?"Fogo!":"Socorro!",x:run.site.x,y:run.site.h+52,z:run.site.z};
}

function policeCall(){
  const run=POLICE.run;
  if(!run||run.phase==="back"||run.phase==="pack")return null;
  if(run.type==="chase"){
    const car=POLICE.units.suspect;
    return run.phase==="arrest"?null:{text:"Pega ladrão!",x:car.x,y:44,z:car.z};
  }
  if(run.type==="robbery")return run.phase==="arrest"&&run.t>=2.8?null:{text:"Assalto!",x:run.shop.x,y:58,z:run.shop.z};
  return {text:"Blitz",x:run.site.stopX,y:48,z:run.site.street};
}

function placeElement(el,x,y,z){
  const p=toScreen(x,y,z);
  const inside=p&&p.x>-60&&p.x<CAM.width+60&&p.y>-40&&p.y<CAM.height+40;
  el.style.display=inside?"":"none";
  if(inside)el.style.transform="translate("+p.x.toFixed(1)+"px,"+p.y.toFixed(1)+"px) translate(-50%,-50%)";
}

const trainTags=new Map();

function updateLabels(dt){
  $("labels").classList.toggle("far",CAM.dist>2500);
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
      const text=t?t.id+" aguarda ("+PORTALS[m.portal].sig+")":"";
      setText(m.small,text);
      m.el.classList.toggle("waiting",!!t);
    }
    placeElement(m.el,m.x,m.y,m.z);
  }
  for(const [tr,tag] of trainTags)if(!S.trains.includes(tr)){tag.el.remove();trainTags.delete(tr)}
  for(const tr of S.trains){
    let tag=trainTags.get(tr);
    if(!tag){
      const el=mark("train",'<i style="background:'+PORTALS[tr.to].color+'"></i><b></b><u></u>',()=>{UI.selected=tr.id;updatePanel()});
      trainTags.set(tr,tag={el,b:el.querySelector("b"),u:el.querySelector("u")});
    }
    const view=TRAINVIEW.get(tr),head=view&&view.head;
    if(!head){tag.el.style.display="none";continue}
    const job=pendingJobs(tr)[0];
    setText(tag.b,tr.type==="mt"?tr.id+" · reparos":tr.id+" → "+PORTALS[tr.to].short+(job?(job.k==="terminal"?" · pátio":job.st==="central"?" · Central":" · Jardim"):""));
    tag.el.classList.toggle("selected",UI.selected===tr.id);
    tag.el.classList.toggle("late",tr.left<0);
    tag.el.classList.toggle("works",tr.type==="mt");
    tag.u.style.width=tr.dwell>0&&tr.v<1?Math.min(100,tr.dwell/needOf(tr,job)*100)+"%":"0";
    placeElement(tag.el,head.x,58,head.z);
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
  const jobs=tr.jobs.map(j=>(j.done?"Feito: ":"Precisa ")+jobText(j)+".").join(" ");
  return PORTALS[tr.from].name+" → "+PORTALS[tr.to].name+". "+(jobs||"Direto, sem parada.");
}

function updatePanel(){
  setText($("clock"),clockText(S.t));
  setText($("score"),String(S.score));
  setText($("done"),String(S.done));
  setText($("inc"),S.inc+"/3");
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
    setText(row.b,tr.id+" · "+TYPES[tr.type].name);
    setText(row.time,tr.type==="mt"?"":timeText(tr.left));
    row.time.className=tr.left<0?"late":tr.left<25?"soon":"";
    setText(row.span,routeLine(tr));
    setText(row.small,statusOf(tr));
    row.btn.setAttribute("aria-pressed",String(UI.selected===tr.id));
  }
  const sel=UI.selected&&trainById(UI.selected);
  setText($("selName"),sel?sel.id+" · "+TYPES[sel.type].name:"Nenhum trem selecionado");
  setText($("selInfo"),sel?"Destino "+PORTALS[sel.to].name+". "+statusOf(sel)+".":"Clique num trem no mapa ou na lista.");
  const locked=!sel||!!sel.crash||isRepair(sel);
  $("hold").disabled=locked;
  setText($("hold"),sel&&sel.hold?"Liberar":"Segurar");
  $("rev").disabled=locked||!canReverse(sel);
  $("route").disabled=locked||!S.assist;
  $("follow").disabled=!sel||sel.outside;
  $("follow").setAttribute("aria-pressed",String(CAM.follow&&!!sel));
  $("tow").disabled=locked;
  let advice="";
  if(S.assist&&!S.over){
    if(sel)advice=adviceFor(sel);
    else for(const tr of S.trains){if(tr.v<20||tr.outside){advice=adviceFor(tr);if(advice)break}}
    if(!advice&&S.spawned===0)advice="Primeiro trem a caminho.";
  }
  if(UI.note&&performance.now()<UI.note.until)advice=UI.note.text;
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
    for(let i=0;i<TYPES[tr.type].cars;i++){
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

function record(value){
  const key="machino-recorde-"+(S.assist?"assistido":"operador");
  try{
    const old=Number(localStorage.getItem(key)||0);
    if(value!==undefined&&value>old)localStorage.setItem(key,String(value));
    return Math.max(old,value||0);
  }catch(e){return value||0}
}

function syncButtons(){
  $("pause").setAttribute("aria-pressed",String(UI.paused));
  setText($("pause"),UI.paused?"Continuar":"Pausar");
  document.querySelectorAll("[data-speed]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.speed)===UI.speed)));
  setText($("mute"),UI.muted?"Som: não":"Som: sim");
  setText($("light"),LIGHT_NAMES[UI.light]);
  setText($("gfx"),UI.quality?"3D: alto":"3D: leve");
}

function showHelp(initial){
  UI.paused=true;
  const running=!initial&&S.t>0&&!S.over;
  UI.attract=!running;
  syncButtons();
  const card=$("card");
  let assist=S.assist;
  card.innerHTML='<h1>Machino</h1><p>Você controla o tráfego ferroviário de uma cidade inteira. Leve cada trem ao destino sem bater e, de preferência, no horário.</p><ol><li><b>Sinais:</b> clique na luz vermelha para liberar o trem. Ela volta a fechar quando ele passa. Se a via estiver ocupada ou reservada, ele não abre e o aviso no rodapé diz o motivo. Trens que chegam esperam fora do mapa até você abrir o sinal de entrada.</li><li><b>Desvios (AMV):</b> clique no número para escolher o caminho. O traço laranja mostra para onde está virado. Trem que chega por um desvio virado contra ele ajusta o AMV sozinho.</li><li><b>Paradas:</b> passageiros param na Central do Vale; quem vem de Alto Verde ou vai para lá também para na Estação Jardim. Alguns cargueiros levam containers: o guindaste descarrega no pátio e eles voltam. Expressos passam direto.</li><li><b>Passagens de nível:</b> as cancelas fecham sozinhas e o trem espera até a rua ficar livre. Trem parado em cima da rua gera reclamação.</li><li><b>Manutenção:</b> de vez em quando um trem de reparos fecha uma via para os funcionários consertarem. Ele anda sozinho; enquanto a via estiver em vermelho, mande os outros trens por outra.</li><li><b>Cidade viva:</b> bombeiros, ambulância e polícia agem por conta própria. É só cenário: você não precisa fazer nada.</li></ol><p>Arraste para mover, use a roda para aproximar e o botão direito (ou Q e E) para girar. Atalhos: espaço pausa, 1 2 3 mudam a velocidade, Tab troca de trem, A prepara a rota, H segura, R inverte, C segue, F mostra tudo, V volta à estação.</p>'+(running?'':'<div class="row"><button type="button" id="mA">Assistido</button><button type="button" id="mO">Operador</button></div><p class="note" id="mNote"></p>')+'<button type="button" class="primary" id="go">'+(running?"Voltar ao turno":"Começar turno")+'</button>';
  if(!running){
    const pick=v=>{
      assist=v;
      $("mA").setAttribute("aria-pressed",String(v));
      $("mO").setAttribute("aria-pressed",String(!v));
      $("mNote").textContent=v?"O intertravamento recusa sinais perigosos, o painel mostra a rota e o próximo passo, e o botão Preparar rota faz uma etapa por você (custa 10 pontos).":"Sem proteção e sem dicas. Um sinal aberto na hora errada causa colisão.";
    };
    $("mA").onclick=()=>pick(true);
    $("mO").onclick=()=>pick(false);
    pick(assist);
  }
  $("go").onclick=()=>{
    if(!UI.audio){try{UI.audio=new AudioContext()}catch(e){UI.audio=null}}
    if(!running)startShift(assist);
    $("overlay").hidden=true;
    UI.paused=false;
    UI.attract=false;
    syncButtons();
  };
  $("overlay").hidden=false;
  $("go").focus({preventScroll:true});
}

function startShift(assist){
  S=newState(assist);
  resetRescue();
  resetPolice();
  UI.note=null;
  UI.selected=null;
  CAM.follow=false;
  for(const p of UI.pops)p.el.remove();
  UI.pops=[];
  for(const [,row] of UI.rows)row.li.remove();
  UI.rows.clear();
  drawLog();
  updatePanel();
}

function endShift(){
  resetRescue();
  resetPolice();
  UI.paused=true;
  UI.attract=true;
  const best=record(S.score);
  $("card").innerHTML="<h1>"+(S.inc>=3?"Turno interrompido":"Fim do turno")+"</h1><p>"+(S.inc>=3?"Três colisões: a central foi fechada para investigação.":"Sua escala terminou.")+'</p><table><tr><td>Pontos</td><td>'+S.score+'</td></tr><tr><td>Trens entregues</td><td>'+S.done+'</td></tr><tr><td>Ocorrências</td><td>'+S.inc+'</td></tr><tr><td>Recorde no modo '+(S.assist?"assistido":"operador")+'</td><td>'+best+'</td></tr></table><button type="button" class="primary" id="again">Novo turno</button>';
  $("again").onclick=()=>showHelp(true);
  $("overlay").hidden=false;
  syncButtons();
}

const selectedTrain=()=>UI.selected&&trainById(UI.selected);
function actHold(){const t=selectedTrain();if(t&&!t.crash&&!isRepair(t)){t.hold=!t.hold;updatePanel()}}
function actReverse(){const t=selectedTrain();if(t&&!isRepair(t)&&canReverse(t)){reverse(t);beep("switch");updatePanel()}}
function actRoute(){
  const t=selectedTrain();
  if(!t||!S.assist||t.crash||S.over||isRepair(t))return;
  const before=S.log[0];
  if(autoRoute(t,false)){
    S.score-=10;
    const p=t.outside?N[PORTALS[t.from].node]:carPos(t,t.s-TL/2);
    if(p)HOOKS.pop(clamp(p.x,70,W-70),clamp(p.z,60,H-60),"-10",false);
  }else if(S.log[0]===before)radio("Nada a preparar para "+t.id+" agora.");
  updatePanel();
}
function actFollow(){
  const t=selectedTrain();
  if(!t||t.outside)return;
  CAM.follow=!CAM.follow;
  if(CAM.follow){CAM.dist=Math.min(CAM.dist,900);applyCamera()}
  updatePanel();
}
function actTow(){
  const t=selectedTrain();
  if(!t||t.crash||isRepair(t))return;
  const p=(!t.outside&&carPos(t,t.s-TL/2))||N[PORTALS[t.from].node];
  addScore(-100,clamp(p.x,70,W-70),clamp(p.z,60,H-60));
  radio(t.id+(t.outside?" teve a entrada recusada.":" foi recolhido por uma locomotiva de socorro."),"bad");
  removeTrain(t);
  UI.selected=null;
  CAM.follow=false;
  updatePanel();
}

function cycleLight(){UI.light=(UI.light+1)%3;syncButtons()}

function setQuality(q){
  UI.quality=q;
  GFX.renderer.setPixelRatio(q?Math.min(1.75,window.devicePixelRatio||1):1);
  GFX.renderer.shadowMap.enabled=!!q;
  GFX.sun.castShadow=!!q;
  GFX.scene.traverse(o=>{if(o.material)o.material.needsUpdate=true});
  resize();
  syncButtons();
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
  $("pause").onclick=()=>{if(!S.over&&$("overlay").hidden){UI.paused=!UI.paused;syncButtons()}};
  $("mute").onclick=()=>{UI.muted=!UI.muted;syncButtons()};
  $("help").onclick=()=>{if(!S.over)showHelp(false)};
  $("light").onclick=cycleLight;
  $("gfx").onclick=()=>setQuality(UI.quality?0:1);
  $("hold").onclick=actHold;
  $("rev").onclick=actReverse;
  $("route").onclick=actRoute;
  $("follow").onclick=actFollow;
  $("tow").onclick=actTow;
  document.querySelectorAll("[data-speed]").forEach(b=>b.onclick=()=>{UI.speed=Number(b.dataset.speed);syncButtons()});
  addEventListener("keydown",ev=>{
    if(!$("overlay").hidden||ev.ctrlKey||ev.metaKey||ev.altKey)return;
    const k=ev.key.toLowerCase();
    if(k===" "){ev.preventDefault();UI.paused=!UI.paused;syncButtons()}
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
    else if(k==="a")actRoute();
    else if(k==="c")actFollow();
    else if(k==="m"){UI.muted=!UI.muted;syncButtons()}
    else if(k==="l")cycleLight();
    else if(k==="f")overview();
    else if(k==="v")homeView();
    else if(k==="q"){CAM.yaw-=.2;applyCamera()}
    else if(k==="e"){CAM.yaw+=.2;applyCamera()}
    else if(k==="+"||k==="=")zoomAt(CAM.width/2,CAM.height/2,1.2);
    else if(k==="-")zoomAt(CAM.width/2,CAM.height/2,1/1.2);
    else if(k.startsWith("arrow")){
      ev.preventDefault();
      const dx=k==="arrowleft"?-1:k==="arrowright"?1:0,dz=k==="arrowup"?-1:k==="arrowdown"?1:0,d=CAM.dist*.08;
      CAM.x+=(dx*Math.cos(CAM.yaw)+dz*Math.sin(CAM.yaw))*d;
      CAM.z+=(dz*Math.cos(CAM.yaw)-dx*Math.sin(CAM.yaw))*d;
      CAM.follow=false;
      applyCamera();
    }
    else if(k==="escape")selectTrain(null,false);
  });
  new ResizeObserver(resize).observe($("stage"));
}
