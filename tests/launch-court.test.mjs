import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildLaunchCourt,launchLayout,ringPoints} from '../src/launch-court.mjs';
import {MAPS} from '../src/sim.mjs';
const map=MAPS[0],surface=(type,color)=>new T.MeshStandardMaterial({color});
function build(){const arena=new T.Group(),built=buildLaunchCourt(T,{arena,map,colors:[0x59dfff,0xff5376],surface,ink:()=>{}});arena.updateMatrixWorld(true);return {arena,built}}
function boxes(root){const out=[];root.traverse(o=>{if(o.isInstancedMesh){const g=o.geometry;g.computeBoundingBox();const m=new T.Matrix4(),b=new T.Box3();for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);out.push({o,box:g.boundingBox.clone().applyMatrix4(m)})}}else if(o.isMesh){out.push({o,box:new T.Box3().setFromObject(o)})}});return out}
test('nothing but cover rises into the playable volume (collision stays fixed)',()=>{
 const {arena}=build(),eps=1e-3;
 for(const {o,box} of boxes(arena)){
  let p=o;while(p&&p.userData.part!=='cover'&&p!==arena)p=p.parent;if(p?.userData.part==='cover')continue;
  if(o.userData.part==='vault'){assert(box.min.y>=launchLayout(map).spring-eps,'vault stays overhead');continue}
  if(o.userData.part==='rib'){const L=launchLayout(map),pos=o.geometry.attributes.position,v=new T.Vector3();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);assert(v.y>=L.spring-eps||Math.abs(v.x)>=L.HX-L.rib.thick-eps,'rib legs hug the walls')}continue}
  if(o.userData.part==='stand'||o.userData.part==='concourse'){const pos=o.geometry.attributes.position,v=new T.Vector3();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);assert(!(Math.abs(v.x)<map.w-eps&&Math.abs(v.z)<map.d-eps&&v.y>.05),'ring slab vertex inside the court')}continue}
  const inX=box.min.x<map.w-eps&&box.max.x>-map.w+eps,inZ=box.min.z<map.d-eps&&box.max.z>-map.d+eps;
  assert(!(inX&&inZ&&box.max.y>.05&&box.min.y<7.1),`${o.userData.part} intrudes into the court: ${JSON.stringify(box.min)} ${JSON.stringify(box.max)}`);
 }
});
test('cover shells match the simulation footprints and heights exactly',()=>{
 const {arena}=build(),covers=arena.children.filter(o=>o.userData.part==='cover');
 assert.equal(covers.length,map.cover.length);
 map.cover.forEach(([x,z,w,d,h],i)=>{
  const g=covers.find(c=>c.userData.footprint.join()===[x,z,w,d,h].join());assert(g,'cover '+i);
  const b=new T.Box3().setFromObject(g);
  assert(b.min.x>=x-w/2-1e-3&&b.max.x<=x+w/2+1e-3,'x extent');
  assert(b.min.z>=z-d/2-1e-3&&b.max.z<=z+d/2+1e-3,'z extent');
  assert(b.max.y<=h+1e-3&&b.max.y>=h-.02,'top height matches collision height');
  assert(b.min.y>=-1e-3);
 });
});
test('barrier pads sit on the boundary plane without crossing it',()=>{
 const {arena}=build();let innerX=Infinity,innerZ=Infinity;
 for(const {o,box} of boxes(arena)){
  if(o.userData.part!=='barrier'||box.max.y<=.4)continue;
  const cx=(box.min.x+box.max.x)/2,cz=(box.min.z+box.max.z)/2;
  if(Math.abs(cx)>map.w)innerX=Math.min(innerX,Math.abs(cx)-(box.max.x-box.min.x)/2);
  if(Math.abs(cz)>map.d)innerZ=Math.min(innerZ,Math.abs(cz)-(box.max.z-box.min.z)/2);
 }
 assert(innerX>=map.w-1e-3&&innerX<map.w+.05,'sideline inner face at '+innerX);
 assert(innerZ>=map.d-1e-3&&innerZ<map.d+.05,'end inner face at '+innerZ);
});
test('roof reads as a few large ribs, and the roof set can be hidden for overview',()=>{
 const {arena,built}=build(),ribs=arena.children.filter(o=>o.userData.part==='rib');
 assert(ribs.length>=5&&ribs.length<=9,'rib count '+ribs.length);
 assert(built.overhead.length>=ribs.length+1);
 for(const o of built.overhead)assert(o.visible===true);
});
test('scoreboard is recessed behind the far-wall plane and sized as the hero element',()=>{
 const L=launchLayout(map);assert(L.board.z>L.HZ);assert(L.board.z<L.HZ+L.alcove.rec);assert(L.board.w>=24&&L.board.w<L.alcove.w);
});
test('crowd and seating stay outside the court, with team zones at both ends',()=>{
 const {built}=build();assert(built.crowd.length>400);
 for(const s of built.crowd)assert(Math.abs(s.x)>map.w||Math.abs(s.z)>map.d,'seat inside court');
 assert(built.crowd.some(s=>s.z<-map.d*.55)&&built.crowd.some(s=>s.z>map.d*.55));
});
test('ring sampling follows a rounded rectangle with outward unit normals',()=>{
 const pts=ringPoints(10,15,3,.6);assert(pts.length>100);
 for(const p of pts){assert(Math.abs(Math.hypot(p.nx,p.nz)-1)<1e-6);assert(Math.abs(p.x)<=10+1e-6&&Math.abs(p.z)<=15+1e-6)}
});
test('scoreboard sits inside the end arch opening',()=>{
 const L=launchLayout(map),A=L.alcove;
 assert(L.board.w<=A.w&&L.board.y-L.board.h/2>=A.y0-1e-6,'board within arch width, above the sill');
 assert(L.board.y+L.board.h/2<=A.spring+1e-6,'board stays in the rectangular part of the arch');
 assert(A.bands.length>=3&&A.bands.every(b=>b.ei>0),'nested luminous bands');
});
test('venue effects are read-only visual envelopes that start and end at rest',()=>{
 const {built}=build(),fx=built.fx,state={score:[0,0]};
 fx.update(state,false,0);assert.equal(fx.energy,0);
 fx.roundStart(1);fx.update(state,false,1+launchLayout(map).sweepSeconds/2);assert(fx.energy>.5,'sweep peaks mid-way');
 fx.update(state,false,1+launchLayout(map).sweepSeconds+.5);assert.equal(fx.energy,0,'sweep ends');
 state.score=[0,1];fx.update(state,false,20);fx.update(state,false,20.1);assert(fx.energy>.5,'score change triggers a reaction');
 fx.update(state,false,20+launchLayout(map).scoreSeconds+1);assert(fx.energy<.05,'reaction decays');
 assert.deepEqual(state,{score:[0,1]},'effects never write match state');
 fx.update(state,true,40);fx.reaction(1,40);fx.update(state,true,40.1);assert(fx.energy<1.5,'reduced motion damps the reaction');
});
test('aisle strips and crowd light pools stay outside the court',()=>{
 const {arena}=build();let aisles=0;
 arena.traverse(o=>{if(o.userData.part==='aisle'){aisles=o.count;for(const {box} of boxes(o.parent).filter(b=>b.o===o))assert(box.min.x>=map.w||box.min.z>=map.d||box.max.x<=-map.w||box.max.z<=-map.d)}});
 assert(aisles>20,'aisle treads exist');
});
