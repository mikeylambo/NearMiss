const feelClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Camera modes. "wide" follows the Rocket League idea of a higher, farther chase camera with a wider field of view,
// so the athlete sits low in frame and the court stays readable. "steady" removes dynamic motion; "adaptive" is the
// original close shoulder camera.
export const CAMERA_MODES=['wide','adaptive','steady'];
export function cameraIntent(a,focus,reduced=false,mode='wide'){
 const speed=Math.hypot(a.vx||0,a.vz||0),motion=a.motionTime>0?a.motion:'';
 const still=reduced||mode==='steady';
 const kinetic=still?0:feelClamp(speed/9,0,1);
 const cinematic=still?0:feelClamp(focus*2,0,1);
 const wide=mode==='wide';
 return {distance:(wide?6.7:5.7)+kinetic*.5+cinematic*.55,height:(wide?3.55:3.0)-(motion==='slide'?.25:motion==='dive'?.18:0)*(reduced?0:1),shoulder:((wide?.7:.85)+cinematic*.52)*(a.shoulder===-1?-1:1),fovDelta:(wide?7:0)+kinetic*4-cinematic*8,roll:cinematic*.035*(a.dir||1),lookLift:wide?.75:0}
}
// Target camera: ease yaw toward the nearest live opponent without taking aim away from the player.
export function nearestOpponent(s,a){
 let best=null,bd=Infinity;
 for(const o of s.actors){if(o.team===a.team||o.eliminated||o.dead>0)continue;const d=Math.hypot(o.x-a.x,o.z-a.z);if(d<bd){bd=d;best=o}}
 return best
}
export function targetCamYaw(yaw,a,target,dt,rate=3.2){
 if(!target)return yaw;
 const want=Math.atan2(target.x-a.x,target.z-a.z);let diff=want-yaw;
 while(diff>Math.PI)diff-=Math.PI*2;while(diff<-Math.PI)diff+=Math.PI*2;
 return yaw+diff*(1-Math.exp(-Math.max(0,dt)*rate))
}
export function spectatorTarget(s,previous=null,auto=true){
 const live=s.actors.filter(a=>a.dead<=0&&!a.eliminated);if(!live.length)return s.player;
 const current=live.find(a=>a.id===previous);if(!auto&&current)return current;
 const score=a=>(a.release||0)*8+(a.catchPose||0)*5+(a.motionTime||0)*3+(a.chargePose||0)*1.8+(a.y||0)*.25+(a.id===previous?.5:0);
 return [...live].sort((a,b)=>score(b)-score(a)||a.id-b.id)[0]
}
export function cycleSpectator(s,id){const live=s.actors.filter(a=>a.dead<=0&&!a.eliminated);if(!live.length)return s.player.id;return live[(live.findIndex(a=>a.id===id)+1)%live.length].id}

// Modern sports/action layout: Shift sprints, C crouches (tap while running forward to slide), mouse throws (LMB) and catches (RMB).
export const BINDINGS_VERSION=2;
export const ACTION_KEYS={jump:' ',catch:'g',feint:'v',back:'b',leftEvade:'q',rightEvade:'e',evade:'f',throw:'r',spin:'y',slide:'c',dive:'x',shoulderSwitch:'t',pass:'tab',targetCam:'z',sprint:'shift',walk:'alt'};
export const AVAILABLE_KEYS=[' ', 'shift','tab','alt', ...'bcefgmopqrtvxyz'.split('')];
export function sanitizeBindings(raw){
 const result={...ACTION_KEYS};
 for(const [action,key] of Object.entries(raw||{})){
  if(!Object.hasOwn(result,action)||!AVAILABLE_KEYS.includes(key)||key===result[action])continue;
  const other=Object.keys(result).find(k=>result[k]===key),old=result[action];result[action]=key;if(other)result[other]=old
 }
 return result
}
export function rebindAction(raw,action,key){
 const result=sanitizeBindings(raw);if(!Object.hasOwn(result,action)||!AVAILABLE_KEYS.includes(key))return result;
 const other=Object.keys(result).find(k=>result[k]===key),old=result[action];result[action]=key;if(other&&other!==action)result[other]=old;return result
}

export function keyLabel(key){return key===' '?'SPACE':String(key||'').toUpperCase()}
export function actionHint(bindings,action){return keyLabel(bindings?.[action]??ACTION_KEYS[action])}

// Keep the physical camera inside the venue envelope, including after smoothing.
export function safeCameraPosition(map,anchor,desired){
 const margin=.55,p={x:feelClamp(desired.x,-map.w+margin,map.w-margin),y:Math.max(.65,desired.y),z:feelClamp(desired.z,-map.d+margin,map.d-margin)};
 const inside=q=>map.cover.some(([x,z,w,d,h])=>q.y<h+.32&&Math.abs(q.x-x)<w/2+.32&&Math.abs(q.z-z)<d/2+.32);
 if(inside(anchor)){p.y=Math.max(p.y,...map.cover.map(c=>c[4]+.45));return p}
 let last={...anchor};
 for(let i=1;i<=32;i++){const t=i/32,q={x:anchor.x+(p.x-anchor.x)*t,y:anchor.y+(p.y-anchor.y)*t,z:anchor.z+(p.z-anchor.z)*t};if(inside(q)){p.x=last.x;p.y=last.y;p.z=last.z;break}last=q}
 if(Math.hypot(p.x-anchor.x,p.y-anchor.y,p.z-anchor.z)<.7){p.y=Math.max(anchor.y+1.6,...map.cover.map(c=>c[4]+.45));}
 return p
}
export function courtOverview(map,aspect=1){
 const fov=60,half=Math.max(map.d+1,(map.w+1)/Math.max(.1,aspect)),height=half/Math.tan(fov*Math.PI/360)*1.12;
 return {position:{x:0,y:height,z:.01},fov,far:Math.max(140,height*2)}
}
