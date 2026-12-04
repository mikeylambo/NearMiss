const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const DEFAULT_OPTIONS={volume:.65,musicVolume:.22,crowdVolume:.8,sensitivity:1,fov:65,quality:'auto',invertY:false,haptics:true,showFps:false,cameraMode:'wide',timeOfDay:'signature',throwMode:'charge',radar:true,targetCam:false,matrix:false};
export function presentationOptions(raw={}){
 const o={...DEFAULT_OPTIONS};if(!raw||typeof raw!=='object')return o;
 for(const [k,lo,hi] of [['volume',0,1],['musicVolume',0,1],['crowdVolume',0,1],['sensitivity',.35,2.5],['fov',55,85]])if(typeof raw[k]==='number'&&Number.isFinite(raw[k]))o[k]=clamp(raw[k],lo,hi);
 if(['auto','performance','quality'].includes(raw.quality))o.quality=raw.quality;if(['wide','adaptive','steady'].includes(raw.cameraMode))o.cameraMode=raw.cameraMode;if(['charge','quick'].includes(raw.throwMode))o.throwMode=raw.throwMode;if(['signature','noon','golden','dusk','random'].includes(raw.timeOfDay))o.timeOfDay=raw.timeOfDay;
 for(const k of ['invertY','haptics','showFps','radar','targetCam','matrix'])if(typeof raw[k]==='boolean')o[k]=raw[k];return o
}
export function pixelRatio(quality,dpr,coarse=false){const limit=quality==='performance'?1:quality==='quality'?2:coarse?1.35:1.75;return clamp(Number.isFinite(dpr)?dpr:1,.75,limit)}
export const LESSONS=[
 // {action} tokens are replaced with the player's current bindings.
 {title:'01 / RELEASE',text:'Hold {throw} and release. Time the gold release window.',stat:'throws'},
 {title:'02 / EVADE',text:'Wait for an incoming ball. Burst out of the line with {evade} or sidestep with {leftEvade}/{rightEvade}.',stat:'dodges'},
 {title:'03 / CATCH',text:'Throw first to empty your hands, then face an incoming ball and press {catch} just before contact.',stat:'catches'},
 {title:'04 / DECEIVE',text:'Hold a ball and press {feint} to fake a throw without spending it.',stat:'feints'},
 {title:'05 / COUNTER',text:'Earn Focus from a close pass, then release a throw before the window ends.',stat:'counters'},
 {title:'06 / BODY CONTROL',text:'Select HIGH feed with H or FEED. Hold {crouch} or lean to make a ball miss that would hit neutral posture.',stat:'manualDodges'},
 {title:'07 / SLIDE',text:'Run forward, then tap {slide}. Keep your throw charged through the slide.',stat:'slides'},
 {title:'08 / DIVE',text:'Press {dive} while holding a direction, from rest, at speed or mid-air.',stat:'dives'},
 {title:'09 / SWITCH',text:'Press {shoulderSwitch} to switch throwing hand and camera shoulder.',stat:'shoulderSwaps'}
];
export function lessonIndex(stats={},skipped=[]){return LESSONS.findIndex((l,i)=>!(stats[l.stat]>0)&&!skipped.includes(i))}
export function smoothPosition(old,next,dt,teleport=false){const distance=Math.hypot(next.x-old.x,next.y-old.y,next.z-old.z),a=teleport||distance>3?1:1-Math.exp(-Math.max(0,dt)*24);return {x:old.x+(next.x-old.x)*a,y:old.y+(next.y-old.y)*a,z:old.z+(next.z-old.z)*a}}
