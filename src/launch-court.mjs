import {roundedBox} from './bevel.mjs';
// LAUNCH COURT environment art: an enclosed ribbed vault, nested luminous team arches with the scoreboard set into them,
// curved raked seating with lit aisles and pooled crowd light, a continuous padded barrier, padded dodgeball cover,
// a centre-court emblem and two venue effects (round-start sweep, score reaction).
// Everything here sits OUTSIDE the playable footprint (floor decals are flat); cover shells are built from map.cover and never
// exceed those footprints or heights. Effects only read match state; they never write it.
const PI=Math.PI;
export function launchLayout(map){
 const W=map.w,D=map.d,HX=W+11,HZ=D+8;
 return {W,D,HX,HZ,spring:10,rise:11.5,
  rib:{step:8,depth:1.5,thick:.9},
  barrier:{t:.62,h:1.12,plinth:.3},
  // End arch: the scoreboard sits in the lower rectangle, a lit tympanum fills the curve above, three nested light bands frame it.
  alcove:{w:29.6,y0:3,rec:2.4,spring:10.1,b:6.6,bands:[{t:1.6,depth:.3,ei:1.15},{t:1.3,depth:.65,ei:.65},{t:1,depth:1,ei:.32}]},
  board:{w:28,h:7,y:6.6,z:HZ+2.4-.06},
  rail:{y:1.9},
  tier:{count:5,dx:1,dz:.8,riser:.46,r0:3,gap:1.55},
  sweepSeconds:2.6,scoreSeconds:2.2};
}
function rrPath(p,hx,hz,r){
 r=Math.max(0,Math.min(r,hx-.001,hz-.001));
 if(r<.001){p.moveTo(-hx,-hz);p.lineTo(hx,-hz);p.lineTo(hx,hz);p.lineTo(-hx,hz);p.lineTo(-hx,-hz);return p}
 p.moveTo(-hx+r,-hz);p.lineTo(hx-r,-hz);p.absarc(hx-r,-hz+r,r,-PI/2,0,false);p.lineTo(hx,hz-r);p.absarc(hx-r,hz-r,r,0,PI/2,false);
 p.lineTo(-hx+r,hz);p.absarc(-hx+r,hz-r,r,PI/2,PI,false);p.lineTo(-hx,-hz+r);p.absarc(-hx+r,-hz+r,r,PI,PI*1.5,false);return p;
}
// Points along a rounded rectangle (plan view, CCW) with outward normals.
export function ringPoints(hx,hz,r,step){
 const sx=2*(hx-r),sz=2*(hz-r),arc=PI/2*r,per=2*sx+2*sz+4*arc,n=Math.max(8,Math.round(per/step)),out=[];
 const len=[sx,arc,sz,arc,sx,arc,sz,arc];
 for(let i=0;i<n;i++){
  let s=(i+.5)/n*per,k=0;while(k<7&&s>len[k]){s-=len[k];k++}
  const t=len[k]?s/len[k]:0;let x,z,nx,nz;
  switch(k){
   case 0:x=-hx+r+t*sx;z=-hz;nx=0;nz=-1;break;
   case 1:{const a=-PI/2+t*PI/2;x=hx-r+r*Math.cos(a);z=-hz+r+r*Math.sin(a);nx=Math.cos(a);nz=Math.sin(a);break}
   case 2:x=hx;z=-hz+r+t*sz;nx=1;nz=0;break;
   case 3:{const a=t*PI/2;x=hx-r+r*Math.cos(a);z=hz-r+r*Math.sin(a);nx=Math.cos(a);nz=Math.sin(a);break}
   case 4:x=hx-r-t*sx;z=hz;nx=0;nz=1;break;
   case 5:{const a=PI/2+t*PI/2;x=-hx+r+r*Math.cos(a);z=hz-r+r*Math.sin(a);nx=Math.cos(a);nz=Math.sin(a);break}
   case 6:x=-hx;z=hz-r-t*sz;nx=-1;nz=0;break;
   default:{const a=PI+t*PI/2;x=-hx+r+r*Math.cos(a);z=-hz+r+r*Math.sin(a);nx=Math.cos(a);nz=Math.sin(a)}
  }
  out.push({x,z,nx,nz});
 }
 return out;
}
const hash=(i,k)=>{let n=Math.imul(i+1,374761393)^Math.imul(k+7,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};

export function buildLaunchCourt(T,{arena,map,colors,surface,ink=()=>{}}){
 const L=launchLayout(map),{W,D,HX,HZ,spring:SPR,rise:RISE}=L,res=[],overhead=[],crowd=[];
 const keep=o=>{res.push(o);return o};
 const std=(color,o={})=>keep(new T.MeshStandardMaterial({color,roughness:.7,metalness:.08,...o}));
 const team=(i,k=1)=>new T.Color(colors[i]).multiplyScalar(k).getHex();
 function add(g,m,x,y,z,part,o={}){
  const mesh=new T.Mesh(keep(g),m);mesh.position.set(x,y,z);
  if(o.rx)mesh.rotation.x=o.rx;if(o.ry)mesh.rotation.y=o.ry;if(o.rz)mesh.rotation.z=o.rz;
  mesh.castShadow=!!o.cast;mesh.receiveShadow=o.receive!==false;mesh.userData.part=part;(o.parent||arena).add(mesh);if(o.over)overhead.push(mesh);return mesh;
 }
 const uv=(g,su,sv)=>{const a=g.attributes.uv;if(a){for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*su,a.getY(i)*sv);a.needsUpdate=true}return g};
 const plane=(w,h,period=4)=>uv(new T.PlaneGeometry(w,h),w/period,h/period);
 function box(w,h,d,period=1.5){
  const g=roundedBox(T,w,h,d,.06,2),a=g.attributes.uv,n=g.attributes.normal;
  for(let i=0;i<a.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i)),dm=ax>=ay&&ax>=az?[d,h]:ay>=az?[w,d]:[w,h];a.setXY(i,a.getX(i)*dm[0]/period,a.getY(i)*dm[1]/period)}
  a.needsUpdate=true;return g;
 }
 // Plan-view slab (x,z) rising from y=0 to h. Optional hole and rounded pad bevel (bevel never grows the footprint).
 function slab(hx,hz,r,h,{hole,bevel=0,period=2}={}){
  const s=rrPath(new T.Shape(),hx,hz,r);if(hole)s.holes.push(rrPath(new T.Path(),hole.hx,hole.hz,hole.r));
  const g=new T.ExtrudeGeometry(s,bevel?{depth:h-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:4,curveSegments:8}:{depth:h,bevelEnabled:false,curveSegments:10});
  g.rotateX(-PI/2);if(bevel)g.translate(0,bevel,0);return uv(g,1/period,1/period);
 }
 // Inverted-U outline (legs from y0, elliptical top). Inner half-axes (a,b), band thickness t.
 function uShape(a,b,t,spring,y0,N=48){
  const s=new T.Shape(),ao=a+t,bo=b+t;s.moveTo(ao,spring);
  for(let i=1;i<=N;i++){const th=i/N*PI;s.lineTo(ao*Math.cos(th),spring+bo*Math.sin(th))}
  s.lineTo(-ao,y0);s.lineTo(-a,y0);
  for(let i=N;i>=0;i--){const th=i/N*PI;s.lineTo(a*Math.cos(th),spring+b*Math.sin(th))}
  s.lineTo(a,y0);s.lineTo(ao,y0);return s;
 }
 // Arch opening polygon: sill at yb, vertical sides up to spring, elliptical crown.
 function archPts(a,b,spring,yb,N=48){const p=[[-a,yb],[a,yb],[a,spring]];for(let i=1;i<=N;i++){const th=i/N*PI;p.push([a*Math.cos(th),spring+b*Math.sin(th)])}return p}
 // ---- materials: distinct values and responses per surface class ----
 const apronM=surface('concrete',0x2b3b4c,1,1,{roughness:.5,metalness:.12,bump:.01});
 const wallM=surface('corrugated',0x1d2c3d,1,1,{roughness:.6,metalness:.4,bump:.03});
 const shellM=surface('alloy',0x1a293b,1,1,{roughness:.55,metalness:.45,bump:.01});shellM.side=T.DoubleSide;
 const ribM=surface('alloy',0x425872,1,1,{roughness:.36,metalness:.7,bump:.012});
 const plinthM=surface('rubber',0x0f141b,1,1,{roughness:.9,metalness:.02,bump:.02});
 const sidePadM=surface('cushion',0x4a6a8a,1,1,{roughness:.7,metalness:0,bump:.02});
 const teamPadM=[0,1].map(i=>surface('cushion',team(i,.8),1,1,{roughness:.66,metalness:0,bump:.02}));
 const housingM=std(0x0e141c,{roughness:.5,metalness:.5});
 const coverBaseM=surface('rubber',0x14171d,1,1,{roughness:.92,metalness:.02,bump:.02});
 const coverPadM=surface('cushion',0x9a7a56,1,1,{roughness:.55,metalness:0,bump:.024});
 const coverCapM=std(0xbfa07a,{roughness:.5,metalness:0});
 const postM=std(0x2c333d,{roughness:.8,metalness:.05});

 // ---- hall floor, walls, vault ----
 add(plane(2*HX,2*HZ,4),apronM,0,-.04,0,'apron',{rx:-PI/2});
 for(const s of [-1,1])add(plane(2*HZ,SPR,4),wallM,s*HX,SPR/2,0,'wall',{ry:s>0?-PI/2:PI/2});
 {
  const g=new T.CylinderGeometry(1,1,1,64,1,true,PI/2,PI);uv(g,PI*HX*.7/4,2*HZ/4);
  const shell=add(g,shellM,0,SPR,0,'vault',{rx:PI/2,receive:false,over:true});shell.scale.set(HX,2*HZ,RISE);
 }
 // fewer, larger structural ribs
 {
  const t=L.rib.thick,g=uv(new T.ExtrudeGeometry(uShape(HX-t,RISE-t,t,SPR,0,40),{depth:L.rib.depth,bevelEnabled:false,curveSegments:8}),1/2,1/2);g.translate(0,0,-L.rib.depth/2);keep(g);
  for(let z=-3*L.rib.step;z<=3*L.rib.step;z+=L.rib.step){const m=new T.Mesh(g,ribM);m.position.z=z;m.userData.part='rib';m.receiveShadow=false;m.castShadow=true;arena.add(m);overhead.push(m)}
 }
 // ---- end arches: nested team light bands, recessed lit tympanum, scoreboard bay ----
 const spill=[[],[]],A=L.alcove,archMats=[[],[]],tympMats=[],flashMats=[],cyanC=new T.Color(colors[0]),crimC=new T.Color(colors[1]);
 for(const e of [-1,1]){
  const ti=e>0?1:0,grp=new T.Group();
  grp.position.set(0,0,e*HZ);grp.rotation.y=e>0?PI:0;arena.add(grp);
  const sh=new T.Shape();sh.moveTo(-HX,0);sh.lineTo(HX,0);sh.lineTo(HX,SPR);
  for(let i=1;i<=48;i++){const a=i/48*PI;sh.lineTo(HX*Math.cos(a),SPR+RISE*Math.sin(a))}
  sh.lineTo(-HX,0);
  const pts=archPts(A.w/2,A.b,A.spring,A.y0),hp=new T.Path();hp.moveTo(pts[0][0],pts[0][1]);for(const q of pts.slice(1))hp.lineTo(q[0],q[1]);hp.lineTo(pts[0][0],pts[0][1]);sh.holes.push(hp);
  add(uv(new T.ShapeGeometry(sh,24),1/4,1/4),wallM,0,0,0,'wall',{parent:grp,receive:false});
  {
   const pos=[],idx=[],n=pts.length;
   for(let i=0;i<n;i++){pos.push(pts[i][0],pts[i][1],0,pts[i][0],pts[i][1],-A.rec)}
   for(let i=0;i<n-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
   const m=std(0x0a1320,{roughness:.8,metalness:.1});m.side=T.DoubleSide;add(g,m,0,0,0,'alcove',{parent:grp,receive:false});
  }
  {
   const sp=new T.Shape();sp.moveTo(pts[0][0],pts[0][1]);for(const q of pts.slice(1))sp.lineTo(q[0],q[1]);
   const g=new T.ShapeGeometry(sp,24),pa=g.attributes.position,col=new Float32Array(pa.count*3),tc=new T.Color(colors[ti]),top=A.spring+A.b,c=new T.Color();
   for(let i=0;i<pa.count;i++){const t=Math.max(0,Math.min(1,(pa.getY(i)-A.y0)/(top-A.y0)));c.copy(tc).multiplyScalar(.22+.95*Math.pow(t,1.5));col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
   g.setAttribute('color',new T.BufferAttribute(col,3));
   const m=keep(new T.MeshBasicMaterial({vertexColors:true}));tympMats[ti]=m;add(g,m,0,0,-A.rec,'tympanum',{parent:grp,receive:false});
   const fm=keep(new T.MeshBasicMaterial({color:colors[ti],transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));flashMats[ti]=fm;
   const f=add(new T.ShapeGeometry(sp,24),fm,0,0,-A.rec+.03,'flash',{parent:grp,receive:false});f.renderOrder=3;
  }
  let inner=A.w/2,bInner=A.b;
  A.bands.forEach(band=>{
   const m=std(team(ti,.55),{roughness:.45,metalness:.1,emissive:colors[ti],emissiveIntensity:band.ei});archMats[ti].push({m,base:band.ei,color:new T.Color(colors[ti])});
   const g=new T.ExtrudeGeometry(uShape(inner,bInner,band.t,A.spring,0,48),{depth:band.depth,bevelEnabled:false,curveSegments:8});
   add(g,m,0,0,0,'arch-band',{parent:grp,receive:false});inner+=band.t;bInner+=band.t;
  });
  for(const s of [-1,1])add(box(2,11,.8),ribM,s*(inner+1.6),5.5,.4,'pilaster',{parent:grp});
  add(box(2*HX,3.4,.25),std(team(ti,.4),{roughness:.7,metalness:.05}),0,1.7,.125,'dado',{parent:grp});
 }
 // team banners on the side walls
 {
  const neutral=std(0x22324a,{roughness:.8,metalness:0}),cyan=std(team(0,.36),{roughness:.8}),crim=std(team(1,.36),{roughness:.8}),stripeM=std(0x6f8296,{roughness:.8});
  for(const s of [-1,1])for(const z of [-20,-12,-4,4,12,20]){
   const m=Math.abs(z)===4?neutral:z<0?cyan:crim;
   add(new T.PlaneGeometry(5,6.6),m,s*(HX-.04),6.8,z,'banner',{ry:s>0?-PI/2:PI/2,receive:false});
   add(new T.PlaneGeometry(5,.45),stripeM,s*(HX-.05),4.1,z,'banner',{ry:s>0?-PI/2:PI/2,receive:false});
  }
 }
 // ---- continuous padded barrier (inner face exactly on the boundary plane) ----
 {
  const B=L.barrier,bt=.11,padH=B.h-B.plinth;
  for(const s of [-1,1]){
   add(box(B.t+.06,B.plinth,2*(D+B.t),1.5),plinthM,s*(W+(B.t+.06)/2),B.plinth/2,0,'barrier');
   add(box(2*W,B.plinth,B.t+.06,1.5),plinthM,0,B.plinth/2,s*(D+(B.t+.06)/2),'barrier');
  }
  const seg=(cx,cz,hx,hz,m)=>add(slab(hx,hz,.14,padH,{bevel:bt,period:1.2}),m,cx,B.plinth,cz,'barrier',{cast:true});
  const sideLen=2*(D+B.t),n=3,L1=sideLen/n;
  for(const s of [-1,1]){
   for(let i=0;i<n;i++)seg(s*(W+B.t/2),-(D+B.t)+L1*(i+.5),B.t/2-.01,L1/2-.02,sidePadM);
   const m=teamPadM[s>0?1:0];
   for(const q of [-1,1])seg(q*W/2,s*(D+B.t/2),W/2-.02,B.t/2-.01,m);
  }
  const len=Math.min(D*1.35,24);
  for(const s of [-1,1]){
   add(box(.1,1.65,len+.4),housingM,s*(W+.6),B.h+.825,0,'housing');
   add(box(.5,.1,sideLen),housingM,s*(W+.31),B.h+.05,0,'housing');
  }
 }
 // ---- curved raked lower seating with lit aisles and pooled crowd light ----
 const aisle={z:[],mesh:null,base:new T.Color(0xd8ecff).multiplyScalar(1.5)};
 {
  const Tn=L.tier,tiers=[],mixC=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t).getHex();
  for(let k=0;k<Tn.count;k++){
   const ix=W+Tn.gap+k*Tn.dx,iz=D+Tn.gap+k*Tn.dz,ox=ix+Tn.dx,oz=iz+Tn.dz,ri=Tn.r0+k*Tn.dx,ro=ri+Tn.dx,top=(k+1)*Tn.riser;
   tiers.push({ix,iz,ox,oz,ri,ro,top});
   const tm=surface('concrete',mixC(0x152031,0x2c4058,k/(Tn.count-1)),1,1,{roughness:.92,metalness:.02,bump:.02});
   add(slab(ox,oz,ro,top,{hole:{hx:ix,hz:iz,r:ri},period:2}),tm,0,0,0,'stand');
  }
  const last=tiers[tiers.length-1];
  add(slab(HX,HZ,0,last.top,{hole:{hx:last.ox,hz:last.oz,r:last.ro},period:3}),surface('concrete',0x182433,1,1,{roughness:.92,metalness:.02,bump:.02}),0,0,0,'concourse');
  const seatG=keep(roundedBox(T,.44,.30,.38,.06,1)),backG=keep(roundedBox(T,.44,.46,.07,.03,1)),sm=std(0xffffff,{roughness:.78,metalness:0});
  // selective light pools: sideline blocks and behind each end
  const pools=[[-(W+4.5),-9,6.5],[W+4.5,9,6.5],[0,-(D+4),15],[0,D+4,15]];
  const lit=(x,z)=>{let m=0;for(const [px,pz,r] of pools){const d=Math.hypot(x-px,z-pz)/r;m=Math.max(m,Math.max(0,1-d*d))}return m};
  const aislePts=t=>{
   const mx=t.ix+Tn.dx*.5,mz=t.iz+Tn.dz*.5,out=[];
   for(const s of [-1,1]){
    for(const z of [-12.5,-4.2,4.2,12.5])out.push({x:s*mx,z,nx:s,nz:0});
    for(const x of [-9,0,9])out.push({x,z:s*mz,nx:0,nz:s});
   }
   return out;
  };
  const pts=[],aisles=[];
  tiers.forEach((t,k)=>{
   const ap=aislePts(t);for(const a of ap)aisles.push({...a,y:t.top,k});
   for(const p of ringPoints(t.ix+Tn.dx*.5,t.iz+Tn.dz*.5,t.ri+Tn.dx*.5,.62))if(!ap.some(a=>Math.hypot(a.x-p.x,a.z-p.z)<.55))pts.push({...p,y:t.top,k});
  });
  const seats=new T.InstancedMesh(seatG,sm,pts.length),backs=new T.InstancedMesh(backG,sm,pts.length),dummy=new T.Object3D(),c=new T.Color();
  pts.forEach((p,i)=>{
   const zone=p.z<-D*.55?0:p.z>D*.55?1:-1,yaw=Math.atan2(p.nx,p.nz),lv=lit(p.x,p.z);
   dummy.rotation.set(0,yaw,0);dummy.position.set(p.x,p.y+.15,p.z);dummy.updateMatrix();seats.setMatrixAt(i,dummy.matrix);
   dummy.position.set(p.x+p.nx*.19,p.y+.36,p.z+p.nz*.19);dummy.updateMatrix();backs.setMatrixAt(i,dummy.matrix);
   c.setHex(zone<0?0x1f2f43:team(zone,.3)).multiplyScalar(.7+2.1*lv);seats.setColorAt(i,c);backs.setColorAt(i,c);
   if(hash(i,p.k)<.92){const nv=hash(i,11),base=nv<.22?[0xcfd6dd,0x2a303a,0x8a8f98,0x5a6270][Math.floor(hash(i,12)*4)]:zone<0?0x3f566f:team(zone,.46),v=(.5+1.9*lv)*(.75+hash(i,9)*.3);crowd.push({x:p.x,y:p.y+.49,z:p.z,phase:crowd.length*2.39996,c:new T.Color(base).multiplyScalar(v).getHex()})}
  });
  for(const m of [seats,backs]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();m.userData.part='seat';arena.add(m)}
  res.push(seats,backs);
  const am=keep(new T.MeshBasicMaterial({color:0xffffff})),ag=keep(new T.BoxGeometry(.5,.045,1));
  const al=new T.InstancedMesh(ag,am,aisles.length);
  aisles.forEach((a,i)=>{dummy.rotation.set(0,Math.atan2(a.nx,a.nz),0);dummy.position.set(a.x,a.y+.02,a.z);dummy.updateMatrix();al.setMatrixAt(i,dummy.matrix);al.setColorAt(i,aisle.base);aisle.z.push(a.z)});
  al.instanceMatrix.needsUpdate=true;al.instanceColor.needsUpdate=true;al.computeBoundingSphere();al.userData.part='aisle';arena.add(al);res.push(al);aisle.mesh=al;
 }
 // ---- centre-court emblem: split team ring with a "near miss" comet, flat decal ----
 {
  const y=.034;
  if(typeof document!=='undefined'){
   const N=1024,K=N/20,cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d'),css=n=>'#'+n.toString(16).padStart(6,'0'),cx=N/2;
   if(g){
    g.fillStyle='rgba(7,16,30,.46)';g.beginPath();g.arc(cx,cx,7.2*K,0,PI*2);g.fill();
    g.lineCap='butt';g.lineWidth=.62*K;
    g.strokeStyle=css(colors[0]);g.beginPath();g.arc(cx,cx,6.85*K,PI+.025,PI*2-.025);g.stroke();
    g.strokeStyle=css(colors[1]);g.beginPath();g.arc(cx,cx,6.85*K,.025,PI-.025);g.stroke();
    g.lineWidth=.16*K;g.strokeStyle='rgba(233,245,251,.85)';g.beginPath();g.arc(cx,cx,6.3*K,0,PI*2);g.stroke();
    for(let i=0;i<24;i++){const a=i/24*PI*2;g.strokeStyle=Math.sin(a)<0?css(colors[0]):css(colors[1]);g.lineWidth=.2*K;g.beginPath();g.moveTo(cx+Math.cos(a)*5.5*K,cx+Math.sin(a)*5.5*K);g.lineTo(cx+Math.cos(a)*6*K,cx+Math.sin(a)*6*K);g.stroke()}
    const a0=-.95,a1=-.5,R=8.35*K;
    const grad=g.createLinearGradient(cx+Math.cos(a0)*R,cx+Math.sin(a0)*R,cx+Math.cos(a1)*R,cx+Math.sin(a1)*R);grad.addColorStop(0,'rgba(233,245,251,0)');grad.addColorStop(1,'rgba(233,245,251,.95)');
    g.strokeStyle=grad;g.lineWidth=.42*K;g.lineCap='round';g.beginPath();g.arc(cx,cx,R,a0,a1);g.stroke();
    g.fillStyle='#f4fbff';g.beginPath();g.arc(cx+Math.cos(a1)*R,cx+Math.sin(a1)*R,.5*K,0,PI*2);g.fill();
    const tex=keep(new T.CanvasTexture(cv));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
    const mat=keep(new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}));
    add(new T.PlaneGeometry(20,20),mat,0,y,0,'emblem',{rx:-PI/2,receive:false}).renderOrder=1;
   }
  }else{
   add(new T.RingGeometry(6.5,7.2,64,1,PI,PI),keep(new T.MeshBasicMaterial({color:colors[0],side:T.DoubleSide})),0,y,0,'emblem',{rx:-PI/2,receive:false});
   add(new T.RingGeometry(6.5,7.2,64,1,0,PI),keep(new T.MeshBasicMaterial({color:colors[1],side:T.DoubleSide})),0,y,0,'emblem',{rx:-PI/2,receive:false});
  }
 }
 // ---- padded dodgeball cover ----
 map.cover.forEach(([x,z,w,d,h])=>{
  const g=new T.Group();g.position.set(x,0,z);g.userData.part='cover';g.userData.footprint=[x,z,w,d,h];arena.add(g);
  const base=.26,bt=.12,H=h-base;
  add(slab(w/2,d/2,.12,base,{period:1.2}),coverBaseM,0,0,0,'cover-base',{parent:g,cast:true});
  const body=add(slab((w-.12)/2,(d-.12)/2,.3,H,{bevel:bt,period:.9}),coverPadM,0,base,0,'cover-body',{parent:g,cast:true});
  body.userData.cover=true;body.userData.surfaceGeometry=true;ink(body,w,H,d);
  const r=.2,ph=h-base-r;
  for(const sx of [-1,1])for(const sz of [-1,1]){
   add(new T.CylinderGeometry(r,r,ph,16),postM,sx*(w/2-r),base+ph/2,sz*(d/2-r),'cover-post',{parent:g,cast:true});
   add(new T.SphereGeometry(r,16,10),postM,sx*(w/2-r),h-r,sz*(d/2-r),'cover-post',{parent:g,cast:true});
  }
  {
  // stitched seams and corner straps (inside the footprint, so collision geometry is unchanged)
  const seam=std(0x1b140d,{roughness:.9}),ex=(w-.12)/2+.007,ez=(d-.12)/2+.007;
  for(const f of [-1,1]){
   for(const yy of [.3,.75])add(new T.BoxGeometry(w-.5,.022,.012),seam,0,base+H*yy,f*ez,'cover-seam',{parent:g});
   add(new T.BoxGeometry(.022,H-.3,.012),seam,0,base+H*.52,f*ez,'cover-seam',{parent:g});
   for(const yy of [.3,.75])add(new T.BoxGeometry(.012,.022,d-.5),seam,f*ex,base+H*yy,0,'cover-seam',{parent:g});
   for(const q of [-1,1]){add(new T.BoxGeometry(.13,H-.1,.014),postM,q*(w/2-.55),base+H/2,f*ez,'cover-strap',{parent:g});}
  }
 }
 for(const sz of [-1,1]){
   const sM=std(team(sz>0?1:0,.85),{roughness:.6,metalness:0,emissive:team(sz>0?1:0,.85),emissiveIntensity:.08});
   add(new T.BoxGeometry(w*.72,.17,.014),sM,0,base+H*.52,sz*((d-.12)/2+.006),'cover-stripe',{parent:g});
  }
 });
 // ---- grounding: contact shadows (stand-in for baked AO), floor seams, team light spill ----
 {
  const soft=(n,fn,rgb=0)=>{const d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=fn((x+.5)/n,(y+.5)/n);const i=(y*n+x)*4;d[i]=d[i+1]=d[i+2]=rgb;d[i+3]=Math.max(0,Math.min(255,a*255))}const t=keep(new T.DataTexture(d,n,n,T.RGBAFormat));t.magFilter=t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};
  // rectangular falloff: opaque under the object footprint, fading to nothing over `m` metres
  const rectAO=(w,d,m,k)=>soft(64,(u,v)=>{const dx=Math.max(0,Math.abs(u-.5)*(w+2*m)-w/2),dz=Math.max(0,Math.abs(v-.5)*(d+2*m)-d/2),q=Math.hypot(dx,dz)/m;return k*Math.pow(Math.max(0,1-q),1.7)});
  const aoMat=t=>keep(new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2}));
  for(const [x,z,w,d] of map.cover){const m=.7,mesh=add(new T.PlaneGeometry(w+2*m,d+2*m),aoMat(rectAO(w,d,m,.62)),x,.012,z,'contact-ao',{rx:-PI/2,receive:false});mesh.renderOrder=1}
  // barrier contact: a soft band just inside every boundary
  const edge=soft(32,(u,v)=>.5*Math.pow(1-v,2)),em=aoMat(edge);
  for(const s of [-1,1]){
   add(new T.PlaneGeometry(2*D,1.1),em,s*(W-.55),.011,0,'contact-ao',{rx:-PI/2,rz:s>0?PI/2:-PI/2,receive:false}).renderOrder=1;
   add(new T.PlaneGeometry(2*W,1.1),em,0,.011,s*(D-.55),'contact-ao',{rx:-PI/2,rz:s>0?0:PI,receive:false}).renderOrder=1;
  }
  // faint panel seams on the sports floor (instanced hairlines)
  const hair=[];for(let x=-W+2;x<W-.1;x+=2)hair.push({x,z:0,sx:.018,sz:2*D});for(let z=-D+3;z<D-.1;z+=3)hair.push({x:0,z,sx:2*W,sz:.018});
  const hm=keep(new T.MeshBasicMaterial({color:0x04080d,transparent:true,opacity:.22,depthWrite:false})),hg=keep(new T.BoxGeometry(1,.002,1)),hi=new T.InstancedMesh(hg,hm,hair.length),hd=new T.Object3D();
  hair.forEach((q,i)=>{hd.position.set(q.x,.004,q.z);hd.scale.set(q.sx,1,q.sz);hd.updateMatrix();hi.setMatrixAt(i,hd.matrix)});hi.instanceMatrix.needsUpdate=true;hi.computeBoundingSphere();hi.userData.part='seam';arena.add(hi);
  // light spill: each arch throws a wide wash of its colour onto the floor and barrier end
  for(const e of [-1,1]){
   const ti=e>0?1:0,t=soft(64,(u,v)=>.85*Math.pow(v,2.2)*Math.pow(Math.max(0,1-Math.abs(u-.5)*2),.8),255),m=keep(new T.MeshBasicMaterial({map:t,color:colors[ti],transparent:true,opacity:.13,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
   m.map.colorSpace=T.NoColorSpace;
   const sp=add(new T.PlaneGeometry(2*W-1,11),m,0,.014,e*(D-5.4),'spill',{rx:-PI/2,rz:e>0?PI:0,receive:false});sp.renderOrder=2;spill[ti].push(m);
  }
 }
 // ---- structure detail: purlins, a hung lighting truss, barrier LED line, stand guard rail ----
 {
  const g=keep(new T.CylinderGeometry(.11,.11,2*HZ-2,8));
  for(let i=1;i<14;i++){const th=i/14*PI,x=HX*.985*Math.cos(th),y=SPR+RISE*.985*Math.sin(th),m=new T.Mesh(g,ribM);m.rotation.x=PI/2;m.position.set(x,y,0);m.userData.part='purlin';m.receiveShadow=false;arena.add(m);overhead.push(m)}
  const trussM=std(0x3a4a5e,{roughness:.45,metalness:.75});
  for(const sx of [-1,1]){add(new T.BoxGeometry(.24,.24,2*HZ-8),trussM,sx*6.5,18.2,0,'truss',{receive:false,over:true,cast:true})}
  for(const z of [-10,10])add(new T.BoxGeometry(13,.18,.18),trussM,0,18.2,z,'truss',{receive:false,over:true});
  for(const sz of [-1,1])for(const sx of [-1,1])add(new T.CylinderGeometry(.04,.04,1.4,6),trussM,sx*6.5,17.5,sz*10,'truss',{receive:false,over:true});
  // barrier LED line: team-coloured at the ends, cool white on the sidelines (flares with the venue effects)
  for(const e of [-1,1]){const ti=e>0?1:0,gm=std(team(ti,.6),{emissive:colors[ti],emissiveIntensity:.9,roughness:.5});archMats[ti].push({m:gm,base:.9,color:new T.Color(colors[ti])});add(new T.BoxGeometry(2*W,.035,.03),gm,0,L.barrier.plinth+.02,e*(D+.04),'barrier-led',{receive:false})}
  const lm=std(0xcfe8ff,{emissive:0xcfe8ff,emissiveIntensity:.55,roughness:.5});for(const sx of [-1,1])add(new T.BoxGeometry(.03,.035,2*D),lm,sx*(W+.04),L.barrier.plinth+.02,0,'barrier-led',{receive:false});
  // top-of-bowl guard rail: posts plus a rail
  const T0=L.tier,top=T0.count*T0.riser,ro=ringPoints(W+T0.gap+T0.count*T0.dx-.3,D+T0.gap+T0.count*T0.dz-.3,T0.r0+T0.count*T0.dx-.3,2.2),rm=std(0x8fa4b8,{roughness:.35,metalness:.8});
  const posts=new T.InstancedMesh(keep(new T.CylinderGeometry(.03,.03,1,6)),rm,ro.length),segs=new T.InstancedMesh(keep(new T.BoxGeometry(1,.04,.04)),rm,ro.length),dm=new T.Object3D();
  ro.forEach((p,i)=>{dm.rotation.set(0,0,0);dm.scale.set(1,1,1);dm.position.set(p.x,top+.5,p.z);dm.scale.set(1,1,1);dm.updateMatrix();posts.setMatrixAt(i,dm.matrix);const q=ro[(i+1)%ro.length],len=Math.hypot(q.x-p.x,q.z-p.z);dm.position.set((p.x+q.x)/2,top+1,(p.z+q.z)/2);dm.rotation.set(0,-Math.atan2(q.z-p.z,q.x-p.x),0);dm.scale.set(len,1,1);dm.updateMatrix();segs.setMatrixAt(i,dm.matrix)});
  posts.instanceMatrix.needsUpdate=segs.instanceMatrix.needsUpdate=true;posts.computeBoundingSphere();segs.computeBoundingSphere();posts.userData.part=segs.userData.part='guardrail';arena.add(posts,segs);
 }
 // ---- lighting: hung spots light the court; end washes reveal the vault in team colour ----
 const lights=[],endWash=[],sweep=[];
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const px=sx*6.5,pz=sz*10,py=16.3+(RISE-9.5)*.35,yTop=SPR+RISE*Math.sqrt(1-(px/HX)**2);
  const spot=new T.SpotLight(0xf3f7ff,84,0,.95,.95,2);spot.position.set(px,py,pz);spot.target.position.set(px*.35,0,pz*.8);arena.add(spot,spot.target);lights.push(spot);
  add(new T.CylinderGeometry(.4,.34,.9,16),housingM,px,py+.35,pz,'fixture',{receive:false,over:true});
  add(new T.CylinderGeometry(.3,.3,.05,16),std(0xffffff,{emissive:0xffffff,emissiveIntensity:1.1}),px,py-.12,pz,'fixture',{receive:false,over:true});
  add(new T.CylinderGeometry(.05,.05,yTop-py-.8,8),housingM,px,py+.8+(yTop-py-.8)/2,pz,'fixture',{receive:false,over:true});
 }
 for(const e of [-1,1]){
  const ti=e>0?1:0,sp=new T.SpotLight(colors[ti],260,0,1,1,2);sp.position.set(0,15.5,e*(HZ-3));sp.target.position.set(0,17.5,e*(HZ-18));arena.add(sp,sp.target);lights.push(sp);endWash[ti]={light:sp,base:260};
 }
 // warm key through a louvre frame: its bars throw broad bands of light and shadow across the floor (the structure-shaped key the reference has)
 {
  const kp=new T.Vector3(-8,16.6,-8),kt=new T.Vector3(2,0,3),key=new T.SpotLight(0xffd7a8,5200,0,.46,.7,2);
  key.position.copy(kp);key.target.position.copy(kt);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0004;key.shadow.camera.near=3;key.shadow.camera.far=60;arena.add(key,key.target);lights.push(key);
  const dir=kt.clone().sub(kp).normalize(),fr=new T.Group();fr.position.copy(kp).addScaledVector(dir,3.4);fr.lookAt(kt);arena.add(fr);
  const barG=keep(new T.BoxGeometry(9,.8,.16)),barM=std(0x222c3a,{roughness:.6,metalness:.6});
  for(let i=-3;i<=3;i++){const b=new T.Mesh(barG,barM);b.position.y=i*1.05;b.castShadow=true;b.receiveShadow=false;b.userData.part='louvre';fr.add(b)}
  overhead.push(fr);
 }
 for(let i=0;i<2;i++){const sp=new T.SpotLight(0xffffff,0,0,.55,.8,2);sp.position.set(i?9:-9,16.5,0);sp.target.position.set(0,0,0);arena.add(sp,sp.target);lights.push(sp);sweep.push(sp)}

 // ---- venue effects: read-only observers of match state ----
 const fx=(()=>{
  let last=null,startAt=null,scoreT=-99,scoreTeam=-1,wasActive=false;const tmp=new T.Color(),tmp2=new T.Color();
  const api={energy:0,crowd:1,
   roundStart(now=0){startAt=now},
   reaction(team=0,now=0){scoreTeam=team;scoreT=now},
   update(s,reduced=false,now=0){
    const sc=s?.score||[0,0];
    if(last){for(const i of [0,1])if(sc[i]>last[i]&&now-scoreT>.5){scoreTeam=i;scoreT=now}}
    last=[sc[0],sc[1]];
    const amp=reduced?.35:1,u=startAt===null?-1:(now-startAt)/L.sweepSeconds,sweepOn=u>=0&&u<=1;
    const sw=sweepOn?Math.sin(PI*u)*amp:0,ts=now-scoreT,flare=ts>=0&&ts<L.scoreSeconds?Math.min(1,ts/.08)*Math.exp(-ts*2.1)*amp:0;
    const env=[sweepOn?Math.exp(-(((u-.12)/.12)**2)):0,sweepOn?Math.exp(-(((u-.88)/.12)**2)):0];
    const flareCol=scoreTeam===1?crimC:cyanC;
    for(const ti of [0,1]){
     const boost=1+1.8*env[ti]*amp+2.4*flare*(ti===scoreTeam?1.4:1);
     for(const b of archMats[ti]){b.m.emissive.copy(b.color).lerp(flareCol,Math.min(1,flare*.9));b.m.emissiveIntensity=b.base*boost}
     tympMats[ti].color.setScalar(1+.8*env[ti]*amp+.9*flare);
     flashMats[ti].color.copy(flareCol);flashMats[ti].opacity=.5*flare;
     endWash[ti].light.intensity=endWash[ti].base*(1+1.2*env[ti]*amp+1.5*flare);
     for(const sm of spill[ti])sm.opacity=.13*(1+1.4*env[ti]*amp+1.8*flare*(ti===scoreTeam?1:.4));
    }
    const z1=-HZ+2*HZ*sstep(0,1,u),dir=scoreTeam===1?-1:1,z2=-dir*(HZ-4)+dir*2*(HZ-4)*(1-Math.exp(-ts*2.6)),useScore=flare>sw;
    const zt=useScore?z2:z1,strength=Math.max(sw,flare);
    tmp.copy(cyanC).lerp(crimC,Math.max(0,Math.min(1,u)));if(useScore)tmp.copy(flareCol);
    sweep.forEach((sp,i)=>{sp.color.copy(tmp);sp.intensity=520*strength;if(!reduced)sp.target.position.set((i?-1:1)*(5+3*Math.sin((useScore?ts:u*4)*3)),0,zt);else sp.target.position.set(0,0,0)});
    const active=sweepOn||flare>.01;
    if(active||wasActive){
     const a=aisle.mesh;for(let i=0;i<aisle.z.length;i++){const d=Math.abs(aisle.z[i]-zt)/6,bump=strength>0?Math.max(0,1-d*d):0;tmp2.copy(aisle.base).multiplyScalar(1+3.2*bump*strength+.8*flare);a.setColorAt(i,tmp2)}
     a.instanceColor.needsUpdate=true;
    }
    wasActive=active;
    api.crowd=1+.45*sw+.85*flare;api.energy=1.1*sw+1.3*flare;
   }};
  return api;
 })();
 return {layout:L,overhead,crowd,lights,fx,dispose(){for(const o of res)o.dispose?.()}};
}
