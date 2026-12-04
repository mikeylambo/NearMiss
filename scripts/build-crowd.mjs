// Bakes Quaternius CC0 "Ultimate Modular Men/Women" characters into a compact crowd atlas for the stands.
// Each model is posed procedurally (arms down / cheering / clapping), skinned to static geometry, simplified with
// meshoptimizer, and written as one binary (positions, normals, colours, jersey mask, indices) + JSON header.
// Usage: node scripts/build-crowd.mjs <dir with modular_men/ and modular_women/> public/crowd/crowd.bin
import fs from 'fs';import path from 'path';import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {MeshoptSimplifier} from 'meshoptimizer';
const [src,out]=process.argv.slice(2);
const PICK=['modular_men/Casual','modular_men/Casual2','modular_men/Beach','modular_men/Suit','modular_men/Worker','modular_men/Punk','modular_women/Casual','modular_women/Formal','modular_women/Punk','modular_women/Suit','modular_women/Worker','modular_women/Adventurer'];
const load=f=>new Promise((res,rej)=>{const b=fs.readFileSync(f);new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'',res,rej)});
const AXES=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(a=>new T.Vector3(...a));
await MeshoptSimplifier.ready;
function bestRotation(scene,bone,hand,score){// search local axis/angle that best satisfies a pose goal
 const base=bone.quaternion.clone();let best=null;
 for(const ax of AXES)for(let ang=.3;ang<=2.9;ang+=.1){bone.quaternion.copy(base).multiply(new T.Quaternion().setFromAxisAngle(ax,ang));scene.updateMatrixWorld(true);const s=score(hand.getWorldPosition(new T.Vector3()));if(!best||s>best.s)best={s,q:bone.quaternion.clone()}}
 bone.quaternion.copy(base);return best.q}
const variants=[];
for(const id of PICK){const g=await load(path.join(src,id+'.glb'));const scene=g.scene;scene.updateMatrixWorld(true);
 const bones={};scene.traverse(o=>{if(o.isBone)bones[o.name]=o});const B=n=>bones[n.replace('.','')];
 const head=B('Head').getWorldPosition(new T.Vector3()),hip=B('Hips').getWorldPosition(new T.Vector3());
 // Facing: model faces +Z in Quaternius exports. Goals are expressed in world space of the rest pose.
 const down={},up={},clap={};
 for(const s of ['L','R']){const ua=B('UpperArm.'+s),la=B('LowerArm.'+s),hand=B('Hand.'+s),side=Math.sign(hand.getWorldPosition(new T.Vector3()).x);
  down[s]=bestRotation(scene,ua,hand,p=>-Math.abs(p.y-(hip.y-.05))*1.2-Math.abs(p.x-side*.24)*2.2-Math.abs(p.z-.04)*1.5);
  up[s]=bestRotation(scene,ua,hand,p=>p.y-Math.abs(p.x-side*.35)*.8-Math.abs(p.z)*.8);
  clap[s]=bestRotation(scene,ua,hand,p=>-Math.abs(p.y-(head.y-.45))-Math.abs(p.x-side*.1)*1.2-Math.abs(p.z-.45)*1.2+(p.z>0?.2:0));}
 const poses={idle:down,cheer:up,clap};const out1={id,poses:{}};
 for(const [pname,rot] of Object.entries(poses)){const restore=[];for(const s of ['L','R']){const ua=B('UpperArm.'+s);restore.push([ua,ua.quaternion.clone()]);ua.quaternion.copy(rot[s])}
  if(pname==='clap')for(const s of ['L','R']){const la=B('LowerArm.'+s);restore.push([la,la.quaternion.clone()])}
  scene.updateMatrixWorld(true);const pos=[],col=[],jer=[],idx=[];let base=0;
  scene.traverse(o=>{if(!o.isSkinnedMesh&&!o.isMesh)return;o.skeleton?.update();const geo=o.geometry,mats=Array.isArray(o.material)?o.material:[o.material],ia=geo.index;const vcount=geo.attributes.position.count,v=new T.Vector3();
   const vmat=new Int16Array(vcount).fill(0);for(const gr of geo.groups)for(let k=gr.start;k<gr.start+gr.count;k++)vmat[ia.getX(k)]=gr.materialIndex;
   for(let i=0;i<vcount;i++){o.getVertexPosition?o.getVertexPosition(i,v):v.fromBufferAttribute(geo.attributes.position,i);v.applyMatrix4(o.matrixWorld);pos.push(v.x,v.y,v.z);const m=mats[vmat[i]]||mats[0],c=m.color||new T.Color(1,1,1);col.push(c.r,c.g,c.b);
    const nm=(m.name||'').toLowerCase(),isSkin=/skin|eye|brow|hair/.test(nm);jer.push(/_body$/i.test(o.name)&&!isSkin?1:0)}
   for(let k=0;k<ia.count;k++)idx.push(base+ia.getX(k));base+=vcount});
  for(const [b,q] of restore)b.quaternion.copy(q);
  // Weld + simplify to ~1/5 so 300 fans stay cheap.
  // Weld by position+material colour so seams don't freeze the simplifier, then simplify to ~20%.
  const key=new Map(),remap=new Uint32Array(pos.length/3);let wn=0;const WP=[],WC=[],WJ=[];
  for(let i=0;i<pos.length/3;i++){const k=[pos[i*3],pos[i*3+1],pos[i*3+2]].map(v=>Math.round(v*2000)).join(',')+'|'+col[i*3].toFixed(3)+col[i*3+1].toFixed(3);let w=key.get(k);if(w===undefined){w=wn++;key.set(k,w);WP.push(pos[i*3],pos[i*3+1],pos[i*3+2]);WC.push(col[i*3],col[i*3+1],col[i*3+2]);WJ.push(jer[i])}remap[i]=w}
  const I=new Uint32Array(idx.map(i=>remap[i])),P=new Float32Array(WP);const target=Math.floor(I.length*.22/3)*3;const [simp]=MeshoptSimplifier.simplify(I,P,3,target,.05);
  pos.length=0;pos.push(...WP);col.length=0;col.push(...WC);jer.length=0;jer.push(...WJ);
  out1.poses[pname]={pos:new Float32Array(pos),col:new Float32Array(col),jer:new Float32Array(jer),idx:simp}}
 variants.push(out1);console.log(id,Object.values(out1.poses).map(p=>p.idx.length/3).join('/'),'tris')}
// Compact: drop unreferenced vertices per pose, quantise colours to bytes.
const chunks=[],header={variants:[]};let off=0;const push=(arr)=>{const buf=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength);const pad=(4-(buf.length%4))%4;chunks.push(buf,Buffer.alloc(pad));const o=off;off+=buf.length+pad;return o};
for(const v of variants){const hv={id:v.id,poses:{}};for(const [pn,p] of Object.entries(v.poses)){const map=new Int32Array(p.pos.length/3).fill(-1),P=[],C=[],J=[];const I=new Uint16Array(p.idx.length);let n=0;
  for(let k=0;k<p.idx.length;k++){const i=p.idx[k];if(map[i]<0){map[i]=n++;P.push(p.pos[i*3],p.pos[i*3+1],p.pos[i*3+2]);C.push(Math.round(Math.min(1,Math.pow(p.col[i*3],1/2.2))*255),Math.round(Math.min(1,Math.pow(p.col[i*3+1],1/2.2))*255),Math.round(Math.min(1,Math.pow(p.col[i*3+2],1/2.2))*255));J.push(p.jer[i]?255:0)}I[k]=map[i]}
  hv.poses[pn]={count:n,index:I.length,pos:push(new Float32Array(P)),col:push(new Uint8Array(C)),jer:push(new Uint8Array(J)),idx:push(I)}}header.variants.push(hv)}
const hjson=Buffer.from(JSON.stringify(header));const hpad=(4-((hjson.length+4)%4))%4;const lenb=Buffer.alloc(4);lenb.writeUInt32LE(hjson.length+hpad);
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,Buffer.concat([lenb,hjson,Buffer.from(' '.repeat(hpad)),...chunks]));console.log('wrote',out,(fs.statSync(out).size/1024|0)+'KB');
