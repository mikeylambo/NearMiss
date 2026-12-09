import {relationshipBias} from './strategy.mjs';
// Deterministic tactical profiles. No difficulty-based damage or projectile bonuses.
export const PROFILES=[
 {name:'Sniper',range:17,strafe:.35,pad:.05,catch:.42,feint:.08,manual:.9,slide:.22,dive:.16,jump:.25,counter:.55,throws:[0,0,0,3]},
 {name:'Acrobat',range:10,strafe:.8,pad:.95,catch:.24,feint:.12,manual:.55,slide:.9,dive:.8,jump:.95,counter:.5,throws:[0,0,3,2]},
 {name:'Trickster',range:13,strafe:.65,pad:.18,catch:.35,feint:.65,manual:.98,slide:.55,dive:.42,jump:.4,counter:.8,throws:[1,4,2,0]},
 {name:'Counterpuncher',range:11,strafe:.48,pad:.15,catch:.7,feint:.12,manual:.88,slide:.58,dive:.3,jump:.35,counter:.8,throws:[0,0,2,3]},
 {name:'Predator',range:6,strafe:.35,pad:.20,catch:.45,feint:.22,manual:.35,slide:.95,dive:.9,jump:.48,counter:.72,throws:[0,0,0,0,0,0,0,0,0,0,0,2]},
 {name:'All-Rounder',range:12,strafe:.65,pad:.40,catch:.65,feint:.28,manual:.76,slide:.7,dive:.62,jump:.65,counter:.82,throws:[0,1,2,3,4]}
];
export const AI_LEVELS=[
 {think:.27,reaction:.21,notice:.43,aimError:2.0,windup:.57,defense:.48},
 {think:.17,reaction:.14,notice:.58,aimError:1.0,windup:.43,defense:.76},
 {think:.10,reaction:.085,notice:.73,aimError:.42,windup:.34,defense:.94}
];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// Segment vs expanded 2D AABB. Tangencies count as blocked.
export function routeClear(map,a,b,padding=.66){
 if(Math.abs(b.x)>map.w-padding||Math.abs(b.z)>map.d-padding)return false;
 for(const [x,z,w,d] of map.cover){
  let lo=0,hi=1;
  for(const [p,v,c,half] of [[a.x,b.x-a.x,x,w/2+padding],[a.z,b.z-a.z,z,d/2+padding]]){
   if(Math.abs(v)<1e-9){if(Math.abs(p-c)>half){lo=2;break}}
   else{let t0=(c-half-p)/v,t1=(c+half-p)/v;if(t0>t1)[t0,t1]=[t1,t0];lo=Math.max(lo,t0);hi=Math.min(hi,t1)}
  }
  if(lo<=hi)return false
 }
 return true
}
// Small visibility graph around expanded obstacle corners, Dijkstra by distance.
// Return only the next waypoint; recompute at tactical cadence.
export function routeWaypoint(map,start,goal){
 const pad=.78,inside=p=>Math.abs(p.x)<map.w-.67&&Math.abs(p.z)<map.d-.67&&!map.cover.some(([x,z,w,d])=>Math.abs(p.x-x)<w/2+.67&&Math.abs(p.z-z)<d/2+.67);
 let g={x:clamp(goal.x,-map.w+.8,map.w-.8),z:clamp(goal.z,-map.d+.8,map.d-.8)};
 if(!inside(g)){let candidates=[];for(let r=1;r<=5;r++)for(let i=0;i<8;i++){let p={x:g.x+Math.sin(i*Math.PI/4)*r,z:g.z+Math.cos(i*Math.PI/4)*r};if(inside(p))candidates.push(p)}g=candidates.sort((a,b)=>dist(a,goal)-dist(b,goal))[0]||start}
 if(routeClear(map,start,g))return g;
 const nodes=[start,g];for(const [x,z,w,d] of map.cover)for(const sx of [-1,1])for(const sz of [-1,1]){let p={x:x+sx*(w/2+pad),z:z+sz*(d/2+pad)};if(inside(p))nodes.push(p)}
 const n=nodes.length,cost=Array(n).fill(Infinity),prev=Array(n).fill(-1),used=Array(n).fill(false);cost[0]=0;
 for(let k=0;k<n;k++){let i=-1;for(let j=0;j<n;j++)if(!used[j]&&(i<0||cost[j]<cost[i]))i=j;if(i<0||!Number.isFinite(cost[i]))break;if(i===1)break;used[i]=true;
  for(let j=1;j<n;j++)if(!used[j]&&routeClear(map,nodes[i],nodes[j])){let c=cost[i]+dist(nodes[i],nodes[j]);if(c<cost[j]){cost[j]=c;prev[j]=i}}
 }
 if(prev[1]<0){let options=nodes.slice(2).filter(p=>routeClear(map,start,p));return options.sort((a,b)=>dist(a,g)-dist(b,g))[0]||start}
 let i=1;while(prev[i]>0)i=prev[i];return nodes[i]
}
export function selectTarget(s,a){
 return s.actors.filter(b=>b.team!==a.team&&b.dead<=0&&!b.eliminated&&b.spawn<=0).map(b=>({b,cost:dist(a,b)+(b.hp-1)*1.3+(b.hold?-.6:0)+(b.id===a.ai.target?-1.5:0)+relationshipBias(a.ai.mind,b.id)})).sort((x,y)=>x.cost-y.cost||x.b.id-y.b.id)[0]?.b||null
}
export function tacticalGoal(s,a,t,profile){
 const d=dist(a,t)||1,dx=(t.x-a.x)/d,dz=(t.z-a.z)/d;
 const range=profile.range+(a.hold?0:2.5),offset=clamp(d-range,-5,7);
 const coord=teamCoordination(s,a,t),flank=(coord.flank|| (a.id%2?1:-1))*profile.strafe*(coord.flank?4.8:3.2);
 let g={x:a.x+dx*offset+dz*flank,z:a.z+dz*offset-dx*flank};
 if(a.ai.seekPad&&a.y<.12){const pads=s.map.pads.map(([x,z])=>({x,z})).sort((p,q)=>dist(a,p)-dist(a,q));if(pads[0]&&dist(a,pads[0])<10)g=pads[0]}
 // Separate teammates without altering the projectile rules.
 for(const b of s.actors)if(b!==a&&b.team===a.team&&b.dead<=0&&!b.eliminated){const r=dist(a,b);if(r>0&&r<3.4){g.x+=(a.x-b.x)/r*(3.4-r);g.z+=(a.z-b.z)/r*(3.4-r)}}
 return g
}

// Adapt from completed, observable exchanges only, never from current player input.
export function adaptiveProfile(profile,stats){
 if(profile!==PROFILES[5]||stats.throws+stats.dodges+stats.catches<5)return profile;
 if(stats.catches>=2&&stats.catches>=stats.dodges)return {...profile,range:8,feint:.72,throws:[1,4,2,0]};
 if(stats.dodges>=3&&stats.dodges>stats.catches)return {...profile,range:9,feint:.70,throws:[2,3,1,0]};
 if(stats.throws>=6)return {...profile,range:14,catch:.9,strafe:.85,throws:[0,3,0,4]};
 return profile
}

// Weighted ordered responses to an observed threat. No future player input or perfect collision oracle.
// Actual cooldown, stamina, terrain and airborne checks remain in the simulation.
export function defenseChoices(profile,threat,a,roll=.5){
 const t=threat.time,high=threat.height==='HIGH',low=threat.height==='LOW',speed=Math.hypot(a.vx,a.vz);
 const side=threat.crossSide??0,dir=Math.abs(side)>.13?(side>0?-1:1):(roll<.5?-1:1);
 const choices=[];
 const offer=(name,weight,extra={})=>{if(weight>0)choices.push({name,weight,...extra})};
 if(!a.hold&&threat.frontal&&t<.34)offer('catch',profile.catch*1.7);
 if(t>.10&&high)offer('posture',profile.manual*1.5,{input:{crouch:1,bend:profile.manual>.85?-.38:0},label:'DUCK'});
 if(t>.13&&!low&&!high&&threat.crossHeight>1.04&&Math.abs(side)>.20)offer('posture',profile.manual*1.22,{input:{lean:dir},label:'LEAN'});
 if(t>.09&&high&&speed>=4.5)offer('slide',profile.slide*1.65);
 if(t>.12&&!low&&a.y<.03)offer('dive',profile.dive*.93,{dir});
 if(low&&t>.15)offer('jump',profile.jump*1.7);
 offer('evade',.48,{dir,mode:high?'back':'side'});
 // Small deterministic personality variation; preserve fallback order if a move is illegal.
 return choices.map((c,i)=>({...c,rank:c.weight*(.83+.34*((roll+i*.381966)%1))})).sort((a,b)=>b.rank-a.rank)
}

// Observations are sampled only at tactical cadence and only with line of sight.
export function observeOpponent(old,t,now){
 const dt=old?now-old.time:0,continuous=dt>0&&dt<.8;
 const evade=!!(t.evade>0||t.motionTime>0),low=t.crouch>.55,catching=t.catch>0||t.catchPose>0,releasing=t.release>0;
 const decay=old?Math.exp(-Math.max(0,dt)/12):0;
 const count=(k,flag,prior)=>Math.min(8,(old?.[k]||0)*decay+(flag&&!prior?1:0));
 return {id:t.id,time:now,x:t.x,y:t.y,z:t.z,vx:t.vx,vz:t.vz,
 ax:continuous?clamp((t.vx-old.vx)/dt,-10,10):0,az:continuous?clamp((t.vz-old.vz)/dt,-10,10):0,
 evade,low,catching,releasing,recover:Math.max(t.dodgeLock||0,t.motionLock||0),hold:t.hold,
 dodges:count('dodges',evade,old?.evade),crouches:count('crouches',low,old?.low),catches:count('catches',catching,old?.catching),releases:count('releases',releasing,old?.releasing)}
}
export function predictedAim(map,a,obs,now,speed,difficulty=1){
 const age=clamp(now-obs.time,0,.35),flight=clamp(dist(a,obs)/Math.max(10,speed),.08,.85);
 const lead=flight*[.35,.65,.85][difficulty]+age,acc=[0,.12,.25][difficulty];
 return {x:clamp(obs.x+obs.vx*lead+obs.ax*lead*lead*acc,-map.w+.5,map.w-.5),z:clamp(obs.z+obs.vz*lead+obs.az*lead*lead*acc,-map.d+.5,map.d-.5),y:Math.max(0,obs.y-(obs.low?.36:0)),vx:0,vz:0}
}
// A lob is the slowest throw, so the AI only reaches for one when the target is behind cover.
export function offensiveKind(profile,obs,roll=.5,covered=false){
 if(obs){
  // Change selection based on repeated, visible defensive actions, not input.
  if(obs.crouches>=1.6||obs.low)return roll<.78?2:0;
  if(obs.catches>=1.6)return roll<.65?1:4;
  if(obs.dodges>=1.6)return roll<.55?2:covered?3:0;
 }
 const kind=profile.throws[Math.min(profile.throws.length-1,Math.floor(roll*profile.throws.length))];return kind===3&&!covered?0:kind
}
export function teamAngle(a,b,t){const x=a.x-t.x,z=a.z-t.z,u=b.x-t.x,v=b.z-t.z;return Math.acos(clamp((x*u+z*v)/(Math.hypot(x,z)*Math.hypot(u,v)||1),-1,1))}
export function teamCoordination(s,a,t){
 const peers=s.actors.filter(b=>b!==a&&b.team===a.team&&b.dead<=0&&!b.eliminated&&b.spawn<=0);
 const same=peers.filter(b=>b.ai.planned?.target===t.id);
 const leader=peers.find(b=>b.id===a.ai.mind?.leaderId),trusted=leader&&(a.ai.mind.relations[leader.id]?.trust??.5)>.60;
 const aligned=same.filter(b=>teamAngle(a,b,t)<.60);
 return {delay:aligned.length>0,crossfire:same.some(b=>teamAngle(a,b,t)>=.60),flank:peers.length?(peers.filter(b=>b.id<a.id).length%2?1:-1):0,followTarget:trusted?leader.ai.planned?.target??null:null}
}

export function choosePass(s,a,t,strategy,eligible){
 if(s.drill||!t)return null;
 const direct=dist(a,t),solidarity=({steady:.65,ace:.75,madman:.35,coward:.4,wildcard:.48,showboat:.4})[a.ai.mind.temperament]??.5;
 const result=s.actors.filter(b=>eligible(s,a,b)).map(b=>{
  const trust=a.ai.mind.relations[b.id]?.trust??.5,chem=a.ai.mind.relations[b.id]?.chemistry??0;
  const gain=direct-dist(b,t),angle=teamAngle(a,b,t),lane=routeClear(s.map,a,b,.28),calling=b.requestTime>0,returning=b.returnMate===a.id&&b.returnUntil>s.time&&Math.hypot(b.x-b.returnX,b.z-b.returnZ)>2,airborne=b.y-(b.groundY||0)>1.1;
  // Don't pass through a nearby opponent: a passing lane must be useful as well as visible.
  const dx=b.x-a.x,dz=b.z-a.z,den=dx*dx+dz*dz;
  const blocked=s.actors.some(e=>e.team!==a.team&&e.dead<=0&&!e.eliminated&&e.spawn<=0&&e.y<1.8&&(()=>{const u=((e.x-a.x)*dx+(e.z-a.z)*dz)/den;return u>0&&u<1&&Math.hypot(e.x-a.x-u*dx,e.z-a.z-u*dz)<1.6})());
  return {b,score:gain*.55+angle*2+trust*2+chem+solidarity*2+(calling?2.5+trust:0)+(returning?4:0)+(airborne?1.4:0)+(strategy.holdLead?1:0)-dist(a,b)*.08,valid:lane&&!blocked&&(gain>2||angle>.9||strategy.holdLead&&b.hp>a.hp||calling&&gain>-3&&trust>.35||returning&&gain>-4||airborne&&gain>0)}
 }).filter(q=>q.valid&&q.score>5).sort((x,y)=>y.score-x.score||x.b.id-y.b.id);
 return result[0]?.b||null
}

// Team movement is a local, deterministic tactical overlay. No teleporting, forced possession or scripted hits.
export function offBallGoal(s,a,t,strategy,base){
 const peers=s.actors.filter(b=>b!==a&&b.team===a.team&&!b.eliminated&&b.dead<=0&&b.spawn<=0);
 if(!peers.length||s.drill||s.gameMode==='survival')return {goal:base,role:'SOLO'};
 const usable=p=>Math.abs(p.x)<s.map.w-.8&&Math.abs(p.z)<s.map.d-.8&&!s.map.cover.some(([x,z,w,d])=>Math.abs(p.x-x)<w/2+.8&&Math.abs(p.z-z)<d/2+.8);
 const clip=p=>({x:clamp(p.x,-s.map.w+.85,s.map.w-.85),z:clamp(p.z,-s.map.d+.85,s.map.d-.85)});
 const incoming=s.balls.find(b=>b.pass&&b.team===a.team&&b.receiver===a.id&&b.life>0);
 if(incoming&&!a.hold){
  const v2=incoming.vx**2+incoming.vz**2,dt=clamp(((a.x-incoming.x)*incoming.vx+(a.z-incoming.z)*incoming.vz)/(v2||1),0,Math.min(.65,incoming.life));
  const p=clip({x:incoming.x+incoming.vx*dt,z:incoming.z+incoming.vz*dt});
  if(usable(p)&&routeClear(s.map,a,p,.48))return {goal:p,role:'RECEIVE'}
 }
 const ready=peers.filter(b=>b.hold),carrier=ready.sort((x,y)=>dist(a,x)-dist(a,y)||x.id-y.id)[0];
 const vulnerable=peers.filter(b=>!b.hold&&(b.hp===1||b.reload>.8)).sort((x,y)=>x.hp-y.hp||dist(a,x)-dist(a,y)||x.id-y.id)[0];
 // A recent passer relocates into a genuinely different lane, then may call for a return.
 const returnMate=peers.find(b=>b.id===a.returnMate&&(b.hold||s.balls.some(q=>q.pass&&q.owner===a.id&&q.receiver===b.id&&q.life>0)));
 if(!a.hold&&a.returnUntil>s.time&&returnMate&&!strategy.holdLead){
  const dx=t.x-returnMate.x,dz=t.z-returnMate.z,d=Math.hypot(dx,dz)||1,side=a.id%2?1:-1;
  const choices=[side,-side].map(sign=>clip({x:a.returnX+dx/d*2.7+dz/d*sign*3.4,z:a.returnZ+dz/d*2.7-dx/d*sign*3.4}));
  const p=choices.find(q=>usable(q)&&routeClear(s.map,returnMate,q,.35));
  if(p)return {goal:p,role:'GIVE AND GO'}
 }
 if(a.hold&&vulnerable&&(strategy.holdLead||strategy.role==='PROTECTOR'||!ready.length)&&dist(a,vulnerable)<12){
  const dx=t.x-vulnerable.x,dz=t.z-vulnerable.z,d=Math.hypot(dx,dz)||1,side=a.id%2?1:-1;
  const p=clip({x:vulnerable.x+dx/d*2.8+dz/d*side*1.7,z:vulnerable.z+dz/d*2.8-dx/d*side*1.7});
  if(usable(p))return {goal:p,role:'SCREEN'}
 }
 if(!a.hold&&carrier&&!strategy.holdLead&&a.reload>.5){
  const dx=t.x-carrier.x,dz=t.z-carrier.z,d=Math.hypot(dx,dz)||1;
  const side=a.id%2?1:-1,formation=s.teamFormations?.[a.team]||s.formation,spread=formation==='compact'?3:formation==='wide'?8:5.5;
  const forward=clamp(d-7,2,7),points=[side,-side].map(sign=>clip({x:carrier.x+dx/d*forward+dz/d*sign*spread,z:carrier.z+dz/d*forward-dx/d*sign*spread}));
  const legal=points.filter(p=>usable(p)&&routeClear(s.map,carrier,p,.35)&&!peers.some(b=>dist(b,p)<2.4)).sort((x,y)=>dist(a,x)-dist(a,y));
  if(legal.length)return {goal:legal[0],role:a.ai.mind.temperament==='showboat'?'DECOY RUN':'OPEN LANE'}
 }
 if(a.hold&&ready.length&&dist(a,t)<22&&strategy.intention==='CHASE SCORE'){
  const dx=a.x-t.x,dz=a.z-t.z,d=Math.hypot(dx,dz)||1,side=a.id%2?1:-1;
  const p=clip({x:t.x+dx/d*8+dz/d*side*4,z:t.z+dz/d*8-dx/d*side*4});
  if(usable(p))return {goal:p,role:'OVERLOAD'}
 }
 return {goal:base,role:strategy.holdLead?'ANCHOR':'SPREAD'}
}
