import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {loadAthlete,attachAthlete} from '../src/skeletal-athlete.mjs';
import {createMatch,step} from '../src/sim.mjs';
const path=process.env.NEAR_MISS_RIG;
test('actual skinned GLB loads and follows gameplay poses',{skip:!path},async()=>{
 const bytes=await readFile(path),template=await loadAthlete(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 const s=createMatch({size:1}),a=s.player,root=new T.Group(),rig=attachAthlete(template,root,0x59dfff);
 for(const input of [{forward:1},{forward:1,slide:true,charging:.9},{throw:true},{crouch:1,lean:1},{shoulderSwitch:true},{dive:true}]){
  for(let i=0;i<50;i++){step(s,i===0?input:{...input,slide:false,throw:false,shoulderSwitch:false,dive:false});root.position.set(a.x,a.y,a.z);root.rotation.y=a.yaw;rig.update(a,1/120,true);root.updateMatrixWorld(true);rig.holder.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));assert(rig.ball.position.toArray().every(Number.isFinite));assert(rig.releaseMarker.position.toArray().every(Number.isFinite))}
 }
 rig.dispose();assert.equal(root.children.length,0)
});
