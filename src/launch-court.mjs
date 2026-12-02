// LAUNCH COURT environment art: an enclosed ribbed vault, a recessed far-wall scoreboard, curved raked seating,
// a continuous padded barrier and padded dodgeball cover. Everything here sits OUTSIDE the playable footprint;
// cover shells are built from map.cover and never exceed those footprints or heights (collision is unchanged).
const PI=Math.PI;
export function launchLayout(map){
 const W=map.w,D=map.d,HX=W+11,HZ=D+8;
 return {W,D,HX,HZ,spring:10,rise:9.5,
  rib:{step:8,depth:1.5,thick:.9},
  barrier:{t:.62,h:1.12,plinth:.3},
  alcove:{w:36,y0:4.6,y1:13.6,rec:2.4,frame:1.3},
  board:{w:30,h:7.5,y:9.1,z:HZ+2.4-.06},
  rail:{y:1.9},
  tier:{count:5,dx:1,dz:.8,riser:.46,r0:3,gap:1.55}};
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
  const g=new T.BoxGeometry(w,h,d),a=g.attributes.uv,dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;a.setXY(i,a.getX(i)*dims[f][0]/period,a.getY(i)*dims[f][1]/period)}
  return g;
 }
 // Plan-view slab (x,z) rising from y=0 to h. Optional hole and rounded pad bevel (bevel never grows the footprint).
 function slab(hx,hz,r,h,{hole,bevel=0,period=2}={}){
  const s=rrPath(new T.Shape(),hx,hz,r);if(hole)s.holes.push(rrPath(new T.Path(),hole.hx,hole.hz,hole.r));
  const g=new T.ExtrudeGeometry(s,bevel?{depth:h-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:4,curveSegments:8}:{depth:h,bevelEnabled:false,curveSegments:10});
  g.rotateX(-PI/2);if(bevel)g.translate(0,bevel,0);return uv(g,1/period,1/period);
 }
 // ---- materials: distinct values and responses per surface class ----
 const apronM=surface('concrete',0x2b3b4c,1,1,{roughness:.5,metalness:.12,bump:.01});
 const wallM=surface('corrugated',0x1d2c3d,1,1,{roughness:.6,metalness:.4,bump:.03});
 const shellM=surface('alloy',0x1a293b,1,1,{roughness:.55,metalness:.45,bump:.01});shellM.side=T.DoubleSide;
 const ribM=surface('alloy',0x425872,1,1,{roughness:.36,metalness:.7,bump:.012});
 const standM=surface('concrete',0x182433,1,1,{roughness:.92,metalness:.02,bump:.02});
 const plinthM=surface('rubber',0x0f141b,1,1,{roughness:.9,metalness:.02,bump:.02});
 const sidePadM=surface('cushion',0x4a6a8a,1,1,{roughness:.7,metalness:0,bump:.02});
 const teamPadM=[0,1].map(i=>surface('cushion',team(i,.8),1,1,{roughness:.66,metalness:0,bump:.02}));
 const housingM=std(0x0e141c,{roughness:.5,metalness:.5});
 const coverBaseM=surface('rubber',0x15181e,1,1,{roughness:.92,metalness:.02,bump:.02});
 const coverPadM=surface('cushion',0xe18a35,1,1,{roughness:.52,metalness:0,bump:.024});
 const postM=std(0x343b46,{roughness:.8,metalness:.05});

 // ---- hall floor, walls, vault ----
 add(plane(2*HX,2*HZ,4),apronM,0,-.04,0,'apron',{rx:-PI/2});
 for(const s of [-1,1])add(plane(2*HZ,SPR,4),wallM,s*HX,SPR/2,0,'wall',{ry:s>0?-PI/2:PI/2});
 // barrel vault shell (half cylinder along z), hidden in spectator overview
 {
  const g=new T.CylinderGeometry(1,1,1,64,1,true,PI/2,PI);uv(g,PI*HX*.7/4,2*HZ/4);
  const shell=add(g,shellM,0,SPR,0,'vault',{rx:PI/2,receive:false,over:true});shell.scale.set(HX,2*HZ,RISE);
 }
 // fewer, larger structural ribs: inverted-U arches that run down the walls as pilasters
 {
  const t=L.rib.thick,s=new T.Shape(),N=40;
  s.moveTo(HX,SPR);for(let i=1;i<=N;i++){const a=i/N*PI;s.lineTo(HX*Math.cos(a),SPR+RISE*Math.sin(a))}
  s.lineTo(-HX,0);s.lineTo(-HX+t,0);s.lineTo(-HX+t,SPR);
  for(let i=N-1;i>=0;i--){const a=i/N*PI;s.lineTo((HX-t)*Math.cos(a),SPR+(RISE-t)*Math.sin(a))}
  s.lineTo(HX-t,0);s.lineTo(HX,0);s.lineTo(HX,SPR);
  const g=uv(new T.ExtrudeGeometry(s,{depth:L.rib.depth,bevelEnabled:false,curveSegments:8}),1/2,1/2);g.translate(0,0,-L.rib.depth/2);keep(g);
  for(let z=-3*L.rib.step;z<=3*L.rib.step;z+=L.rib.step){const m=new T.Mesh(g,ribM);m.position.z=z;m.userData.part='rib';m.receiveShadow=false;arena.add(m);overhead.push(m)}
 }
 // ---- far walls: gable with a deeply recessed scoreboard alcove, team frame, pilasters and a team dado ----
 for(const e of [-1,1]){
  const ti=e>0?1:0,A=L.alcove,ow=A.w/2,yc=(A.y0+A.y1)/2,H=A.y1-A.y0,T_=A.frame,grp=new T.Group();
  grp.position.set(0,0,e*HZ);grp.rotation.y=e>0?PI:0;arena.add(grp);
  const sh=new T.Shape();sh.moveTo(-HX,0);sh.lineTo(HX,0);sh.lineTo(HX,SPR);
  for(let i=1;i<=48;i++){const a=i/48*PI;sh.lineTo(HX*Math.cos(a),SPR+RISE*Math.sin(a))}
  sh.lineTo(-HX,0);
  const hp=new T.Path();hp.moveTo(-ow,A.y0);hp.lineTo(ow,A.y0);hp.lineTo(ow,A.y1);hp.lineTo(-ow,A.y1);hp.lineTo(-ow,A.y0);sh.holes.push(hp);
  add(uv(new T.ShapeGeometry(sh,24),1/4,1/4),wallM,0,0,0,'wall',{parent:grp,receive:false});
  const backM=std(0x0c1828,{roughness:.8,metalness:.1,emissive:0x102a44,emissiveIntensity:.8}),liningM=std(0x101b29,{roughness:.7,metalness:.2});
  add(new T.PlaneGeometry(A.w,H),backM,0,yc,-A.rec,'alcove',{parent:grp,receive:false});
  add(new T.PlaneGeometry(A.rec,H),liningM,-ow,yc,-A.rec/2,'alcove',{parent:grp,ry:PI/2});
  add(new T.PlaneGeometry(A.rec,H),liningM,ow,yc,-A.rec/2,'alcove',{parent:grp,ry:-PI/2});
  add(new T.PlaneGeometry(A.w,A.rec),liningM,0,A.y1,-A.rec/2,'alcove',{parent:grp,rx:PI/2});
  add(new T.PlaneGeometry(A.w,A.rec),liningM,0,A.y0,-A.rec/2,'alcove',{parent:grp,rx:-PI/2});
  const frameM=std(team(ti,.5),{roughness:.5,metalness:.15,emissive:team(ti,.5),emissiveIntensity:.1});
  add(box(A.w+2*T_,T_,.7),frameM,0,A.y1+T_/2,.35,'frame',{parent:grp});
  add(box(A.w+2*T_,T_,.7),frameM,0,A.y0-T_/2,.35,'frame',{parent:grp});
  add(box(T_,H,.7),frameM,-(ow+T_/2),yc,.35,'frame',{parent:grp});
  add(box(T_,H,.7),frameM,ow+T_/2,yc,.35,'frame',{parent:grp});
  for(const s of [-1,1])add(box(2.2,11,.8),ribM,s*(ow+T_+2.3),5.5,.4,'pilaster',{parent:grp});
  add(box(2*HX,3.4,.25),std(team(ti,.4),{roughness:.7,metalness:.05}),0,1.7,.125,'dado',{parent:grp});
 }
 // team banners on the side walls, between ribs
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
  // plinth ring: rubber base under the pads
  for(const s of [-1,1]){
   add(box(B.t+.06,B.plinth,2*(D+B.t),1.5),plinthM,s*(W+(B.t+.06)/2),B.plinth/2,0,'barrier');
   add(box(2*W,B.plinth,B.t+.06,1.5),plinthM,0,B.plinth/2,s*(D+(B.t+.06)/2),'barrier');
  }
  const seg=(cx,cz,hx,hz,m)=>add(slab(hx,hz,.14,padH,{bevel:bt,period:1.2}),m,cx,B.plinth,cz,'barrier',{cast:false});
  const sideLen=2*(D+B.t),n=3,L1=sideLen/n;
  for(const s of [-1,1]){
   for(let i=0;i<n;i++)seg(s*(W+B.t/2),-(D+B.t)+L1*(i+.5),B.t/2-.01,L1/2-.02,sidePadM);
   const m=teamPadM[s>0?1:0];
   for(const q of [-1,1])seg(q*W/2,s*(D+B.t/2),W/2-.02,B.t/2-.01,m);
  }
  // LED board housing above the sideline barrier (ad boards float on it) + continuous cap ledge
  const len=Math.min(D*1.35,24);
  for(const s of [-1,1]){
   add(box(.1,1.65,len+.4),housingM,s*(W+.6),B.h+.825,0,'housing');
   add(box(.5,.1,sideLen),housingM,s*(W+.31),B.h+.05,0,'housing');
  }
 }
 // ---- curved raked lower seating: nested rounded-rectangle tiers ----
 {
  const Tn=L.tier,tiers=[];
  for(let k=0;k<Tn.count;k++){
   const ix=W+Tn.gap+k*Tn.dx,iz=D+Tn.gap+k*Tn.dz,ox=ix+Tn.dx,oz=iz+Tn.dz,ri=Tn.r0+k*Tn.dx,ro=ri+Tn.dx,top=(k+1)*Tn.riser;
   tiers.push({ix,iz,ox,oz,ri,ro,top});
   add(slab(ox,oz,ro,top,{hole:{hx:ix,hz:iz,r:ri},period:2}),standM,0,0,0,'stand');
  }
  const last=tiers[tiers.length-1];
  add(slab(HX,HZ,0,last.top,{hole:{hx:last.ox,hz:last.oz,r:last.ro},period:3}),standM,0,0,0,'concourse');
  const seatG=keep(new T.BoxGeometry(.44,.30,.38)),backG=keep(new T.BoxGeometry(.44,.46,.07)),sm=std(0xffffff,{roughness:.78,metalness:0});
  const pts=[];
  tiers.forEach((t,k)=>{for(const p of ringPoints(t.ix+Tn.dx*.5,t.iz+Tn.dz*.5,t.ri+Tn.dx*.5,.62))pts.push({...p,y:t.top,k})});
  const seats=new T.InstancedMesh(seatG,sm,pts.length),backs=new T.InstancedMesh(backG,sm,pts.length),dummy=new T.Object3D(),c=new T.Color();
  pts.forEach((p,i)=>{
   const zone=p.z<-D*.55?0:p.z>D*.55?1:-1,yaw=Math.atan2(p.nx,p.nz);
   dummy.rotation.set(0,yaw,0);dummy.position.set(p.x,p.y+.15,p.z);dummy.updateMatrix();seats.setMatrixAt(i,dummy.matrix);
   dummy.position.set(p.x+p.nx*.19,p.y+.36,p.z+p.nz*.19);dummy.updateMatrix();backs.setMatrixAt(i,dummy.matrix);
   c.setHex(zone<0?0x1f2f43:team(zone,.3));seats.setColorAt(i,c);backs.setColorAt(i,c);
   if(hash(i,p.k)<.6){const base=zone<0?0x3f566f:team(zone,.46),v=.7+hash(i,9)*.3;crowd.push({x:p.x,y:p.y+.49,z:p.z,phase:crowd.length*2.39996,c:new T.Color(base).multiplyScalar(v).getHex()})}
  });
  for(const m of [seats,backs]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();m.userData.part='seat';arena.add(m)}
  res.push(seats,backs);
 }
 // ---- padded dodgeball cover: rubber base, quilted pad body, round corner posts, team-facing stripes ----
 map.cover.forEach(([x,z,w,d,h],idx)=>{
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
  for(const sz of [-1,1]){
   const sM=std(team(sz>0?1:0,.85),{roughness:.6,metalness:0,emissive:team(sz>0?1:0,.85),emissiveIntensity:.08});
   add(new T.BoxGeometry(w*.72,.17,.014),sM,0,base+H*.52,sz*((d-.12)/2+.006),'cover-stripe',{parent:g});
  }
 });
 // ---- lighting: a few hung spots light the court; stands and walls stay darker ----
 const lights=[];
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const px=sx*6.5,pz=sz*10,py=16.3,yTop=SPR+RISE*Math.sqrt(1-(px/HX)**2);
  const spot=new T.SpotLight(0xf3f7ff,150,0,.95,.95,2);spot.position.set(px,py,pz);spot.target.position.set(px*.35,0,pz*.8);arena.add(spot,spot.target);lights.push(spot);
  const can=add(new T.CylinderGeometry(.4,.34,.9,16),housingM,px,py+.35,pz,'fixture',{receive:false,over:true});
  const lens=add(new T.CylinderGeometry(.3,.3,.05,16),std(0xffffff,{emissive:0xffffff,emissiveIntensity:1.1}),px,py-.12,pz,'fixture',{receive:false,over:true});
  const rod=add(new T.CylinderGeometry(.05,.05,yTop-py-.8,8),housingM,px,py+.8+(yTop-py-.8)/2,pz,'fixture',{receive:false,over:true});
  void can;void lens;void rod;
 }
 return {layout:L,overhead,crowd,lights,dispose(){for(const o of res)o.dispose?.()}};
}
