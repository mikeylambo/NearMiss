// Launch pads as built objects: a low circular trampoline with a rubber collar, segmented light lip and boost chevrons.
// Stays under 4 cm tall, flush with the floor and inside a 2.1 m radius, so it never affects collision.
import {createBatch} from './batch-geo.mjs';
const PI=Math.PI;

export function buildPad(T,{arena,surfaceMesh,padMat,x,z,boost=12,look}){
 const owned=[],keep=m=>(owned.push(m),m),batch=createBatch(T);
 const hue=boost>12?0xffb347:boost<12?0xb48cff:0x3fc4ee;
 const std=(color,o={},layer=0)=>keep(new T.MeshStandardMaterial({color,roughness:.7,metalness:.1,polygonOffset:true,polygonOffsetFactor:-layer,polygonOffsetUnits:-layer,...o}));
 const collar=std(new T.Color(look.steel).multiplyScalar(.55),{metalness:.65,roughness:.4},1),rubber=std(0x15141a,{roughness:.95,metalness:0},2);
 const glow=std(hue,{emissive:hue,emissiveIntensity:1.25,roughness:.4},5),white=std(0xf2f4f7,{emissive:0xf2f4f7,emissiveIntensity:.25,roughness:.5},5);
 const apex=look.architecture==='apex';
 const cyl=(m,r1,r2,h,y,seg=48)=>batch.add(m,new T.CylinderGeometry(r1,r2,h,seg),x,y,z);
 cyl(collar,2.1,2.07,.02,.01);cyl(rubber,1.9,1.9,.028,.014);
 // Segmented light lip around the collar; apex alternates its party colours.
 const pop=[std(0xff4fa3,{emissive:0xff4fa3,emissiveIntensity:1},5),std(0xffd23a,{emissive:0xffd23a,emissiveIntensity:1},5)];
 for(let i=0;i<16;i++){const th=i/16*PI*2;batch.add(apex?pop[i%2]:glow,new T.BoxGeometry(.5,.008,.14),x+Math.sin(th)*1.99,.024,z+Math.cos(th)*1.99,{ry:th})}
 for(let i=0;i<8;i++){const th=(i+.5)/8*PI*2;batch.add(white,new T.BoxGeometry(.2,.004,.05),x+Math.sin(th)*1.72,.03,z+Math.cos(th)*1.72,{ry:th})}
 batch.add(white,new T.TorusGeometry(1.62,.01,6,64),x,.031,z,{rx:PI/2});
 // Boost chevrons (more for a stronger pad) point toward the centre line.
 const shape=new T.Shape([[-.55,0],[0,.36],[.55,0],[.55,-.15],[0,.2],[-.55,-.15]].map(p=>new T.Vector2(p[0],p[1])));
 const heading=Math.hypot(x,z)>.5?Math.atan2(-x,-z):0,count=boost>12?3:boost<12?1:2;
 for(let i=0;i<count;i++){const g=new T.ExtrudeGeometry(shape,{depth:.006,bevelEnabled:false});g.translate(0,0,-.006);
  const off=(i-(count-1)/2)*.52,c=Math.cos(heading),s=Math.sin(heading);batch.add(glow,g,x+s*off,.037,z+c*off,{rx:PI/2,ry:heading})}
 batch.add(glow,new T.TorusGeometry(1.2,.012,6,64),x,.034,z,{rx:PI/2});
 const made=batch.flush(arena,{part:'pad',keep});made.forEach(m=>{m.userData.pad=true});
 // Registered deck surface: textured and bumped like every other court surface.
 Object.assign(padMat,{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
 surfaceMesh(new T.CircleGeometry(1.5,48),padMat,x,.031,z,-PI/2);
 return {dispose(){for(const o of owned)o.dispose?.()}};
}
