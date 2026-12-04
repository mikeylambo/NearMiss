// Venue set dressing: Quaternius CC0 props (palms, shrubs, rooftop AC units, antennas, light poles), baked by
// scripts/build-props.mjs into public/props/props.bin. One InstancedMesh per prop, flat-shaded toon so they sit in the
// same cel look as the athletes and the ink outline pass draws their silhouettes. Layouts are per venue and stay
// outside the court envelope (|x| > w+1.5 or |z| > d+1.5), so collision and play are untouched.
let atlasPromise=null;
export function loadPropAtlas(){
 if(atlasPromise)return atlasPromise;
 const base=(typeof import.meta!=='undefined'&&import.meta.env&&import.meta.env.BASE_URL)||'/';
 atlasPromise=fetch(base+'props/props.bin').then(r=>{if(!r.ok)throw new Error('props '+r.status);return r.arrayBuffer()}).then(buf=>{const len=new DataView(buf).getUint32(0,true),header=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,len)));return {buf,header,data:4+len}}).catch(e=>{console.warn('props',e);return null});
 return atlasPromise;
}
function hash(i,k=0){const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)}
const PI=Math.PI;
// Pure layout so it can be tested: [{id,x,y,z,ry,s}]
export function propLayout(architecture,map){
 const W=map.w,D=map.d,out=[];let n=0;const add=(id,x,z,s=1,y=0,ry=null)=>{out.push({id,x,y,z,s:s*(.92+hash(n,4)*.16),ry:ry??hash(n,6)*PI*2});n++};
 if(architecture==='apex'){// beach-club rooftop: palm groves down both flanks and behind the foam pits
  const palms=['palm1','palm3','palm4'];
  for(const sx of [-1,1]){for(let z=-D+1;z<=D-1;z+=5.5){add(palms[n%3],sx*(W+6.4+hash(n,1)*1.4),z+(hash(n,2)-.5)*1.6,1.45);add(n%2?'bush1':'bush2',sx*(W+4.4),z+2.4,1.1);add('flowers',sx*(W+3.6),z+.8+hash(n,3),1.3)}
   for(const sz of [-1,1]){add(palms[n%3],sx*(W+8.5),sz*(D+5),1.7);add('palm1',sx*(W+7),sz*(D+9.5),1.55);add('bush1',sx*(W+6.2),sz*(D+3.2),1.2)}}
 }else if(architecture==='crossline'){// grand hotel lobby: potted palms and planters along the flanks and at the stair feet
  for(const sx of [-1,1]){for(let z=-D+3;z<=D-3;z+=7){add('palm4',sx*(W+2.8),z,1.25);add('plant',sx*(W+2.8),z+3.5,1.2)}
   for(const sz of [-1,1])add('palm3',sx*(W-1.5),sz*(D+12.8),1.4)}
 }else if(architecture==='sky'){// working rooftop: AC plant, stacked units, antennas and a dish or two
  const kit=['ac','acSide','acStack','ac'];
  for(const sx of [-1,1]){for(let z=-D+2;z<=D-2;z+=4.2){add(kit[n%4],sx*(W+4.2+hash(n,1)*2.2),z,1.6,0,sx>0?PI*1.5:PI*.5)}
   add('dish',sx*(W+6.5),-D*.35,2.2,0,sx>0?PI:0);add('antenna',sx*(W+7.4),D*.4,2.6);add('antenna',sx*(W+7),-D*.75,2.2)}
 }else if(architecture==='yard'){// freight yard: tall industrial light poles marching down both sides
  for(const sx of [-1,1])for(let z=-D+2;z<=D-2;z+=8)add('pole',sx*(W+2.6),z,2.4,0,sx>0?PI*1.5:PI*.5);
 }else if(architecture==='rebound'){// parking deck: rooftop plant outside the open sides
  for(const sx of [-1,1])for(let z=-D+3;z<=D-3;z+=6)add(n%2?'acSide':'ac',sx*(W+3.6),z,1.5,0,sx>0?PI*1.5:PI*.5);
 }
 return out;
}
export function buildProps(T,atlas,list,{toonRamp}={}){
 const {buf,header,data}=atlas,group=new T.Group(),resources=[];
 const mat=new T.MeshToonMaterial({vertexColors:true,gradientMap:toonRamp||null});
 mat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float glow;\nvarying float vGlow;').replace('#include <color_vertex>','#include <color_vertex>\nvGlow=glow;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vGlow*1.8;')};
 mat.customProgramCacheKey=()=>'props-glow';resources.push(mat);
 const byId=new Map(header.props.map(p=>[p.id,p])),groups=new Map();
 for(const it of list){if(!byId.has(it.id))continue;if(!groups.has(it.id))groups.set(it.id,[]);groups.get(it.id).push(it)}
 const o=new T.Object3D();
 for(const [id,items] of groups){const p=byId.get(id),g=new T.BufferGeometry(),vc=p.pos.n/3;
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(buf,data+p.pos.o,p.pos.n),3));
  const c4=new Uint8Array(buf,data+p.col.o,p.col.n),rgb=new Uint8Array(vc*3),gl=new Float32Array(vc);for(let i=0;i<vc;i++){rgb[i*3]=c4[i*4];rgb[i*3+1]=c4[i*4+1];rgb[i*3+2]=c4[i*4+2];gl[i]=c4[i*4+3]/255}
  g.setAttribute('color',new T.BufferAttribute(rgb,3,true));g.setAttribute('glow',new T.BufferAttribute(gl,1));
  g.setIndex(new T.BufferAttribute(p.idx.wide?new Uint32Array(buf,data+p.idx.o,p.idx.n):new Uint16Array(buf,data+p.idx.o,p.idx.n),1));
  const flat=g.toNonIndexed();g.dispose();flat.computeVertexNormals();flat.computeBoundingSphere();resources.push(flat);
  const m=new T.InstancedMesh(flat,mat,items.length);m.castShadow=true;m.receiveShadow=true;
  items.forEach((it,i)=>{o.position.set(it.x,it.y||0,it.z);o.rotation.set(0,it.ry||0,0);o.scale.setScalar(it.s||1);o.updateMatrix();m.setMatrixAt(i,o.matrix)});
  m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();m.userData.part='prop-'+id;group.add(m);resources.push(m)}
 return {group,update(){},dispose(){for(const r of resources)r.dispose?.()}};
}
