// Release timing you can read off the athlete: a ring closes on your feet, and when it meets the inner ring the
// athlete lights up. That is the perfect-release window, so you never have to look down at the HUD.
export const RELEASE_FROM=.54,RELEASE_TO=.72;
export function releaseState(seconds){
 if(seconds===null||seconds===undefined)return {phase:'idle',close:0};
 if(seconds<RELEASE_FROM)return {phase:'charging',close:Math.max(0,seconds/RELEASE_FROM)};
 return {phase:seconds<=RELEASE_TO?'perfect':'full',close:1};
}
const GREEN=0x38ff8c,WHITE=0xffffff;
export function createReleaseTell(T,scene){
 const group=new T.Group();group.visible=false;group.renderOrder=5;
 const mat=(opacity,extra={})=>new T.MeshBasicMaterial({color:WHITE,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,...extra});
 const flat=m=>{m.rotation.x=-Math.PI/2;m.position.y=.05;group.add(m);return m};
 const target=flat(new T.Mesh(new T.RingGeometry(.74,.8,48),mat(.5)));
 const closing=flat(new T.Mesh(new T.RingGeometry(.9,1,48),mat(.8)));
 const column=new T.Mesh(new T.CylinderGeometry(.62,.8,2.3,32,1,true),mat(0));column.position.y=1.15;group.add(column);
 scene.add(group);
 return {group,
  update(pos,seconds,time,reduced=false){
   const {phase,close}=releaseState(seconds);group.visible=phase!=='idle'&&!!pos;if(!group.visible)return phase;
   group.position.set(pos.x,pos.y,pos.z);
   const hot=phase==='perfect',pulse=reduced?1:.8+.2*Math.sin(time*40);
   for(const m of [target,closing,column])m.material.color.setHex(hot?GREEN:WHITE);
   closing.scale.setScalar(hot?1:2.3-1.5*close);if(!hot&&phase==='full')closing.scale.setScalar(.8);
   target.material.opacity=hot?1:phase==='full'?.25:.5;
   closing.material.opacity=hot?pulse:phase==='full'?.25:.35+.45*close;
   column.material.opacity=hot?.32*pulse:0;
   return phase;
  }};
}
