"use strict";
const LAKE_SHOP={x:870,z:{park1:1900,park2:2080},out:{1:1105,"-1":635},run:120,past:12};

const LAKE_MAP={
  id:"lagoa",
  name:"Lagoa da Pedra",
  yard:false,
  nodes:{
    W0:{x:0,z:1200,t:"portal"},
    WY:{x:300,z:1200,sw:{c:"w0",b:["wa","yl1"]},n:1},
    A:{x:580,z:1200,sw:{c:"wa",b:["pa1","a1"]},n:2},
    A2:{x:670,z:1200,sw:{c:"a1",b:["pa2","pa3"]},n:3},
    P1A:{x:780,z:1120},P1B:{x:1180,z:1120},P2A:{x:780,z:1200},P2B:{x:1180,z:1200},P3A:{x:780,z:1280},P3B:{x:1180,z:1280},
    B2:{x:1290,z:1200,sw:{c:"b1",b:["pb2","pb3"]},n:4},
    B:{x:1380,z:1200,sw:{c:"bn",b:["pb1","b1"]},n:5},
    C:{x:1520,z:1200,sw:{c:"cl",b:["bn","nc"]},n:6},
    MW0:{x:0,z:340,t:"portal"},
    NL0:{x:320,z:340,sw:{c:"w2",b:["nm0","ns1"]},n:7},
    NA1:{x:420,z:250},NA2:{x:900,z:250},
    NB1:{x:420,z:340},NB2:{x:900,z:340},
    NL1:{x:1000,z:340,sw:{c:"wj",b:["nm2","ns3"]},n:8},
    N0:{x:1240,z:0,t:"portal"},
    NM:{x:1240,z:470,sw:{c:"n1",b:["nn0","wj"]},n:9},
    NS:{x:1240,z:540,sw:{c:"n1",b:["n2","ne"]},n:10},
    NN:{x:1240,z:820},
    NV0:{x:1480,z:700},NV1:{x:2372,z:700},
    L0:{x:1620,z:1200,sw:{c:"cl",b:["la1","la2"]},n:11},
    BA1:{x:1720,z:1150},BB1:{x:2320,z:1150},BA2:{x:1720,z:1250},BB2:{x:2320,z:1250},
    R0:{x:2420,z:1200,sw:{c:"rc",b:["lb1","lb2"]},n:12},
    R1:{x:2500,z:1200,sw:{c:"rc",b:["qlead","re"]},n:13},
    D0:{x:2600,z:1200,sw:{c:"re",b:["d1","sb"]},n:14},
    D1:{x:2740,z:1200,sw:{c:"d1",b:["em","ed1"]},n:15},
    ED1:{x:2880,z:1100},ED2:{x:3260,z:1100},
    EW:{x:3080,z:1200,sw:{c:"em",b:["eh","su"]},n:16},
    E1:{x:3420,z:1200,sw:{c:"e0",b:["eh","ed3"]},n:17},
    E0:{x:3600,z:1200,t:"portal"},
    QJ:{x:2760,z:640,sw:{c:"qj",b:["nl","qlead"]},n:18},
    Q0:{x:2840,z:640,sw:{c:"qj",b:["qa1","qp1"]},n:19},
    QL1:{x:2920,z:540},QL2:{x:3320,z:540},QP1:{x:2920,z:640},QP2:{x:3320,z:640},
    Q1:{x:3420,z:640,sw:{c:"qne",b:["qa2","qp2"]},n:20},
    NE1:{x:3500,z:480},NE0:{x:3500,z:0,t:"portal"},
    YL1:{x:380,z:1280},YL2:{x:380,z:1890},
    Y0:{x:480,z:1990,sw:{c:"yl3",b:["ya1","ya2"]},n:21},
    PK1:{x:620,z:1760},PE1:{x:1120,z:1760},PK2:{x:620,z:2220},PE2:{x:1120,z:2220},
    Y1:{x:1260,z:1990,sw:{c:"ys",b:["yb1","yb2"]},n:22},
    SL0:{x:1540,z:1990,sw:{c:"ys",b:["sm","so1"]},n:23},
    SO1:{x:1660,z:1920},SO2:{x:2160,z:1920},
    SL1:{x:2280,z:1990,sw:{c:"bx",b:["sm","so3"]},n:24},
    SX:{x:2600,z:1990,sw:{c:"bx",b:["sb","sp"]},n:25},
    SV:{x:3520,z:2110,sw:{c:"s0",b:["sp","su"]},n:26},
    S0:{x:3520,z:2400,t:"portal"}
  },
  edges:[
    ["w0","W0","WY"],["wa","WY","A"],
    ["pa1","A","P1A",[680,1200,690,1120]],["a1","A","A2"],["pa2","A2","P2A"],["pa3","A2","P3A",[725,1200,725,1280]],
    ["p1","P1A","P1B",null,"platform","Plataforma 1","lagoa"],["p2","P2A","P2B",null,"platform","Plataforma 2","lagoa"],
    ["p3","P3A","P3B",null,"loop","Desvio da Estação"],
    ["pb1","P1B","B",[1270,1120,1290,1200]],["pb2","P2B","B2"],["pb3","P3B","B2",[1235,1280,1235,1200]],["b1","B2","B"],
    ["bn","B","C"],
    ["w2","MW0","NL0"],["nm0","NL0","NB1"],["nm1","NB1","NB2",null,"platform","Plataforma das Flores 1","flores"],["nm2","NB2","NL1"],
    ["ns1","NL0","NA1",[370,340,370,250]],["ns2","NA1","NA2",null,"platform","Plataforma das Flores 2","flores"],["ns3","NA2","NL1",[950,250,950,340]],
    ["wj","NL1","NM",[1150,340,1240,380]],["nn0","N0","NM"],["n1","NM","NS"],["n2","NS","NN"],
    ["nc","NN","C",[1240,1040,1400,1200]],
    ["ne","NS","NV0",[1240,640,1340,700]],["nbr","NV0","NV1",null,"loop","Viaduto Norte"],["nl","NV1","QJ",[2560,700,2600,640]],
    ["cl","C","L0"],
    ["la1","L0","BA1",[1670,1200,1670,1150]],["la2","L0","BA2",[1670,1200,1670,1250]],
    ["br1","BA1","BB1",null,"loop","Ponte 1"],["br2","BA2","BB2",null,"loop","Ponte 2"],
    ["lb1","BB1","R0",[2370,1150,2370,1200]],["lb2","BB2","R0",[2370,1250,2370,1200]],
    ["rc","R0","R1"],["re","R1","D0"],["d1","D0","D1"],
    ["em","D1","EW"],["eh","EW","E1"],["e0","E0","E1"],
    ["ed1","D1","ED1",[2810,1200,2810,1100]],["ed2","ED1","ED2",null,"loop","Desvio Leste"],["ed3","ED2","E1",[3340,1100,3340,1200]],
    ["qlead","R1","QJ",[2660,1200,2640,640]],["qj","QJ","Q0"],
    ["qa1","Q0","QL1",[2880,640,2880,540]],["qp1","Q0","QP1"],
    ["load","QL1","QL2",null,"quarry","Carregamento"],["pass","QP1","QP2",null,"loop","Desvio da Pedreira"],
    ["qa2","QL2","Q1",[3370,540,3370,640]],["qp2","QP2","Q1"],
    ["qne","Q1","NE1",[3490,640,3500,590]],["ne0","NE0","NE1"],
    ["yl1","WY","YL1",[344,1200,380,1236]],["yl2","YL1","YL2"],["yl3","YL2","Y0",[380,1945,425,1990]],
    ["ya1","Y0","PK1",[550,1990,550,1760]],["ya2","Y0","PK2",[550,1990,550,2220]],
    ["park1","PK1","PE1",null,"depot","Estacionamento 1"],["park2","PK2","PE2",null,"depot","Estacionamento 2"],
    ["yb1","PE1","Y1",[1190,1760,1190,1990]],["yb2","PE2","Y1",[1190,2220,1190,1990]],
    ["ys","Y1","SL0"],["sm","SL0","SL1",null,"loop","Linha Sul"],
    ["so1","SL0","SO1",[1600,1990,1600,1920]],["so2","SO1","SO2",null,"loop","Desvio Sul"],["so3","SO2","SL1",[2220,1920,2220,1990]],
    ["bx","SL1","SX"],
    ["sb","D0","SX",[3060,1200,3060,1990]],
    ["sp","SX","SV",[3200,1990,3520,1970]],["su","EW","SV",[3340,1200,3520,1540]],
    ["s0","S0","SV"]
  ],
  signals:[
    ["S1","w0","WY"],["S2","w2","NL0"],["S3","nn0","NM"],["S4","ne0","NE1"],["S5","e0","E1"],["S6","s0","SV"],
    ["S7","p1","P1B"],["S8","p1","P1A"],["S9","p2","P2B"],["S10","p2","P2A"],["S11","p3","P3B"],["S12","p3","P3A"],
    ["S13","ns2","NA2"],["S14","ns2","NA1"],["S15","nbr","NV1"],["S16","nbr","NV0"],
    ["S17","br1","BB1"],["S18","br1","BA1"],["S19","br2","BB2"],["S20","br2","BA2"],
    ["S21","load","QL2"],["S22","load","QL1"],["S23","pass","QP2"],["S24","pass","QP1"],
    ["S25","ed2","ED2"],["S26","ed2","ED1"],
    ["S27","park1","PE1"],["S28","park1","PK1"],["S29","park2","PE2"],["S30","park2","PK2"],
    ["S31","so2","SO2"],["S32","so2","SO1"],["S33","nm1","NB2"],["S34","nm1","NB1"]
  ],
  portals:{
    O:{node:"W0",entry:"w0",sig:"S1",name:"Monte Alegre",short:"MA",color:"#c08be8"},
    M:{node:"MW0",entry:"w2",sig:"S2",name:"Serra do Mel",short:"SM",color:"#5b8cff"},
    N:{node:"N0",entry:"nn0",sig:"S3",name:"Boa Vista",short:"BV",color:"#ff6f9c"},
    A:{node:"NE0",entry:"ne0",sig:"S4",name:"Alto da Serra",short:"AS",color:"#ffa52b"},
    L:{node:"E0",entry:"e0",sig:"S5",name:"São Bento",short:"SB",color:"#2cc4dc"},
    S:{node:"S0",entry:"s0",sig:"S6",name:"Porto Fundo",short:"PF",color:"#9ad62f"}
  },
  dests:{O:["L","A","S"],M:["L","A","S"],N:["L","A","S"],L:["O","M","N"],A:["O","M","N"],S:["O","M","N"]},
  stations:{lagoa:{name:"Estação Lagoa da Pedra",short:"Lagoa"},flores:{name:"Estação das Flores",short:"Flores"}},
  streets:[
    ["h",140,0,3600,"Estrada do Alto"],
    ["h",620,0,920,"Rua das Flores"],
    ["h",880,2420,3600,"Estrada da Pedreira"],
    ["h",900,0,1420,"Rua da Matriz"],
    ["h",1500,0,1420,"Rua do Sossego"],
    ["h",1500,2420,3600,"Rua do Campo"],
    ["h",2240,1420,3600,"Estrada da Serra"],
    ["v",220,0,2400,"Rua das Palmeiras"],
    ["v",560,620,900,"Rua do Coreto"],
    ["v",920,620,900,"Rua Boa Esperança"],
    ["v",1420,0,2400,"Av. da Estação"],
    ["v",2420,140,880,"Estrada do Lago"],["v",2420,1500,2240,"Estrada do Lago"]
  ],
  workTracks:["br1","br2","p1","p2","p3","ed2"],
  repairEnds:["O","L"],
  doorSides:{p1:[[0,-1],[0,1]],p2:[[0,-1],[0,1]],nm1:[[0,-1]],ns2:[[0,1]]},
  bases:{
    fire:{x:420,z:955,street:900,half:19,speed:118},
    ambulance:{x:1060,z:955,street:900,half:15,speed:128},
    police:{x:1040,z:1445,street:1500,half:12,speed:132}
  },
  labels:[
    ["placeLake",2010,20,920],["placeFlores",690,62,196],["placeStation",902,58,1045],["placeQuarry",3100,88,360],
    ["placeShop",870,46,1990],["placeWagons",870,30,1760,true],
    ["placeFire",420,62,1030,true],["placeHealth",1070,66,975,true],["placePolice",1040,62,1400,true]
  ],
  home:{x:1420,z:1200},
  title:{x:1760,z:1180},
  traffic:[44,100],
  capacity:-1,
  sizes:{cg:[4,6]},
  paintedLocos:true,
  exhaust:true,
  shop:LAKE_SHOP,
  lake:[[1720,560],[1900,500],[2120,520],[2270,600],[2330,760],[2310,920],[2350,1100],[2345,1320],[2290,1500],[2320,1660],[2230,1800],[2040,1860],[1840,1840],[1700,1760],[1650,1580],[1690,1380],[1680,1180],[1640,1000],[1660,760]],
  deco:Object.entries({park1:1760,park2:2220}).flatMap(([id,zp])=>{
    const {z,out,run}=LAKE_SHOP,zs=z[id];
    const turn=dir=>[out[dir],zp,out[dir]-dir*run,zs,[out[dir]-dir*run/3,zp,out[dir]-dir*run*2/3,zs]];
    return [turn(1),turn(-1),[out[-1]+run,zs,out[1]-run,zs]];
  }),
  script:[["dp","O","L"],["st","O","A"],["lg","O","S"],["dp","M","L"],["ore","L","N"]],
  pick(from){
    if(from==="M"&&Math.random()<.4)return "dp";
    const r=Math.random();
    const type=r<.16?"dp":r<.36?"st":r<.52?"ore":r<.65?"tk":r<.77?"lg":r<.88?"bx":"cg";
    if(type==="dp"&&!["O","M","L","A"].includes(from))return "ore";
    if(type==="st"&&(from==="L"||from==="S"))return "bx";
    return type;
  },
  order(type,from,to,scripted){
    const jobs=[];
    let extra=0;
    if(type==="dp"){
      if(!scripted)to=from==="O"||from==="M"?rnd(["L","A"]):Math.random()<.45?"M":"O";
      jobs.push({k:"platform",st:from==="M"||to==="M"?"flores":"lagoa",done:false});
    }else if(type==="st"){
      if(!scripted)to=from==="A"?rnd(["O","M","N"]):"A";
      jobs.push({k:"load",done:false});
      extra+=70;
    }else if(type!=="bb"){
      const toShop=(from==="O"||from==="M"||from==="N")&&(scripted?from==="O"&&to==="S":Math.random()<.25);
      const fromShop=from==="S"&&(scripted||Math.random()<.6);
      if(!scripted)to=toShop?(from==="O"?"S":"O"):fromShop?"O":rnd(DESTS[from]);
      if(toShop||fromShop){jobs.push({k:"shop",done:false});extra+=110}
    }
    return {to,jobs,extra,box:type==="cg"};
  }
};
