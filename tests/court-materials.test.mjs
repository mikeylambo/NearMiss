import test from 'node:test';
import assert from 'node:assert/strict';
import {SURFACES,surfaceTile} from '../src/court-materials.mjs';
test('six court surface identities are distinct with bounded physical parameters',()=>{assert.equal(SURFACES.length,6);assert.equal(new Set(SURFACES.map(s=>s.floor)).size,6);for(const s of SURFACES)assert(s.tile>0&&s.roughness>=0&&s.roughness<=1&&s.metalness>=0&&s.metalness<=1&&s.bump>0)});
test('surface tile data is deterministic, opaque and varied',()=>{for(const kind of new Set([...SURFACES.flatMap(s=>[s.floor,s.structure,s.cover]),'mesh'])){const a=surfaceTile(kind,64),b=surfaceTile(kind,64);assert.equal(a.albedo.length,64*64*4);assert.equal(a.height.length,a.albedo.length);assert.equal(a.albedo.join(','),b.albedo.join(','));const levels=new Set();for(let i=0;i<a.albedo.length;i+=4){assert.equal(a.albedo[i+3],255);assert.equal(a.height[i+3],255);levels.add(a.albedo[i])}assert(levels.size>4,kind)}});
test('venue floors differ in albedo and relief',()=>{const tiles=SURFACES.map(s=>surfaceTile(s.floor,64));assert.equal(new Set(tiles.map(t=>t.albedo.join(','))).size,6);assert.equal(new Set(tiles.map(t=>t.height.join(','))).size,6)});
