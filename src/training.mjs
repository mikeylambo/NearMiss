// Dedicated practice goals use confirmed match statistics, never input attempts.
export const TRAINING={
 guided:{name:'Guided fundamentals',description:'Nine introductory objectives and a selectable feed.',feed:'mixed',duration:180,goals:[]},
 defense:{name:'Defensive mastery',description:'Avoid, manually evade and catch real incoming throws.',feed:'pressure',duration:90,goals:[['dodges',5,'Evasions'],['manualDodges',2,'Body evasions'],['catches',2,'Catches']]},
 precision:{name:'Release precision',description:'Hit the stationary target and time the precision release window.',feed:'off',duration:90,map:0,goals:[['hits',5,'Hits'],['perfectReleases',3,'Precision releases']]},
 bank:{name:'Ricochet specialist',description:'Use Bank or another wall-bouncing throw to land three confirmed ricochet hits.',feed:'off',duration:120,map:3,goals:[['bankHits',3,'Bank hits']]},
 aerial:{name:'Aerial precision',description:'Launch from Apex pads and land attacks while airborne.',feed:'off',duration:90,map:4,goals:[['airHits',3,'Aerial hits']]},
 passing:{name:'Team possession',description:'Pass to the partner in the green lane and receive a return. Reposition to open the lane.',feed:'off',duration:90,map:0,size:2,goals:[['completedPasses',3,'Completed passes'],['receives',2,'Receptions']]},
 tutorial:{name:'Tutorial',description:'Step-by-step fundamentals on a calm court.',feed:'off',duration:1200,map:0,goals:[],hidden:true},
 free:{name:'Free practice',description:'Practice movement and throws without an incoming feed or completion requirement.',feed:'off',duration:180,goals:[]}
};
export function trainingId(value){return Object.hasOwn(TRAINING,value)?value:'guided'}
export function trainingProgress(id,stats){const goals=TRAINING[trainingId(id)].goals.map(([stat,target,label])=>({stat,target,label,current:Math.min(target,Math.max(0,Number(stats?.[stat])||0))}));return {goals,complete:goals.length>0&&goals.every(g=>g.current>=g.target)}}
export function trainingSpawn(s,a){
 if(!s.drill||s.trainingPreset==='guided')return a;
 const id=s.trainingPreset;
 if(id==='tutorial'){if(a.team===0){a.x=0;a.z=-6;a.cd=0;a.yaw=0}else{a.x=0;a.z=5;a.yaw=Math.PI}return a}
 if(id==='passing'){if(a.id===1){a.x=0;a.z=-8;a.cd=0}else if(a.id===0){a.x=4;a.z=-3;a.hold=false;a.reload=30;a.cd=0}else{a.x=a.id===2?0:6;a.z=10}}
 else if(a.team===0){a.x=0;a.z=id==='aerial'?-7:id==='bank'?-8:-3;a.cd=0}
 else{a.x=id==='bank'?2:0;a.z=id==='aerial'?6:id==='bank'?6:s.map.d-3}
 return a
}
