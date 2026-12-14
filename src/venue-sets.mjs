import {DISPLAY,TEXT} from './type.mjs';
// Signature sets for Parking Deck, Apex and Hotel Lobby. Everything here sits OUTSIDE the playable footprint
// (x beyond +-w, z beyond +-d) or above the 7.1 net ceiling (Apex: 10.5), so collision and gameplay are untouched.
// Each builder returns {overhead, lights, fx, lightScale, dispose}; overhead items hide in the spectator overview.
import {createVenueFx} from './venue-fx.mjs';
import {roundedBox} from './bevel.mjs';
import {dressParkingDeck,dressLobby,dressApex,dressSkyline,duskWindow,railPanels} from './venue-dressing.mjs';
const PI=Math.PI;
const hash=(i,k=0)=>{let n=Math.imul(i+1,374761393)^Math.imul(k+7,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
export function venueSetFor(architecture){return {yard:buildSwitchyard,sky:buildSkyline,rebound:buildParkingDeck,apex:buildApex,crossline:buildLobby}[architecture]||null}

function kit(T,arena,colors){
 const res=[],overhead=[];
 const keep=o=>{res.push(o);return o};
 const std=(color,o={})=>keep(new T.MeshStandardMaterial({color,roughness:.75,metalness:.05,...o}));
 const glow=(color,ei=1)=>{const m=std(color,{emissive:color,emissiveIntensity:ei,roughness:.5});return {m,base:ei,color:new T.Color(color)}};
 const mesh=(g,m,x,y,z,o={})=>{const q=new T.Mesh(keep(g),m);q.position.set(x,y,z);if(o.rx)q.rotation.x=o.rx;if(o.ry)q.rotation.y=o.ry;if(o.rz)q.rotation.z=o.rz;q.castShadow=false;q.receiveShadow=o.receive!==false;q.userData.part=o.part||'venue';arena.add(q);if(o.over)overhead.push(q);return q};
 const box=(m,w,h,d,x,y,z,o)=>mesh(o?.sharp?new T.BoxGeometry(w,h,d):roundedBox(T,w,h,d,.06,1),m,x,y,z,o);
 const canvasTex=(w,h,draw)=>{if(typeof document==='undefined')return null;const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');if(!g)return null;draw(g,w,h);const t=keep(new T.CanvasTexture(cv));t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
 const css=n=>'#'+n.toString(16).padStart(6,'0');
 return {res,overhead,keep,std,glow,mesh,box,canvasTex,css};
}
function instanced(T,k,geo,mat,items,part='venue'){
 const im=new T.InstancedMesh(k.keep(geo),mat,items.length),o=new T.Object3D(),c=new T.Color();
 items.forEach((q,i)=>{o.position.set(q.x,q.y,q.z);o.rotation.set(q.rx||0,q.ry||0,q.rz||0);o.scale.set(q.sx||1,q.sy||1,q.sz||1);o.updateMatrix();im.setMatrixAt(i,o.matrix);if(q.c!==undefined)im.setColorAt(i,c.setHex(q.c))});
 im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.computeBoundingSphere();im.userData.part=part;im.castShadow=false;return im;
}
// flat floor wear/inlay decals (y<.02): soft ellipses for stains, hairlines for tile joints
function stains(T,k,arena,items,{tex,color=0x000000,opacity=.3}){
 const d=new Uint8Array(32*32*4);for(let y=0;y<32;y++)for(let x=0;x<32;x++){const r=Math.hypot((x+.5)/16-1,(y+.5)/16-1),i=(y*32+x)*4;d[i+3]=Math.max(0,Math.min(255,255*Math.pow(Math.max(0,1-r),1.4)))}
 const t=new T.DataTexture(d,32,32,T.RGBAFormat);t.magFilter=t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;k.keep(t);
 const m=k.keep(new T.MeshBasicMaterial({map:t,color,transparent:true,opacity,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1}));
 const im=instanced(T,k,new T.PlaneGeometry(1,1),m,items.map(q=>({x:q.x,y:.009+(q.dy||0),z:q.z,rx:-PI/2,rz:q.rot||0,sx:q.w,sy:q.l,sz:1})),'floor-wear');im.renderOrder=1;arena.add(im);
}
const finish=(k,fx,lights=[],lightScale=1)=>({overhead:k.overhead,lights,fx,lightScale,dispose(){for(const o of k.res)o.dispose?.()}});

// ---------------- PARKING DECK: low, compressed, concrete ----------------
function buildParkingDeck(T,{arena,map,colors,surface}){
 const k=kit(T,arena,colors),W=map.w,D=map.d,SL=8.5,ends=[{glow:[],lights:[]},{glow:[],lights:[]}];
 const conc=surface('concrete',0x7c878c,4,4,{roughness:.92,metalness:.02,bump:.03}),concD=surface('concrete',0x59656a,4,4,{roughness:.95,metalness:.02,bump:.03});
 const HX=W+11,HZ=D+9;
 // ceiling slab and a coffered grid of deep beams: this is what makes the room feel low
 const slab=k.box(k.std(0x59636a,{roughness:.95,emissive:0x1d2a26,emissiveIntensity:.9}),2*HX,.7,2*HZ,0,SL,0,{part:'ceiling',over:true,receive:false});
 for(let z=-HZ+3;z<=HZ-3;z+=6)k.box(concD,2*HX,1.05,.9,0,SL-.85,z,{part:'beam',over:true,receive:false});
 for(const x of [-W-1.6,0,W+1.6])k.box(concD,.9,1.2,2*HZ,x,SL-.7,0,{part:'beam',over:true,receive:false});
 // outer walls and a back wall carrying a huge painted level numeral and chevrons
 for(const s of [-1,1])k.box(concD,.6,SL,2*HZ,s*HX,SL/2,0,{part:'wall',receive:false});
 const numTex=k.canvasTex(1024,512,(g,w,h)=>{g.fillStyle='#2f353a';g.fillRect(0,0,w,h);g.fillStyle='#e8c23a';for(let i=-2;i<10;i++){g.beginPath();g.moveTo(i*140,h);g.lineTo(i*140+70,h);g.lineTo(i*140+140,h-60);g.lineTo(i*140+70,h-60);g.fill()}g.fillStyle='#e9eee9';g.font='900 400px '+DISPLAY;g.textAlign='center';g.textBaseline='middle';g.fillText('P4',w/2,h*.44);g.fillStyle='#4dffa0';g.fillRect(w*.18,h*.8-8,w*.64,10)});
 for(const e of [-1,1]){
  const ti=e>0?1:0,z=e*HZ,wallM=numTex?k.std(0xffffff,{map:numTex,emissiveMap:numTex,emissive:0xffffff,emissiveIntensity:.55,roughness:.9}):k.std(0x30363b);
  k.mesh(new T.PlaneGeometry(2*HX,SL),wallM,0,SL/2,z-e*.05,{ry:e>0?PI:0,part:'wall',receive:false});
  // team-coloured light bars frame the end wall (fx target); a darker bar sits under each as a hazard lip
  const g=k.glow(colors[ti],1.0);ends[ti].glow.push(g);
  k.box(g.m,2*HX-1,.28,.18,0,SL-1.6,z-e*.2,{part:'endbar',over:true,receive:false});
  const g2=k.glow(colors[ti],.7);ends[ti].glow.push(g2);
  k.box(g2.m,.28,SL-1.8,.18,-HX+1,SL/2-.2,z-e*.2,{part:'endbar',receive:false});k.box(g2.m,.28,SL-1.8,.18,HX-1,SL/2-.2,z-e*.2,{part:'endbar',receive:false});
  // yellow/black bollards at the end corners and wheel stops across the back
  const bol=[];for(const x of [-W-.8,W+.8,-W-4.5,W+4.5])bol.push({x,y:.55,z:e*(D+1.2)});
  arena.add(instanced(T,k,new T.CylinderGeometry(.16,.16,1.1,12),k.std(0xe8c23a,{roughness:.6}),bol,'bollard'));
 }
 // fluorescent tubes: fewer, in rows between beams, cool white with a green cast
 const tubeM=k.std(0xe8fff0,{emissive:0xdfffe8,emissiveIntensity:1.5,roughness:.4}),tubes=[];
 for(let z=-HZ+6;z<=HZ-6;z+=6)for(const x of [-W*.55,W*.55])tubes.push({x,y:SL-1.15,z});
 arena.add(instanced(T,k,new T.BoxGeometry(.28,.1,2.4),tubeM,tubes,'tube'));
 // ductwork and exit signs for scale
 for(const x of [-W*.2,W*.2])k.mesh(new T.CylinderGeometry(.34,.34,2*HZ-4,14),k.std(0x6a7378,{metalness:.5,roughness:.5}),x,SL-1.0,0,{rx:PI/2,part:'duct',over:true,receive:false});
 const exit=k.glow(0x4dffa0,1.6);for(const e of [-1,1])k.box(exit.m,1.6,.45,.12,0,SL-1.9,e*(D+3),{part:'exit',receive:false});
 // low-level pools of team colour at the corners (single cheap point lights)
 const lights=[];
 {const items=[];for(let i=0;i<16;i++)items.push({x:(hash(i,21)-.5)*2*(W-1),z:(hash(i,22)-.5)*2*(D-1.5),w:.8+hash(i,23)*1.6,l:.6+hash(i,24)*1.2,rot:hash(i,25)*PI});stains(T,k,arena,items,{opacity:.34});
  const marks=[];for(let i=0;i<7;i++)marks.push({x:(hash(i,31)-.5)*2*(W-2),z:(hash(i,32)-.5)*2*(D-4),w:.28,l:4+hash(i,33)*5,rot:(hash(i,34)-.5)*.5,dy:.001});stains(T,k,arena,marks,{opacity:.22})}
 dressParkingDeck(T,k,{arena,map,colors,surface});
 railPanels(T,k,{arena,map,architecture:'rebound'});
 const fx=createVenueFx(T,{colors,ends});
 return finish(k,fx,lights,1.5);
}

// ---------------- APEX: padded walls, foam pits, string lights ----------------
function buildApex(T,{arena,map,colors,surface}){
 const k=kit(T,arena,colors),W=map.w,D=map.d,ends=[{glow:[],lights:[]},{glow:[],lights:[]}],pal=[0xff4fa3,0x2fd1ff,0xffd23a,0x7a5cff,0x42e08a];
 // quilted end walls: colour-blocked padded panels with stitched diamonds
 const quilt=k.canvasTex(1024,256,(g,w,h)=>{const n=8,cw=w/n;for(let i=0;i<n;i++){const c=pal[i%pal.length];g.fillStyle=css(c);g.fillRect(i*cw,0,cw,h);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(i*cw,0,cw,h*.18);g.strokeStyle='rgba(20,20,60,.45)';g.lineWidth=5;for(let y=0;y<=h;y+=h/3){g.beginPath();g.moveTo(i*cw,y);g.lineTo(i*cw+cw,y);g.stroke()}g.beginPath();g.moveTo(i*cw,0);g.lineTo(i*cw,h);g.stroke()}});
 function css(n){return k.css(n)}
 for(const e of [-1,1]){
  const ti=e>0?1:0,zw=e*(D+12.5),wm=quilt?k.std(0xffffff,{map:quilt,roughness:.9}):k.std(0xff4fa3,{roughness:.9});
  k.box(wm,2*W+16,6.4,1.2,0,3.2,zw,{part:'padwall',receive:false});
  const g=k.glow(colors[ti],1.2);ends[ti].glow.push(g);k.box(g.m,2*W+16,.5,.5,0,6.9,zw-e*.2,{part:'endbar',receive:false});
  const g2=k.glow(colors[ti],.8);ends[ti].glow.push(g2);k.box(g2.m,2*W+16,.22,.22,0,.5,zw-e*.7,{part:'endbar',receive:false});
  // foam pit: a dark liner with a field of loose foam cubes in the team palette
  k.box(k.std(0x141a3a,{roughness:.95}),2*W+10,.3,9,0,.15,e*(D+6.3),{part:'pit',receive:false});
  const cubes=[];let i=0;for(let z=D+2.4;z<D+10.4;z+=1.25)for(let x=-W-3.5;x<=W+3.5;x+=1.25,i++){const h=.55+hash(i,e+3)*.5;cubes.push({x:x+(hash(i,1)-.5)*.3,y:.3+h/2,z:e*(z+(hash(i,2)-.5)*.3),ry:hash(i,3)*PI,sx:1.05,sy:h,sz:1.05,c:pal[Math.floor(hash(i,4)*pal.length)]})}
  arena.add(instanced(T,k,new T.BoxGeometry(1,1,1),k.std(0xffffff,{roughness:.8}),cubes,'foam'));
  // foam-pit rim cushions
  k.box(k.std(colors[ti],{roughness:.7}),2*W+10.6,.7,.7,0,.35,e*(D+1.95),{part:'rim',receive:false});
 }
 // bright string lights above the net height (10.5): catenary rows across the court
 const bulbs=[];for(let z=-D;z<=D;z+=D/2)for(let x=-W-6;x<=W+6;x+=1.3){const t=x/(W+6);bulbs.push({x,y:12.6-1.1*(1-t*t),z,sx:.2,sy:.2,sz:.2,c:pal[Math.floor(hash(bulbs.length,5)*pal.length)]})}
 const bm=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});k.keep(bm);
 const bi=instanced(T,k,new T.SphereGeometry(1,8,6),bm,bulbs,'string');arena.add(bi);k.overhead.push(bi);
 dressApex(T,k,{arena,map,colors,surface});
 railPanels(T,k,{arena,map,architecture:'apex'});
 {const W=map.w,D=map.d,scuff=[];for(let i=0;i<26;i++)scuff.push({x:(hash(i,61)*2-1)*(W-1),z:(hash(i,62)*2-1)*(D-1.5),w:.3+hash(i,63)*.5,l:1.2+hash(i,64)*2.4,rot:hash(i,65)*PI});stains(T,k,arena,scuff,{color:0xffffff,opacity:.2});
  const pad=[];for(let i=0;i<10;i++)pad.push({x:(hash(i,66)*2-1)*(W-2),z:(hash(i,67)*2-1)*(D-2),w:1+hash(i,68)*2,l:1+hash(i,69)*2,rot:hash(i,70)*PI});stains(T,k,arena,pad,{color:0x10183a,opacity:.18})}
 const fx=createVenueFx(T,{colors,ends});
 return finish(k,fx,[],.56);
}

// ---------------- HOTEL LOBBY: grand staircase, arched glazing, crystal chandeliers ----------------
function buildLobby(T,{arena,map,colors,surface}){
 const k=kit(T,arena,colors),W=map.w,D=map.d,ends=[{glow:[],lights:[]},{glow:[],lights:[]}];
 const marble=surface('marble',0xe6dfd2,2,2,{roughness:.45,metalness:.05,bump:.005}),brass=k.std(0xd2a24a,{metalness:.8,roughness:.35});
 const shade=k.std(0x7a5a3a,{roughness:.8});
 for(const e of [-1,1]){
  const ti=e>0?1:0,z0=D+14,steps=14,rise=.5,run=.62,width=2*W-6;
  // stair treads climbing away from the court, with a team-colour runner and brass rails
  const runner=k.glow(colors[ti],.35);ends[ti].glow.push(runner);
  for(let i=0;i<steps;i++){const y=(i+1)*rise,z=e*(z0+i*run);k.box(marble,width,y,run,0,y/2,z,{part:'stair',receive:false});k.box(runner.m,5,.04,run*.98,0,y+.02,z,{part:'runner',receive:false});k.box(brass,width,.07,.09,0,y,z-e*run/2,{part:'nosing',receive:false});k.box(shade,width,rise*.5,.03,0,y-rise*.66,z-e*(run/2+.01),{part:'riser',receive:false})}
  const top=steps*rise,zt=e*(z0+steps*run);
  for(const s of [-1,1]){const len=Math.hypot(steps*run,steps*rise),ang=Math.atan2(steps*rise,steps*run);k.box(brass,.1,.1,len,s*(width/2-.3),top/2+1.0,e*(z0+steps*run/2),{rx:e>0?-ang:ang,part:'rail',receive:false});k.box(brass,.14,1.1,.14,s*(width/2-.3),top+.55,zt,{part:'rail',receive:false})}
  // landing and balcony with a tall glazed arch behind it
  k.box(marble,2*W+10,top+.2,6,0,(top+.2)/2,zt+e*3.2,{part:'landing',receive:false});
  const ww=2*W-2,wh=19;
  k.box(k.std(0x4a3320,{roughness:.8,emissive:0x3a2410,emissiveIntensity:.8}),2*W+12,wh+top,.8,0,(wh+top)/2,zt+e*6.5,{part:'wall',receive:false});
  // five arched windows on the landing, separated by marble pilasters
  const pane=duskWindow(T,k),count=5,bay=ww/count,paneM=pane?k.std(0xffffff,{map:pane,emissiveMap:pane,emissive:0xffffff,emissiveIntensity:.6,roughness:.4}):brass;
  for(let n=0;n<count;n++)k.mesh(new T.PlaneGeometry(bay*.66,4.3),paneM,-ww/2+bay*(n+.5),top+2.3,zt+e*6.05,{ry:e>0?PI:0,part:'window',receive:false});
  for(let n=0;n<=count;n++){const x=-ww/2+bay*n;k.box(marble,.5,4.4,.4,x,top+2.4,zt+e*5.9,{part:'pilaster',receive:false});k.box(brass,.8,.22,.55,x,top+4.5,zt+e*5.9,{part:'capital',receive:false})}
  const g=k.glow(colors[ti],1.3);ends[ti].glow.push(g);
  k.box(g.m,ww+1,.18,.2,0,top+.25,zt+e*5.9,{part:'archband',receive:false});
 }
 // crystal drops on the existing chandelier rings (z at -.55d, 0, .55d, radius 2.6, y 9.5)
 const drops=[];let n=0;for(const z of [-D*.55,0,D*.55])for(let a=0;a<28;a++){const th=a/28*PI*2,r=a%2?2.6:1.7;drops.push({x:Math.cos(th)*r,y:8.4+(a%3)*.18,z:z+Math.sin(th)*r,sx:.1,sy:.34,sz:.1,c:0xfff3d6});n++}
 const dm=new T.MeshBasicMaterial({color:0xfff3d6,toneMapped:false});k.keep(dm);const di=instanced(T,k,new T.OctahedronGeometry(1,0),dm,drops,'crystal');arena.add(di);k.overhead.push(di);
 {const j=[];for(let x=-W+2.4;x<W-.1;x+=2.4)j.push({x,z:0,w:.05,l:2*D,rot:0});for(let z=-D+3.5;z<D-.1;z+=3.5)j.push({x:0,z,w:2*W,l:.05,rot:0});stains(T,k,arena,j.map(q=>({...q,w:q.w,l:q.l})),{color:0x8a6a3a,opacity:.4})}
 dressLobby(T,k,{arena,map,colors,surface});
 railPanels(T,k,{arena,map,architecture:'crossline'});
 const fx=createVenueFx(T,{colors,ends});
 return finish(k,fx,[],.7);
}

// Lit-window facade texture shared by city towers. Deterministic per seed so captures are repeatable.
function facadeTex(k,seed,{cols=8,rows=28,warm=.42,cool=.18,day=false}={}){
 if(day)return k.canvasTex(256,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#b8d4ea');gr.addColorStop(.55,'#7f9fbc');gr.addColorStop(1,'#5c7894');g.fillStyle=gr;g.fillRect(0,0,w,h);const cw=w/cols,rh=h/rows;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const v=hash(seed*97+r,c);g.fillStyle=v<.12?'rgba(255,240,215,.55)':v<.5?'rgba(40,62,88,.55)':'rgba(70,98,126,.45)';g.fillRect(c*cw+cw*.08,r*rh+rh*.12,cw*.84,rh*.7)}
  g.fillStyle='rgba(230,240,248,.8)';for(let r=0;r<=rows;r++)g.fillRect(0,r*rh-1,w,2);for(let c=0;c<=cols;c++)g.fillRect(c*cw-1,0,2,h)});
 return k.canvasTex(256,512,(g,w,h)=>{g.fillStyle='#0b1420';g.fillRect(0,0,w,h);const cw=w/cols,rh=h/rows;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const v=hash(seed*97+r,c);g.fillStyle=v<warm?(v<warm*.5?'#ffd9a0':'#f6b46a'):v<warm+cool?'#9fd8ff':'#16202d';g.fillRect(c*cw+cw*.16,r*rh+rh*.2,cw*.68,rh*.56)}
  g.fillStyle='#0d1824';for(let c=0;c<=cols;c++)g.fillRect(c*cw-1,0,2,h)});
}
// ---------------- SWITCHYARD: dusk freight yard ----------------
function buildSwitchyard(T,{arena,map,colors,surface}){
 const k=kit(T,arena,colors),W=map.w,D=map.d,ends=[{glow:[],lights:[]},{glow:[],lights:[]}];
 const steel=k.std(0x3a3d4a,{metalness:.55,roughness:.55}),rust=k.std(0x6b3a2a,{roughness:.9}),hazard=k.canvasTex(256,32,(g,w,h)=>{for(let i=-2;i<12;i++){g.fillStyle=i%2?'#161616':'#f0b52a';g.beginPath();g.moveTo(i*28,h);g.lineTo(i*28+28,h);g.lineTo(i*28+56,0);g.lineTo(i*28+28,0);g.fill()}});
 const hazardM=hazard?k.std(0xffffff,{map:hazard,roughness:.7}):k.std(0xf0b52a);
 // Corrugated shipping containers with doors, locking bars and stencilled owner codes.
 const codes=['NMSX','SLUX','KNTX','VCTX'],hues=['#b5482f','#2f7f8c','#d9a23a','#3d5f9e','#8a8f98','#5d7f3a'];
 const tex=hues.map((hue,i)=>k.canvasTex(512,256,(g,w,h)=>{g.fillStyle=hue;g.fillRect(0,0,w,h);for(let x=0;x<w;x+=12){g.fillStyle='rgba(0,0,0,.22)';g.fillRect(x,0,4,h);g.fillStyle='rgba(255,255,255,.09)';g.fillRect(x+6,0,3,h)}
  g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,0,w,8);g.fillRect(0,h-8,w,8);g.fillStyle='rgba(20,12,8,.25)';for(let n=0;n<14;n++){const x=hash(i,n)*w,y=hash(i+9,n)*h;g.fillRect(x,y,2+hash(n,i)*30,1+hash(i,n+3)*4)}
  g.fillStyle='#f3f1ea';g.font='700 36px '+TEXT;g.fillText(codes[i%codes.length]+' '+String(204417+i*7311).slice(0,6)+' '+(i%9),24,58);g.font='600 22px '+TEXT;g.fillText('45G1   MAX GROSS 32,500 KG',24,90)}));
 const cmat=tex.map((t,i)=>t?k.std(0xffffff,{map:t,roughness:.82,metalness:.25}):k.std(parseInt(hues[i].slice(1),16),{roughness:.8}));
 const container=(x,y,z,ry,i)=>{const m=cmat[i%cmat.length];k.box(m,6.06,2.59,2.44,x,y+1.3,z,{ry,part:'container',receive:false});k.box(steel,.08,2.4,2.3,x+Math.cos(ry)*3.04,y+1.3,z-Math.sin(ry)*3.04,{ry,part:'door',receive:false})};
 let ci=0;for(const s of [-1,1])for(let z=-D+1;z<=D-1;z+=6.8){const h=1+((ci*5+3)%3);for(let l=0;l<h;l++)container(s*(W+6.8),l*2.6,z+(l%2)*.4,PI/2,ci+l);ci++}
 // Second rank behind, offset, so the yard has depth.
 for(const s of [-1,1])for(let z=-D-2,n=0;z<=D+2;z+=7.4,n++)for(let l=0;l<2+(n*3+(s>0?1:0))%3;l++)container(s*(W+12.5),l*2.6,z,PI/2,n*2+l+3);
 // End-line stacks and a gantry crane with a suspended load.
 for(const e of [-1,1]){
  for(let i=0;i<5;i++){const x=-W+3+i*(W*2-6)/4;for(let l=0;l<1+(i+(e>0?1:0))%3;l++)container(x,l*2.6,e*(D+14.5),0,i*2+l+(e>0?1:0))}
  const z=e*(D+20),H=17,orange=k.std(0xf08a2a,{metalness:.35,roughness:.55});
  for(const s of [-1,1]){const x=s*(W+3);for(const a of [-.6,.6])k.box(orange,.3,H,.3,x+a,H/2,z,{part:'gantry-leg',receive:false});for(let y=1;y<H;y+=1.8)k.box(orange,1.75,.12,.12,x,y+.7,z,{rz:y%3.6<1.8?.9:-.9,part:'gantry-brace',receive:false})}
  for(const y of [H,H+1.6])k.box(orange,2*W+9,.35,.5,0,y,z,{part:'gantry-beam',receive:false});
  for(let x=-W-3,n=0;x<W+3;x+=1.9,n++)k.box(orange,2.45,.14,.14,x+.95,H+.8,z,{rz:n%2?.7:-.7,part:'gantry-web',receive:false});
  const hx=W*.28*e;k.box(steel,1.4,.6,1,hx,H-.5,z,{part:'trolley',receive:false});for(const s of [-1,1])k.box(steel,.07,6,.07,hx+s*2.4,H-3.6,z,{part:'cable',receive:false});
  container(hx,H-9.3,z,0,e>0?2:4);
 }
 // Rail spur along both end lines: sleepers, rails and a ballast bed.
 for(const e of [-1,1]){const z=e*(D+9.6),len=2*W+30;k.box(k.std(0x3b3632,{roughness:1}),len,.18,3.4,0,.09,z,{part:'ballast'});
  const sl=[];for(let x=-len/2+.4;x<len/2;x+=.75)sl.push({x,y:.24,z,sx:.24,sy:.12,sz:2.6});arena.add(instanced(T,k,new T.BoxGeometry(1,1,1),k.std(0x4a3a2c,{roughness:.95}),sl,'sleeper'));
  for(const r of [-.72,.72])k.box(k.std(0x9aa0a8,{metalness:.8,roughness:.35}),len,.14,.1,0,.37,z+r,{part:'rail',receive:false})}
 // Floodlight masts at the four corners: lattice legs, a hazard collar and a bank of lamps in each end's team colour.
 for(const e of [-1,1])for(const s of [-1,1]){const ti=e>0?1:0,x=s*(W+9.5),z=e*(D+7.2),H=17;
  for(const a of [-.35,.35])for(const b of [-.35,.35])k.box(steel,.14,H,.14,x+a,H/2,z+b,{part:'mast',receive:false});
  for(let y=1.5;y<H;y+=1.6){k.box(steel,.06,.06,1,x,y,z+.35,{rx:.9,part:'brace',receive:false});k.box(steel,.06,.06,1,x+.35,y+.8,z,{rz:.9,ry:PI/2,part:'brace',receive:false})}
  k.box(hazardM,1.1,.5,1.1,x,3,z,{part:'collar',receive:false});
  const head=k.box(steel,3.2,1.5,.5,x,H+.6,z,{ry:Math.atan2(-x,-z),part:'lamphead',receive:false});const lamp=k.glow(0xfff1d6,2.2),band=k.glow(colors[ti],1.2);ends[ti].glow.push(band);
  for(let i=0;i<6;i++){const u=(i%3-1)*.95,v=i<3?.32:-.32,ry=Math.atan2(-x,-z);k.box(lamp.m,.78,.55,.08,x+Math.cos(ry)*u-Math.sin(ry)*.27,H+.6+v,z-Math.sin(ry)*u-Math.cos(ry)*.27,{ry,part:'lamp',receive:false})}
  k.box(band.m,3.3,.12,.55,x,H-.2,z,{ry:Math.atan2(-x,-z),part:'band',receive:false})}
 // Sodium yard lamps and bollards along the long sides; hazard-striped kerbs.
 for(const s of [-1,1])for(let z=-D+3;z<=D-3;z+=8){const x=s*(W+4.6);k.box(steel,.16,6.5,.16,x,3.25,z,{part:'pole',receive:false});k.box(steel,1.2,.1,.18,x-s*.55,6.5,z,{part:'arm',receive:false});const g=k.glow(0xffb45a,2.4);k.box(g.m,.5,.12,.32,x-s*1.05,6.42,z,{part:'sodium',receive:false})}
 for(const s of [-1,1])k.box(hazardM,.3,.22,2*D+2,s*(W+.75),.11,0,{part:'kerb',receive:false});
 // Oil and tyre wear on the yard floor (flat decals, no collision).
 const wear=[];for(let i=0;i<22;i++)wear.push({x:(hash(i,1)*2-1)*(W-1.5),z:(hash(i,2)*2-1)*(D-1.5),w:.8+hash(i,3)*2.6,l:.5+hash(i,4)*1.6,rot:hash(i,5)*PI});stains(T,k,arena,wear,{color:0x050403,opacity:.22});
 railPanels(T,k,{arena,map,architecture:'yard'});
 const fx=createVenueFx(T,{colors,ends});
 return finish(k,fx,[],1);
}
// ---------------- SKYLINE: rooftop at night ----------------
function buildSkyline(T,{arena,map,colors,surface}){
 const k=kit(T,arena,colors),W=map.w,D=map.d,ends=[{glow:[],lights:[]},{glow:[],lights:[]}];
 const metal=k.std(0x5d6773,{metalness:.6,roughness:.45}),dark=k.std(0x1c2631,{roughness:.8,metalness:.2});
 // Outer city: lit-window towers in three depth rings, so the rooftop sits inside a living skyline.
 // Daylight glass towers: sky-tinted curtain walls with mullions; a few warm interiors catch the eye.
 const FC=i=>4+i%3,FR=i=>10+i,facades=[0,1,2,3,4,5].map(i=>{const t=facadeTex(k,i+1,{cols:FC(i),rows:FR(i),day:true});if(t){t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true}return t});
 const fm=facades.map(t=>t?k.std(0xffffff,{map:t,roughness:.25,metalness:.55,envMapIntensity:1.2}):dark);
 let n=0;for(const [ring,count,minH,maxH] of [[34,22,18,46],[52,26,26,70],[78,30,30,95]]){for(let i=0;i<count;i++){const a=(i+hash(n,7)*.5)/count*PI*2,r=ring+hash(n,1)*8,x=Math.sin(a)*r*1.05,z=Math.cos(a)*r,h=minH+hash(n,2)*(maxH-minH),w=5+hash(n,3)*6,d=5+hash(n,4)*6,y0=-14;
  if(Math.abs(x)<W+16&&Math.abs(z)<D+16){n++;continue}
  const fi=n%fm.length,m=fm[fi],roofM=k.std(0x7d8d9c,{roughness:.85,metalness:.1}),ry=Math.round(hash(n,5)*4)*PI/2;
  // Real box faces (0..1 UV per face) with whole-window repeats, a stepped crown and a plant room on top.
  const tower=(tw,th,td,tx,ty,tz)=>{const g=new T.BoxGeometry(tw,th,td),uv=g.attributes.uv,fw=[td,td,0,0,tw,tw];
   if(m.map)for(let f=0;f<6;f++){if(f===2||f===3)continue;const ur=Math.max(1,Math.round(fw[f]/(FC(fi)*2.6))),vr=Math.max(1,Math.round(th/(FR(fi)*3.4)));for(let q=0;q<4;q++){const jx=f*4+q;uv.setXY(jx,uv.getX(jx)*ur,uv.getY(jx)*vr)}}
   const mesh=k.mesh(g,m.map?[m,m,roofM,roofM,m,m]:m,tx,ty,tz,{ry,part:'tower',receive:false});return mesh};
  tower(w,h,d,x,y0+h/2,z);
  if(h>30){const th2=h*.14;tower(w*.68,th2,d*.68,x,y0+h+th2/2,z);k.box(dark,w*.3,1.6,d*.3,x,y0+h+th2+.8,z,{part:'plant',receive:false})}
  else k.box(dark,w*.4,1.4,d*.4,x,y0+h+.7,z,{part:'plant',receive:false});
  if(hash(n,6)>.55){const blink=k.glow(0xff2a2a,2);k.box(blink.m,.35,.35,.35,x,y0+h*1.14+2.6,z,{part:'aviation',receive:false});k.box(metal,.08,3.2,.08,x,y0+h*1.14+1.6,z,{part:'antenna',receive:false})}
  n++}}
 // Rooftop dressing outside the court: HVAC units with fan grilles, vents and a glass balustrade with a lit handrail.
 const fan=k.canvasTex(128,128,(g,w,h)=>{g.fillStyle='#2a333d';g.fillRect(0,0,w,h);g.strokeStyle='#8a96a3';g.lineWidth=3;g.beginPath();g.arc(w/2,h/2,w*.42,0,PI*2);g.stroke();for(let r=8;r<w*.42;r+=8){g.beginPath();g.arc(w/2,h/2,r,0,PI*2);g.stroke()}g.fillStyle='#11161c';g.beginPath();g.arc(w/2,h/2,10,0,PI*2);g.fill()});
 const fanM=fan?k.std(0xffffff,{map:fan,roughness:.6,metalness:.4}):metal;
 for(const s of [-1,1])for(let z=-D+2;z<=D-2;z+=7.5){const x=s*(W+4.2);k.box(metal,2.6,1.5,2.2,x,.75,z,{part:'hvac',receive:false});k.mesh(new T.CircleGeometry(.9,24),fanM,x,1.51,z,{rx:-PI/2,part:'fan',receive:false});k.box(dark,.5,2.6,.5,x+s*1.8,1.3,z+2.6,{part:'vent',receive:false})}
 const glass=k.keep(new T.MeshStandardMaterial({color:0x9fd8ff,transparent:true,opacity:.14,roughness:.05,metalness:.1,depthWrite:false}));
 for(const s of [-1,1]){k.box(glass,.05,1.1,2*D+2,s*(W+1.35),.95,0,{part:'balustrade',receive:false});const rail=k.glow(0x9fe8ff,.9);k.box(rail.m,.08,.06,2*D+2,s*(W+1.35),1.52,0,{part:'handrail',receive:false})}
 // End-line light gates in team colours: tall pylons with a beam overhead, the Skyline's broadcast signature.
 for(const e of [-1,1]){const ti=e>0?1:0,z=e*(D+3.2),g=k.glow(colors[ti],1.6);ends[ti].glow.push(g);
  for(const s of [-1,1]){k.box(dark,.7,9,.7,s*(W+.6),4.5,z,{part:'pylon',receive:false});k.box(g.m,.12,8.4,.74,s*(W+.25),4.5,z,{part:'pylonglow',receive:false})}
  k.box(dark,2*W+2,.6,.7,0,9.2,z,{part:'gate',over:true,receive:false});k.box(g.m,2*W+1.2,.1,.74,0,8.86,z,{part:'gateglow',over:true,receive:false})}
 // Neon billboards on two nearby towers.
 for(const [i,x,z,word] of [[0,-(W+22),D*.3,'NEAR MISS'],[1,W+22,-D*.3,'ABOVE THE COMPETITION']]){const t=k.canvasTex(1024,256,(g,w,h)=>{g.fillStyle='#07101a';g.fillRect(0,0,w,h);g.shadowColor=i?'#ff4fb0':'#59dfff';g.shadowBlur=26;g.strokeStyle=g.shadowColor;g.lineWidth=6;g.strokeRect(14,14,w-28,h-28);g.fillStyle=i?'#ffd1ec':'#d9f8ff';g.font='900 '+(word.length>12?118:176)+'px '+DISPLAY;g.textAlign='center';g.textBaseline='middle';g.fillText(word,w/2,h/2+4)});
  if(t){const m=k.keep(new T.MeshBasicMaterial({map:t,toneMapped:false}));k.mesh(new T.PlaneGeometry(14,3.5),m,x,9,z,{ry:x<0?PI/2:-PI/2,part:'billboard',receive:false})}}
 dressSkyline(T,k,{arena,map,colors,surface});
 railPanels(T,k,{arena,map,architecture:'sky'});
 {const W=map.w,D=map.d,seams=[];for(let x=-W+3;x<W-.1;x+=3)seams.push({x,z:0,w:.04,l:2*D,rot:0});for(let z=-D+4.6;z<D-.1;z+=4.6)seams.push({x:0,z,w:2*W,l:.04,rot:0});stains(T,k,arena,seams,{color:0x1f3140,opacity:.5});
  const streak=[];for(let i=0;i<14;i++)streak.push({x:(hash(i,41)*2-1)*(W-1),z:(hash(i,42)*2-1)*(D-2),w:.5+hash(i,43)*.9,l:3+hash(i,44)*5,rot:(hash(i,45)-.5)*.25});stains(T,k,arena,streak,{color:0x2d4a5c,opacity:.16});
  const grit=[];for(let i=0;i<18;i++)grit.push({x:(hash(i,46)*2-1)*(W-1),z:(hash(i,47)*2-1)*(D-1.5),w:.7+hash(i,48)*1.8,l:.5+hash(i,49)*1.2,rot:hash(i,50)*PI});stains(T,k,arena,grit,{color:0xf2f8fc,opacity:.2})}
 const fx=createVenueFx(T,{colors,ends});
 return finish(k,fx,[],1);
}
