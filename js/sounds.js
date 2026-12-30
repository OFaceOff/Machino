"use strict";
const GATE_RING=6;
const SFX=(()=>{
  const list={
    police:{gain:.38,start:.6,from:.84,to:3.94},
    ambulance:{gain:.34},
    firetruck:{gain:.14},
    housealarm:{gain:.035,from:.05,to:6.05},
    trainsignal:{gain:.28,from:.45,to:9.5,near:true}
  };
  const web=/^https?:$/.test(location.protocol)&&location.origin!=="null";
  const probe=new Audio();
  probe.volume=.5;
  const volumeLocked=probe.volume!==.5;
  let unlocked=false;

  function load(s,url){
    const use=src=>{s.el.src=src};
    if(!web)return use(url);
    s.el.addEventListener("error",()=>{if(s.el.src.startsWith("blob:"))use(url)});
    fetch(url).then(r=>r.ok?r.blob():Promise.reject()).then(data=>use(URL.createObjectURL(data)),()=>use(url));
  }

  for(const name in list){
    const s=list[name];
    s.el=new Audio();
    s.el.preload="auto";
    s.el.loop=true;
    Object.assign(s,{v:0,live:false,blocked:false,node:null});
    load(s,"assets/sounds/"+name+".mp3");
  }

  function sources(){
    const run=RESCUE.run,cop=POLICE.run,out={};
    if(run&&run.phase==="go")out[run.kind==="fire"?"firetruck":"ambulance"]=run.unit;
    if(run&&run.kind==="fire"&&run.heat>.08&&run.phase!=="pack"&&run.phase!=="back")out.housealarm=run.site;
    if(cop&&(cop.phase==="chase"||cop.phase==="stop"||cop.type==="robbery"&&cop.phase==="go"))out.police=POLICE.units.police;
    const gate=closingGate();
    if(gate)out.trainsignal=gate;
    return out;
  }

  const away=p=>Math.hypot(p.x-CAM.x,p.z-CAM.z);

  function closingGate(){
    let found=null;
    for(const x of CROSSINGS){
      const st=S.xing[x.id];
      if(st.on&&st.age<GATE_RING&&(!found||away(x)<away(found)))found=x;
    }
    return found;
  }

  function nearness(p,near){
    const d=away(p),zoom=clamp(1-(CAM.dist-700)/3000,.35,1);
    if(near)return clamp(1-(d-250)/650,0,1)*zoom;
    return (.2+.8*clamp(1-(d-200)/900,0,1))*zoom;
  }

  function setLevel(s,value){
    if(!s.node&&web&&UI.audio&&UI.audio.state==="running"){
      s.node=UI.audio.createGain();
      UI.audio.createMediaElementSource(s.el).connect(s.node).connect(UI.audio.destination);
      s.el.volume=1;
    }
    if(s.node)s.node.gain.value=value;
    else s.el.volume=value;
    s.el.muted=volumeLocked&&!s.node;
  }

  function play(s){
    if(!s.el.paused||s.blocked)return;
    s.el.play().catch(e=>{if(e.name!=="AbortError")s.blocked=true});
  }

  function silence(){
    for(const name in list){
      const s=list[name];
      if(!s.el.paused)s.el.pause();
      s.v=0;
    }
  }

  function update(dt){
    if(UI.paused||S.demo||S.over||SETTINGS.muted||document.hidden)return silence();
    const active=sources();
    for(const name in list){
      const s=list[name],target=active[name]?s.gain*nearness(active[name],s.near):0;
      if(!s.el.src)continue;
      s.v+=(target-s.v)*Math.min(1,dt*5);
      if(!target&&s.v<.004){
        s.v=0;
        s.live=false;
        if(!s.el.paused)s.el.pause();
        continue;
      }
      if(!s.live){
        s.live=true;
        s.el.currentTime=s.start||0;
      }else if(s.to&&s.el.currentTime>=s.to)s.el.currentTime=s.from;
      setLevel(s,s.v);
      play(s);
    }
  }

  function unlock(){
    for(const name in list)list[name].blocked=false;
    if(unlocked)return;
    unlocked=true;
    for(const name in list){
      const el=list[name].el;
      if(!el.paused||!el.src){unlocked=!!el.src&&unlocked;continue}
      el.muted=true;
      el.play().then(()=>{el.pause();el.muted=false},()=>{el.muted=false;unlocked=false});
    }
  }

  for(const type of ["click","keydown","touchend"])addEventListener(type,unlock);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)silence()});

  return {update,silence,list};
})();
