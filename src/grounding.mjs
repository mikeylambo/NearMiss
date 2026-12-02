// Flat contact-shadow decals (stand-in for baked AO) shared by venues: soft dark falloff around every cover block and a soft band along
// each boundary. Decals are flat (y<.02), so collision, ball physics and the playable volume are untouched.
const PI=Math.PI;
export function addContactAO(T,arena,map,{strength=.6}={}){
 const res=[],meshes=[];
 const soft=(n,fn)=>{const d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=fn((x+.5)/n,(y+.5)/n),i=(y*n+x)*4;d[i+3]=Math.max(0,Math.min(255,a*255))}const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.magFilter=t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;res.push(t);return t};
 const mat=t=>{const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});res.push(m);return m};
 const put=(g,m,x,y,z,rx,rz=0)=>{res.push(g);const q=new T.Mesh(g,m);q.position.set(x,y,z);q.rotation.set(rx,0,rz);q.renderOrder=1;q.userData.part='contact-ao';arena.add(q);meshes.push(q)};
 for(const [x,z,w,d] of map.cover){const m=.7,t=soft(64,(u,v)=>{const dx=Math.max(0,Math.abs(u-.5)*(w+2*m)-w/2),dz=Math.max(0,Math.abs(v-.5)*(d+2*m)-d/2),q=Math.hypot(dx,dz)/m;return strength*Math.pow(Math.max(0,1-q),1.7)});put(new T.PlaneGeometry(w+2*m,d+2*m),mat(t),x,.012,z,-PI/2)}
 const em=mat(soft(32,(u,v)=>.5*strength/.6*Math.pow(1-v,2))),W=map.w,D=map.d;
 for(const s of [-1,1]){put(new T.PlaneGeometry(2*D,1.1),em,s*(W-.55),.011,0,-PI/2,s>0?PI/2:-PI/2);put(new T.PlaneGeometry(2*W,1.1),em,0,.011,s*(D-.55),-PI/2,s>0?0:PI)}
 return {dispose(){for(const o of res)o.dispose?.()}};
}
