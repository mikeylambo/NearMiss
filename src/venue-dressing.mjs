// Near-court architecture for each venue. Everything stands outside the playable footprint or above the net, and is
// flushed one side at a time so draw calls stay low.
import {createBatch} from './batch-geo.mjs';
import {roundedBox} from './bevel.mjs';
const PI=Math.PI;
const rand=i=>{const v=Math.sin(i*91.73+4.1)*43758.5453;return v-Math.floor(v)};

function tools(T,k){
 const batch=createBatch(T);
 return {
  batch,
  box:(m,w,h,d,x,y,z,o)=>batch.add(m,new T.BoxGeometry(w,h,d),x,y,z,o),
  soft:(m,w,h,d,r,x,y,z,o)=>batch.add(m,roundedBox(T,w,h,d,r,2),x,y,z,o),
  cyl:(m,r1,r2,h,x,y,z,o,seg=16)=>batch.add(m,new T.CylinderGeometry(r1,r2,h,seg),x,y,z,o),
  flush:(arena,part)=>batch.flush(arena,{part,keep:k.keep,receive:false})
 };
}

// A parked car with a real silhouette: extruded side profile, glasshouse, wheels and lamps. Nose points along -x*s.
function car(T,t,mats,paint,x,z,s){
 const body=new T.Shape([[-2.1,.34],[-2.12,.78],[-1.65,.93],[1.45,.98],[2.08,.86],[2.1,.34]].map(p=>new T.Vector2(p[0],p[1])));
 const cabin=new T.Shape([[-1.05,.94],[-.48,1.47],[.92,1.5],[1.6,.96]].map(p=>new T.Vector2(p[0],p[1])));
 const extrude=(shape,depth)=>{const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.09,bevelSize:.07,bevelSegments:2});g.translate(0,0,-depth/2);return g};
 const ry=s>0?0:PI;
 t.batch.add(paint,extrude(body,1.72),x,0,z,{ry});
 t.batch.add(mats.glass,extrude(cabin,1.46),x,0,z,{ry});
 t.soft(paint,1.35,.09,1.56,.04,x+s*.22,1.53,z);
 for(const wx of [-1.35,1.35])for(const wz of [-.9,.9]){t.cyl(mats.tyre,.36,.36,.26,x+wx,.36,z+wz,{rx:PI/2},18);t.cyl(mats.rim,.2,.2,.28,x+wx,.36,z+wz,{rx:PI/2},12)}
 for(const wz of [-.62,.62]){t.box(mats.head,.06,.14,.34,x-s*2.2,.68,z+wz);t.box(mats.tail,.06,.12,.3,x+s*2.19,.72,z+wz)}
}


// Venue-specific panel skins for the low perimeter rails (inner faces), so the boundary reads as built, not painted.
const RAIL_STYLES={
 yard:(g,w,h)=>{g.fillStyle='#4a4d5a';g.fillRect(0,0,w,h);for(let i=0;i<4;i++){const x=i*w/4;g.fillStyle=i%2?'#424552':'#50535f';g.fillRect(x+3,6,w/4-6,h-30);g.strokeStyle='#2a2c36';g.lineWidth=3;g.strokeRect(x+3,6,w/4-6,h-30);g.fillStyle='#8a8d99';for(const [a,b] of [[14,16],[w/4-14,16],[14,h-44],[w/4-14,h-44]]){g.beginPath();g.arc(x+a,b,4,0,PI*2);g.fill()}g.fillStyle='rgba(120,60,30,.28)';g.fillRect(x+10,h-60,w/4-20,20)}for(let x=-h;x<w+h;x+=34){g.fillStyle='#f0b52a';g.beginPath();g.moveTo(x,h);g.lineTo(x+17,h);g.lineTo(x+17+20,h-22);g.lineTo(x+20,h-22);g.fill()}g.fillStyle='#161616';g.fillRect(0,h-22,w,3)},
 sky:(g,w,h)=>{g.fillStyle='#c9d6df';g.fillRect(0,0,w,h);for(let i=0;i<2;i++){g.fillStyle=i?'#bfcdd8':'#d3dee6';g.fillRect(i*w/2+3,5,w/2-6,h-26);g.strokeStyle='#8ea3b3';g.lineWidth=3;g.strokeRect(i*w/2+3,5,w/2-6,h-26)}g.fillStyle='#3fd6c0';g.fillRect(0,h-18,w,8);g.fillStyle='rgba(60,90,110,.25)';for(let i=0;i<9;i++)g.fillRect(i*58+10,10,3,h-40)},
 rebound:(g,w,h)=>{g.fillStyle='#8c9598';g.fillRect(0,0,w,h);g.fillStyle='#7b8588';g.fillRect(0,0,w,h*.22);g.strokeStyle='rgba(30,36,38,.5)';g.lineWidth=3;for(let i=0;i<=2;i++){g.beginPath();g.moveTo(i*w/2,0);g.lineTo(i*w/2,h);g.stroke()}g.fillStyle='rgba(30,36,38,.55)';for(let i=0;i<2;i++)for(const y of [h*.3,h*.5])for(const x of [w*.12,w*.38])g.beginPath(),g.arc(i*w/2+x,y,5,0,PI*2),g.fill();for(let x=-h;x<w+h;x+=40){g.fillStyle='#e8c23a';g.beginPath();g.moveTo(x,h);g.lineTo(x+20,h);g.lineTo(x+20+22,h-26);g.lineTo(x+22,h-26);g.fill()}g.fillStyle='rgba(20,22,24,.18)';g.fillRect(0,h*.55,w,h*.45)},
 apex:(g,w,h)=>{const c=['#ff4fa3','#2fd1ff','#ffd23a','#7a5cff'];for(let i=0;i<4;i++){g.fillStyle=c[i];g.fillRect(i*w/4,0,w/4,h);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(i*w/4,0,w/4,h*.16);g.strokeStyle='rgba(20,20,60,.5)';g.lineWidth=5;g.beginPath();g.moveTo(i*w/4,0);g.lineTo(i*w/4,h);g.stroke();g.setLineDash([8,8]);g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;g.strokeRect(i*w/4+10,10,w/4-20,h-20);g.setLineDash([])}},
 crossline:(g,w,h)=>{g.fillStyle='#4a2d1c';g.fillRect(0,0,w,h);for(let i=0;i<2;i++){const x=i*w/2+10;g.fillStyle='#5a3823';g.fillRect(x,12,w/2-20,h-40);g.strokeStyle='#2a180f';g.lineWidth=4;g.strokeRect(x,12,w/2-20,h-40);g.strokeStyle='#e0ae52';g.lineWidth=3;g.strokeRect(x+14,26,w/2-48,h-68)}g.fillStyle='#e0ae52';g.fillRect(0,h-20,w,6);g.fillStyle='#2a180f';g.fillRect(0,h-14,w,14)}
};
export function railPanels(T,k,{arena,map,architecture}){
 const draw=RAIL_STYLES[architecture];if(!draw)return;
 const tex=k.canvasTex(512,176,(g,w,h)=>draw(g,w,h));if(!tex)return;tex.wrapS=T.RepeatWrapping;
 const mat=k.std(0xffffff,{map:tex,roughness:architecture==='crossline'?.45:.8,metalness:architecture==='yard'?.35:.05});
 const H=1.34,place=(len,x,z,ry)=>{const g=new T.PlaneGeometry(len,H),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*len/4);k.mesh(g,mat,x,H/2,z,{ry,part:'rail-panel',receive:false})};
 for(const s of [-1,1]){place(2*map.d,s*(map.w+.005),0,s>0?-PI/2:PI/2);place(2*map.w+.8,0,s*(map.d+.005),s>0?PI:0)}
}

export function dressParkingDeck(T,k,{arena,map,colors,surface}){
 const t=tools(T,k),W=map.w,D=map.d;
 const conc=surface('concrete',0x6d767a,1,3,{roughness:.92,metalness:.02,bump:.025}),yellow=k.std(0xf0c030,{roughness:.55}),black=k.std(0x14181a,{roughness:.8}),paintLine=k.std(0xd8e4dc,{roughness:.8});
 const mats={glass:k.std(0x1d333d,{metalness:.7,roughness:.12}),tyre:k.std(0x121214,{roughness:.9}),rim:k.std(0xc3ccd2,{metalness:.85,roughness:.3}),head:k.std(0xfff2c8,{emissive:0xfff2c8,emissiveIntensity:1.5}),tail:k.std(0xff3b3b,{emissive:0xff3b3b,emissiveIntensity:1.2})};
 const paints=[0xc8452f,0x1f8fa0,0xe8ad2c,0x3f66b8,0xd9dde0,0x6f7a86].map(c=>k.std(c,{metalness:.55,roughness:.3}));
 const band=k.std(0x4dffa0,{emissive:0x4dffa0,emissiveIntensity:.9});
 for(const s of [-1,1]){
  for(let z=-D,i=0;z<=D+.1;z+=8,i++){const x=s*(W+1.9);
   t.cyl(conc,.5,.5,8.2,x,4.1,z,{},20);t.cyl(yellow,.53,.53,1.1,x,.9,z,{},20);for(const y of [.62,1.08])t.cyl(black,.535,.535,.16,x,y,z,{},20);
   t.cyl(band,.52,.52,.1,x,3.2,z,{},20);t.soft(conc,1.5,.5,1.5,.1,x,7.9,z);}
  for(let z=-D+2.2,i=0;z<=D-2;z+=3.1,i++){
   t.box(paintLine,4.6,.02,.08,s*(W+6),.03,z+1.55);t.soft(black,.28,.14,1.7,.05,s*(W+3.55),.09,z);
   if(rand(i*3+(s>0?50:0))<.16)continue;
   car(T,t,mats,paints[(i*5+(s>0?2:0))%paints.length],s*(W+6),z,s);
  }
  // Painted dado along the outer wall, so the far side of the bays reads as a garage and not a void.
  t.box(band,.08,.12,2*D+14,s*(W+10.65),2.5,0);t.box(yellow,.08,.7,2*D+14,s*(W+10.66),1.5,0);
  t.flush(arena,'deck-side');
 }
}

export const duskWindow=(T,k)=>k.canvasTex(256,384,(g,w,h)=>{g.fillStyle='#4c2d1c';g.fillRect(0,0,w,h);
  const arch=(pad)=>{g.beginPath();g.moveTo(pad,h-pad);g.lineTo(pad,w/2);g.arc(w/2,w/2,w/2-pad,PI,0);g.lineTo(w-pad,h-pad);g.closePath()};
  arch(20);g.fillStyle='#e0ae52';g.fill();arch(30);const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#2f3f7a');sky.addColorStop(.55,'#c8668a');sky.addColorStop(1,'#ffc47a');g.fillStyle=sky;g.fill();
  g.save();arch(30);g.clip();g.fillStyle='#2a1c34';for(let i=0;i<8;i++){const bh=60+rand(i)*120;g.fillRect(i*34,h-bh,28,bh)}g.fillStyle='#ffd999';for(let i=0;i<70;i++)g.fillRect((i%8)*34+4+(i*7)%20,h-20-((i*23)%110),4,6);g.restore();
  g.strokeStyle='#e0ae52';g.lineWidth=6;for(const x of [w*.37,w*.63]){g.beginPath();g.moveTo(x,34);g.lineTo(x,h);g.stroke()}for(const y of [w/2,h*.68]){g.beginPath();g.moveTo(20,y);g.lineTo(w-20,y);g.stroke()}});
export function dressLobby(T,k,{arena,map,colors,surface}){
 const t=tools(T,k),W=map.w,D=map.d;
 const marble=surface('marble',0xf0e6d4,1,4,{roughness:.3,metalness:.05,bump:.004}),brass=k.std(0xe0ae52,{metalness:.85,roughness:.28});
 const walnut=k.std(0x4c2d1c,{roughness:.55}),walnutDark=k.std(0x2a180f,{roughness:.75}),cream=k.std(0xe8d6b4,{roughness:.8});
 const lamp=k.std(0xfff0cf,{emissive:0xffd999,emissiveIntensity:1.4});
 const windowTex=duskWindow(T,k);
 const glass=windowTex?k.std(0xffffff,{map:windowTex,emissiveMap:windowTex,emissive:0xffffff,emissiveIntensity:.55,roughness:.4}):cream;
 const H=11.4,span=7,END=2*(D+29.5);
 for(const s of [-1,1]){
  const wx=s*(W+5.2);
  t.box(walnut,.5,H,END,wx+s*.3,H/2,0);
  t.box(brass,.12,.14,END,wx,5.35,0);t.box(walnutDark,.14,.9,END,wx,.45,0);
  for(let z=-D,i=0;z<=D+.1;z+=span,i++){const x=s*(W+2.7);
   t.soft(brass,1.5,.35,1.5,.08,x,.18,z);t.cyl(marble,.56,.62,.3,x,.5,z,{},24);t.cyl(marble,.46,.52,4.4,x,2.85,z,{},14);
   t.cyl(brass,.62,.5,.4,x,5.25,z,{},24);t.soft(walnut,1.4,.32,1.4,.06,x,5.6,z);
   t.cyl(marble,.32,.34,3.6,x,7.7,z,{},14);t.cyl(brass,.44,.34,.3,x,9.6,z,{},20);
   t.box(brass,.1,.5,.18,s*(W+2.15),3.4,z);t.cyl(lamp,.17,.11,.34,s*(W+2.02),3.75,z,{},12);
   const mid=z+span/2;if(mid<D+1)for(const [y,hh,ww] of [[2.9,4.4,3.0],[8.1,3.5,2.4]]){const p=k.mesh(new T.PlaneGeometry(ww,hh),glass,wx-s*.02,y,mid,{ry:s>0?-PI/2:PI/2,part:'arch-window',receive:false});p.userData.part='arch-window'}
  }
  // Mezzanine with a brass balustrade running the length of the room.
  t.soft(cream,3,.4,2*D+8,.08,s*(W+3.7),5.95,0);t.box(brass,.1,.1,2*D+8,s*(W+2.25),7.15,0);
  for(let z=-D-3;z<=D+3;z+=.55)t.cyl(brass,.035,.035,1,s*(W+2.25),6.65,z,{},6);
  t.box(walnutDark,3.2,.5,END,s*(W+3.7),H-.25,0);t.box(lamp,.1,.1,2*D+14,s*(W+2.08),H-.55,0);
  t.flush(arena,'lobby-side');
 }
 // Coffered ceiling with brass chandelier stems, so the crystal rings hang from something.
 const ceil=k.std(0x6a4428,{roughness:.85,emissive:0x2a1608,emissiveIntensity:.8});
 t.box(ceil,2*W+12,.3,END,0,H+.3,0);
 for(let z=-D-27;z<=D+27;z+=span)t.box(walnutDark,2*W+10,.45,.6,0,H,z);
 for(const x of [-W*.55,0,W*.55])t.box(walnutDark,.6,.45,END,x,H,0);
 for(const z of [-D*.55,0,D*.55]){t.cyl(brass,.07,.07,H-9.5,0,(H+9.5)/2,z,{},8);t.cyl(brass,.5,.5,.12,0,H-.28,z,{},20)}
 for(let z=-D-2.5;z<=D+3;z+=span)for(const x of [-W*.28,W*.28])t.cyl(lamp,.75,.75,.06,x,H+.1,z,{},24);
 for(const m of t.flush(arena,'lobby-ceiling'))k.overhead.push(m);
}

export function dressApex(T,k,{arena,map}){
 const t=tools(T,k),W=map.w,D=map.d,pal=[0xff4fa3,0x2fd1ff,0xffd23a,0x7a5cff].map(c=>k.std(c,{roughness:.88}));
 const white=k.std(0xfdf9ff,{roughness:.7}),navy=k.std(0x24347a,{roughness:.6,metalness:.2}),rim=k.std(0xff8a3a,{roughness:.4,metalness:.4});
 for(const s of [-1,1]){
  for(let z=-D+2,i=0;z<=D-2;z+=4,i++){const x=s*(W+1);
   t.soft(pal[i%4],.75,4.2,3.82,.3,x,2.1,z);t.soft(white,.1,.14,3.4,.04,s*(W+.64),3.5,z);t.soft(white,.1,.14,3.4,.04,s*(W+.64),.8,z);}
  for(let z=-D,i=0;z<=D+.1;z+=9,i++){const x=s*(W+3.2);
   t.cyl(navy,.34,.34,13,x,6.5,z,{},16);t.cyl(pal[i%4],.62,.62,2.6,x,1.3,z,{},20);for(const y of [3.2,6,8.8])t.cyl(white,.42,.42,.18,x,y,z,{},16);
   t.soft(navy,3.8,.35,1.8,.12,s*(W+3.8),12.9,z);}
  t.cyl(navy,.28,.28,2*D+5,s*(W+3.2),11,0,{rx:PI/2},12);
  // Side foam pits: soft cubes with rounded corners, tumbled.
  let n=0;for(let z=-D+2;z<=D-2;z+=1.9)for(let q=0;q<3;q++,n++)t.soft(pal[(n*7+q)%4],1.4,1.1,1.4,.28,s*(W+5.4+q*1.7),.5+rand(n+(s>0?99:0))*.35,z+(rand(n+3)-.5)*.5,{ry:rand(n+7)*PI,rz:(rand(n+9)-.5)*.35});
  // Wall hoop.
  t.soft(white,.14,2.1,2.9,.05,s*(W+2.35),5.6,0);t.batch.add(rim,new T.TorusGeometry(.5,.05,8,28),s*(W+1.75),4.9,0,{rx:PI/2});
  t.flush(arena,'apex-side');
 }
}

export function dressSkyline(T,k,{arena,map}){
 const t=tools(T,k),W=map.w,D=map.d;
 const stone=k.std(0xc9d3dc,{roughness:.85}),coping=k.std(0xf0f4f7,{roughness:.6}),steel=k.std(0x59656f,{metalness:.7,roughness:.4}),wood=k.std(0xa9714a,{roughness:.85}),roof=k.std(0x6d4a34,{roughness:.8});
 for(const s of [-1,1]){
  // Parapet with coping marks the edge of the roof.
  t.box(stone,.5,1.1,2*D+22,s*(W+9),.2,0);t.soft(coping,.72,.18,2*D+22,.05,s*(W+9),.84,0);
  // Timber water towers: the rooftop silhouette.
  for(const z of [-D*.55,D*.62]){const x=s*(W+7);
   for(const a of [-1,1])for(const b of [-1,1])t.box(steel,.18,3.6,.18,x+a*1.05,1.8,z+b*1.05);
   for(const b of [-1,1]){t.box(steel,2.9,.08,.08,x,1.8,z+b*1.05,{rz:.78});t.box(steel,.08,.08,2.9,x+b*1.05,1.8,z,{rx:.78})}
   t.cyl(wood,1.55,1.55,2.8,x,5,z,{},18);for(const y of [4,5,6])t.cyl(steel,1.58,1.58,.09,x,y,z,{},18);t.cyl(roof,0,1.8,1.2,x,7,z,{},18);}
  t.flush(arena,'skyline-side');
 }
}
