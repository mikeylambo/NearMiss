// Onboarding: control sheet rows, first-run choices and the first-match coach. Pure data and logic; main.mjs wires the DOM.
export const DEVICES=[
 {id:'kbm',name:'KEYBOARD + MOUSE',note:'Mouse aims, WASD moves'},
 {id:'pad',name:'CONTROLLER',note:'Xbox, PlayStation or Switch pad'}
];
// Touch is dormant: not offered in setup (desktop and controller are the target), but controlRows('touch') and the touch HUD remain in the code.
export const CAMERAS=[
 {id:'wide',name:'WIDE',note:'See the whole court. Recommended.'},
 {id:'adaptive',name:'CLOSE SHOULDER',note:'Closer, more cinematic.'}
];
// a = bindable action id; fixed = literal label per device. `-` means not available on that device.
export const CONTROL_ROWS=[
 {group:'MOVE',label:'Move',desc:'Run around your half of the court',fixed:{kbm:'W A S D',pad:'LEFT STICK',touch:'LEFT STICK'}},
 {group:'MOVE',label:'Aim',desc:'Turn and aim at a rival',fixed:{kbm:'MOUSE',pad:'RIGHT STICK',touch:'DRAG'}},
 {group:'MOVE',label:'Sprint',desc:'Hold while running forward; it drains and recharges',a:'sprint',fixed:{touch:'-'}},
 {group:'MOVE',label:'Walk',desc:'Hold to move slowly and steadily',a:'walk',fixed:{pad:'LIGHT TILT',touch:'LIGHT DRAG'}},
 {group:'MOVE',label:'Jump',desc:'Hop a low throw, ride the pads',a:'jump',fixed:{touch:'JUMP'}},
 {group:'ATTACK',label:'Throw',desc:'Hold to charge; release on gold for a perfect throw',a:'throw',prefix:{kbm:'LEFT CLICK / '},fixed:{pad:'RT',touch:'THROW'}},
 {group:'ATTACK',label:'Throw type',desc:'Cycle fastball, curve, lob and more',a:'kind',fixed:{kbm:'1 – 5',touch:'TYPE'}},
 {group:'ATTACK',label:'Curve spin',desc:'Bend the ball left or right',a:'spin',fixed:{touch:'-'}},
 {group:'ATTACK',label:'Feint',desc:'Fake a throw to bait a dodge',a:'feint',fixed:{touch:'FEINT'}},
 {group:'ATTACK',label:'Pass',desc:'Hand a ball to a teammate',a:'pass',fixed:{pad:'LT + FEINT',touch:'PASS'}},
 {group:'ATTACK',label:'Switch shoulder',desc:'Throw from the other side',a:'shoulderSwitch',fixed:{touch:'-'}},
 {group:'DEFEND',label:'Sidestep',desc:'Quick hop left or right out of the line',fixed:{kbm:'Q / E',pad:'EVADE + STICK',touch:'SWIPE'}},
 {group:'DEFEND',label:'Evade',desc:'Burst toward the direction you hold: any of 8 ways',a:'evade',fixed:{touch:'EVADE'}},
 {group:'DEFEND',label:'Crouch',desc:'Hold to duck under high balls',a:'slide',suffix:{kbm:' (HOLD)'},fixed:{pad:'LT (HOLD)',touch:'DUCK (HOLD)'}},
 {group:'DEFEND',label:'Slide',desc:'Tap crouch while running forward to skid under a ball',a:'slide',fixed:{touch:'-'}},
 {group:'DEFEND',label:'Dive',desc:'Head-first leap: standing, running or mid-air. Slow to recover',a:'dive',fixed:{pad:'LT + EVADE',touch:'-'}},
 {group:'DEFEND',label:'Body lean',desc:'Tilt without moving: left/right and forward/back',fixed:{kbm:'J / L / U / I',pad:'D-PAD',touch:'BODY STICK'}},
 {group:'DEFEND',label:'Bend',desc:'Hold + a direction to fold that way; alone is a back-bend',a:'back',fixed:{touch:'-'}},
 {group:'DEFEND',label:'Catch',desc:'Time it right before impact; the ball is yours',a:'catch',prefix:{kbm:'RIGHT CLICK / '},fixed:{touch:'CATCH'}},
 {group:'MATCH',label:'Target camera',desc:'Lock the view on a rival',a:'targetCam',fixed:{touch:'-'}},
 {group:'MATCH',label:'Pause',desc:'Pause and open this sheet',fixed:{kbm:'ESC',pad:'START',touch:'Ⅱ'}}
];
export function controlRows(device,resolve){
 return CONTROL_ROWS.map(r=>{const fixed=r.fixed?.[device];let key=fixed??(r.a?resolve(device,r.a):'-');if(fixed===undefined&&key&&key!=='-')key=(r.prefix?.[device]||'')+key+(r.suffix?.[device]||'');return {group:r.group,label:r.label,desc:r.desc,key:key||'-'}}).filter(r=>r.key!=='-');
}
const has=(s,k)=>Number(s.stats?.[k])||0;
// Coach: each step waits for the player to do the thing, or times out so nobody gets stuck.
export const COACH_STEPS=[
 {id:'ball',timeout:40,text:k=>`Sprint to the centre line and grab a ball. Nobody starts with one.`,done:(s)=>!!s.player?.hold},
 {id:'throw',timeout:40,text:k=>`Aim at a rival and press ${k.throw}. Hold it to charge a harder throw.`,done:(s,b)=>has(s,'throws')>b.throws},
 {id:'dodge',timeout:45,text:k=>`Incoming! Hold a direction and press ${k.evade} to burst that way, or sidestep with ${k.sidestep}.`,done:(s,b)=>has(s,'dodges')>b.dodges},
 {id:'low',timeout:14,text:k=>`Hold ${k.crouch} to crouch under high balls. ${k.slide} slides, ${k.dive} dives.`,done:()=>false},
 {id:'catch',timeout:30,text:k=>`Press ${k.catch} just before a ball arrives to catch it. A catch puts the ball in your hands.`,done:(s,b)=>has(s,'catches')>b.catches},
 {id:'free',timeout:7,text:k=>`That's the core. Pause any time (${k.pause}) for the full controls sheet.`,done:()=>false}
];
export function coachSnapshot(s){return {throws:has(s,'throws'),dodges:has(s,'dodges'),catches:has(s,'catches')}}
// Returns the next step index (>=COACH_STEPS.length when finished).
export function coachAdvance(i,s,base,elapsed){
 const step=COACH_STEPS[i];if(!step)return i;
 return step.done(s,base)||elapsed>=step.timeout?i+1:i;
}
export function coachText(i,keys){const step=COACH_STEPS[i];return step?step.text(keys):''}
export function sanitizeOnboard(v){const o=v&&typeof v==='object'?v:{};return {setup:o.setup===true,coached:o.coached===true,device:DEVICES.some(d=>d.id===o.device)?o.device:'kbm'}}
// What to suggest after a match ends.
export function nextSteps(state){
 const won=state.ended&&state.winner===state.player?.team;
 if(state.drill)return 'Drill done. Run it again to beat your streak, or try a full match.';
 if(won)return 'Raise the stakes: Custom Match lets you pick a tougher rival, a bigger format or a new court.';
 return 'Study the match report, then sharpen your dodges in the Reflex Lab before the rematch.';
}
