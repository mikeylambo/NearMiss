import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {inspectGLB} from '../src/animation-plan.mjs';

// Regression: the WebP-optimised athlete GLBs declare EXT_texture_webp as required. The preflight once rejected them, which silently
// dropped every player back to procedural characters (browser tests run in lite mode and did not notice).
const dir=new URL('../public/athletes/',import.meta.url);
test('every shipped athlete GLB passes the loader preflight',()=>{
 const files=readdirSync(dir).filter(f=>f.endsWith('.glb'));
 assert.equal(files.length,6);
 for(const f of files){const b=readFileSync(new URL(f,dir));const ab=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);const j=inspectGLB(ab);assert.ok(j.skins.length&&j.meshes.length,f)}
});
test('unsupported required extensions are still rejected',()=>{
 const json=Buffer.from(JSON.stringify({skins:[{}],meshes:[{}],extensionsRequired:['KHR_draco_mesh_compression']}));const pad=(4-json.length%4)%4;const jc=Buffer.concat([json,Buffer.alloc(pad,0x20)]);
 const h=Buffer.alloc(20);h.writeUInt32LE(0x46546c67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(20+jc.length,8);h.writeUInt32LE(jc.length,12);h.writeUInt32LE(0x4e4f534a,16);
 const b=Buffer.concat([h,jc]);assert.throws(()=>inspectGLB(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),/extension-dependent/);
});
