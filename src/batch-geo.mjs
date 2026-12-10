// Collects many small shaped parts and flushes them as one mesh per material, so detail costs triangles, not draw calls.
export function createBatch(T){
 const groups=new Map(),o=new T.Object3D();
 function add(material,geometry,x=0,y=0,z=0,{rx=0,ry=0,rz=0,sx=1,sy=1,sz=1}={}){
  const g=geometry.index?geometry.toNonIndexed():geometry.clone();geometry.dispose();
  o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(sx,sy,sz);o.updateMatrix();g.applyMatrix4(o.matrix);
  if(!groups.has(material))groups.set(material,[]);groups.get(material).push(g);
 }
 function flush(parent,{part='detail',cast=false,receive=true,keep=r=>r}={}){
  const made=[];
  for(const [material,list] of groups){
   const out=new T.BufferGeometry();
   for(const [name,size] of [['position',3],['normal',3],['uv',2]]){
    const total=list.reduce((n,g)=>n+g.attributes.position.count*size,0),data=new Float32Array(total);let at=0;
    for(const g of list){const a=g.attributes[name];if(a)data.set(a.array.subarray(0,g.attributes.position.count*size),at);at+=g.attributes.position.count*size}
    out.setAttribute(name,new T.BufferAttribute(data,size));
   }
   for(const g of list)g.dispose();
   const m=new T.Mesh(keep(out),material);m.userData.part=part;m.castShadow=cast;m.receiveShadow=receive;parent.add(m);made.push(m);
  }
  groups.clear();return made;
 }
 return {add,flush};
}
