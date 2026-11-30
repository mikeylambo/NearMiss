// Deterministic tactical profiles. No difficulty-based damage or projectile bonuses.
export const PROFILES=[
 {name:'Sniper',range:17,strafe:.35,pad:.05,catch:.42,feint:.08,manual:.9,slide:.22,dive:.16,jump:.25,counter:.55,throws:[0,0,0,3]},
 {name:'Acrobat',range:10,strafe:.8,pad:.95,catch:.24,feint:.12,manual:.55,slide:.9,dive:.8,jump:.95,counter:.5,throws:[0,0,3,2]},
 {name:'Trickster',range:13,strafe:.65,pad:.18,catch:.35,feint:.65,manual:.98,slide:.55,dive:.42,jump:.4,counter:.8,throws:[1,4,2,0]},
 {name:'Counterpuncher',range:10,strafe:.48,pad:.15,catch:.95,feint:.12,manual:.88,slide:.58,dive:.3,jump:.35,counter:.98,throws:[0,0,2,3]},
 {name:'Predator',range:6,strafe:.35,pad:.20,catch:.45,feint:.22,manual:.35,slide:.95,dive:.9,jump:.48,counter:.72,throws:[0,0,2,0]},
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
 return s.actors.filter(b=>b.team!==a.team&&b.dead<=0&&!b.eliminated&&b.spawn<=0).map(b=>({b,cost:dist(a,b)+(b.hp-1)*1.3+(b.hold?-.6:0)+(b.id===a.ai.target?-1.5:0)})).sort((x,y)=>x.cost-y.cost||x.b.id-y.b.id)[0]?.b||null
}
export function tacticalGoal(s,a,t,profile){
 const d=dist(a,t)||1,dx=(t.x-a.x)/d,dz=(t.z-a.z)/d;
 const range=profile.range+(a.hold?0:2.5),offset=clamp(d-range,-5,7);
 const flank=(a.id%2?1:-1)*profile.strafe*3.2;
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
