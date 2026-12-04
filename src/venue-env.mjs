// Per-venue reflection environment: a tiny stand-in room whose emissive panels match each venue's real light sources,
// prefiltered once per court build so glossy floors, metals and pads reflect the right colours instead of one generic studio.
const ROOMS={
// Daylight venues reflect an open sky: blue dome, bright zenith, a warm low sun and team-coloured end stands.
 vault:{bg:0x8fb8e0,intensity:.55,panels:[[0,1,0,30,30,0xeaf4ff,1.6,'top'],[0,0,-1,14,5,'team0',1.1],[0,0,1,14,5,'team1',1.1],[-14,0,-1,10,6,0xffe2b8,2.6]]},
 yard:{bg:0xe9b48e,intensity:.55,panels:[[0,1,0,30,30,0xffe8d0,1.5,'top'],[-14,0,-1,12,6,0xffd08a,2.8],[0,0,1,14,5,'team1',.9]]},
 sky:{bg:0x9cc4ea,intensity:.6,panels:[[0,1,0,30,30,0xeef6ff,1.7,'top'],[12,0,-1,10,6,0xffe6bc,2.6],[0,0,1,14,5,'team1',.9]]},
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
