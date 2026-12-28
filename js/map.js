"use strict";
const W=3600,H=2400,MARGIN=560;
const TL=38,TG=3,TW=14;
const ROAD=20,WALK=14,STREET=ROAD+WALK;

const N={
  W0:{x:0,z:1200,t:"portal"},W1:{x:420,z:1200},
  J1:{x:640,z:1200,sw:{c:"j1s",b:["w1j","sj"]},n:1},
  SW1:{x:720,z:1200,sw:{c:"j1s",b:["m1","l1"]},n:2},
  MA:{x:810,z:1200},MB:{x:1130,z:1200},LA:{x:810,z:1290},LB:{x:1130,z:1290},
  SW2:{x:1220,z:1200,sw:{c:"s2j",b:["m2","l2"]},n:3},
  J2:{x:1440,z:1200,sw:{c:"j2t",b:["s2j","nc"]},n:4},
  T1:{x:1520,z:1200,sw:{c:"j2t",b:["tu","td"]},n:5},
  UW:{x:1680,z:1090,sw:{c:"tu",b:["uw1","uw2"]},n:6},
  DW:{x:1680,z:1310,sw:{c:"td",b:["dw3","dw4"]},n:7},
  P1A:{x:1830,z:1040},P1B:{x:2230,z:1040},P2A:{x:1830,z:1140},P2B:{x:2230,z:1140},
  P3A:{x:1830,z:1260},P3B:{x:2230,z:1260},P4A:{x:1830,z:1360},P4B:{x:2230,z:1360},
  UE:{x:2380,z:1090,sw:{c:"tue",b:["ue1","ue2"]},n:8},
  DE:{x:2380,z:1310,sw:{c:"tde",b:["de3","de4"]},n:9},
  T4:{x:2500,z:1200,sw:{c:"t4j",b:["tue","tde"]},n:10},
  J3:{x:2580,z:1200,sw:{c:"t4j",b:["j3f","ne"]},n:11},
  F1:{x:2660,z:1200,sw:{c:"j3f",b:["f1s","yc"]},n:12},
  SW5:{x:2880,z:1200,sw:{c:"f1s",b:["m3","l3"]},n:13},
  MC:{x:2960,z:1200},MD:{x:3280,z:1200},LC:{x:2960,z:1110},LD:{x:3280,z:1110},
  SW6:{x:3360,z:1200,sw:{c:"s6e",b:["m4","l4"]},n:14},
  E1:{x:3450,z:1200},E0:{x:3600,z:1200,t:"portal"},
  N0:{x:1180,z:0,t:"portal"},NN:{x:1180,z:760},
  S0:{x:420,z:2400,t:"portal"},S1:{x:420,z:1580},
  JS:{x:2820,z:940},
  JSW:{x:2820,z:860,sw:{c:"js",b:["jsa","jsb"]},n:15},
  J1A:{x:2770,z:760},J1B:{x:2770,z:420},J2A:{x:2870,z:760},J2B:{x:2870,z:420},
  JNW:{x:2820,z:320,sw:{c:"jn",b:["jna","jnb"]},n:16},
  NE1:{x:2820,z:235},NE0:{x:2820,z:0,t:"portal"},
  Y1:{x:2860,z:1560,sw:{c:"yc",b:["ya1","yb"]},n:17},
  AA:{x:2950,z:1560},AB:{x:3440,z:1560,t:"buffer"},
  Y2:{x:2960,z:1640,sw:{c:"yb",b:["yb1","yc1"]},n:18},
  BA:{x:3020,z:1640},BB:{x:3440,z:1640,t:"buffer"},
  CA:{x:3040,z:1720},CB:{x:3440,z:1720,t:"buffer"}
};

const EDGE_DEFS=[
  ["w0","W0","W1"],["w1j","W1","J1"],["j1s","J1","SW1"],
  ["s0","S0","S1"],["sj","S1","J1",[420,1380,480,1200]],
  ["m1","SW1","MA"],["main1","MA","MB",null,"loop","Desvio Oeste 1"],["m2","MB","SW2"],
  ["l1","SW1","LA",[765,1200,765,1290]],["loop1","LA","LB",null,"loop","Desvio Oeste 2"],["l2","LB","SW2",[1175,1290,1175,1200]],
  ["s2j","SW2","J2"],
  ["nn","N0","NN"],["nc","NN","J2",[1180,1040,1260,1200]],
  ["j2t","J2","T1"],["tu","T1","UW",[1600,1200,1600,1090]],["td","T1","DW",[1600,1200,1600,1310]],
  ["uw1","UW","P1A",[1750,1090,1750,1040]],["uw2","UW","P2A",[1750,1090,1750,1140]],
  ["dw3","DW","P3A",[1750,1310,1750,1260]],["dw4","DW","P4A",[1750,1310,1750,1360]],
  ["p1","P1A","P1B",null,"platform","Plataforma 1","central"],["p2","P2A","P2B",null,"platform","Plataforma 2","central"],
  ["p3","P3A","P3B",null,"platform","Plataforma 3","central"],["p4","P4A","P4B",null,"platform","Plataforma 4","central"],
  ["ue1","P1B","UE",[2310,1040,2310,1090]],["ue2","P2B","UE",[2310,1140,2310,1090]],
  ["de3","P3B","DE",[2310,1260,2310,1310]],["de4","P4B","DE",[2310,1360,2310,1310]],
  ["tue","UE","T4",[2450,1090,2430,1200]],["tde","DE","T4",[2450,1310,2430,1200]],
  ["t4j","T4","J3"],["j3f","J3","F1"],["f1s","F1","SW5"],
  ["m3","SW5","MC"],["main2","MC","MD",null,"loop","Desvio Leste 1"],["m4","MD","SW6"],
  ["l3","SW5","LC",[2920,1200,2920,1110]],["loop2","LC","LD",null,"loop","Desvio Leste 2"],["l4","LD","SW6",[3320,1110,3320,1200]],
  ["s6e","SW6","E1"],["e0","E0","E1"],
  ["ne","J3","JS",[2720,1200,2820,1090]],["js","JS","JSW"],
  ["jsa","JSW","J1A",[2820,810,2770,810]],["jsb","JSW","J2A",[2820,810,2870,810]],
  ["p5","J1A","J1B",null,"platform","Jardim 1","jardim"],["p6","J2A","J2B",null,"platform","Jardim 2","jardim"],
  ["jna","J1B","JNW",[2770,370,2820,370]],["jnb","J2B","JNW",[2870,370,2820,370]],
  ["jn","JNW","NE1"],["ne0","NE0","NE1"],
  ["yc","F1","Y1",[2770,1200,2750,1560]],["ya1","Y1","AA"],["ta","AA","AB",null,"terminal","Pátio A"],
  ["yb","Y1","Y2",[2910,1560,2910,1640]],["yb1","Y2","BA"],["tb","BA","BB",null,"terminal","Pátio B"],
  ["yc1","Y2","CA",[3000,1640,3000,1720]],["tc","CA","CB",null,"terminal","Pátio C"]
];

const SIG_DEFS=[
  ["S1","w0","W1"],["S2","s0","S1"],["S3","nn","NN"],["S4","ne0","NE1"],["S5","e0","E1"],
  ["S6","main1","MB"],["S7","main1","MA"],["S8","loop1","LB"],["S9","loop1","LA"],
  ["S10","p1","P1B"],["S11","p1","P1A"],["S12","p2","P2B"],["S13","p2","P2A"],
  ["S14","p3","P3B"],["S15","p3","P3A"],["S16","p4","P4B"],["S17","p4","P4A"],
  ["S18","main2","MD"],["S19","main2","MC"],["S20","loop2","LD"],["S21","loop2","LC"],
  ["S22","p5","J1B"],["S23","p5","J1A"],["S24","p6","J2B"],["S25","p6","J2A"],
  ["S26","ta","AA"],["S27","tb","BA"],["S28","tc","CA"]
];

const PORTALS={
  O:{node:"W0",entry:"w0",sig:"S1",name:"Serra Azul",short:"SA",color:"#c08be8"},
  S:{node:"S0",entry:"s0",sig:"S2",name:"Campo Belo",short:"CB",color:"#9ad62f"},
  N:{node:"N0",entry:"nn",sig:"S3",name:"Pedreira",short:"PE",color:"#ff6f9c"},
  A:{node:"NE0",entry:"ne0",sig:"S4",name:"Alto Verde",short:"AV",color:"#ffa52b"},
  L:{node:"E0",entry:"e0",sig:"S5",name:"Porto Novo",short:"PN",color:"#2cc4dc"}
};
const DESTS={O:["L","A"],L:["O","S","N"],N:["L","A"],A:["O","S","N"],S:["L","A"]};
const STATIONS={central:{name:"Central do Vale"},jardim:{name:"Estação Jardim"}};

const STREETS=[
  ["h",130,0,3600,"Av. Mantiqueira"],
  ["h",440,0,960,"Rua das Acácias"],["h",440,1330,2440,"Rua das Acácias"],["h",440,3120,3600,"Rua das Acácias"],
  ["h",700,0,2440,"Rua do Comércio"],["h",700,3120,3600,"Rua do Comércio"],
  ["h",900,0,2440,"Av. da Estação"],["h",900,3120,3600,"Av. da Estação"],
  ["h",1460,0,3600,"Rua dos Ferroviários"],
  ["h",1800,0,3600,"Av. Brasil"],
  ["h",2080,660,3600,"Rua Sete de Setembro"],
  ["h",2320,660,3600,"Rua do Porto"],
  ["v",220,0,2400,"Rua da Serra"],
  ["v",660,0,900,"Rua Ipê"],["v",660,1460,2400,"Rua Ipê"],
  ["v",960,0,900,"Rua Aurora"],["v",960,1460,2400,"Rua Aurora"],
  ["v",1330,0,2400,"Av. Central"],
  ["v",1660,0,900,"Rua Harmonia"],["v",1660,1460,2400,"Rua Harmonia"],
  ["v",2060,0,900,"Rua XV de Novembro"],["v",2060,1460,2400,"Rua XV de Novembro"],
  ["v",2440,0,900,"Rua Jacarandá"],["v",2440,1460,2400,"Rua Jacarandá"],
  ["v",3120,0,900,"Rua do Cais"],["v",3120,1800,2400,"Rua do Cais"],
  ["v",3530,0,2400,"Rua Leste"]
];

const E={},ADJ={};

function makeLine(x1,z1,x2,z2,c){
  const pts=[];
  const n=c?48:Math.max(2,Math.ceil(Math.hypot(x2-x1,z2-z1)/10));
  for(let i=0;i<=n;i++){
    const t=i/n,u=1-t;
    if(c)pts.push([u*u*u*x1+3*u*u*t*c[0]+3*u*t*t*c[2]+t*t*t*x2,u*u*u*z1+3*u*u*t*c[1]+3*u*t*t*c[3]+t*t*t*z2]);
    else pts.push([x1+(x2-x1)*t,z1+(z2-z1)*t]);
  }
  const cum=[0];
  for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  return {pts,cum,len:cum[cum.length-1]};
}

for(const [id,a,b,c,kind,name,station] of EDGE_DEFS){
  E[id]=Object.assign(makeLine(N[a].x,N[a].z,N[b].x,N[b].z,c),{id,a,b,kind:kind||"track",name:name||"",station:station||""});
  (ADJ[a]=ADJ[a]||[]).push(id);
  (ADJ[b]=ADJ[b]||[]).push(id);
}

const STUBS=[[-MARGIN,1200,0,1200],[3600,1200,3600+MARGIN,1200],[1180,-MARGIN,1180,0],[2820,-MARGIN,2820,0],[420,2400,420,2400+MARGIN]].map(s=>makeLine(...s));

function pointAt(edge,d){
  const {pts,cum}=edge;
  d=Math.max(0,Math.min(edge.len,d));
  let lo=0,hi=cum.length-1;
  while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=d)lo=m;else hi=m}
  const span=cum[hi]-cum[lo]||1,t=(d-cum[lo])/span;
  const x1=pts[lo][0],z1=pts[lo][1],x2=pts[hi][0],z2=pts[hi][1];
  return {x:x1+(x2-x1)*t,z:z1+(z2-z1)*t,a:Math.atan2(z2-z1,x2-x1)};
}

const SIGS={},SIG_AT={};
for(const [id,edge,node] of SIG_DEFS){
  const e=E[edge],fwd=e.b===node,p=pointAt(e,fwd?e.len-10:10),a=fwd?p.a:p.a+Math.PI;
  SIGS[id]={id,edge,node,a,x:p.x-Math.sin(a)*16,z:p.z+Math.cos(a)*16};
  SIG_AT[edge+":"+node]=SIGS[id];
}

const CROSSINGS=[],XHITS={};
STREETS.forEach(([dir,c,a,b,name],si)=>{
  const hits=[];
  for(const id in E){
    const {pts,cum}=E[id];
    for(let i=0;i<pts.length-1;i++){
      const u=(dir==="v"?pts[i][0]:pts[i][1])-c,w=(dir==="v"?pts[i+1][0]:pts[i+1][1])-c;
      if(!((u<=0&&w>0)||(u>0&&w<=0)))continue;
      const t=u/(u-w);
      const v=dir==="v"?pts[i][1]+(pts[i+1][1]-pts[i][1])*t:pts[i][0]+(pts[i+1][0]-pts[i][0])*t;
      if(v>a&&v<b)hits.push({edge:id,d:cum[i]+(cum[i+1]-cum[i])*t,v});
    }
  }
  hits.sort((p,q)=>p.v-q.v);
  let group=null;
  for(const h of hits){
    if(!group||h.v-group.v1>110){
      group={id:"X"+(CROSSINGS.length+1),st:si,name,dir,c,v0:h.v,v1:h.v,hits:[]};
      CROSSINGS.push(group);
    }
    group.v1=h.v;
    group.hits.push(h);
    (XHITS[h.edge]=XHITS[h.edge]||[]).push({c:group.id,d:h.d});
  }
});
for(const x of CROSSINGS){
  const mid=(x.v0+x.v1)/2;
  x.x=x.dir==="v"?x.c:mid;
  x.z=x.dir==="v"?mid:x.c;
}
