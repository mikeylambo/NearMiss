// Signature sets for Parking Deck, Apex and Hotel Lobby. Everything here sits OUTSIDE the playable footprint
// (x beyond +-w, z beyond +-d) or above the 7.1 net ceiling (Apex: 10.5), so collision and gameplay are untouched.
// Each builder returns {overhead, lights, fx, lightScale, dispose}; overhead items hide in the spectator overview.
import {createVenueFx} from './venue-fx.mjs';
const PI=Math.PI;
const hash=(i,k=0)=>{let n=Math.imul(i+1,374761393)^Math.imul(k+7,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
export function venueSetFor(architecture){return {rebound:buildParkingDeck,apex:buildApex,crossline:buildLobby}[architecture]||null}

function kit(T,arena,colors){
 const res=[],overhead=[];
 const keep=o=>{res.push(o);return o};
 const std=(color,o={})=>keep(new T.MeshStandardMaterial({color,roughness:.75,metalness:.05,...o}));
 const glow=(color,ei=1)=>{const m=std(color,{emissive:color,emissiveIntensity:ei,roughness:.5});return {m,base:ei,color:new T.Color(color)}};
 const mesh=(g,m,x,y,z,o={})=>{const q=new T.Mesh(keep(g),m);q.position.set(x,y,z);if(o.rx)q.rotation.x=o.rx;if(o.ry)q.rotation.y=o.ry;if(o.rz)q.rotation.z=o.rz;q.castShadow=false;q.receiveShadow=o.receive!==false;q.userData.part=o.part||'venue';arena.add(q);if(o.over)overhead.push(q);return q};
 const box=(m,w,h,d,x,y,z,o)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,o);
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
 const conc=surface('concrete',0x4a5156,4,4,{roughness:.92,metalness:.02,bump:.03}),concD=surface('concrete',0x30363b,4,4,{roughness:.95,metalness:.02,bump:.03});
 const HX=W+11,HZ=D+9;
 // ceiling slab and a coffered grid of deep beams: this is what makes the room feel low
 const slab=k.box(k.std(0x59636a,{roughness:.95,emissive:0x1d2a26,emissiveIntensity:.9}),2*HX,.7,2*HZ,0,SL,0,{part:'ceiling',over:true,receive:false});
 for(let z=-HZ+3;z<=HZ-3;z+=6)k.box(concD,2*HX,1.05,.9,0,SL-.85,z,{part:'beam',over:true,receive:false});
 for(const x of [-W-1.6,0,W+1.6])k.box(concD,.9,1.2,2*HZ,x,SL-.7,0,{part:'beam',over:true,receive:false});
 // outer walls and a back wall carrying a huge painted level numeral and chevrons
 for(const s of [-1,1])k.box(concD,.6,SL,2*HZ,s*HX,SL/2,0,{part:'wall',receive:false});
 const numTex=k.canvasTex(1024,512,(g,w,h)=>{g.fillStyle='#2f353a';g.fillRect(0,0,w,h);g.fillStyle='#e8c23a';for(let i=-2;i<10;i++){g.beginPath();g.moveTo(i*140,h);g.lineTo(i*140+70,h);g.lineTo(i*140+140,h-60);g.lineTo(i*140+70,h-60);g.fill()}g.fillStyle='#e9eee9';g.font='900 330px Arial Black, Impact, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('P4',w/2,h*.44);g.fillStyle='#4dffa0';g.fillRect(w*.18,h*.8-8,w*.64,10)});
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
 const fx=createVenueFx(T,{colors,ends});
 return finish(k,fx,lights,.82);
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
 const fx=createVenueFx(T,{colors,ends});
 return finish(k,fx,[],.66);
}

// ---------------- HOTEL LOBBY: grand staircase, arched glazing, crystal chandeliers ----------------
function buildLobby(T,{arena,map,colors,surface}){
 const k=kit(T,arena,colors),W=map.w,D=map.d,ends=[{glow:[],lights:[]},{glow:[],lights:[]}];
 const marble=surface('marble',0xe6dfd2,2,2,{roughness:.45,metalness:.05,bump:.005}),brass=k.std(0xd2a24a,{metalness:.8,roughness:.35});
 for(const e of [-1,1]){
  const ti=e>0?1:0,z0=D+14,steps=14,rise=.34,run=.62,width=2*W-6;
  // stair treads climbing away from the court, with a team-colour runner and brass rails
  const runner=k.glow(colors[ti],.35);ends[ti].glow.push(runner);
  for(let i=0;i<steps;i++){const y=(i+1)*rise,z=e*(z0+i*run);k.box(marble,width,y,run,0,y/2,z,{part:'stair',receive:false});k.box(runner.m,5,.04,run*.98,0,y+.02,z,{part:'runner',receive:false})}
  const top=steps*rise,zt=e*(z0+steps*run);
  for(const s of [-1,1]){const len=Math.hypot(steps*run,steps*rise),ang=Math.atan2(steps*rise,steps*run);k.box(brass,.1,.1,len,s*(width/2-.3),top/2+1.0,e*(z0+steps*run/2),{rx:e>0?-ang:ang,part:'rail',receive:false});k.box(brass,.14,1.1,.14,s*(width/2-.3),top+.55,zt,{part:'rail',receive:false})}
  // landing and balcony with a tall glazed arch behind it
  k.box(marble,2*W+10,top+.2,6,0,(top+.2)/2,zt+e*3.2,{part:'landing',receive:false});
  const ww=2*W-2,wh=15,arch=k.glow(0xffd9a0,1.1);
  k.box(k.std(0x4a3320,{roughness:.8,emissive:0x3a2410,emissiveIntensity:.8}),2*W+10,wh+top,.8,0,(wh+top)/2,zt+e*6.5,{part:'wall',receive:false});
  const win=new T.PlaneGeometry(ww*.7,wh*.78);k.mesh(win,new T.MeshBasicMaterial({color:0xffe2b0,toneMapped:false}),0,top+wh*.5,zt+e*6.05,{ry:e>0?PI:0,part:'window',receive:false});
  for(let m=-3;m<=3;m++)k.box(brass,.1,wh*.78,.1,m*ww*.1,top+wh*.5,zt+e*6.0,{part:'mullion',receive:false});
  const g=k.glow(colors[ti],1.3);ends[ti].glow.push(g);
  k.box(g.m,ww*.7+.8,.3,.3,0,top+wh*.89,zt+e*6.0,{part:'archband',receive:false});
  for(const s of [-1,1])k.box(g.m,.3,wh*.78,.3,s*(ww*.35+.4),top+wh*.5,zt+e*6.0,{part:'archband',receive:false});
 }
 // crystal drops on the existing chandelier rings (z at -.55d, 0, .55d, radius 2.6, y 9.5)
 const drops=[];let n=0;for(const z of [-D*.55,0,D*.55])for(let a=0;a<28;a++){const th=a/28*PI*2,r=a%2?2.6:1.7;drops.push({x:Math.cos(th)*r,y:8.4+(a%3)*.18,z:z+Math.sin(th)*r,sx:.1,sy:.34,sz:.1,c:0xfff3d6});n++}
 const dm=new T.MeshBasicMaterial({color:0xfff3d6,toneMapped:false});k.keep(dm);const di=instanced(T,k,new T.OctahedronGeometry(1,0),dm,drops,'crystal');arena.add(di);k.overhead.push(di);
 {const j=[];for(let x=-W+2.4;x<W-.1;x+=2.4)j.push({x,z:0,w:.05,l:2*D,rot:0});for(let z=-D+3.5;z<D-.1;z+=3.5)j.push({x:0,z,w:2*W,l:.05,rot:0});stains(T,k,arena,j.map(q=>({...q,w:q.w,l:q.l})),{color:0x8a6a3a,opacity:.4})}
 const fx=createVenueFx(T,{colors,ends});
 return finish(k,fx,[],.7);
}
