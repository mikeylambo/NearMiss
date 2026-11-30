const feelClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function cameraIntent(a,focus,reduced=false,mode='adaptive'){
 const speed=Math.hypot(a.vx||0,a.vz||0),motion=a.motionTime>0?a.motion:'';
 const kinetic=reduced||mode==='steady'?0:feelClamp(speed/9,0,1);
 const cinematic=reduced||mode==='steady'?0:feelClamp(focus*2,0,1);
 return {distance:5.7+kinetic*.5+cinematic*.55,height:3.0-(motion==='slide'?.25:motion==='dive'?.18:0)*(reduced?0:1),shoulder:(.85+cinematic*.52)*(a.shoulder===-1?-1:1),fovDelta:kinetic*4-cinematic*8,roll:cinematic*.035*(a.dir||1)}
}
export function spectatorTarget(s,previous=null,auto=true){
 const live=s.actors.filter(a=>a.dead<=0&&!a.eliminated);if(!live.length)return s.player;
 const current=live.find(a=>a.id===previous);if(!auto&&current)return current;
 const score=a=>(a.release||0)*8+(a.catchPose||0)*5+(a.motionTime||0)*3+(a.chargePose||0)*1.8+(a.y||0)*.25+(a.id===previous?.5:0);
 return [...live].sort((a,b)=>score(b)-score(a)||a.id-b.id)[0]
}
export function cycleSpectator(s,id){const live=s.actors.filter(a=>a.dead<=0&&!a.eliminated);if(!live.length)return s.player.id;return live[(live.findIndex(a=>a.id===id)+1)%live.length].id}

export const ACTION_KEYS={jump:' ',catch:'f',feint:'c',back:'x',leftEvade:'q',rightEvade:'e',evade:'shift',throw:'r',spin:'v',slide:'g',dive:'b',shoulderSwitch:'t',pass:'p'};
export const AVAILABLE_KEYS=[' ', 'shift', ...'bcefgmopqrtvxyz'.split('')];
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
