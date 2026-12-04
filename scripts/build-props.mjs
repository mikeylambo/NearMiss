// Bakes selected Quaternius CC0 props (nature / cyberpunk packs) into one compact binary atlas.
// Each prop is flattened to a single static mesh with per-vertex colour (from its flat materials), its base
// moved to y=0, welded and indexed. Foliage colours are lifted toward the game's saturated stylised palette.
// Usage: node scripts/build-props.mjs <quaternius glb dir> public/props/props.bin
import fs from 'fs';import path from 'path';import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const [src,out]=process.argv.slice(2);
const PICK={palm1:'nature_pack/PalmTree_1',palm3:'nature_pack/PalmTree_3',palm4:'nature_pack/PalmTree_4',tree:'nature_pack/CommonTree_3',bush1:'nature_pack/Bush_1',bush2:'nature_pack/Bush_2',plant:'nature_pack/Plant_3',flowers:'nature_pack/Flowers',
 ac:'cyberpunk_pack/AC',acSide:'cyberpunk_pack/AC_Side',acStack:'cyberpunk_pack/AC_Stacked',antenna:'cyberpunk_pack/Antenna_1',dish:'cyberpunk_pack/Antenna_2',pole:'cyberpunk_pack/Light_Street_1',pipe:'cyberpunk_pack/Pipe_1'};
const load=f=>new Promise((res,rej)=>{const b=fs.readFileSync(f);new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'',res,rej)});
const lift=c=>{const h={};c.getHSL(h);if(h.h>.15&&h.h<.45)c.setHSL(h.h*.96+.01,Math.min(1,h.s*1.55),Math.min(.62,h.l*1.32));else if(h.l<.5)c.setHSL(h.h,Math.min(1,h.s*1.2),h.l*1.12);return c};
const props=[],chunks=[];let off=0;const push=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);const pad=(4-b.length%4)%4;const o=off;chunks.push(b,Buffer.alloc(pad));off+=b.length+pad;return {o,n:a.length}};
for(const [id,file] of Object.entries(PICK)){const g=await load(path.join(src,file+'.glb'));g.scene.updateMatrixWorld(true);const P=[],C=[];
 g.scene.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrixWorld);const mats=[].concat(o.material),pos=geo.attributes.position,groups=geo.groups.length?geo.groups:[{start:0,count:pos.count,materialIndex:0}];
  for(const gr of groups){const m=mats[gr.materialIndex]||mats[0],c=lift(m.color.clone().convertLinearToSRGB()),glow=/light|glass/i.test(m.name);for(let i=gr.start;i<gr.start+gr.count;i++){P.push(pos.getX(i),pos.getY(i),pos.getZ(i));C.push(c.r*255,c.g*255,c.b*255,glow?255:0)}}});
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,4));geo=mergeVertices(geo,1e-4);
 const bb=new T.Box3().setFromBufferAttribute(geo.attributes.position);const p=geo.attributes.position.array.slice();for(let i=1;i<p.length;i+=3)p[i]-=bb.min.y;
 const col=Uint8Array.from(geo.attributes.color.array,v=>Math.round(v)),idx=geo.attributes.position.count<65536?Uint16Array.from(geo.index.array):Uint32Array.from(geo.index.array);
 props.push({id,size:bb.getSize(new T.Vector3()).toArray().map(v=>+v.toFixed(3)),pos:push(Float32Array.from(p)),col:push(col),idx:{...push(idx),wide:idx instanceof Uint32Array}});console.log(id,geo.attributes.position.count,'verts',geo.index.count/3,'tris')}
const head=Buffer.from(JSON.stringify({props}));const hp=(4-(head.length+4)%4)%4;const len=Buffer.alloc(4);len.writeUInt32LE(head.length+hp);
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,Buffer.concat([len,head,Buffer.alloc(hp,32),...chunks]));console.log(out,fs.statSync(out).size,'bytes');
