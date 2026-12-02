// Per-venue reflection environment: a tiny stand-in room whose emissive panels match each venue's real light sources,
// prefiltered once per court build so glossy floors, metals and pads reflect the right colours instead of one generic studio.
const ROOMS={
 vault:{bg:0x070d18,intensity:.42,panels:[[0,0,-1,14,9,'team0',2.4],[0,0,1,14,9,'team1',2.4],[-6.5,1,-1,3,1,0xffffff,3,'top'],[6.5,1,1,3,1,0xffffff,3,'top'],[-6.5,1,1,3,1,0xffffff,3,'top'],[6.5,1,-1,3,1,0xffffff,3,'top']]},
 rebound:{bg:0x0b0f0e,intensity:.5,panels:[[-3,1,-1,2,1,0xdfffe8,3,'top'],[3,1,-1,2,1,0xdfffe8,3,'top'],[-3,1,1,2,1,0xdfffe8,3,'top'],[3,1,1,2,1,0xdfffe8,3,'top'],[0,0,-1,12,4,'team0',1.4],[0,0,1,12,4,'team1',1.4]]},
 apex:{bg:0x4aa0ee,intensity:.8,panels:[[0,1,0,16,16,0xcfe8ff,1.8,'top'],[0,0,-1,12,5,0xff4fa3,1.2],[0,0,1,12,5,0xffd23a,1.2]]},
 crossline:{bg:0x2a1a0e,intensity:.6,panels:[[0,0,-1,10,9,0xffd9a0,2.6],[0,0,1,10,9,0xffd9a0,2.6],[0,1,0,3,3,0xfff0c8,3,'top']]}
};
export function buildEnvScene(T,architecture,colors){
 const r=ROOMS[architecture]||ROOMS.vault,scene=new T.Scene(),S=20;
 scene.add(new T.Mesh(new T.BoxGeometry(S*2,S,S*2),new T.MeshBasicMaterial({color:r.bg,side:T.BackSide})));
 const col=c=>c==='team0'?colors[0]:c==='team1'?colors[1]:c;
 for(const [x,yn,zs,w,h,c,k=1,kind] of r.panels){
  const m=new T.MeshBasicMaterial({color:new T.Color(col(c)).multiplyScalar(k),side:T.DoubleSide}),p=new T.Mesh(new T.PlaneGeometry(w,h),m);
  if(kind==='top'){p.rotation.x=Math.PI/2;p.position.set(x,S/2-.4,zs*S*.35)}else{p.position.set(x,0,zs*(S-.3));p.rotation.y=zs>0?Math.PI:0}
  scene.add(p);
 }
 return {scene,intensity:r.intensity,dispose(){scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}};
}
