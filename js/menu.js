"use strict";
const SETTINGS={lang:"",map:"",freq:1,muted:false,music:true,light:0,quality:1,assist:true,game:"shift"};
const GAMES=["shift","endless","sandbox"];
const MENU={screen:"",parent:"title",camera:null,sway:0,think:0,from:"",resume:false,wipe:false,mapAsk:""};
const SETUP_KEY="machino-setup";
const SETTINGS_KEY="machino-settings";
const STILL=typeof matchMedia==="function"?matchMedia("(prefers-reduced-motion: reduce)"):{matches:false};

function loadSettings(){
  try{
    const saved=JSON.parse(localStorage.getItem(SETTINGS_KEY)||"{}");
    for(const k in SETTINGS)if(typeof saved[k]===typeof SETTINGS[k])SETTINGS[k]=saved[k];
  }catch(e){}
  if(!LANGS[SETTINGS.lang])SETTINGS.lang=/^pt/i.test(navigator.language||"pt")?"pt":"en";
  if(!FREQ[SETTINGS.freq])SETTINGS.freq=1;
  if(![0,1,2].includes(SETTINGS.light))SETTINGS.light=0;
  if(![0,1].includes(SETTINGS.quality))SETTINGS.quality=1;
  if(!GAMES.includes(SETTINGS.game))SETTINGS.game="shift";
  SETTINGS.map=MAP_ID;
  LANG=SETTINGS.lang;
}

function saveSettings(){
  try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(SETTINGS))}catch(e){}
}

function setOption(key,value){
  SETTINGS[key]=value;
  saveSettings();
  if(key==="music"&&value)wakeAudio();
  if(key==="lang"){LANG=value;applyLanguage()}
  else if(key==="quality")setQuality(value);
  else{
    if(key==="freq"&&S&&!S.over&&MENU.screen!=="setup")setFrequency(value);
    syncButtons();
    if(MENU.screen)showScreen(MENU.screen,key);
  }
  syncMusic();
}

function record(assist,freq,value){
  const key="machino-recorde-"+(assist?"assistido":"operador")+(freq===1?"":"-"+FREQ[freq].id)+(MAP_ID==="vale"?"":"-"+MAP_ID);
  try{
    const old=Number(localStorage.getItem(key)||0);
    if(value!==undefined&&value>old)localStorage.setItem(key,String(value));
    return Math.max(old,value||0);
  }catch(e){return value||0}
}

function dom(tag,attrs,...children){
  const node=document.createElement(tag);
  for(const k in attrs){
    if(k==="onclick")node.onclick=attrs[k];
    else node.setAttribute(k,attrs[k]);
  }
  node.append(...children.filter(c=>c!==null&&c!==undefined&&c!==""));
  return node;
}

const action=(label,onclick,cls)=>dom("button",{type:"button",class:cls||"",onclick},label);

function choices(key,label,options,note){
  const group=dom("div",{class:"seg",role:"group","aria-label":label});
  for(const [value,text] of options)group.append(dom("button",{type:"button","aria-pressed":String(SETTINGS[key]===value),onclick:()=>setOption(key,value)},text));
  return dom("div",{class:"field","data-key":key},dom("span",{class:"label"},label),group,note?dom("p",{class:"note"},note):null);
}

const frequencyChoices=()=>choices("freq",txt("frequency"),txt("freqNames").map((name,i)=>[i,name]),txt("freqNotes")[SETTINGS.freq]);
const mapChoices=()=>{
  const group=dom("div",{class:"seg",role:"group","aria-label":txt("map")});
  for(const id in MAPS)group.append(dom("button",{type:"button","aria-pressed":String(MAP_ID===id),onclick:()=>changeMap(id)},txt("mapNames")[id]));
  const note=MENU.mapAsk?txt("mapWarn")+" "+txt("mapConfirm")+".":txt("mapNotes")[MAP_ID];
  return dom("div",{class:"field","data-key":"map"},dom("span",{class:"label"},txt("map")),group,dom("p",{class:MENU.mapAsk?"warning":"note"},note));
};

function changeMap(id){
  if(id===MAP_ID){MENU.mapAsk="";showScreen("setup","map");return}
  if(shiftRunning()&&MENU.mapAsk!==id){MENU.mapAsk=id;showScreen("setup","map");return}
  SETTINGS.map=id;
  saveSettings();
  let stored=false;
  try{
    stored=JSON.parse(localStorage.getItem(SETTINGS_KEY)).map===id;
    sessionStorage.setItem(SETUP_KEY,"1");
  }catch(e){}
  LOADING.leave(txt("mapNames")[id],txt("loading"),()=>{
    if(!stored||/map=/.test(location.hash))location.hash="map="+id;
    location.reload();
  });
}

function reopenSetup(){
  try{
    if(!sessionStorage.getItem(SETUP_KEY))return;
    sessionStorage.removeItem(SETUP_KEY);
  }catch(e){return}
  showScreen("setup");
}

const languageChoices=()=>choices("lang",txt("language"),[["pt","Português"],["en","English"]]);
const shiftRunning=()=>!!S&&!!S.live&&!S.over;
const gameOf=s=>s.sandbox?"sandbox":s.endless?"endless":"shift";
const shopBank=()=>MENU.screen&&MENU.parent==="title"?BANK:bank();

const SCREENS={
  title(){
    const list=dom("nav",{class:"menulist"});
    if(shiftRunning())list.append(action(txt("continueShift"),resumeShift,"primary"),action(txt("newShift"),()=>showScreen("setup")));
    else list.append(action(txt("play"),()=>showScreen("setup"),"primary"));
    list.append(action(txt("shop"),openShop),action(txt("settings"),()=>showScreen("settings")),action(txt("howTo"),()=>showScreen("help")));
    const foot=dom("div",{class:"herofoot"},languageChoices(),dom("span",{},$("version").textContent+" · by: Face Off"));
    return [dom("img",{class:"logo",src:"assets/logo.svg",alt:"Machino",width:"620",height:"300"}),dom("p",{class:"tagline"},txt("tagline")),list,foot];
  },
  setup(){
    return [
      dom("h1",{},txt("newShift")),
      mapChoices(),
      choices("game",txt("gameType"),GAMES.map((game,i)=>[game,txt("gameNames")[i]]),txt("gameNotes")[GAMES.indexOf(SETTINGS.game)]),
      choices("assist",txt("mode"),[[true,txt("modeNames")[1]],[false,txt("modeNames")[0]]],txt("modeNotes")[SETTINGS.assist?1:0]),
      frequencyChoices(),
      SETTINGS.game!=="shift"?null:dom("p",{class:"best"},txt("best",money(record(SETTINGS.assist,SETTINGS.freq)))),
      shiftRunning()?dom("p",{class:"warning"},txt("discard")):null,
      dom("div",{class:"row actions"},action(txt("back"),goBack),action(txt("start"),beginShift,"primary"))
    ];
  },
  settings(){
    return [
      dom("h1",{},txt("settings")),
      languageChoices(),
      frequencyChoices(),
      choices("music",txt("music"),[[true,txt("musicOn")],[false,txt("musicOff")]]),
      choices("muted",txt("sound"),[[false,txt("on")],[true,txt("off")]]),
      choices("light",txt("lighting"),txt("lightNames").map((name,i)=>[i,name])),
      choices("quality",txt("graphics"),[[1,txt("graphicsNames")[1]],[0,txt("graphicsNames")[0]]]),
      dom("div",{class:"field"},dom("span",{class:"label"},txt("progress")),action(txt(MENU.wipe?"resetConfirm":"reset"),wipeProgress,"danger")),
      dom("div",{class:"row actions"},action(txt("back"),goBack,"primary"))
    ];
  },
  help(){
    const items=dom("ol",{});
    for(const [name,text] of txt("helpItems"))items.append(dom("li",{},dom("b",{},name+": "),text));
    return [
      dom("h1",{},txt("howTo")),
      dom("p",{},txt("helpIntro")),
      items,
      dom("p",{},txt("helpKeys")),
      dom("div",{class:"row actions"},action(txt("back"),goBack,"primary"))
    ];
  },
  pause(){
    return [
      dom("h1",{},txt("paused")),
      dom("nav",{class:"menulist"},
        action(txt("resume"),resumeShift,"primary"),
        action(txt("shop"),openShop),
        S.endless?action(txt("finish"),finishShift):null,
        action(txt("settings"),()=>showScreen("settings")),
        action(txt("howTo"),()=>showScreen("help")),
        action(txt("mainMenu"),openTitle))
    ];
  },
  end(){
    const closed=!S.endless&&S.inc>=3,table=dom("table",{});
    const rows=[[txt("endEarnings"),money(S.score)],[txt("endDelivered"),S.done],[txt("incidents"),S.inc]];
    if(!S.endless&&!S.usedAuto)rows.push([txt("endBest",S.assist,S.freqPeak),money(record(S.assist,S.freqPeak))]);
    rows.push([txt("cash"),money(S.sandbox?Infinity:BANK.money)]);
    for(const [name,value] of rows)table.append(dom("tr",{},dom("td",{},name),dom("td",{},String(value))));
    return [
      dom("h1",{},txt(S.endless?"endSession":closed?"endStopped":"endDone")),
      dom("p",{},txt(S.sandbox?"endSandboxText":S.endless?"endSessionText":closed?"endStoppedText":"endDoneText")),
      table,
      S.usedAuto&&!S.endless?dom("p",{class:"note"},txt("noRecord")):null,
      dom("div",{class:"row actions"},action(txt("mainMenu"),openTitle),action(txt("shop"),openShop),action(txt("newShift"),()=>{MENU.parent="title";openTitle();showScreen("setup")},"primary"))
    ];
  },
  shop(){
    const target=shopBank(),free=target===SANDBOX,list=dom("ul",{class:"shop"});
    for(const u of UPGRADES){
      const level=target.up[u.key]||0,max=u.prices.length,price=u.prices[level];
      const [name,text]=txt("upgrades")[u.key];
      let control;
      if(price!==undefined){
        control=action(txt("buy",money(price)),()=>purchase(u.key,target),"buy");
        control.disabled=!free&&BANK.money<price;
      }else if(u.key==="station"){
        control=action(txt("autoState",target.auto),()=>{setAuto(!target.auto,target);refreshShop()});
        control.setAttribute("aria-pressed",String(target.auto));
      }else control=dom("span",{class:"owned"},txt(max>1?"maxed":"owned"));
      const remove=free&&level?action(txt("remove"),()=>{removeUpgrade(u.key);refreshShop()}):null;
      list.append(dom("li",{class:level?"has":""},dom("b",{},name),max>1?dom("small",{},txt("level",level,max)):null,dom("p",{},text),dom("div",{class:"controls"},control,remove)));
    }
    return [
      dom("h1",{},txt("shop")),
      dom("p",{class:"best"},txt("balance",money(free?Infinity:BANK.money))),
      list,
      dom("p",{class:"note"},txt(free?"sandboxNote":"shopNote")),
      dom("div",{class:"row actions"},action(txt("back"),goBack,"primary"))
    ];
  }
};

function refreshShop(){
  syncButtons();
  updatePanel();
  showScreen("shop");
}

function purchase(key,target){
  if(!buyUpgrade(key,target))return;
  wakeAudio();
  beep("good");
  refreshShop();
}

function wipeProgress(){
  if(MENU.wipe){
    resetBank();
    syncButtons();
    updatePanel();
  }
  MENU.wipe=!MENU.wipe;
  showScreen("settings");
}

function openShop(){
  if(MENU.screen==="shop")return;
  if(MENU.screen)MENU.from=MENU.screen;
  else{
    if(!shiftRunning())return;
    MENU.from="game";
    MENU.resume=!UI.paused;
    MENU.parent="pause";
    UI.paused=true;
    UI.attract=false;
  }
  showScreen("shop");
  syncButtons();
}

function finishShift(){
  S.over=true;
  closeMenu();
  endShift();
}

function showScreen(name,keep){
  const overlay=$("overlay"),box=$("screen");
  const scroll=MENU.screen===name?overlay.scrollTop:0;
  MENU.screen=name;
  if(name!=="settings")MENU.wipe=false;
  if(name!=="setup")MENU.mapAsk="";
  HELD.clear();
  box.className=name==="title"?"hero":name==="shop"?"card wide":"card";
  box.textContent="";
  box.append(...SCREENS[name]().filter(Boolean));
  overlay.dataset.screen=name;
  overlay.hidden=false;
  overlay.scrollTop=scroll;
  setBackdrop(MENU.parent==="title"&&name!=="end");
  const target=keep&&box.querySelector('[data-key="'+keep+'"] [aria-pressed="true"]')||box.querySelector(".primary")||box.querySelector("button");
  if(target)target.focus({preventScroll:true});
  syncMusic();
}

function setBackdrop(on){
  const app=$("app");
  if(app.classList.contains("backdrop")===on)return;
  app.classList.toggle("backdrop",on);
  resize();
  if(on)titleCamera();
}

function closeMenu(){
  MENU.screen="";
  $("overlay").hidden=true;
  setBackdrop(false);
  syncMusic();
}

function goBack(){
  if(MENU.screen==="setup"&&shiftRunning()){
    SETTINGS.freq=S.freq;
    SETTINGS.assist=S.assist;
    SETTINGS.game=gameOf(S);
    saveSettings();
  }
  if(MENU.screen==="shop"){
    if(MENU.from!=="game")showScreen(MENU.from);
    else{
      resumeShift();
      if(!MENU.resume){UI.paused=true;syncButtons()}
    }
  }
  else if(MENU.screen==="pause")resumeShift();
  else if(MENU.screen==="title"||MENU.screen==="end")return;
  else if(MENU.parent==="pause")showScreen("pause");
  else showScreen("title");
}

function titleCamera(){
  const aspect=CAM.width/CAM.height,t=Math.tan(GFX.camera.fov*Math.PI/360);
  MENU.sway=0;
  Object.assign(CAM,{x:MAP.title.x,z:MAP.title.z,yaw:0,el:.74,follow:false});
  CAM.dist=clamp((aspect<1?700:1800)/(2*t*aspect),900,2000);
  applyCamera();
}

function swayCamera(dt){
  if(!$("app").classList.contains("backdrop")||STILL.matches)return;
  MENU.sway+=dt;
  CAM.yaw=Math.sin(MENU.sway*.06)*.55;
}

function wakeAudio(){
  if(UI.audio){if(UI.audio.state==="suspended")UI.audio.resume();return}
  try{UI.audio=new AudioContext()}catch(e){UI.audio=null}
}

function syncMusic(){
  const riding=!MENU.screen;
  const allowed=!riding||!!S&&!S.demo&&!SETTINGS.muted;
  if(SETTINGS.music&&allowed&&UI.audio&&!document.hidden)MUSIC.start(UI.audio,riding?"ride":"menu");
  else MUSIC.stop();
}

function unlockAudio(){
  if(!SETTINGS.music)return;
  wakeAudio();
  syncMusic();
}

for(const type of ["click","keydown","touchend"])addEventListener(type,unlockAudio);
document.addEventListener("visibilitychange",syncMusic);

function openTitle(){
  UI.paused=true;
  UI.attract=true;
  if(shiftRunning()){
    if(!MENU.camera)MENU.camera={x:CAM.x,z:CAM.z,dist:CAM.dist,yaw:CAM.yaw,el:CAM.el,follow:CAM.follow};
  }else if(!S.demo)startDemo();
  MENU.parent="title";
  showScreen("title");
  syncButtons();
}

function openPause(){
  if(MENU.screen||!shiftRunning())return;
  UI.paused=true;
  UI.attract=false;
  MENU.parent="pause";
  showScreen("pause");
  syncButtons();
}

function resumeShift(){
  wakeAudio();
  closeMenu();
  if(MENU.camera){
    Object.assign(CAM,MENU.camera);
    MENU.camera=null;
    applyCamera();
  }
  UI.paused=false;
  UI.attract=false;
  updatePanel();
  syncButtons();
}

function resetWorld(){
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

function startShift(assist){
  S=newState(assist,SETTINGS.freq,SETTINGS.game!=="shift",SETTINGS.game==="sandbox");
  S.live=true;
  resetWorld();
}

function beginShift(){
  wakeAudio();
  startShift(SETTINGS.assist);
  MENU.camera=null;
  closeMenu();
  homeView();
  UI.paused=false;
  UI.attract=false;
  syncButtons();
}

function demoTick(dt){
  stepTraffic(dt);
  stepTrucks(dt);
  step(dt);
  stepRescue(dt);
  stepPolice(dt);
  updatePriority();
  MENU.think-=dt;
  if(MENU.think<=0){
    MENU.think=.5;
    for(const tr of [...S.trains])autoRoute(tr,true);
  }
}

function startDemo(){
  S=newState(true,Math.max(1,SETTINGS.freq));
  S.demo=true;
  resetWorld();
  for(let i=0;i<750&&!S.over;i++)demoTick(1/15);
}

function endShift(){
  resetRescue();
  resetPolice();
  UI.paused=true;
  UI.attract=true;
  if(!S.endless&&!S.usedAuto)record(S.assist,S.freqPeak,S.score);
  MENU.parent="pause";
  showScreen("end");
  syncButtons();
}
