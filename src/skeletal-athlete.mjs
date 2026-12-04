import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {motionPlan,trackRole,clipTime,REQUIRED_CLIPS,inspectGLB} from './animation-plan.mjs';
import {releasePoint} from './body.mjs';
import {recolorForTeam} from './team-color.mjs';
import {ballMaterial} from './ball-look.mjs';
// Team rim light (fresnel) layered on every athlete material: separates athletes from busy arenas and carries team identity,
// the way the key art does. Composes with any existing onBeforeCompile (team accent recolour).
function addRim(T,m,hex,strength=.55){const prev=m.onBeforeCompile,u={rimColor:{value:new T.Color(hex)},rimStrength:{value:strength}};m.userData.rim=u;m.onBeforeCompile=(sh,r)=>{prev?.call(m,sh,r);Object.assign(sh.uniforms,u);sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 rimColor;uniform float rimStrength;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float rimF=pow(1.0-clamp(dot(normalize(normal),normalize(vViewPosition)),0.0,1.0),2.6);totalEmissiveRadiance+=rimColor*rimF*rimStrength;}')};m.customProgramCacheKey=()=>'rim:'+(prev?prev.toString().length:0);m.needsUpdate=true;return m}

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
  if(o.isMesh){o.frustumCulled=false;const recolor=m=>{const c=addRim(T,recolorForTeam(T,m,teamColor,template.accent),teamColor);owned.add(c);return c};o.material=Array.isArray(o.material)?o.material.map(recolor):recolor(o.material)}
 });
 const hips=bones.get('mixamorigHips'),hand=bones.get('mixamorigRightHand'),spines=spineNames.map(n=>bones.get(n));
 if(!hips||!hand||spines.some(x=>!x)){root.remove(holder);for(const m of owned)m.dispose();for(const s of skeletons)s.dispose();throw Error('Missing humanoid bones.')}
 const ball=new T.Mesh(new T.SphereGeometry(.13,24,16),ballMaterial(T,teamColor));holder.add(ball);
 const releaseMarker=new T.Mesh(new T.SphereGeometry(.065,10,8),new T.MeshBasicMaterial({color:0xffd89b,depthTest:false}));root.add(releaseMarker);releaseMarker.visible=false;
 let phase=0,cycle=0,first=true,lastBase='',lastMirror=null,warpS=0,twistS=0,pitchS=0,ground=0;
 holder.rotation.order='YXZ';
 const feet=['mixamorigLeftToeBase','mixamorigRightToeBase','mixamorigLeftFoot','mixamorigRightFoot'].map(n=>bones.get(n)).filter(Boolean);
 // Bind-pose clearance of each foot bone above the sole (toe ~4 cm, ankle ~10 cm) so grounding plants soles, not joints.
 const soleRest=new Map();holder.updateWorldMatrix(true,true);for(const b of feet){b.getWorldPosition(v);holder.worldToLocal(v);soleRest.set(b,v.y)}
 const aimLean=new T.Quaternion(),warpQ=new T.Quaternion(),warpInv=new T.Quaternion(),twistQ=new T.Quaternion(),upAxis=new T.Vector3(0,1,0);
 const arms=[['mixamorigLeftArm','mixamorigLeftForeArm',1],['mixamorigRightArm','mixamorigRightForeArm',-1]].map(([u,f,s])=>[bones.get(u),bones.get(f),s]).filter(([u,f])=>u&&f);
 const cw=new T.Quaternion(),cp=new T.Quaternion(),cd=new T.Quaternion(),hq=new T.Quaternion(),yAxis=new T.Vector3(0,1,0),cur=new T.Vector3(),want=new T.Vector3();
 function aimBone(b,dir,w){b.getWorldQuaternion(cw);cur.copy(yAxis).applyQuaternion(cw);want.copy(dir).applyQuaternion(hq).normalize();cd.setFromUnitVectors(cur,want);cw.premultiply(cd);b.parent.getWorldQuaternion(cp);cp.invert().multiply(cw);b.quaternion.slerp(cp,w);b.updateWorldMatrix(false,true)}
 function celebrate(w,t){holder.updateWorldMatrix(true,true);holder.getWorldQuaternion(hq);const mirror=holder.scale.x<0?-1:1;
  for(const [up,fore,side] of arms){const pump=Math.max(0,Math.sin(t*7.5+(side>0?0:.9)));aimBone(up,want.set(side*mirror*(.42-pump*.12),1,.12),w);aimBone(fore,v.set(side*mirror*(.1+.25*(1-pump)),1,.35*(1-pump)),w)}}
 function parentRotation(b){parentQ.identity();const chain=[];let p=b.parent;while(p&&p!==holder){chain.push(p);p=p.parent}for(let i=chain.length-1;i>=0;i--)parentQ.multiply(chain[i].quaternion);return parentQ}
 function update(a,dt,debug=false,authoritative=a){
  dt=Math.max(0,dt);const plan=motionPlan(a,phase);phase+=dt;
  holder.scale.x=plan.mirrored?-1:1;
  const base=template.clips.get(plan.base)||template.clips.get('Fighting_Idle');
  // Normalised cycle keeps the stride phase when switching between jog and sprint of different lengths.
  if(base.duration>0)cycle=(cycle+dt*plan.rate/base.duration)%1;
  const time=Number.isFinite(plan.progress)?clipTime(base.duration,plan.progress,0):(plan.reverse?1-cycle:cycle)*base.duration;
  const alpha=first||lastMirror!==plan.mirrored?1:1-Math.exp(-dt*(lastBase===plan.base?32:14));
  // Restore unlayered bone state every frame. Smoothing is stored separately from procedural offsets.
  for(const [name,b] of bones){b.quaternion.copy(smoothed.get(name));b.position.copy(rest.get(name).p)}
  for(const t of base.tracks){const b=bones.get(t.name);if(!b)continue;const value=t.interp.evaluate(time);if(t.role==='hips'){
    // This export's root converts local Z to world Y. Keep the full vertical hip motion (crouch, slide, landing) so feet stay planted;
    // horizontal hip travel stays stripped because the simulation owns translation.
    const z=rest.get(t.name).p.z+(value[2]-rest.get(t.name).p.z);b.userData.hz=first?z:b.userData.hz+(z-b.userData.hz)*alpha;b.position.z=b.userData.hz;
   }else{q.fromArray(value).normalize();const saved=smoothed.get(t.name);saved.slerp(q,alpha);b.quaternion.copy(saved)}}
  if(plan.action){const ac=template.clips.get(plan.action.clip);if(ac){const t=clipTime(ac.duration,plan.action.progress,phase,plan.action.seconds);for(const track of ac.tracks){if(track.role!=='throw'&&!(plan.action.mask==='both'&&track.role==='offhand'))continue;const b=bones.get(track.name);if(b)b.quaternion.slerp(q.fromArray(track.interp.evaluate(t)).normalize(),plan.action.weight)}}}
  // Orientation warping: legs face travel, spine counter-rotates toward the aim line. Smoothed so direction changes never snap.
  const k=first?1:1-Math.exp(-dt*12);warpS+=(plan.warp-warpS)*k;twistS+=(plan.twist-twistS)*k;pitchS+=(plan.pitch-pitchS)*(first?1:1-Math.exp(-dt*(plan.pitch>pitchS?22:9)));
  holder.rotation.set(pitchS,warpS,0);
  const sp=Math.sin(Math.min(pitchS,Math.PI/2));holder.position.set(-Math.sin(warpS)*.78*sp,.16*sp,-Math.cos(warpS)*.78*sp);
  const mirror=plan.mirrored?-1:1,wm=warpS*mirror,manual=a.evade>0||pitchS>.2?0:1,arch=(a.bend||0)*1.16*manual,lean=-(a.lean||0)*1.12*manual*mirror;
  warpQ.setFromAxisAngle(upAxis,wm);warpInv.copy(warpQ).invert();aimLean.setFromEuler(e.set(arch/3,0,lean/3));aimLean.premultiply(warpInv).multiply(warpQ);twistQ.setFromAxisAngle(upAxis,twistS*mirror/3);
  for(const spine of spines){const p=parentRotation(spine);delta.copy(twistQ).multiply(aimLean);delta.premultiply(p.clone().invert()).multiply(p);spine.quaternion.premultiply(delta).normalize()}
  // Victory celebration (a.celebrate 0..1): both arms driven overhead with a fist-pump, layered on whatever clip is playing.
  if(a.celebrate>0)celebrate(a.celebrate,a.celebrateTime||0);
  // Foot grounding: plant the lowest sole on the support surface while grounded (absorbs per-athlete proportion differences).
  model.position.y=0;holder.updateWorldMatrix(true,true);
  const grounded=a.y-(a.groundY||0)<.06&&pitchS<.2;
  if(feet.length){let sole=Infinity;for(const b of feet){b.getWorldPosition(v);holder.worldToLocal(v);sole=Math.min(sole,v.y-soleRest.get(b)*.92)}
   const want=grounded?clamp(-sole,-.14,.14):0;ground=first?want:ground+(want-ground)*(1-Math.exp(-dt*18));model.position.y=ground}
  holder.updateWorldMatrix(true,true);hand.getWorldPosition(v);holder.worldToLocal(v);ball.position.copy(v);ball.visible=!!a.hold;
  // The gold point is the authoritative release origin; it exposes visual mismatch for later IK calibration.
  const origin=releasePoint(authoritative);root.worldToLocal(v.set(origin.x,origin.y,origin.z));releaseMarker.position.copy(v);releaseMarker.visible=debug;
  first=false;lastBase=plan.base;lastMirror=plan.mirrored;return plan.base
 }
 return {update,holder,ball,releaseMarker,dispose(){root.remove(holder,releaseMarker);for(const m of owned)m.dispose();for(const s of skeletons)s.dispose();ball.geometry.dispose();releaseMarker.geometry.dispose();releaseMarker.material.dispose()}}
}
