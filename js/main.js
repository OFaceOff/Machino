"use strict";
const LOOP={last:0,acc:0,panel:0,mini:0,bell:0,siren:0,time:0};

function advance(dt){
  if(!UI.paused&&!S.over){
    LOOP.acc+=dt*UI.speed;
    let n=0;
    while(LOOP.acc>=1/60&&n<9&&!S.over){
      stepTraffic(1/60);
      step(1/60);
      stepRescue(1/60);
      stepPolice(1/60);
      updatePriority();
      LOOP.acc-=1/60;
      n++;
    }
    if(n===9)LOOP.acc=0;
    if(S.over)endShift();
  }else if(UI.attract&&S.demo){
    demoTick(dt);
    if(S.over||S.t>420)startDemo();
  }else if(UI.attract)stepTraffic(dt);
}

function updateView(dt){
  const moving=!UI.paused||UI.attract;
  if(moving)LOOP.time+=dt;
  setDaylight(SETTINGS.light===1?0:SETTINGS.light===2?1:.2+.8*Math.min(1,S.t/540));
  const sel=UI.selected&&trainById(UI.selected);
  if(UI.selected&&!sel){UI.selected=null;CAM.follow=false}
  if(CAM.follow&&sel&&!sel.outside){
    const p=carPos(sel,sel.s-TL);
    if(p){
      const k=Math.min(1,dt*4);
      CAM.x+=(p.x-CAM.x)*k;
      CAM.z+=(p.z-CAM.z)*k;
    }
  }
  swayCamera(dt);
  applyCamera();
  updateLife(LOOP.time,moving?dt:0);
  updateTrains(UI.selected);
  updateCrane(moving?dt:0);
  updateRescue(LOOP.time,moving?dt:0);
  updatePoliceView(LOOP.time);
  updateWorks(LOOP.time);
  updateRailView(LOOP.time,UI.selected);
  updateLabels(moving?dt:0);
  LOOP.bell-=dt;
  if(!UI.paused&&LOOP.bell<=0&&CAM.dist<1900&&CROSSINGS.some(x=>S.xing[x.id].on&&Math.hypot(x.x-CAM.x,x.z-CAM.z)<520)){
    LOOP.bell=.6;
    beep("bell");
  }
  LOOP.siren-=dt;
  if(!UI.paused&&LOOP.siren<=0&&CAM.dist<1500&&sirenUnits().some(u=>Math.hypot(u.x-CAM.x,u.z-CAM.z)<420)){
    LOOP.siren=1.1;
    beep("siren");
  }
  LOOP.mini-=dt;
  if(LOOP.mini<=0){LOOP.mini=.08;drawMinimap()}
  LOOP.panel-=dt;
  if(LOOP.panel<=0){LOOP.panel=.2;updatePanel()}
}

function sirenUnits(){
  const out=[],run=RESCUE.run,cop=POLICE.run;
  if(run&&run.phase==="go")out.push(run.unit);
  if(cop&&(cop.phase==="chase"||cop.type==="robbery"&&cop.phase==="go"))out.push(POLICE.units.police);
  return out;
}

function frame(now){
  const dt=Math.min(.1,(now-LOOP.last)/1000||0);
  LOOP.last=now;
  advance(dt);
  updateView(dt);
  GFX.renderer.render(GFX.scene,GFX.camera);
  requestAnimationFrame(frame);
}

function fail(key){
  $("screen").className="card";
  $("screen").innerHTML="<h1>Machino</h1><p></p>";
  $("screen").querySelector("p").textContent=txt(key);
  $("overlay").hidden=false;
}

function boot(data){
  loadSettings();
  if(!window.THREE)return fail("noThree");
  try{setupGraphics($("map"))}catch(e){return fail("noWebgl")}
  const saved=data&&data.v===5&&data.S&&!data.S.demo?data.S:null;
  S=saved||newState(true,SETTINGS.freq);
  if(!saved)S.demo=true;
  window.claude?.hot?.snapshot?.(()=>({S,v:5}));
  buildCity();
  buildTracks();
  buildRouteMarks();
  buildSignals();
  buildGates();
  seedTraffic(110,240);
  buildLife();
  buildCrane();
  buildRescue();
  resetRescue();
  buildWorks();
  buildPolice();
  resetPolice();
  buildMarks();
  buildMinimap();
  bindUI();
  setupControls($("map"),tap);
  resize();
  homeView();
  applyLanguage();
  if(SETTINGS.quality===0)setQuality(0);
  if(saved&&S.over)endShift();
  else if(saved&&S.live){
    SETTINGS.freq=S.freq;
    UI.attract=false;
    UI.paused=false;
    updatePanel();
    syncButtons();
  }else{
    startDemo();
    openTitle();
  }
  requestAnimationFrame(frame);
}
addEventListener("DOMContentLoaded",()=>{
  window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
});
