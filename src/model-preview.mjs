// Static model preview: stand any GLB (rigged or not) in for the procedural athletes so a character can be judged in the real
// venue, camera and lighting, in both team colours, before it is rigged. Visual only: it parents to each actor's existing root, so
// collision, spawns and the sim are untouched. Poses are not animated; the model simply follows the actor.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {recolorForTeam} from './team-color.mjs';

export const ATHLETE_HEIGHT=1.9;

export async function loadStaticModel(T,buffer){
 const gltf=await new GLTFLoader().parseAsync(buffer,'');return normalizeModel(T,gltf.scene)
}

// Scale to athlete height, stand on y=0, centre on x/z. Returns the normalised scene.
export function normalizeModel(T,scene,height=ATHLETE_HEIGHT){
 scene.updateMatrixWorld(true);const box=new T.Box3().setFromObject(scene),size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3());
 const s=size.y>0?height/size.y:1,wrap=new T.Group();scene.position.set(-c.x,-box.min.y,-c.z);const inner=new T.Group();inner.add(scene);inner.scale.setScalar(s);wrap.add(inner);return wrap
}

export function mountStaticPreview(T,{actors,actorMeshes,colors,model,accent,faceYaw=0}){
 const mounted=[];
 for(const a of actors){
  const mesh=actorMeshes.get(a.id);if(!mesh)continue;
  const holder=clone(model);holder.rotation.y=faceYaw;const owned=[];
  holder.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
   const swap=m=>{const c=recolorForTeam(T,m,colors[a.team],accent);owned.push(c);return c};o.material=Array.isArray(o.material)?o.material.map(swap):swap(o.material)});
  mesh.root.add(holder);mesh.body.visible=false;mounted.push({mesh,holder,owned})
 }
 return {count:mounted.length,dispose(){for(const m of mounted){m.mesh.root.remove(m.holder);m.mesh.body.visible=true;for(const x of m.owned)x.dispose()}mounted.length=0}}
}
