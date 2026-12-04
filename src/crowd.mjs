// Real stadium crowd: Quaternius CC0 people (baked by scripts/build-crowd.mjs into public/crowd/crowd.bin).
// 12 body variants x 3 poses (idle, cheer, clap). Each variant/pose is one InstancedMesh; a fan lives in the same slot of
// all three and is shown in exactly one, so switching pose is just moving a matrix. Jerseys take the instance colour
// (team colours in home sections), skin/hair keep their own.
let atlasPromise=null;
export function loadCrowdAtlas(){
 if(atlasPromise)return atlasPromise;
 const base=(typeof import.meta!=='undefined'&&import.meta.env&&import.meta.env.BASE_URL)||'/';
 atlasPromise=fetch(base+'crowd/crowd.bin').then(r=>{if(!r.ok)throw new Error('crowd '+r.status);return r.arrayBuffer()}).then(buf=>{const len=new DataView(buf).getUint32(0,true),header=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,len)));return {buf,header,data:4+len}}).catch(()=>null);
 return atlasPromise;
}
const POSES=['idle','cheer','clap'];
function hash(i,k=0){const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)}
export function buildCrowd(T,atlas,seats,{toonRamp,feetOffset=.56,height=1.72}={}){
 const {buf,header,data}=atlas,group=new T.Group(),resources=[];
 const mat=new T.MeshToonMaterial({vertexColors:true,gradientMap:toonRamp||null});
 mat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float jersey;').replace('#include <color_vertex>','vColor.rgb=color.rgb;\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb=mix(vColor.rgb,instanceColor.rgb,jersey);\n#endif')};
 mat.customProgramCacheKey=()=>'crowd-jersey';resources.push(mat);
 const V=header.variants.length,byVariant=Array.from({length:V},()=>[]);
 seats.forEach((s,i)=>{const v=Math.floor(hash(i,3)*V)%V;s.variant=v;s.slot=byVariant[v].length;byVariant[v].push(i);s.pose=0;s.next=hash(i,5)*3;s.col=new T.Color(s.c??0xffffff)})
 const meshes=[];// meshes[v][p]
 for(let v=0;v<V;v++){meshes[v]=[];const count=byVariant[v].length;for(let p=0;p<POSES.length;p++){const e=header.variants[v].poses[POSES[p]],g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(buf,data+e.pos,e.count*3),3));g.setAttribute('color',new T.BufferAttribute(new Uint8Array(buf,data+e.col,e.count*3),3,true));
   const jer=new Uint8Array(buf,data+e.jer,e.count),jf=new Float32Array(e.count);for(let k=0;k<e.count;k++)jf[k]=jer[k]/255;g.setAttribute('jersey',new T.BufferAttribute(jf,1));
   g.setIndex(new T.BufferAttribute(new Uint16Array(buf,data+e.idx,e.index),1));g.computeVertexNormals();g.computeBoundingBox();resources.push(g);
   const m=new T.InstancedMesh(g,mat,Math.max(1,count));m.count=count;m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;
   const c=new T.Color();byVariant[v].forEach((si,slot)=>m.setColorAt(slot,c.set(seats[si].c??0xffffff)));if(m.instanceColor)m.instanceColor.needsUpdate=true;
   group.add(m);meshes[v][p]=m}}
 // Normalise height from the baked bounds (models are ~1.87 m).
 const bb=meshes[0][0].geometry.boundingBox,scale=height/Math.max(.1,bb.max.y-bb.min.y),foot=bb.min.y;
 const o=new T.Object3D();
 function place(s,time,energy,reduced){const bob=reduced?0:Math.abs(Math.sin(time*(3+energy*4)+s.phase))*(.02+energy*.12)*(s.pose?1:.4);
  o.position.set(s.x,s.y-feetOffset-foot*scale+bob,s.z);o.rotation.set(0,Math.atan2(-s.x*.55,-s.z)+(hash(s.phase,9)-.5)*.5,0);o.scale.setScalar(scale*(.94+hash(s.phase,7)*.1));o.updateMatrix();return o.matrix}
 function update(time,energy=0,reduced=false){
  // Each fan is written once, into the mesh of its current pose; meshes draw only their live instances (no zero-scale
  // instances), so the crowd costs one body per fan on the GPU rather than one per pose.
  for(let v=0;v<meshes.length;v++){const row=meshes[v],n=row.map(()=>0);
   for(const i of byVariant[v]){const s=seats[i];if(s.thin)continue;
    if(!reduced&&time>=s.next){const hype=Math.min(1,energy);s.pose=hash(i+time*.37,1)<.2+hype*.65?(hash(i+time,2)<.55?1:2):0;s.next=time+.6+hash(i,time)*1.8*(1.2-hype)}
    const m=row[s.pose],k=n[s.pose]++;m.setMatrixAt(k,place(s,time,energy,reduced));m.setColorAt(k,s.col)}
   row.forEach((m,p)=>{m.count=n[p];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true})}}
 update(0,0,true);
 return {group,update,setDensity(d){seats.forEach((s,i)=>{s.thin=hash(i,11)>d});update(0,0,true)},dispose(){for(const r of resources)r.dispose();for(const row of meshes)for(const m of row)m.dispose?.()}}
}
