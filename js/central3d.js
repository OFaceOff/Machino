"use strict";
const CENTRAL={x:2030,z:1200,hands:[],flag:null};
const STONE="#e7d9b5",STONE_TRIM="#f6eed8",STONE_DARK="#a89478",CENTRAL_ROOF="#8b8e90",FRAME="#5b4a3a";

function facadeWindow(f,off,y,w,h){
  const r=srand(),glass=r<.3?layer.warm:r<.45?layer.amber:r<.52?layer.cool:layer.dark;
  wallQuad(layer.solid,f,off,y-.7,w+1.4,h+1.4,STONE_TRIM,.25);
  wallQuad(glass,f,off,y,w,h,"#ffffff",.5);
  wallQuad(layer.solid,f,off,y,.45,h,FRAME,.62);
  for(let t=y+h/3;t<y+h-1;t+=h/3)wallQuad(layer.solid,f,off,t,w,.4,FRAME,.64);
}

function pilaster(f,off,y,w,h){
  const tx=f.nz,tz=-f.nx;
  layer.solid.box(f.cx+tx*off+f.nx*.6,y,f.cz+tz*off+f.nz*.6,Math.abs(tx)*w+Math.abs(f.nx)*1.2,h,Math.abs(tz)*w+Math.abs(f.nz)*1.2,STONE_TRIM);
}

function centralWing(cx,outer){
  const s=layer.solid,z=CENTRAL.z;
  s.box(cx,7,z,50,25,48,STONE);
  s.box(cx,32,z,52,2,50,STONE_TRIM);
  s.box(cx,34,z,46,1.2,44,CENTRAL_ROOF);
  for(const dz of [-12,9])s.box(cx+outer*6,35.2,z+dz,12,3,8,"#c4c8c8");
  s.box(cx-outer*12,35.2,z,8,2.2,16,"#6f7376");
  const list=faces(cx,z,50,48);
  for(const f of list.slice(0,2)){
    for(const off of [-23.5,-8,8,23.5])pilaster(f,off,7,2.6,25);
    for(const off of [-15.8,0,15.8]){
      facadeWindow(f,off,10,7,7);
      facadeWindow(f,off,20,7,9);
    }
  }
  const end=list[outer>0?2:3];
  for(const off of [-22.5,-7.5,7.5,22.5])pilaster(end,off,7,2.4,25);
  for(const off of [-15,0,15]){
    facadeWindow(end,off,10,6.5,7);
    facadeWindow(end,off,20,6.5,9);
  }
}

function centralHall(){
  const s=layer.solid,{x,z}=CENTRAL;
  s.box(x,7,z,70,33,56,STONE);
  s.box(x,40,z,72,2.4,58,STONE_TRIM);
  s.box(x,42.4,z,56,6.6,44,STONE);
  s.box(x,49,z,58,1.4,46,STONE_TRIM);
  for(const f of faces(x,z,70,56).slice(0,2)){
    for(const off of [-33.4,-20,-7,7,20,33.4])pilaster(f,off,7,3,33);
    for(const off of [-26.7,26.7])facadeWindow(f,off,11,8,23);
    for(const off of [-13.5,0,13.5]){
      facadeWindow(f,off,21,8,15);
      wallQuad(s,f,off,7,9.4,9.6,STONE_TRIM,.3);
      wallQuad(layer.dark,f,off,7,8,8.6,"#ffffff",.55);
      wallQuad(layer.warm,f,off,13.2,8,2,"#ffffff",.66);
      wallQuad(s,f,off,7,.5,6.2,STONE_TRIM,.7);
    }
    s.box(x,16.6,f.cz+f.nz*5,46,1.4,10,"#4f5d63");
    s.box(x,16.2,f.cz+f.nz*10,46.6,2.2,.8,STONE_TRIM);
  }
  for(const f of faces(x,z,70,56).slice(2))for(const off of [-18,0,18])facadeWindow(f,off,36,6,3);
  signQuad(layer.signs,16,x,45.7,z+22,46,5.75,0,1);
  signQuad(layer.signs,16,x,45.7,z-22,46,5.75,0,-1);
}

function centralTower(){
  const s=layer.solid,{x,z}=CENTRAL;
  s.box(x,50.4,z,26,19.6,26,STONE);
  for(const f of faces(x,z,26,26)){
    for(const off of [-11.6,0,11.6])pilaster(f,off,50.4,2.6,19.6);
    for(const off of [-5.8,5.8])facadeWindow(f,off,54,4,12);
  }
  s.box(x,70,z,32,2,32,STONE_TRIM);
  s.box(x,72,z,29,21,29,STONE);
  for(const f of faces(x,z,29,29))for(const off of [-12.6,12.6])pilaster(f,off,72,2.6,21);
  s.box(x,93,z,33,2.2,33,STONE_TRIM);
  s.box(x,95.2,z,22,5,22,STONE);
  s.box(x,100.2,z,24,1,24,STONE_TRIM);
  s.box(x,101.2,z,14,4,14,STONE);
  s.cone(x,105.2,z,9,4,"#5c6f6a",4,Math.PI/4);
  s.cyl(x,105,z,.9,37,"#c9ced4",8);
  s.cyl(x,142,z,1.6,1.8,"#e7b83a",8);
}

function paintClock(g){
  g.fillStyle="#3b2f24";
  g.fillRect(0,0,256,256);
  g.fillStyle="#fffaf0";
  g.beginPath();
  g.arc(128,128,116,0,Math.PI*2);
  g.fill();
  g.strokeStyle="#b08d45";
  g.lineWidth=9;
  g.stroke();
  g.fillStyle="#1d1a17";
  for(let i=0;i<60;i++){
    g.save();
    g.translate(128,128);
    g.rotate(i/60*Math.PI*2);
    if(i%5)g.fillRect(-1,-107,2,6);
    else g.fillRect(-4,-108,8,i%15?16:24);
    g.restore();
  }
  g.font="700 34px 'Bahnschrift','DIN Alternate','Arial Narrow',sans-serif";
  g.textAlign="center";
  g.textBaseline="middle";
  g.fillText("12",128,58);
  g.fillText("3",200,130);
  g.fillText("6",128,202);
  g.fillText("9",56,130);
}

function clockHand(length,width,back,depth){
  const geo=new THREE.BoxGeometry(width,length+back,.3);
  geo.translate(0,(length-back)/2,depth);
  return new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:"#17130f"}));
}

function buildClock(){
  const tex=canvasTexture(256,256,paintClock);
  const mat=new THREE.MeshLambertMaterial({map:tex,emissive:"#ffffff",emissiveMap:tex,emissiveIntensity:0});
  GFX.emitters.push(mat);
  CENTRAL.hands=[];
  for(const f of faces(CENTRAL.x,CENTRAL.z,29,29)){
    const group=new THREE.Group();
    group.position.set(f.cx+f.nx*.5,82.5,f.cz+f.nz*.5);
    group.rotation.y=Math.atan2(f.nx,f.nz);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(19,19),mat);
    const hour=clockHand(5.2,1.3,1.4,.45),minute=clockHand(8,.8,1.8,.8);
    const pin=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.5,.5),new THREE.MeshBasicMaterial({color:"#b08d45"}));
    pin.position.z=1.15;
    group.add(face,hour,minute,pin);
    GFX.scene.add(group);
    CENTRAL.hands.push({hour,minute});
  }
}

function paintBrazil(g){
  const m=30,cx=10*m,cy=7*m;
  g.fillStyle="#009739";
  g.fillRect(0,0,20*m,14*m);
  g.fillStyle="#fedd00";
  g.beginPath();
  g.moveTo(1.7*m,cy);
  g.lineTo(cx,1.7*m);
  g.lineTo(18.3*m,cy);
  g.lineTo(cx,12.3*m);
  g.closePath();
  g.fill();
  g.save();
  g.beginPath();
  g.arc(cx,cy,3.5*m,0,Math.PI*2);
  g.fillStyle="#012169";
  g.fill();
  g.clip();
  g.strokeStyle="#ffffff";
  g.lineWidth=.55*m;
  g.beginPath();
  g.arc(8*m,14*m,8.25*m,Math.PI,Math.PI*2);
  g.stroke();
  g.fillStyle="#ffffff";
  for(const [x,y,r] of [[11.4,5.1,.2],[7.6,8.1,.19],[8.3,8.9,.13],[8.9,8.3,.11],[9.6,9.4,.17],[10.1,8.6,.1],[10.3,9.9,.12],[10.9,9.2,.14],[11.6,8.7,.17],[12.2,9.3,.11],[9,9.8,.1],[11.2,10.1,.1],[12,8,.1],[7.9,9.4,.1],[9.9,7.9,.13],[12.7,8.4,.09]]){
    g.beginPath();
    for(let i=0;i<10;i++){
      const a=i/10*Math.PI*2-Math.PI/2,d=(i%2?.45:1)*r*m*1.25;
      g.lineTo(x*m+Math.cos(a)*d,y*m+Math.sin(a)*d);
    }
    g.closePath();
    g.fill();
  }
  g.fillStyle="#009739";
  g.font="700 "+.4*m+"px Arial,sans-serif";
  g.textAlign="center";
  g.textBaseline="middle";
  const text="ORDEM E PROGRESSO",from=-Math.PI/2-.16,to=-Math.PI/2+.66;
  [...text].forEach((ch,i)=>{
    const a=from+(to-from)*i/(text.length-1);
    g.save();
    g.translate(8*m+Math.cos(a)*8.25*m,14*m+Math.sin(a)*8.25*m);
    g.rotate(a+Math.PI/2);
    g.fillText(ch,0,0);
    g.restore();
  });
  g.restore();
}

function buildFlag(){
  const tex=canvasTexture(600,420,paintBrazil);
  const mat=new THREE.MeshLambertMaterial({map:tex,emissive:"#ffffff",emissiveMap:tex,emissiveIntensity:.28});
  const front=new THREE.PlaneGeometry(32,22.4,16,8);
  front.translate(16,0,0);
  const back=front.clone();
  const index=Array.from(back.index.array).reverse();
  back.setIndex(index);
  const uv=back.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
  const group=new THREE.Group();
  for(const geo of [front,back]){
    const mesh=new THREE.Mesh(geo,mat);
    mesh.castShadow=true;
    mesh.frustumCulled=false;
    group.add(mesh);
  }
  group.position.set(CENTRAL.x+.9,130,CENTRAL.z);
  group.rotation.y=-.25;
  GFX.scene.add(group);
  CENTRAL.flag={geos:[front,back],rest:front.attributes.position.array.slice()};
}

function centralPalm(x,z,h){
  const s=layer.solid;
  for(let i=0;i<6;i++)s.cyl(x,4+i*h/6,z,1.9-i*.18,h/6,i%2?"#9b8566":"#8c7658",7);
  const top=4+h;
  s.cyl(x,top,z,1.3,4,"#5f8f3f",7);
  for(let i=0;i<9;i++){
    const a=i/9*Math.PI*2+x,c=Math.cos(a),n=Math.sin(a);
    const at=(d,y,w)=>[[x+c*d-n*w,y,z+n*d+c*w],[x+c*d+n*w,y,z+n*d-c*w]];
    const rings=[at(.5,top+3.5,.6),at(6,top+6,2.6),at(11,top+4.2,1.8),at(14.5,top+.5,.15)];
    for(let k=0;k<3;k++){
      const quad=[rings[k][0],rings[k][1],rings[k+1][1],rings[k+1][0]];
      s.face(quad,i%2?"#3f8f4a":"#4b9d52");
      s.face(quad.slice().reverse(),"#35763f");
    }
  }
}

function bench(x,z,dir){
  const s=layer.solid;
  for(const dx of [-4,4])s.box(x+dx,4,z,.8,2.2,2.8,"#33383d");
  s.box(x,6.2,z,10,.8,3.2,"#9a6a42");
  s.box(x,7,z-dir*1.6,10,2.8,.6,"#8a5c38");
}

function planter(x,z,w,d){
  const s=layer.solid;
  s.box(x,4,z,w,2.4,d,"#b9ac97",0,"#cbbfa8");
  s.box(x,6.4,z,w-3,.8,d-3,"#4f8a48");
  const blooms=["#e0524a","#f2c230","#f0f0ea","#d9779f"];
  let i=0;
  for(let px=x-w/2+4;px<=x+w/2-4;px+=4.6)for(let pz=z-d/2+3.5;pz<=z+d/2-3.5;pz+=4.6,i++)s.box(px,7.2,pz,1.6,1.3,1.6,blooms[(i*7)%4]);
}

function kiosk(x,z){
  const s=layer.solid;
  s.box(x,4,z,15,11,13,"#2f6b4f");
  s.box(x,15,z,18,1.6,16,"#1f4a37");
  s.box(x,16.6,z,12,1.2,10,"#f2c230");
  const covers=["#d8403a","#2f6fd6","#efe7d8","#e6b52c","#d9779f"];
  for(const d of [-1,1]){
    s.box(x,7.6,z+d*6.7,11,4.8,.3,"#1c2226");
    for(let i=0;i<5;i++)s.box(x-4.4+i*2.2,8.2,z+d*6.95,1.7,2.6,.2,covers[(i+(d>0?2:0))%5]);
    s.box(x,6.4,z+d*7.6,13,.8,2,"#c9bda4");
  }
}

function platformCanopy(x,z,w,d){
  const s=layer.solid;
  for(const dx of [-w/2+6,w/2-6])for(const dz of [-d/2+8,d/2-8])s.box(x+dx,4,z+dz,1.6,17,1.6,"#2d3b42");
  s.box(x,21,z,w,1.8,d,"#2f5d50");
  for(const dz of [-d/2,d/2])s.box(x,20.2,z+dz,w+1.6,3,1,STONE_TRIM);
  for(const dx of [-w/2,w/2])s.box(x+dx,20.2,z,1,3,d,STONE_TRIM);
  for(let i=-w/2+7;i<w/2-4;i+=9)s.box(x+i,22.8,z,1,.6,d-3,"#417a69");
  s.box(x,22.8,z,w-3,1.4,3,"#24483e");
}

function platformNumbers(list){
  const tex=canvasTexture(256,64,g=>{
    for(let i=0;i<4;i++){
      g.fillStyle="#f6eed8";
      g.fillRect(i*64,0,64,64);
      g.fillStyle="#1d4e89";
      g.fillRect(i*64+4,4,56,56);
      g.fillStyle="#ffffff";
      g.font="700 46px 'Bahnschrift','DIN Alternate','Arial Narrow',sans-serif";
      g.textAlign="center";
      g.textBaseline="middle";
      g.fillText(String(i+1),i*64+32,35);
    }
  });
  const mat=new THREE.MeshLambertMaterial({map:tex,emissive:"#ffffff",emissiveMap:tex,emissiveIntensity:0});
  GFX.emitters.push(mat);
  const b=new Builder();
  list.forEach(([x,z],i)=>{
    layer.solid.box(x,4,z,1,12,1,"#2d3b42");
    for(const d of [-1,1]){
      const p=(a,y)=>[x+a*d,y,z+d*.75];
      b.face([p(-4.5,14),p(4.5,14),p(4.5,23),p(-4.5,23)],"#ffffff",[[i/4,0],[(i+1)/4,0],[(i+1)/4,1],[i/4,1]]);
    }
    layer.solid.box(x,14,z,9.4,9,1,"#2d3b42");
  });
  GFX.scene.add(b.mesh(mat,false));
}

function buildCentral(){
  const s=layer.solid,{x,z}=CENTRAL;
  layer.paint.rect(1846,1166,2214,1234,4.15,"#d2c7ae");
  for(let px=1858;px<2214;px+=18)layer.paint.rect(px,1166,px+.8,1234,4.2,"#b7ab91");
  for(const zz of [1058,1121.4,1278,1341.4])for(let px=1848;px<2214;px+=7)layer.paint.rect(px,zz,px+3.4,zz+.7,4.22,"#f2efe4");

  s.box(x,4,z,178,3,62,STONE_DARK,0,"#b9a88b");
  for(const d of [-1,1])for(let k=0;k<3;k++)s.box(x,4,z+d*(32+k*1.6),40,3-k,1.6,"#c3b595");
  centralHall();
  centralWing(x-60,-1);
  centralWing(x+60,1);
  centralTower();

  planter(1900,z,30,18);
  planter(2150,z,22,18);
  for(const [px,pz] of [[1925,1176],[1925,1224],[2134,1176],[2134,1224]])centralPalm(px,pz,34);
  for(const px of [1882,1912,2158,2186]){
    bench(px,1163,1);
    bench(px,1237,-1);
  }
  kiosk(2182,z);
  planter(1862,z,20,16);

  for(const [px,pz] of [[1885,1090],[2178,1090],[1885,1310],[2178,1310]])platformCanopy(px,pz,62,46);
  for(const pz of [1090,1310])for(const px of [1975,2048,2116]){
    bench(px,pz-3,-1);
    bench(px,pz+3,1);
  }
  platformNumbers([[1933,1078],[1933,1102],[1933,1298],[1933,1322]]);

  buildClock();
  buildFlag();
}

function updateCentral(time){
  if(!CENTRAL.flag)return;
  const minutes=990+S.t*.3;
  for(const h of CENTRAL.hands){
    h.hour.rotation.z=-(minutes%720)/720*Math.PI*2;
    h.minute.rotation.z=-(minutes%60)/60*Math.PI*2;
  }
  const {geos,rest}=CENTRAL.flag;
  for(const geo of geos){
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=rest[i*3],y=rest[i*3+1],k=x/32;
      const wave=Math.sin(x*.27-time*4.6+y*.08);
      pos.setXYZ(i,x,y+wave*k*.9-k*k*1.2,wave*k*2.6);
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();
  }
}
