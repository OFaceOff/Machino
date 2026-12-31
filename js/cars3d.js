"use strict";
const CAR_DARK="#24272c",CAR_GLASS="#22303f",CAR_TYRE="#121214",CAR_RIM="#c3c8cf";

function extrudeProfile(b,profile,hw,color){
  const centre=[profile.reduce((s,p)=>s+p[0],0)/profile.length,profile.reduce((s,p)=>s+p[1],0)/profile.length,0];
  for(const w of [-hw,hw])outward(b,profile.map(([x,y])=>[x,y,w]),color,centre);
  profile.forEach(([x,y],i)=>{
    const [nx,ny]=profile[(i+1)%profile.length];
    outward(b,[[x,y,-hw],[nx,ny,-hw],[nx,ny,hw],[x,y,hw]],color,centre);
  });
}

function cabin(paint,trim,color,{x0,x1,x2,x3,y0,y1,w0,w1},pillars=[.5]){
  const centre=[(x0+x1+x2+x3)/4,(y0+y1)/2,0];
  outward(trim,[[x1,y0,-w0],[x1,y0,w0],[x3,y1,w1],[x3,y1,-w1]],CAR_GLASS,centre);
  outward(trim,[[x0,y0,w0],[x0,y0,-w0],[x2,y1,-w1],[x2,y1,w1]],CAR_GLASS,centre);
  for(const s of [-1,1]){
    outward(trim,[[x0,y0,s*w0],[x1,y0,s*w0],[x3,y1,s*w1],[x2,y1,s*w1]],CAR_GLASS,centre);
    for(const k of [0,1,...pillars])strut(paint,[x0+(x1-x0)*k,y0,s*w0],[x2+(x3-x2)*k,y1,s*w1],.6,color);
  }
  const ring=(y,d,w)=>[[x2+d,y,-w],[x2+d,y,w],[x3-d,y,w],[x3-d,y,-w]];
  hull(paint,ring(y1,-.15,w1+.15),ring(y1+.6,.3,w1-.25),color);
}

function carWheel(trim,x,hw,r){
  for(const s of [-1,1]){
    trim.tube(x,r,s*(hw+.04),r+.55,.12,CAR_DARK,Math.PI/2,12);
    trim.tube(x,r,s*(hw-.45),r,1.6,CAR_TYRE,Math.PI/2,12);
    trim.tube(x,r,s*(hw+.4),r*.52,.18,CAR_RIM,Math.PI/2,8);
  }
}

function carDetails(paint,trim,color,half,hw,roof,y){
  for(const d of [-1,1]){
    trim.box(d*(half-.1),1.4,0,.7,1.5,hw*2+.2,CAR_DARK);
    trim.box(d*(half+.3),1.9,0,.12,.8,2.8,"#e9ebef");
  }
  trim.box(half+.05,3.05,0,.3,1,3.6,CAR_TYRE);
  for(const s of [-1,1]){
    trim.box(half+.05,3.1,s*(hw-1.35),.35,1.1,2.1,"#f7f1cd");
    trim.box(-half-.05,3.3,s*(hw-1.05),.35,1.2,1.6,"#d6322a");
    paint.box(roof.x1-.7,roof.y0-.15,s*(hw+.6),.9,.9,1.3,color);
    trim.box(roof.x0+(roof.x1-roof.x0)*.5,2.1,s*(hw+.02),.2,y-2.3,.06,CAR_DARK);
  }
}

const CAR_BUILDERS={
  hatch(paint,trim,color){
    const roof={x0:-7.9,x1:3.2,x2:-7,x3:.7,y0:5.5,y1:8.7,w0:4.55,w1:3.9};
    extrudeProfile(paint,[[-8.5,1.5],[8.5,1.5],[8.5,3.9],[7.4,4.7],[3.2,5.5],[-7.9,5.7],[-8.5,4.9]],4.8,color);
    cabin(paint,trim,color,roof,[.48]);
    for(const x of [-5.3,5.3])carWheel(trim,x,4.8,2.1);
    carDetails(paint,trim,color,8.5,4.8,roof,5.5);
  },
  sedan(paint,trim,color){
    const roof={x0:-6.2,x1:3.9,x2:-4,x3:1.3,y0:5.5,y1:8.7,w0:4.65,w1:3.9};
    extrudeProfile(paint,[[-10,1.5],[10,1.5],[10,3.8],[9,4.6],[3.9,5.5],[-9.6,5.6],[-10,4.8]],4.9,color);
    cabin(paint,trim,color,roof,[.5]);
    for(const x of [-6.4,6.4])carWheel(trim,x,4.9,2.1);
    carDetails(paint,trim,color,10,4.9,roof,5.5);
  },
  taxi(paint,trim,color){
    CAR_BUILDERS.sedan(paint,trim,color);
    for(const s of [-1,1])trim.box(0,4.15,s*4.93,19.4,.85,.08,"#1d5cb8");
    trim.box(-1.4,9.3,0,2.4,.4,4.8,CAR_DARK);
    trim.box(-1.4,9.7,0,2,1.2,4.2,"#fff3b8");
  },
  suv(paint,trim,color){
    const roof={x0:-10,x1:4.2,x2:-9.4,x3:2.1,y0:6.3,y1:10,w0:5.05,w1:4.4};
    extrudeProfile(paint,[[-10,1.8],[10,1.8],[10,4.9],[9.2,5.8],[4.2,6.3],[-10,6.4]],5.3,color);
    cabin(paint,trim,color,roof,[.35,.68]);
    for(const x of [-6.2,6.4])carWheel(trim,x,5.3,2.45);
    carDetails(paint,trim,color,10,5.3,roof,6.3);
    for(const s of [-1,1])trim.box(-3.8,10.6,s*3.2,9.4,.45,.45,CAR_DARK);
    trim.tube(-10.6,5.2,0,2.2,1,CAR_TYRE,0,12);
    trim.tube(-11.15,5.2,0,1,.2,CAR_RIM,0,8);
  },
  pickup(paint,trim,color){
    const roof={x0:-1.8,x1:5.6,x2:-1.4,x3:3.5,y0:6.2,y1:9.8,w0:4.85,w1:4.2};
    extrudeProfile(paint,[[-2,1.8],[11,1.8],[11,4.8],[10.1,5.7],[5.6,6.2],[-2,6.3]],5.1,color);
    paint.box(-6.5,1.8,0,9,2.4,10.2,color);
    for(const s of [-1,1])paint.box(-6.5,4.2,s*4.65,9,2.2,.9,color);
    paint.box(-10.65,4.2,0,.7,2.2,10.2,color);
    trim.box(-6.4,4.2,0,8,.15,8.4,CAR_DARK);
    cabin(paint,trim,color,roof,[.5]);
    for(const x of [-6.8,7.2])carWheel(trim,x,5.1,2.45);
    carDetails(paint,trim,color,11,5.1,roof,6.2);
  },
  van(paint,trim,color){
    const roof={x0:-11,x1:9.6,x2:-10.8,x3:6.8,y0:6,y1:10.8,w0:5.2,w1:4.75};
    extrudeProfile(paint,[[-11,1.8],[11,1.8],[11,4.6],[9.6,6],[-11,6.2]],5.35,color);
    cabin(paint,trim,color,roof,[.27,.52,.77]);
    for(const x of [-7,7.4])carWheel(trim,x,5.35,2.35);
    carDetails(paint,trim,color,11,5.35,roof,6);
  },
  truck(paint,trim,color){
    const roof={x0:6.2,x1:14.3,x2:6.3,x3:13.2,y0:7.4,y1:11,w0:5.4,w1:5};
    extrudeProfile(paint,[[6,2.2],[15,2.2],[15,6.8],[14.3,7.4],[6,7.4]],5.6,color);
    cabin(paint,trim,color,roof,[.55]);
    trim.box(-.5,2.6,0,30,1.4,8,CAR_DARK);
    trim.box(-4.6,4,0,19.4,9.6,11.6,"#e4e1d8");
    for(let x=-12.6;x<4;x+=3.2)for(const s of [-1,1])trim.box(x,4.4,s*5.84,.3,8.8,.08,"#bdb9ae");
    for(const x of [-11.8,-6.2,10.6])carWheel(trim,x,5.6,2.6);
    for(const s of [-1,1]){
      trim.box(15.05,3.2,s*4,.35,1.3,2.2,"#f7f1cd");
      trim.box(-15.05,3.2,s*4.6,.35,1.2,1.8,"#d6322a");
      paint.box(13.4,7.2,s*6.2,.8,2.2,1,color);
    }
    trim.box(14.9,2,0,.8,1.6,11.4,CAR_DARK);
    trim.box(15.1,4.2,0,.2,2,5,CAR_TYRE);
  },
  bus(paint,trim,color){
    paint.box(0,2,0,39.6,4.4,11.4,color);
    trim.box(0,6.4,0,39.2,3.4,11.2,CAR_GLASS);
    for(let x=-19.4;x<=19.5;x+=4.85)for(const s of [-1,1])paint.box(x,6.4,s*5.55,.8,3.4,.4,color);
    paint.box(0,9.8,0,39.6,1.6,11.4,color);
    trim.box(-4,11.4,0,16,1,8,"#d7d9dc");
    trim.box(9,11.4,0,5,.6,6,"#b9bdc3");
    trim.box(19.75,4.6,0,.3,5.6,10.2,CAR_GLASS);
    trim.box(19.85,10.2,0,.3,1,7,"#ffd35a");
    for(const x of [15.4,-3])trim.box(x,2.4,5.75,3.4,7.2,.12,CAR_DARK);
    for(const x of [-12.5,12])carWheel(trim,x,5.7,2.6);
    for(const d of [-1,1])trim.box(d*19.6,1.6,0,.8,1.5,11.6,CAR_DARK);
    for(const s of [-1,1]){
      trim.box(19.85,3.6,s*4,.3,1.2,2,"#f7f1cd");
      trim.box(-19.85,3.6,s*4.4,.3,1.6,1.4,"#d6322a");
    }
  }
};

const CAR_LAMPS={hatch:[4.8,3.1],sedan:[4.9,3.1],taxi:[4.9,3.1],suv:[5.3,3.1],pickup:[5.1,3.1],van:[5.35,3.1],truck:[5.6,3.2],bus:[5.7,3.6]};

function carModelGeometry(model){
  const paint=new Builder(),trim=new Builder();
  CAR_BUILDERS[model](paint,trim,"#ffffff");
  return {paint:paint.geometry(),trim:trim.geometry()};
}

function carLampGeometry(model){
  const b=new Builder(),[hw,y]=CAR_LAMPS[model],half=CAR_SIZES[model]/2;
  for(const s of [-1,1]){
    b.box(half+.35,y,s*(hw-1.35),.5,1.2,2.2,"#fff2b8");
    b.box(-half-.35,y+.2,s*(hw-1.1),.5,1.2,1.7,"#ff3a2c");
  }
  return b.geometry();
}
