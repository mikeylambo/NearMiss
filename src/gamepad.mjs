// Gamepad layer: rebinding, controller-family glyphs, radial deadzones, and menu navigation.
// Pure functions only. main.mjs owns the DOM and the live Gamepad object.

// Face/shoulder/stick-click actions that players may rebind. Triggers, Start and the D-pad are fixed
// because they drive charge, crouch, pause and posture.
export const PAD_DEFAULTS={jump:0,evade:1,catch:2,kind:3,feint:4,back:5,spin:8,slide:11,shoulderSwitch:null,sprint:10,targetCam:null};
export const PAD_LABELS={jump:'Jump',evade:'Evade (LT = dive)',catch:'Catch',kind:'Cycle throw',feint:'Feint (LT = pass)',back:'Bend (hold + stick)',spin:'Curve spin',slide:'Slide',shoulderSwitch:'Switch shoulder',targetCam:'Target camera',sprint:'Sprint (hold)'};
export const PAD_REBINDABLE=[0,1,2,3,4,5,8,10,11];
export const PAD_FIXED={crouch:6,throw:7,pause:9,up:12,down:13,left:14,right:15};

const GLYPHS={
 xbox:['A','B','X','Y','LB','RB','LT','RT','VIEW','MENU','L3','R3','↑','↓','←','→'],
 playstation:['✕','○','□','△','L1','R1','L2','R2','SHARE','OPTIONS','L3','R3','↑','↓','←','→'],
 switch:['B','A','Y','X','L','R','ZL','ZR','−','+','L3','R3','↑','↓','←','→']
};

export function padFamily(id=''){
 const s=String(id).toLowerCase();
 if(/054c|dualshock|dualsense|playstation|ps[345]/.test(s))return 'playstation';
 if(/057e|nintendo|switch|joy-?con|pro controller/.test(s))return 'switch';
 return 'xbox'
}
export function padGlyph(family,index){return (GLYPHS[family]||GLYPHS.xbox)[index]??'?'}

export function sanitizePadBindings(raw){
 const result={...PAD_DEFAULTS};
 for(const [action,button] of Object.entries(raw||{})){
  if(!Object.hasOwn(result,action))continue;
  if(button===null){result[action]=null;continue}
  if(!Number.isInteger(button)||!PAD_REBINDABLE.includes(button)||button===result[action])continue;
  const other=Object.keys(result).find(k=>k!==action&&result[k]===button),old=result[action];
  result[action]=button;if(other)result[other]=old
 }
 return result
}
export function rebindPad(raw,action,button){
 const result=sanitizePadBindings(raw);if(!Object.hasOwn(result,action))return result;
 if(button===null){result[action]=null;return result}
 if(!PAD_REBINDABLE.includes(button))return result;
 const other=Object.keys(result).find(k=>k!==action&&result[k]===button),old=result[action];
 result[action]=button;if(other)result[other]=old;return result
}
export function padHint(bindings,family,action){
 const b=sanitizePadBindings(bindings)[action];
 return b===null||b===undefined?'—':padGlyph(family,b)
}
// First newly pressed rebindable button, for "press a button to bind".
export function captureButton(down,prev=[]){
 for(const i of PAD_REBINDABLE)if(down[i]&&!prev[i])return i;
 return -1
}

// Radial deadzone with rescale: no jump at the threshold, and diagonals are not clipped per-axis.
export function stickVector(x=0,y=0,dead=.16){
 const m=Math.hypot(x,y);if(m<=dead)return [0,0];
 const s=Math.min(1,(m-dead)/(1-dead))/m;return [x*s,y*s]
}
// Mild response curve so small deflections aim finely while full deflection still turns fast.
export function aimCurve(v,exponent=1.35){const m=Math.hypot(v[0],v[1]);if(!m)return [0,0];const k=Math.pow(m,exponent)/m;return [v[0]*k,v[1]*k]}

export function readPad(g,prev=[]){
 const down=Array.from({length:17},(_,i)=>!!g?.buttons?.[i]?.pressed);
 const pressed=down.map((d,i)=>d&&!prev[i]);
 const ax=i=>Number.isFinite(g?.axes?.[i])?g.axes[i]:0;
 return {down,pressed,left:stickVector(ax(0),ax(1)),right:stickVector(ax(2),ax(3))}
}
// Which gameplay actions fired this frame, given bindings. Modifier handling stays in the caller.
export function padActions(pad,bindings){
 const b=sanitizePadBindings(bindings),fired={};
 for(const [action,button] of Object.entries(b))if(button!==null&&pad.pressed[button])fired[action]=true;
 return fired
}

// Menu navigation. memory persists between frames: {dir,since,last}. Returns {dir,accept,back}.
export function menuIntent(pad,memory,now,first=380,repeat=110){
 const stick=pad.left,wanted=pad.down[PAD_FIXED.up]||stick[1]<-.55?'up':pad.down[PAD_FIXED.down]||stick[1]>.55?'down':pad.down[PAD_FIXED.left]||stick[0]<-.55?'left':pad.down[PAD_FIXED.right]||stick[0]>.55?'right':null;
 let dir=null;
 if(!wanted){memory.dir=null}
 else if(wanted!==memory.dir){memory.dir=wanted;memory.since=now;memory.last=now;dir=wanted}
 else if(now-memory.since>=first&&now-memory.last>=repeat){memory.last=now;dir=wanted}
 return {dir,accept:!!pad.pressed[0],back:!!pad.pressed[1]}
}
// Spatial focus: pick the nearest item lying in the requested direction. Items are {x,y,w,h} rects.
export function nextFocus(items,current,dir){
 if(!items.length)return -1;
 if(current<0||current>=items.length)return 0;
 const c=items[current],cx=c.x+c.w/2,cy=c.y+c.h/2;let best=-1,bestScore=Infinity;
 for(let i=0;i<items.length;i++){
  if(i===current)continue;const r=items[i],dx=r.x+r.w/2-cx,dy=r.y+r.h/2-cy;
  const along=dir==='up'?-dy:dir==='down'?dy:dir==='left'?-dx:dx,across=dir==='up'||dir==='down'?Math.abs(dx):Math.abs(dy);
  if(along<=1)continue;
  const score=along+across*2.2;if(score<bestScore){bestScore=score;best=i}
 }
 return best<0?current:best
}
// For <select>/<input type=range>: left/right changes the value instead of moving focus.
export function stepValue(index,length,dir){
 if(length<=0)return 0;
 return Math.max(0,Math.min(length-1,index+(dir==='right'||dir==='down'?1:-1)))
}
