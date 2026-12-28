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
      LOOP.acc-=1/60;
      n++;
    }
    if(n===9)LOOP.acc=0;
    if(S.over)endShift();
  }else if(UI.attract)stepTraffic(dt);
}

function updateView(dt){
  const moving=!UI.paused||UI.attract;
  if(moving)LOOP.time+=dt;
  setDaylight(UI.light===1?0:UI.light===2?1:.2+.8*Math.min(1,S.t/540));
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
  applyCamera();
  updateLife(LOOP.time,moving?dt:0);
  updateTrains(UI.selected);
  updateCrane(moving?dt:0);
  updateRescue(LOOP.time,moving?dt:0);
  updateRailView(LOOP.time,UI.selected);
  updateLabels(moving?dt:0);
  LOOP.bell-=dt;
  if(!UI.paused&&LOOP.bell<=0&&CAM.dist<1900&&CROSSINGS.some(x=>S.xing[x.id].on&&Math.hypot(x.x-CAM.x,x.z-CAM.z)<520)){
    LOOP.bell=.6;
    beep("bell");
  }
  LOOP.siren-=dt;
  const unit=RESCUE.run&&RESCUE.run.unit;
  if(!UI.paused&&LOOP.siren<=0&&unit&&RESCUE.run.phase==="go"&&CAM.dist<1500&&Math.hypot(unit.x-CAM.x,unit.z-CAM.z)<420){
    LOOP.siren=1.1;
    beep("siren");
  }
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

function fail(text){
  $("card").innerHTML="<h1>Machino</h1><p></p>";
  $("card").querySelector("p").textContent=text;
  $("overlay").hidden=false;
}

function boot(data){
  if(!window.THREE)return fail("Não foi possível carregar a biblioteca 3D (vendor/three.min.js). Confira se a pasta vendor está junto do index.html.");
  try{setupGraphics($("map"))}catch(e){return fail("Este navegador não conseguiu iniciar o 3D (WebGL). Ative a aceleração de hardware ou tente outro navegador.")}
  const saved=data&&data.v===3&&data.S;
  S=saved||newState(true);
  window.claude?.hot?.snapshot?.(()=>({S,v:3}));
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
  buildMarks();
  buildMinimap();
  bindUI();
  setupControls($("map"),tap);
  resize();
  homeView();
  drawLog();
  updatePanel();
  syncButtons();
  if(saved&&S.over)endShift();
  else if(saved&&S.t>0){$("overlay").hidden=true;UI.attract=false;UI.paused=false;syncButtons()}
  else showHelp(true);
  requestAnimationFrame(frame);
}
addEventListener("DOMContentLoaded",()=>{
  window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
});
