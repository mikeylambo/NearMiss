import test from 'node:test';
import assert from 'node:assert/strict';
import {COURT_LOOKS,THROW_LOOKS,effectEnvelope,trailLength} from '../src/visuals.mjs';
test('court visual palettes are distinct and complete',()=>{assert.equal(COURT_LOOKS.length,6);assert.equal(new Set(COURT_LOOKS.map(x=>x.architecture)).size,6);for(const look of COURT_LOOKS)assert(Number.isFinite(look.floor)&&Number.isFinite(look.sky))});
test('all five throw visual profiles have finite bounded trails',()=>{assert.equal(THROW_LOOKS.length,5);for(let k=0;k<5;k++)for(const speed of [0,10,30,100]){const x=trailLength(k,speed,true);assert(x>=.12&&x<=3.1)}assert(trailLength(0,27,true)>trailLength(0,27));});
test('effect envelope fades and expands without negative values',()=>{assert.equal(effectEnvelope(0,1).alpha,1);assert.equal(effectEnvelope(1,1).alpha,0);assert(effectEnvelope(.5,1).scale>effectEnvelope(0,1).scale);assert.equal(effectEnvelope(2,1).alpha,0)});

// Exercises real Three.js scene construction without a WebGL context (runs in npm test).
import * as T from 'three';
import {SURFACES} from '../src/court-materials.mjs';
import {createVisuals} from '../src/visuals.mjs';
import {MAPS,createMatch,launchState} from '../src/sim.mjs';
import {athletePose} from '../src/pose.mjs';
test('all court scenes build and dispose owned net geometry',()=>{const scene=new T.Scene(),arena=new T.Group(),players=new T.Group(),projectiles=new T.Group(),v=createVisuals(T,scene,arena,players,projectiles,[0x59dfff,0xff5376],[0x143b57,0x621c3c]);let disposed=false,textureDisposed=false;
 for(let i=0;i<MAPS.length;i++){const l=v.makeCourt(MAPS[i],i);assert.equal(l,COURT_LOOKS[i]);assert(arena.children.some(o=>o.isInstancedMesh));const net=arena.children.find(o=>o.userData.courtNet);assert(net&&net.isLineSegments);const textured=[];arena.traverse(o=>{if(o.userData.surfaceGeometry)textured.push(o)});assert(textured.length>=1+MAPS[i].pads.length+MAPS[i].cover.length);assert(textured.every(o=>o.material.map?.isDataTexture&&o.material.bumpMap?.isDataTexture));if(i===0){net.geometry.addEventListener('dispose',()=>disposed=true);textured[0].material.map.addEventListener('dispose',()=>textureDisposed=true)}}
 assert(disposed);assert(textureDisposed);
 const s=createMatch({size:1});const a=s.player,mesh=v.model(a);v.updateAthlete(mesh,a,athletePose(a,0),0);assert.equal(mesh.root.position.z,a.z);
 for(let kind=0;kind<5;kind++){const b=launchState(s,a,kind),p=v.projectile(b);v.updateProjectile(p,b,1);assert(Number.isFinite(p.trail.scale.y))}
 const shot=launchState(s,a,0),first=v.projectile(shot);v.releaseProjectile(first);const reused=v.projectile(shot);assert.equal(reused,first);v.releaseProjectile(reused);
 v.burst('hit',{x:0,y:1,z:0});v.updateEffects(.03);v.resetEffects();assert(scene.children.length>1)
});
