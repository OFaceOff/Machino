"use strict";
const BANK={money:0,up:{},auto:false};
const SANDBOX={up:{},auto:false};
const BANK_KEY="machino-bank",SANDBOX_KEY="machino-sandbox";
const ROUTE_FEE=10,TOW_FEE=100;
const UPGRADES=[
  {key:"station",prices:[10000]},
  {key:"fares",prices:[1500,3500,7000]},
  {key:"engines",prices:[1200,2500,5000]},
  {key:"turnaround",prices:[1000,2500]},
  {key:"brakes",prices:[4500]},
  {key:"insurance",prices:[2000]},
  {key:"crew",prices:[1500]},
  {key:"sponsor",prices:[4000]}
];

function readStore(key){
  try{return JSON.parse(localStorage.getItem(key)||"{}")||{}}catch(e){return {}}
}

function loadUpgrades(target,saved){
  for(const u of UPGRADES)target.up[u.key]=Math.min(u.prices.length,Math.max(0,Math.floor(Number(saved.up&&saved.up[u.key])||0)));
  target.auto=!!saved.auto;
}

function loadBank(){
  const saved=readStore(BANK_KEY);
  BANK.money=Math.max(0,Math.round(Number(saved.money)||0));
  loadUpgrades(BANK,saved);
  loadUpgrades(SANDBOX,readStore(SANDBOX_KEY));
}

function saveBank(){
  try{
    localStorage.setItem(BANK_KEY,JSON.stringify(BANK));
    localStorage.setItem(SANDBOX_KEY,JSON.stringify(SANDBOX));
  }catch(e){}
}

const inSandbox=()=>!!S&&!S.demo&&!!S.sandbox;
const bank=()=>inSandbox()?SANDBOX:BANK;

function bankAdd(n){
  if(inSandbox())return;
  BANK.money=Math.max(0,BANK.money+n);
  saveBank();
}

const perk=key=>S&&!S.demo?bank().up[key]||0:0;
const autoOn=()=>bank().auto&&perk("station")>0;
const guarded=()=>S.assist||autoOn();
const speedBoost=tr=>tr.type==="mt"?1:1+.1*perk("engines");
const turnaround=()=>1-.3*perk("turnaround");
const unloadTime=()=>UNLOAD_TIME*turnaround();
const loadTime=()=>QUARRY_TIME*turnaround();
const shopTime=()=>SHOP_TIME*turnaround();
const workTime=()=>WORK_TIME/(1+perk("crew"));
const fine=n=>perk("insurance")?Math.round(n/2):n;
const upgradePrice=(key,target=bank())=>UPGRADES.find(u=>u.key===key).prices[target.up[key]||0];

function setAuto(on,target=bank()){
  target.auto=on;
  saveBank();
  if(target!==bank()||!S||S.demo||S.assist)return;
  S.resE={};
  S.resN={};
  if(on)reserveOpen();
}

function buyUpgrade(key,target=bank()){
  const price=upgradePrice(key,target),free=target===SANDBOX;
  if(price===undefined||!free&&BANK.money<price)return false;
  if(!free)BANK.money-=price;
  target.up[key]=(target.up[key]||0)+1;
  saveBank();
  if(key==="station")setAuto(true,target);
  if(key==="sponsor"&&target===bank()&&S&&!S.demo)S.special=Math.min(S.special,S.t+45);
  return true;
}

function removeUpgrade(key){
  if(!SANDBOX.up[key])return false;
  SANDBOX.up[key]--;
  saveBank();
  if(key==="station")setAuto(false,SANDBOX);
  return true;
}

function resetBank(){
  if(BANK.auto)setAuto(false,BANK);
  BANK.money=0;
  BANK.up={};
  saveBank();
}
