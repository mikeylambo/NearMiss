import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createVenueFx} from '../src/venue-fx.mjs';
import {venueSetFor} from '../src/venue-sets.mjs';
import {MAPS} from '../src/sim.mjs';
const surface=(t,c)=>new T.MeshStandardMaterial({color:c});
test('shared venue fx peaks mid-sweep, reacts to a score and never writes state',()=>{
 const m=new T.MeshStandardMaterial({color:0x222222,emissive:0x59dfff,emissiveIntensity:1}),fx=createVenueFx(T,{colors:[0x59dfff,0xff5376],ends:[{glow:[{m,base:1,color:new T.Color(0x59dfff)}],lights:[]},{glow:[],lights:[]}]});
 const s={score:[0,0]};fx.update(s,false,0);assert.equal(fx.energy,0);
 fx.roundStart(1);fx.update(s,false,2.3);assert(fx.energy>.5);fx.update(s,false,5);assert.equal(fx.energy,0);
 s.score=[1,0];fx.update(s,false,10);fx.update(s,false,10.1);assert(fx.energy>.5&&m.emissiveIntensity>1);
 assert.deepEqual(s,{score:[1,0]});
});
test('venue sets stay outside the court footprint or above the net',()=>{
 for(const [arch,idx,ceil] of [['yard',1,7.1],['sky',2,7.1],['rebound',3,7.1],['apex',4,10.5],['crossline',5,7.1]]){
  const map=MAPS[idx],arena=new T.Group(),set=venueSetFor(arch)(T,{arena,map,colors:[0x59dfff,0xff5376],surface});arena.updateMatrixWorld(true);
  arena.traverse(o=>{if(!o.isMesh&&!o.isInstancedMesh)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone();
   if(o.isInstancedMesh){const mm=new T.Matrix4(),bb=new T.Box3();let u=new T.Box3();for(let i=0;i<o.count;i++){o.getMatrixAt(i,mm);bb.copy(b).applyMatrix4(mm).applyMatrix4(o.matrixWorld);u.union(bb)}b.copy(u)}else b.applyMatrix4(o.matrixWorld);
   const inX=b.min.x<map.w-1e-3&&b.max.x>-map.w+1e-3,inZ=b.min.z<map.d-1e-3&&b.max.z>-map.d+1e-3;
   assert(!(inX&&inZ&&b.min.y<ceil-1e-3&&b.max.y>.06),arch+' '+o.userData.part+' intrudes');});
  assert(set.fx&&(idx<3||set.overhead.length>0));set.dispose();
 }
});
