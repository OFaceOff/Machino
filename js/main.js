"use strict";
const LOOP={last:0,acc:0,panel:0,mini:0,bell:0,time:0};

function advance(dt){
  if(!UI.paused&&!S.over){
    LOOP.acc+=dt*UI.speed;
    let n=0;
    while(LOOP.acc>=1/60&&n<9&&!S.over){
      stepTraffic(1/60);
      stepTrucks(1/60);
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
  }else if(UI.attract){
    stepTraffic(dt);
    stepTrucks(dt);
  }
}

function daylight(t,cycle){
  const level=.2+.8*t/540;
  if(!cycle)return Math.min(1,level);
  const phase=level%2;
  return phase>1?2-phase:phase;
}

function updateView(dt){
  const moving=!UI.paused||UI.attract;
  if(moving)LOOP.time+=dt;
  setDaylight(SETTINGS.light===1?0:SETTINGS.light===2?1:daylight(S.t,S.endless));
  moveCamera(dt);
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
  updateCentral(LOOP.time);
  updateCrane(moving?dt:0);
  updateDock(moving?dt:0);
  updateScenery(LOOP.time);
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
  SFX.update(dt);
  LOOP.mini-=dt;
  if(LOOP.mini<=0){LOOP.mini=.08;drawMinimap()}
  LOOP.panel-=dt;
  if(LOOP.panel<=0){LOOP.panel=.2;updatePanel()}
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
  loadBank();
  if(!window.THREE)return fail("noThree");
  try{setupGraphics($("map"))}catch(e){return fail("noWebgl")}
  const saved=data&&data.v===5&&data.S&&!data.S.demo&&(data.S.map||"vale")===MAP_ID?data.S:null;
  S=saved||newState(true,SETTINGS.freq);
  if(!saved)S.demo=true;
  window.claude?.hot?.snapshot?.(()=>({S,v:5}));
  buildCity();
  buildTracks();
  buildRouteMarks();
  buildSignals();
  buildGates();
  seedTraffic(...MAP.traffic);
  buildLife();
  if(MAP.yard){
    buildCrane();
    buildDock();
  }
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
    SETTINGS.game=gameOf(S);
    UI.attract=false;
    UI.paused=false;
    updatePanel();
    syncButtons();
  }else{
    startDemo();
    openTitle();
    reopenSetup();
  }
  requestAnimationFrame(frame);
}
addEventListener("DOMContentLoaded",()=>{
  LOADING.arrive(()=>{window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{})});
});
