// Cover that reads as an object, not a box. Every model stays inside the simulation's footprint [x,z,w,d,h] and fills
// it closely, so what you see is exactly what stops a ball.
import {createBatch} from './batch-geo.mjs';
import {roundedBox} from './bevel.mjs';
import {DISPLAY} from './type.mjs';
const PI=Math.PI;

export const COVER_KINDS={yard:['container','container','crate'],sky:['hvac'],rebound:['generator'],apex:['foam'],crossline:['counter','counter','trunks','trunks']};
export const coverKind=(architecture,index)=>{const list=COVER_KINDS[architecture];return list?list[index%list.length]:null};

export function buildCover(T,{arena,surface,ink,kind,cover:[x,z,w,d,h],index=0}){
 const owned=[],keep=r=>(owned.push(r),r),batch=createBatch(T),group=new T.Group();group.position.set(x,0,z);group.userData.part='cover-'+kind;arena.add(group);
 const std=(color,o={})=>keep(new T.MeshStandardMaterial({color,roughness:.7,metalness:.08,...o}));
 const box=(m,bw,bh,bd,px,py,pz,o)=>batch.add(m,new T.BoxGeometry(bw,bh,bd),px,py,pz,o);
 const soft=(m,bw,bh,bd,r,px,py,pz,o)=>batch.add(m,roundedBox(T,bw,bh,bd,r,2),px,py,pz,o);
 const cyl=(m,r,len,px,py,pz,o,seg=10)=>batch.add(m,new T.CylinderGeometry(r,r,len,seg),px,py,pz,o);
 // Textured core body: the solid mass of the object, registered like every other court surface.
 const core=(slot,color,bw,bh,bd,py,r=.07,o={})=>{
  const mesh=new T.Mesh(roundedBox(T,bw,bh,bd,r,3),surface(slot,color,Math.max(1,bw/1.6),Math.max(1,bh/1.2),{roughness:.8,metalness:.12,bump:.02,...o}));
  mesh.position.set(x,py,z);mesh.userData.surfaceGeometry=true;mesh.userData.cover=true;arena.add(mesh);ink(mesh,bw,bh,bd);return mesh;
 };
 // The four vertical faces: u runs along the face, n is measured inward from the footprint edge.
 const faces=[{len:w,half:d/2,ry:0,long:w>=d},{len:w,half:d/2,ry:PI,long:w>=d},{len:d,half:w/2,ry:PI/2,long:d>w},{len:d,half:w/2,ry:-PI/2,long:d>w}];
 const on=(f,m,u,py,fw,fh,depth,n=0,rz=0)=>{const out=f.half-depth/2-n,c=Math.cos(f.ry),s=Math.sin(f.ry);batch.add(m,new T.BoxGeometry(fw,fh,depth),u*c+out*s,py,-u*s+out*c,{ry:f.ry,rz})};
 const decal=(text,{bg='#00000000',fg='#f4f1ea',size=150}={})=>{
  if(typeof document==='undefined')return null;const cv=document.createElement('canvas');cv.width=512;cv.height=256;const g=cv.getContext('2d');if(!g)return null;
  g.fillStyle=bg;g.fillRect(0,0,512,256);g.fillStyle=fg;g.font='900 '+size+'px '+DISPLAY;g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,134);
  const t=keep(new T.CanvasTexture(cv));t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return keep(new T.MeshStandardMaterial({map:t,transparent:true,roughness:.7,depthWrite:false}));
 };
 const label=(f,m,u,py,lw,lh,n=0)=>{if(!m)return;const out=f.half-n,c=Math.cos(f.ry),s=Math.sin(f.ry);const p=new T.Mesh(keep(new T.PlaneGeometry(lw,lh)),m);p.position.set(u*c+out*s,py,-u*s+out*c);p.rotation.y=f.ry;p.userData.part='cover-label';group.add(p)};

 if(kind==='container'){
  const hue=index%2?0x2f8f9c:0xc4553a,paint=std(hue,{metalness:.3,roughness:.6}),dark=std(0x2b2d38,{metalness:.5,roughness:.5}),steel=std(0xb9c0c8,{metalness:.8,roughness:.35});
  core('corrugated',hue,w-.14,h-.06,d-.14,h/2);
  const mark=decal('NM '+String(7+index*12).padStart(2,'0'));
  for(const f of faces){
   const n=Math.floor((f.len-.4)/.26);for(let i=0;i<n;i++)on(f,paint,-(n-1)*.13+i*.26,h/2,.13,h-.34,.06,.02);
   on(f,dark,0,h-.09,f.len,.18,.07);on(f,dark,0,.1,f.len,.2,.07);
   for(const s of [-1,1]){on(f,dark,s*(f.len/2-.09),h/2,.18,h,.075);on(f,steel,s*(f.len/2-.09),h-.11,.1,.08,.02);on(f,steel,s*(f.len/2-.09),.11,.1,.08,.02)}
   if(f.long)label(f,mark,0,h*.56,f.len*.5,f.len*.25,.002);
   else for(const u of [-.55,-.18,.18,.55]){on(f,steel,u,h/2,.05,h-.3,.03,0);on(f,steel,u+.07,h*.42,.18,.06,.03,0)}
  }
 }else if(kind==='crate'){
  const timber=std(0xc99a5c,{roughness:.9}),frame=std(0x8a5e34,{roughness:.85}),steel=std(0x474b55,{metalness:.7,roughness:.4});
  core('mat',0xb98a50,w-.14,h-.08,d-.14,h/2);
  const mark=decal('FRAGILE',{fg:'#3a2414',size:112});
  for(const f of faces){
   for(let py=.2;py<h-.15;py+=.24)on(f,timber,0,py,f.len-.2,.2,.04,.03);
   on(f,frame,0,h-.1,f.len,.2,.07);on(f,frame,0,.1,f.len,.2,.07);
   for(const s of [-1,1])on(f,frame,s*(f.len/2-.1),h/2,.2,h,.075);
   const run=f.len-.42,rise=h-.42;on(f,frame,0,h/2,Math.hypot(run,rise),.16,.04,.005,Math.atan2(rise,run));
   for(const s of [-1,1])for(const py of [.1,h-.1])on(f,steel,s*(f.len/2-.1),py,.16,.16,.02,0);
   label(f,mark,0,h*.3,f.len*.5,f.len*.25,.001);
  }
  for(let i=-2;i<=2;i++)box(timber,w-.2,.04,(d-.3)/5.4,0,h-.02,i*(d-.3)/5);
 }else if(kind==='hvac'){
  const shell=std(0xdbe3ea,{metalness:.45,roughness:.42}),dark=std(0x28323d,{metalness:.4,roughness:.55}),blade=std(0x8d9aa6,{metalness:.7,roughness:.35}),teal=std(0x3fd6c0,{emissive:0x1f7a6e,emissiveIntensity:.5});
  core('alloy',0xc3d0da,w-.16,h-.3,d-.16,h/2-.03);
  box(dark,w-.06,.14,d-.06,0,.07,0);
  const mark=decal('NM AIR',{fg:'#28323d',size:120});
  for(const f of faces){
   const bays=f.long?3:1,bw=(f.len-.2)/bays;
   for(let b=0;b<bays;b++){const u=-(f.len-.2)/2+bw*(b+.5);
    on(f,dark,u,h*.46,bw-.2,h*.46,.02,.06);
    for(let py=h*.27;py<h*.68;py+=.1)on(f,shell,u,py,bw-.2,.045,.05,.02);}
   on(f,shell,0,h-.2,f.len,.16,.08);on(f,teal,0,h*.78,f.len-.3,.045,.02,.05);
   for(const s of [-1,1])on(f,shell,s*(f.len/2-.08),h/2,.16,h-.2,.085);
   if(!f.long)label(f,mark,0,h*.77,f.len*.55,f.len*.27,.03);
  }
  const fans=Math.max(1,Math.round(d/1.6)),r=Math.min(w,d/fans)*.34;
  box(shell,w-.1,.06,d-.1,0,h-.15,0);
  for(let i=0;i<fans;i++){const fz=-d/2+d/fans*(i+.5);
   cyl(shell,r+.07,.12,0,h-.07,fz,{},24);cyl(dark,r,.02,0,h-.005,fz,{},24);
   for(let k=0;k<5;k++)box(blade,r*1.7,.012,.09,0,h-.012,fz,{ry:k*PI/5});
   batch.add(blade,new T.TorusGeometry(r*.97,.018,6,28),0,h-.02,fz,{rx:PI/2});cyl(dark,.09,.04,0,h-.02,fz)}
 }else if(kind==='generator'){
  const body=std(0x4a565c,{metalness:.45,roughness:.5}),dark=std(0x171c20,{metalness:.3,roughness:.6}),steel=std(0xaab4ba,{metalness:.8,roughness:.35}),yellow=std(0xf0c030,{roughness:.55}),led=std(0x4dffa0,{emissive:0x4dffa0,emissiveIntensity:1.6});
  core('plate',0x59666c,w-.14,h-.16,d-.14,h/2+.02);
  box(dark,w,.2,d,0,.1,0);box(body,w,.12,d,0,h-.06,0);
  const mark=decal('P4 POWER',{bg:'#f0c030',fg:'#171c20',size:100});
  for(const f of faces){
   const stripes=Math.floor(f.len/.34);for(let i=0;i<stripes;i++)on(f,yellow,-f.len/2+(i+.5)*f.len/stripes,.3,.14,.2,.015,.055,-.6);
   for(const s of [-1,1])on(f,steel,s*(f.len/2-.07),h/2+.03,.1,h-.2,.07);
   if(f.long){for(const s of [-1,1]){const u=s*f.len*.24;on(f,body,u,h*.56,f.len*.4,h*.52,.03,.04);for(let py=h*.4;py<h*.74;py+=.11)on(f,dark,u,py,f.len*.3,.05,.012,.03);on(f,steel,s*.09,h*.55,.05,.3,.02,.02);on(f,led,u,h*.8,.12,.05,.02,.03)}}
   else{label(f,mark,0,h*.66,f.len*.66,f.len*.33,.05);for(let py=h*.3;py<h*.5;py+=.1)on(f,dark,0,py,f.len*.6,.05,.015,.06)}
  }
 }else if(kind==='foam'){
  const pal=[[0xff4fa3,0xffc83a],[0x2fd1ff,0x7a5cff]][index%2],white=std(0xfdf7ff,{roughness:.8}),half=h/2;
  core('cushion',pal[0],w-.04,half-.02,d-.04,half/2,.26,{metalness:0,roughness:.92});
  core('cushion',pal[1],w-.1,half-.02,d-.1,half*1.5,.26,{metalness:0,roughness:.92});
  const mark=decal('AIR',{fg:'#ffffff',size:170});
  for(const [i,py,inset] of [[0,half/2,0],[1,half*1.5,.03]])for(const f of faces){
   for(const s of [-1,1])on(f,white,0,py+s*(half/2-.17),f.len-.5-inset*2,.04,.02,inset+.005);
   for(const s of [-1,1])on(f,white,s*(f.len/2-.26-inset),py,.04,half-.34,.02,inset+.005);
   if(i===1)label(f,mark,0,py,f.len*.56,f.len*.28,inset+.001);
  }
 }else if(kind==='counter'){
  const walnut=std(0x6b3f24,{roughness:.45,metalness:.1}),brass=std(0xe0ae52,{metalness:.85,roughness:.28}),glow=std(0xffd9a0,{emissive:0xffc878,emissiveIntensity:1.1});
  core('mat',0x4a2c1a,w-.24,h-.2,d-.24,h/2-.04);
  for(const f of faces){
   const n=Math.floor((f.len-.3)/.17),c=Math.cos(f.ry),s=Math.sin(f.ry),out=f.half-.14;
   for(let i=0;i<n;i++){const u=-(n-1)*.085+i*.17;cyl(walnut,.07,h-.34,u*c+out*s,h/2-.02,-u*s+out*c,{},8)}
   on(f,brass,0,.07,f.len-.1,.14,.06,.04);on(f,brass,0,h-.18,f.len-.08,.05,.05,.03);on(f,glow,0,h-.23,f.len-.3,.035,.02,.07);
  }
  const top=new T.Mesh(keep(roundedBox(T,w,.14,d,.04,2)),surface('marble',0xf1ebe0,2,1,{roughness:.25,metalness:.05,bump:.004}));top.position.set(0,h-.07,0);top.userData.cover=true;group.add(top);
 }else if(kind==='trunks'){
  const hides=[0x7a2f2a,0xb5793f,0x233a56],brass=std(0xe0ae52,{metalness:.85,roughness:.28}),strap=std(0x2a1a12,{roughness:.6}),tier=h/3;
  for(let i=0;i<3;i++){
   const hue=hides[(i+index)%3],inset=i*.05,py=tier*(i+.5),tw=w-inset*2,td=d-inset*2;
   core('rubber',hue,tw,tier-.025,td,py,.09,{roughness:.55,metalness:.1});
   for(const s of [-1,1])box(strap,tw+.012,tier-.03,.14,0,py,s*td*.28);
   for(const s of [-1,1])for(const t of [-1,1]){soft(brass,.16,.13,.16,.03,s*(tw/2-.075),py+tier*.36-.02,t*(td/2-.075));soft(brass,.16,.13,.16,.03,s*(tw/2-.075),py-tier*.36+.02,t*(td/2-.075))}
   for(const s of [-1,1])box(brass,.02,.1,.34,s*(tw/2+.006),py,0);
  }
 }
 for(const m of batch.flush(group,{part:'cover-detail',keep}))m.userData.cover=true;
 return {group,dispose(){for(const r of owned)r.dispose?.()}};
}
