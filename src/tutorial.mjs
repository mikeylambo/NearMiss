// Step-by-step onboarding. One calm court, one stationary target, no clock pressure. Each step waits for the player to
// actually perform the skill (confirmed by simulation stats or tracked movement), then celebrates and moves on.
// Pure data and logic; main.mjs owns the DOM and feeds the context.
export const TUTORIAL_STEPS=[
 {id:'move',title:'MOVE',goal:'Travel 8 metres',text:k=>`Move with ${k.move}. Get a feel for your footing on the court.`,track:'moved',n:8},
 {id:'aim',title:'AIM',goal:'Turn 180°',text:k=>`${k.aim} turns your athlete and your aim. Sweep the court left and right.`,track:'turned',n:Math.PI},
 {id:'sprint',title:'SPRINT',goal:'Sprint for 1.5 seconds',text:k=>`Hold ${k.sprint} while running forward. Sprint only works facing forward and drains as you use it.`,track:'sprint',n:1.5},
 {id:'jump',title:'JUMP',goal:'Jump twice',text:k=>`Press ${k.jump} to jump. A jump takes your legs over a low throw.`,track:'jumps',n:2},
 {id:'launch',title:'LAUNCH PADS',goal:'Launch off a pad',text:k=>`The marked squares are launch pads. Stand on the one at centre court and press ${k.jump} to fly high over the throws, and throw down while you're up there.`,track:'launches',n:1},
 {id:'throw',title:'THROW',goal:'Throw once',text:k=>`Face the target and press ${k.throw}. The reticle turns blue when aim assist has locked on.`,stat:'throws',n:1},
 {id:'hit',title:'HIT THE TARGET',goal:'Land 2 hits',text:k=>`Land two hits on the target athlete. A new ball is in your hand a moment after each throw.`,stat:'hits',n:2},
 {id:'charge',title:'POWER RELEASE',goal:'1 perfect release',text:k=>`Hold ${k.throw} to charge, then let go when the ring flashes gold (RELEASE NOW). Perfect releases fly faster.`,stat:'perfectReleases',n:1},
 {id:'types',title:'THROW TYPES',goal:'Change throw type twice',text:k=>`${k.kind} picks your throw. Drive flies straight, Curve bends, Skip kicks off the floor, Lob drops from above and Bank comes off a wall. The name on the throw icon is what's loaded.`,track:'types',n:2},
 {id:'feint',title:'FEINT',goal:'Fake 2 throws',text:k=>`Press ${k.feint} with a ball in hand to fake a throw and draw an early dodge. The feint needs a moment to recharge, and its icon shows the countdown.`,stat:'feints',n:2},
 {id:'evade',title:'EVADE',goal:'Evade 2 incoming balls',text:k=>`Slow balls are coming. Hold a direction and press ${k.evade} to burst out of the line, or sidestep with ${k.sidestep}.`,stat:'liveEvades',n:2,feed:'body',speed:12,every:2.6},
 {id:'duck',title:'DUCK',goal:'Duck under 1 high ball',text:k=>`High balls now. Hold ${k.crouch} to duck under them. You don't need to move.`,stat:'manualDodges',n:1,feed:'high',speed:12,every:2.8},
 {id:'catch',title:'CATCH',goal:'Catch 1 ball',text:k=>`Your hands are empty. Face the ball and press ${k.catch} just before it reaches you. A catch hands you the ball and refills Focus. Grab too early and your hands lock for a moment.`,stat:'catches',n:1,feed:'body',speed:10.5,every:3,empty:true},
 {id:'slide',title:'SLIDE',goal:'Slide once',text:k=>`Run forward, then tap ${k.slide}. A slide drops you under high balls and keeps your momentum. Forward only.`,stat:'slides',n:1},
 {id:'dive',title:'DIVE',goal:'Dive once',text:k=>`Press ${k.dive} to dive the way you're holding. Works standing, running or mid-air, but you need a moment to get back up.`,stat:'dives',n:1},
 {id:'focus',title:'FOCUS',goal:'Continue when ready',text:k=>`Evades, slides and dives spend Focus (the bar at bottom right). A near miss refills it and slows time: that's your window to counter-throw.`,manual:true},
 {id:'rivals',title:'KNOW YOUR RIVALS',goal:'Continue when ready',text:()=>`The tag over each athlete is their style.
Sniper: hangs deep, mostly straight drives.
Acrobat: lives on launch pads, rarely catches.
Trickster: fakes often, curves and banks.
Counterpuncher: catches the most, answers fast.
Predator: closes in, slides and dives at you.
All-Rounder: a bit of everything.`,manual:true}
];
export function tutorialContext(){return {moved:0,turned:0,sprint:0,jumps:0,airborne:false,launches:0,launched:false,types:0,lastKind:null,lastX:null,lastZ:null,lastYaw:null}}
// Accumulate movement-based goals from the authoritative player each frame.
export function trackTutorial(ctx,p,yaw,dt,kind=null){
 if(!p)return ctx;
 if(ctx.lastX!==null&&p.dead<=0){const d=Math.hypot(p.x-ctx.lastX,p.z-ctx.lastZ);if(d<1.5)ctx.moved+=d}
 if(ctx.lastYaw!==null){let dy=yaw-ctx.lastYaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));if(Math.abs(dy)<1)ctx.turned+=Math.abs(dy)}
 if(p.sprinting&&Math.hypot(p.vx,p.vz)>4)ctx.sprint+=Math.max(0,dt);
 const air=p.y-(p.groundY||0)>.3;if(air&&!ctx.airborne)ctx.jumps++;ctx.airborne=air;
 // Only a pad throws an athlete upward this fast, so vertical speed is enough to know they used one.
 if(p.vy>9.5&&!ctx.launched){ctx.launches++;ctx.launched=true}else if(p.vy<=0)ctx.launched=false;
 if(kind!==null){if(ctx.lastKind!==null&&kind!==ctx.lastKind)ctx.types++;ctx.lastKind=kind}
 ctx.lastX=p.x;ctx.lastZ=p.z;ctx.lastYaw=yaw;return ctx
}
export function stepProgress(step,ctx,stats,base){
 if(!step)return 1;if(step.manual)return 0;
 if(step.track)return Math.max(0,Math.min(1,(ctx[step.track]||0)/step.n));
 return Math.max(0,Math.min(1,((Number(stats?.[step.stat])||0)-(Number(base?.[step.stat])||0))/step.n));
}
export function stepDone(step,ctx,stats,base){return !!step&&!step.manual&&stepProgress(step,ctx,stats,base)>=1}
export function snapshotStats(stats){return {...stats}}
