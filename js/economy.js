"use strict";
const BANK={money:0,up:{},auto:false};
const BANK_KEY="machino-bank";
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

function loadBank(){
  try{
    const saved=JSON.parse(localStorage.getItem(BANK_KEY)||"{}");
    BANK.money=Math.max(0,Math.round(Number(saved.money)||0));
    for(const u of UPGRADES)BANK.up[u.key]=Math.min(u.prices.length,Math.max(0,Math.floor(Number(saved.up&&saved.up[u.key])||0)));
    BANK.auto=!!saved.auto;
  }catch(e){}
}

function saveBank(){
  try{localStorage.setItem(BANK_KEY,JSON.stringify(BANK))}catch(e){}
}

function bankAdd(n){
  BANK.money=Math.max(0,BANK.money+n);
  saveBank();
}

const perk=key=>S&&!S.demo?BANK.up[key]||0:0;
const autoOn=()=>BANK.auto&&perk("station")>0;
const guarded=()=>S.assist||autoOn();
const speedBoost=tr=>tr.type==="mt"?1:1+.1*perk("engines");
const turnaround=()=>1-.3*perk("turnaround");
const unloadTime=()=>UNLOAD_TIME*turnaround();
const workTime=()=>WORK_TIME/(1+perk("crew"));
const fine=n=>perk("insurance")?Math.round(n/2):n;
const upgradePrice=key=>UPGRADES.find(u=>u.key===key).prices[BANK.up[key]||0];

function setAuto(on){
  BANK.auto=on;
  saveBank();
  if(!S||S.demo||S.assist)return;
  S.resE={};
  S.resN={};
  if(on)reserveOpen();
}

function buyUpgrade(key){
  const price=upgradePrice(key);
  if(price===undefined||BANK.money<price)return false;
  BANK.money-=price;
  BANK.up[key]=(BANK.up[key]||0)+1;
  saveBank();
  if(key==="station")setAuto(true);
  if(key==="sponsor"&&S&&!S.demo)S.special=Math.min(S.special,S.t+45);
  return true;
}

function resetBank(){
  if(BANK.auto)setAuto(false);
  BANK.money=0;
  BANK.up={};
  saveBank();
}
