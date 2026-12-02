import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {motionPlan,trackRole,clipTime,REQUIRED_CLIPS,inspectGLB} from './animation-plan.mjs';
import {releasePoint} from './body.mjs';
import {recolorForTeam} from './team-color.mjs';

const spineNames=['mixamorigSpine','mixamorigSpine1','mixamorigSpine2'];
const q=new T.Quaternion(),delta=new T.Quaternion(),parentQ=new T.Quaternion(),v=new T.Vector3(),e=new T.Euler();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function prepare(gltf){
 const names=new Set();let skinned=0;gltf.scene.traverse(o=>{names.add(o.name);if(o.isSkinnedMesh)skinned++});
 if(!skinned||!['root','mixamorigHips','mixamorigRightHand',...spineNames].every(n=>names.has(n)))throw Error('Expected a skinned Mesh2Motion humanoid, not an animation-only export.');
 const clips=new Map(gltf.animations.map(c=>[c.name,{duration:c.duration,tracks:c.tracks.map(t=>({name:t.name.slice(0,t.name.lastIndexOf('.')),role:trackRole(t.name),interp:t.createInterpolant()})).filter(t=>t.role!=='ignore')}]));
 const missing=REQUIRED_CLIPS.filter(n=>!clips.has(n));if(missing.length)throw Error('Missing clips: '+missing.join(', '));
 return {scene:gltf.scene,clips}
}
function disposeScene(scene){const geometries=new Set(),materials=new Set(),textures=new Set(),skeletons=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.isSkinnedMesh&&o.skeleton)skeletons.add(o.skeleton);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}});for(const s of skeletons)s.dispose();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose()}
export function disposeAthleteTemplate(template){if(template)disposeScene(template.scene)}
export async function loadAthlete(buffer){inspectGLB(buffer);const gltf=await new GLTFLoader().parseAsync(buffer,'');try{return prepare(gltf)}catch(e){disposeScene(gltf.scene);throw e}}
export function attachAthlete(template,root,teamColor){
 const holder=new T.Group(),model=clone(template.scene);holder.add(model);root.add(holder);
 const bones=new Map(),owned=new Set(),skeletons=new Set(),rest=new Map(),smoothed=new Map();
 model.traverse(o=>{
  if(o.isBone){bones.set(o.name,o);rest.set(o.name,{q:o.quaternion.clone(),p:o.position.clone()});smoothed.set(o.name,o.quaternion.clone())}
  if(o.isSkinnedMesh&&o.skeleton)skeletons.add(o.skeleton);
  if(o.isMesh){o.frustumCulled=false;const recolor=m=>{const c=recolorForTeam(T,m,teamColor,template.accent);owned.add(c);return c};o.material=Array.isArray(o.material)?o.material.map(recolor):recolor(o.material)}
 });
 const hips=bones.get('mixamorigHips'),hand=bones.get('mixamorigRightHand'),spines=spineNames.map(n=>bones.get(n));
 if(!hips||!hand||spines.some(x=>!x)){root.remove(holder);for(const m of owned)m.dispose();for(const s of skeletons)s.dispose();throw Error('Missing humanoid bones.')}
 const ball=new T.Mesh(new T.SphereGeometry(.22,20,12),new T.MeshStandardMaterial({color:teamColor,emissive:teamColor,emissiveIntensity:.35,roughness:.45}));holder.add(ball);
 const releaseMarker=new T.Mesh(new T.SphereGeometry(.065,10,8),new T.MeshBasicMaterial({color:0xffd89b,depthTest:false}));root.add(releaseMarker);releaseMarker.visible=false;
 let phase=0,first=true,lastBase='',lastMirror=null;
 function parentRotation(b){parentQ.identity();const chain=[];let p=b.parent;while(p&&p!==holder){chain.push(p);p=p.parent}for(let i=chain.length-1;i>=0;i--)parentQ.multiply(chain[i].quaternion);return parentQ}
 function update(a,dt,debug=false,authoritative=a){
  const plan=motionPlan(a,phase);phase+=Math.max(0,dt)*(plan.speed>1?clamp(plan.speed/4,.55,1.8):1);
  holder.scale.x=plan.mirrored?-1:1;
  const base=template.clips.get(plan.base)||template.clips.get('Fighting_Idle'),time=clipTime(base.duration,plan.progress,phase);
  const alpha=first||lastMirror!==plan.mirrored?1:1-Math.exp(-Math.max(0,dt)*(lastBase===plan.base?32:16));
  // Restore unlayered bone state every frame. Smoothing is stored separately from procedural offsets.
  for(const [name,b] of bones){b.quaternion.copy(smoothed.get(name));b.position.copy(rest.get(name).p)}
  for(const t of base.tracks){const b=bones.get(t.name);if(!b)continue;const value=t.interp.evaluate(time);if(t.role==='hips'){
    // This export's root converts local Z to world Y; suppress horizontal hip translation.
    b.position.z=rest.get(t.name).p.z+(value[2]-rest.get(t.name).p.z)*.65;
   }else{q.fromArray(value).normalize();const saved=smoothed.get(t.name);saved.slerp(q,alpha);b.quaternion.copy(saved)}}
  if(plan.action){const ac=template.clips.get(plan.action.clip);if(ac){const t=clipTime(ac.duration,plan.action.progress,phase,plan.action.seconds);for(const track of ac.tracks){if(track.role!=='throw'&&!(plan.action.mask==='both'&&track.role==='offhand'))continue;const b=bones.get(track.name);if(b)b.quaternion.slerp(q.fromArray(track.interp.evaluate(t)).normalize(),plan.action.weight)}}}
  // Apply body control in character axes rather than the unusual local bone axes of this export.
  const manual=a.evade>0?0:1,arch=(a.bend||0)*1.16*manual,lean=-(a.lean||0)*1.12*manual*(plan.mirrored?-1:1);
  for(const spine of spines){const p=parentRotation(spine);delta.setFromEuler(e.set(arch/3,0,lean/3));delta.premultiply(p.clone().invert()).multiply(p);spine.quaternion.premultiply(delta).normalize()}
  model.position.y=-(a.motionTime>0||a.evade>0?0:Math.max(0,(a.crouch||0)-.35)*.12);
  holder.updateWorldMatrix(true,true);hand.getWorldPosition(v);holder.worldToLocal(v);ball.position.copy(v);ball.visible=!!a.hold;
  // The gold point is the authoritative release origin; it exposes visual mismatch for later IK calibration.
  const origin=releasePoint(authoritative);root.worldToLocal(v.set(origin.x,origin.y,origin.z));releaseMarker.position.copy(v);releaseMarker.visible=debug;
  first=false;lastBase=plan.base;lastMirror=plan.mirrored;return plan.base
 }
 return {update,holder,ball,releaseMarker,dispose(){root.remove(holder,releaseMarker);for(const m of owned)m.dispose();for(const s of skeletons)s.dispose();ball.geometry.dispose();ball.material.dispose();releaseMarker.geometry.dispose();releaseMarker.material.dispose()}}
}
