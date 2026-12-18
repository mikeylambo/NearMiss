import {TRAINING,trainingProgress,trainingSpawn} from './training.mjs';
// NEAR MISS: renderer-independent 120 Hz simulation.
import {PROFILES,AI_LEVELS,routeWaypoint,selectTarget,tacticalGoal,adaptiveProfile,defenseChoices,routeClear,observeOpponent,predictedAim,offensiveKind,teamCoordination,choosePass,offBallGoal} from './ai.mjs';
export {PROFILES} from './ai.mjs';
import {modeConfig,sanitizeLineup} from './modes.mjs';
import {TEMPERAMENTS,makeMind,strategicDecision,relationOutcome,selfOutcome,updateMind,shouldInitiate,opponentOutcome} from './strategy.mjs';
import {bodyPose,updateBody,bodySpeed,bodySegments,releasePoint,pointSegmentDistance,MOTION,motionVector,movementVelocity,groundHeight,heightAboveSupport,directionalScale,forwardShare} from './body.mjs';
export const STEP=1/120;
// Competition ball: 26 cm diameter (slightly over a regulation dodgeball for readability). Collision and visuals share it.
export const BALL_R=.13;
// A catch is a read, not a button to mash: the window is short and a miss leaves your hands out of play.
export const CATCH_WINDOW=.36,CATCH_RECOVERY=.85,FEINT_COOLDOWN=1.2;
// Dodgeball rule: each team stays in its own half. Body edge stops at the centre line (Survival is free-for-all).
export const CENTRE_GAP=.45,NEUTRAL_BALL=.6;
function halves(s){return s.gameMode!=='survival'}
export function ownSide(s,a,z){return !halves(s)||(a.team===0?z<=NEUTRAL_BALL:z>=-NEUTRAL_BALL)}
export const DRILL_PATTERNS=['mixed','high','body','low','pressure','off'];
export const MAPS=[
 {name:'Launch Court',w:13,d:19,pads:[[-8,-8],[8,-8],[-8,8],[8,8],[0,0]],cover:[[-6,0,3,2,1.45],[6,0,3,2,1.45]],floor:0x233b4e},
 {name:'Switchyard',w:15,d:20,pads:[[-9,-12],[9,12],[0,-6],[0,6],[9,-12],[-9,12]],cover:[[-7,3,3,2,2],[7,-3,3,2,2],[0,0,2,2,1.4]],floor:0x37364b},
 {name:'Skyline',w:12,d:23,pads:[[0,-13],[0,13],[-7,0],[7,0]],cover:[[-5,-5,2,5,1.5],[5,5,2,5,1.5]],floor:0x263e39},
 {name:'Parking Deck',w:9,d:16,pads:[[0,-6,10.5],[0,6,10.5]],cover:[[-5,0,2,3,1.6],[5,0,2,3,1.6]],floor:0x334054},
 {name:'Apex',w:17,d:18,pads:[[-10,0,15.5],[10,0,15.5],[0,-7,14],[0,7,14]],cover:[[-5,-4,2.5,2.5,2.6],[5,4,2.5,2.5,2.6]],floor:0x28354f},
 {name:'Hotel Lobby',w:16,d:21,pads:[[-11,-8],[11,8],[-11,8],[11,-8]],cover:[[-7,-3,5,1.5,1.15],[7,3,5,1.5,1.15],[0,-7,2,3,1.75],[0,7,2,3,1.75]],floor:0x34413b}
];
export const THROW_SPECS=[
 {name:'Drive',speed:29,gravity:10.2,spin:0,floor:.53,wall:.74,drag:.13,limit:3,reload:1.65},
 {name:'Curve',speed:24,gravity:10.2,spin:1.05,floor:.60,wall:.76,drag:.18,limit:4,reload:1.8},
 {name:'Skip',speed:24,gravity:10.2,spin:0,floor:.72,wall:.78,drag:.10,limit:4,reload:1.8},
 {name:'Lob',speed:17,gravity:10.2,spin:0,floor:.70,wall:.73,drag:.08,limit:3,reload:1.65},
 {name:'Bank',speed:27,gravity:10.2,spin:0,floor:.59,wall:.96,drag:.09,limit:6,reload:1.95}
];
export const THROWS=THROW_SPECS.map(t=>t.name);
// Default squads, chosen so both sides have the same strength at every team size (see docs/GDD.md, balance).
// Styles index PROFILES; the human takes the middle seat (floor(size/2)) and ignores that seat's style.
export const DEFAULT_SQUADS=[{styles:[0,4,1,2],moods:['steady','madman','coward','ace']},{styles:[2,3,5,0],moods:['steady','showboat','wildcard','coward']}];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const len=(x,z)=>Math.hypot(x,z);
const norm=(x,z)=>{const d=len(x,z)||1;return [x/d,z/d]};
const angle=(x)=>Math.atan2(Math.sin(x),Math.cos(x));
function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
function actor(s,team,i,n){return {id:team*n+i,team,x:(i-(n-1)/2)*4,z:(team?1:-1)*(s.map.d-5),y:0,groundY:0,vx:0,vy:0,vz:0,yaw:team?Math.PI:0,hp:3,hold:true,reload:0,cd:.6+i*.25,evade:0,catch:0,catchLock:0,dead:0,eliminated:false,flash:0,phase:i*2+team,spawn:0,dir:1,dodgeMode:'side',dodgeLock:0,release:0,feint:0,feintLock:0,airDodge:false,chargePose:0,catchPose:0,land:0,stamina:1,lean:0,bend:0,crouch:0,shoulder:1,motion:'',motionTime:0,motionLock:0,passLock:0,requestTime:0,requestLock:0,returnMate:null,returnUntil:0,returnX:0,returnZ:0,assistFrom:null,assistUntil:0,ai:{profile:team===1&&s.rival>=0?s.rival:n<=4?DEFAULT_SQUADS[team&1].styles[i]:(i+team*2)%PROFILES.length,think:0,react:0,threatId:null,planned:null,windup:0,target:-1,waypoint:null,seekPad:false,action:'POSITION',caught:false,trickLock:0,focusCounter:0,posture:null,postureTime:0,defenseLabel:'',observed:{},opponents:{},bait:null,fake:null,teamWait:0,tactic:'SOLO',mind:makeMind(team*n+i,s.temperament||(n<=4?DEFAULT_SQUADS[team&1].moods[i]:TEMPERAMENTS[(i+team*3)%TEMPERAMENTS.length].id))}}}
export function createMatch(options={}){
 let {map=0,size=3,difficulty=1,seed=13,target=12,duration=180,drill=false,rival=-1,gameMode,stage,trainingPreset}=modeConfig(options);
 map=Number.isInteger(map)&&MAPS[map]?map:0;difficulty=Number.isInteger(difficulty)?clamp(difficulty,0,2):1;
 const s={map:MAPS[map],mapIndex:map,gameMode,stage,round:1,roundLimit:duration,roundBreak:0,winner:null,elimination:gameMode==='elimination'||gameMode==='survival',rival:Number.isInteger(rival)&&rival>=0&&rival<PROFILES.length?rival:-1,drill:!!drill,pool:options.ballPool&&!drill&&gameMode!=='survival'&&!options.online?[2,4,6,6][clamp(Math.round(size),1,4)-1]:0,loose:[],trainingPreset,trainingComplete:false,drillTimer:1.8,drillCount:0,drillPattern:drill?TRAINING[trainingPreset].feed:'mixed',temperament:modeConfig(options).temperament||null,formation:['wide','compact'].includes(options.formation)?options.formation:'auto',teamFormations:Array.isArray(options.teamFormations)?[0,1].map(i=>['wide','compact'].includes(options.teamFormations[i])?options.teamFormations[i]:'auto'):null,lineup:['exhibition','elimination','untouchable'].includes(gameMode)?sanitizeLineup(options.lineup):sanitizeLineup(null),size:clamp(Math.round(size),1,4),difficulty:clamp(difficulty,0,2),seed:seed>>>0,score:[0,0],clock:duration,target,focus:1,slow:0,time:0,actors:[],balls:[],nextBall:1,events:[],mix:{thrown:[0,0,0,0,0],hit:[0,0,0,0,0],humanThrown:[0,0,0,0,0],humanHit:[0,0,0,0,0]},stats:{taken:0,throws:0,hits:0,dodges:0,catches:0,style:0,feints:0,counters:0,airDodges:0,perfect:0,bankHits:0,airHits:0,perfectReleases:0,manualDodges:0,slides:0,dives:0,shoulderSwaps:0,passes:0,completedPasses:0,receives:0,interceptions:0,assists:0,requests:0,returnPasses:0,aerialReceives:0,relayPasses:0},aiStats:{throws:0,hits:0,bankHits:0,airHits:0,evades:0,catches:0,feints:0,jumps:0,trickShots:0,postures:0,slides:0,dives:0,nearMisses:0,manualDodges:0,counterThrows:0,baits:0,baitPunishes:0,athleticThrows:0,predictedThrows:0,teamStaggers:0,crossfireThrows:0,adaptedThrows:0,leadTicks:0,chaseTicks:0,supportTicks:0,relationshipUpdates:0,passes:0,completedPasses:0,receives:0,interceptions:0,assists:0,requests:0,returnPasses:0,aerialReceives:0,relayPasses:0,tacticTicks:{}},ended:false};
 if(gameMode==='survival'){s.score=Array(6).fill(0);for(let i=0;i<6;i++)s.actors.push(spawnActor(s,i))}else{for(let t=0;t<2;t++)for(let i=0;i<s.size;i++)s.actors.push(spawnActor(s,t*s.size+i))}
 rackBalls(s);
 s.player=s.actors[gameMode==='survival'?0:Math.floor(s.size/2)];s.player.cd=0;if(s.drill&&s.trainingPreset==='guided'){s.player.x=0;s.player.z=-3;s.actors.find(a=>a.team===1).z=s.map.d-3}return s
}
function spawnActor(s,id){
 if(s.gameMode==='survival'){const a=actor(s,0,id,6),theta=id*Math.PI/3;a.id=id;a.team=id;a.ai.mind.id=id;a.x=Math.sin(theta)*(s.map.w-3);a.z=-Math.cos(theta)*(s.map.d-5);a.yaw=Math.atan2(-a.x,-a.z);a.ai.profile=s.rival>=0?s.rival:id%PROFILES.length;a.hp=1;return a}
 const a=actor(s,Math.floor(id/s.size),id%s.size,s.size),seat=s.lineup[a.team]?.[id%s.size];if(seat?.profile>=0)a.ai.profile=seat.profile;if(seat?.temperament)a.ai.mind=makeMind(id,seat.temperament);if(s.elimination)a.hp=1;if(s.drill&&id===0){a.x=0;a.z=-3;a.cd=0}const out=trainingSpawn(s,a);if(s.pool)out.hold=false;return out
}
function addStyle(s,a,points){if(human(s,a))statsFor(s,a).style+=points;if(s.gameMode==='untouchable')s.score[a.team]+=points}

// Finite ball pool (tournament rules): a thrown ball that is not caught lands on the floor and any athlete can pick it up.
function looseSpot(s,x,z){const m=s.map;x=clamp(x,-m.w+.7,m.w-.7);z=clamp(z,-m.d+.7,m.d-.7);for(const [cx,cz,w,d] of m.cover){const ox=w/2+.75-Math.abs(x-cx),oz=d/2+.75-Math.abs(z-cz);if(ox>0&&oz>0){if(ox<oz)x=cx+(x>=cx?1:-1)*(w/2+.75);else z=cz+(z>=cz?1:-1)*(d/2+.75)}}return [clamp(x,-m.w+.5,m.w-.5),clamp(z,-m.d+.5,m.d-.5)]}
function dropLoose(s,x,z){const [px,pz]=looseSpot(s,x,z);s.loose.push({id:s.nextBall++,x:px,y:BALL_R,z:pz,vx:0,vy:0,vz:0,team:-1,owner:-1,kind:0,spin:0,life:1,loose:true})}
function rackBalls(s){s.loose=[];if(!s.pool)return;for(let i=0;i<s.pool;i++){const x=-s.map.w+(i+.5)*(s.map.w*2/s.pool);s.loose.push({id:s.nextBall++,x,y:BALL_R,z:0,vx:0,vy:0,vz:0,team:-1,owner:-1,kind:0,spin:0,life:1,loose:true})}for(const a of s.actors)a.hold=false}
function nearestLoose(s,a){let best=null,bd=1e9;for(const b of s.loose){const own=ownSide(s,a,b.z);if(!own)continue;const d=len(b.x-a.x,b.z-a.z)+(b.claim!==undefined&&b.claim!==a.id?4:0);if(d<bd){bd=d;best=b}}return best}
function poolStep(s){
 for(const b of s.balls)if(b.life<=0&&!b.consumed&&b.owner>=0&&!b.dropped){b.dropped=true;dropLoose(s,b.x,b.z)}
 for(const a of s.actors)if(a.hold&&(a.dead>0||a.eliminated)){a.hold=false;a.reload=0;dropLoose(s,a.x,a.z)}
 for(const l of [...s.loose]){let who=null,wd=2.4;for(const a of s.actors){if(a.hold||a.eliminated||a.dead>0||a.spawn>0||a.y>1.1||!ownSide(s,a,l.z))continue;const d=len(a.x-l.x,a.z-l.z);if(d<wd){wd=d;who=a}}
  if(who){who.hold=true;who.reload=0;who.cd=Math.max(who.cd,.22);who.catch=0;who.catchLock=0;who.requestTime=0;s.loose.splice(s.loose.indexOf(l),1);emit(s,'pickup',{actor:who.id,team:who.team,x:l.x,y:l.y,z:l.z})}}
}
function finish(s,winner){s.winner=winner;s.ended=true;emit(s,'end',{winner})}
function leading(scores){const max=Math.max(...scores),leaders=scores.map((v,i)=>v===max?i:-1).filter(i=>i>=0);return leaders.length===1?leaders[0]:null}
function evaluateMatch(s){
 if(s.drill&&trainingProgress(s.trainingPreset,s.stats).complete){s.trainingComplete=true;finish(s,null);return}
 if(s.gameMode==='survival'){const live=s.actors.filter(active);if(live.length<=1||s.clock<=0)finish(s,live.length===1?live[0].team:null);return}
 if(s.gameMode==='elimination'){const live=[0,1].map(team=>s.actors.filter(a=>a.team===team&&active(a)).length);if(live[0]===0||live[1]===0||s.clock<=0){const w=leading(live);if(w!==null)s.score[w]++;if(s.score.some(n=>n>=s.target)||s.round>=5){finish(s,leading(s.score));return}s.roundBreak=2;emit(s,'round',{round:s.round,winner:w})}return}
 if(s.clock<=0||(!s.drill&&s.score.some(n=>n>=s.target)))finish(s,s.drill?null:leading(s.score))
}
function nextRound(s){s.round++;s.clock=s.roundLimit;s.balls=[];s.slow=0;s.focus=1;for(const a of s.actors){const mind=a.ai.mind;Object.assign(a,spawnActor(s,a.id));a.ai.mind=mind}rackBalls(s);if(!s.online&&!s.spectator)s.player.cd=0;if(s.online)for(const a of s.actors){a.focusTimer=0;if(a.human)a.cd=0}emit(s,'roundStart',{round:s.round})}
function emit(s,type,extra={}){s.events.push({type,...extra});if(s.events.length>128)s.events.shift()}
export function padBoost(map,a){const p=map.pads.find(([x,z])=>len(x-a.x,z-a.z)<2);return p?(p[2]||12):0}
function nearPad(s,a){return padBoost(s.map,a)>0}
const human=(s,a)=>!s.spectator&&(s.online?!!a.human:a===s.player);
const statsFor=(s,a)=>s.online?a.personalStats:s.stats;
const meter=(s,a)=>s.online?a.stamina:s.focus;
function gain(s,a,amount){if(s.online)a.stamina=clamp(a.stamina+amount,0,1);else s.focus=clamp(s.focus+amount,0,1)}
function highlight(s,kind,a,extra={}){if(!s.online&&!s.drill)emit(s,'highlight',{kind,actor:a?.id,team:a?.team,...extra})}
function personal(s,a,type,extra={}){emit(s,type,{...extra,...(s.online?{recipient:a.id}:{})})}
function active(a){return a.dead<=0&&!a.eliminated}
export function clearSight(s,a,b){for(const [x,z,w,d,h] of s.map.cover){const dx=b.x-a.x,dz=b.z-a.z;let lo=0,hi=1;for(const [p,v,c,half] of [[a.x,dx,x,w/2],[a.z,dz,z,d/2]]){if(Math.abs(v)<1e-8){if(Math.abs(p-c)>half){lo=2;break}}else{let t0=(c-half-p)/v,t1=(c+half-p)/v;if(t0>t1)[t0,t1]=[t1,t0];lo=Math.max(lo,t0);hi=Math.min(hi,t1)}}if(lo<=hi&&Math.min(a.y+1.25+(b.y-a.y)*lo,a.y+1.25+(b.y-a.y)*hi)<h)return false}return true}
export function aimTarget(s,a,yaw=a.yaw){return s.actors.filter(b=>b.team!==a.team&&active(b)&&b.spawn<=0).map(b=>({b,d:len(b.x-a.x,b.z-a.z),error:Math.abs(angle(Math.atan2(b.x-a.x,b.z-a.z)-yaw))})).filter(o=>o.error<.22&&o.d<32&&clearSight(s,a,o.b)).sort((x,y)=>x.error-y.error)[0]?.b||null}
export function threatInfo(s,a=s.player,visibleOnly=false,passOnly=false){
 let best=null;
 for(const b of s.balls){
  if(b.team===a.team||b.life<=0||passOnly&&!b.pass||b.pass&&(!visibleOnly||a.hold))continue;
  const vx=b.vx-a.vx,vz=b.vz-a.vz,dx=b.x-a.x,dz=b.z-a.z,v2=vx*vx+vz*vz;
  if(v2<1)continue;
  const front=dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw);
  if(visibleOnly&&((front<-.5&&Math.hypot(dx,dz)>4)||!clearSight(s,a,{...b,y:b.y-1.25})))continue;
  const t=-(dx*vx+dz*vz)/v2;if(t<0||t>.85)continue;
  const miss=Math.hypot(dx+vx*t,dz+vz*t),y=b.y+b.vy*t-5.1*t*t-a.y;
  if(miss>1.6||y<-.5||y>2.5)continue;
  const localSide=dx*Math.cos(a.yaw)-dz*Math.sin(a.yaw),crossSide=(dx+vx*t)*Math.cos(a.yaw)-(dz+vz*t)*Math.sin(a.yaw);
  if(!best||t<best.time)best={id:b.id,time:t,miss,side:localSide>1?'LEFT':localSide<-1?'RIGHT':front<0?'REAR':'FRONT',height:y>1.4?'HIGH':y<.55?'LOW':'BODY',crossSide,crossHeight:y,frontal:front>0,pass:!!b.pass}
 }
 return best
}
// Shared, side-effect-free release calculation for live projectiles and trajectory previews.
export function chargePower(seconds){return .60+.40*clamp(seconds/.6,0,1)}
export function launchState(s,a,kind=0,target=null,pitch=0,charge=1,spinDir=1,precision=false){
 kind=clamp(kind|0,0,THROW_SPECS.length-1);charge=clamp(charge,.55,1);
 const spec=THROW_SPECS[kind],counter=(s.online?(a.focusTimer||0)>0:!s.spectator&&a.id===s.player.id&&s.slow>0)||(s.gameMode==='untouchable'&&(s.spectator||s.online&&!a.human||!s.online&&a.id!==s.player.id)&&(a.ai.focusCounter||0)>0),air=heightAboveSupport(s.map,a)>.25;
 let speed=spec.speed*charge*(counter?1.12:1)*(precision?1.07:1),dx=Math.sin(a.yaw),dz=Math.cos(a.yaw);
 const origin=releasePoint(a);let x=clamp(origin.x,-s.map.w+BALL_R+.001,s.map.w-BALL_R-.001),z=clamp(origin.z,-s.map.d+BALL_R+.001,s.map.d-BALL_R-.001),y=origin.y,vy=2+pitch*speed;
 // Prevent a shifted release from originating beyond or inside nearby cover.
 for(let i=1;i<=8;i++){const t=i/8,px=a.x+(x-a.x)*t,pz=a.z+(z-a.z)*t;if(s.map.cover.some(([ox,oz,w,d,h])=>y<h+BALL_R&&Math.abs(px-ox)<w/2+BALL_R&&Math.abs(pz-oz)<d/2+BALL_R)){const safe=(i-1)/8;x=a.x+(x-a.x)*safe;z=a.z+(z-a.z)*safe;break}}
 // Curve and bank are free-aim skill shots. Skip assists horizontal direction only.
 if(target&&kind!==1&&kind!==4){let t=clamp(len(target.x-x,target.z-z)/speed,.1,2.2);[dx,dz]=norm(target.x+target.vx*t*.65-x,target.z+target.vz*t*.65-z);vy=(target.y+1-y)/t+spec.gravity*.5*t}
 if(kind===2)vy=-4.4+pitch*4;
 if(kind===3)vy=Math.max(vy,8.5+pitch*8);
 // A downward aerial drive is a spike, not a separate move slot.
 const spike=kind===0&&air&&pitch<-.22;if(spike){vy=Math.min(-3,pitch*speed);speed*=1.1}
 return {x,y,z,vx:dx*speed+a.vx*.24,vy,vz:dz*speed+a.vz*.24,team:a.team,owner:a.id,kind,spin:kind===1?(spinDir<0?-1:1)*spec.spin*(.65+.35*charge):0,bounces:0,wallBounces:0,life:5,near:null,seen:false,counter,air,spike,precision};
}
export function throwBall(s,a,kind=0,target=null,pitch=0,charge=1,spinDir=1,precision=false){
 if(s.ended||!active(a)||a.spawn>0||!a.hold||a.cd>0||a.feint>0)return false;
 const b=launchState(s,a,kind,target,pitch,charge,spinDir,precision),spec=THROW_SPECS[b.kind];
 s.balls.push({...b,id:s.nextBall++,assistFrom:a.assistUntil>s.time?a.assistFrom:null,assistUntil:a.assistUntil});a.assistFrom=null;a.assistUntil=0;
 s.mix.thrown[b.kind]++;if(human(s,a))s.mix.humanThrown[b.kind]++;
 a.release=.28;a.chargePose=0;a.hold=false;a.reload=human(s,a)?spec.reload:2.2+random(s)*1.1;a.cd=.32;
 if(!human(s,a)){s.aiStats.throws++;if(a.motionTime>0||b.air||bodyPose(a).amount>.15)s.aiStats.athleticThrows++;if(a.ai.focusCounter>0||a.ai.caught)s.aiStats.counterThrows++;a.ai.caught=false;a.ai.focusCounter=0;if(b.kind===1||b.kind===4)s.aiStats.trickShots++}
 if(human(s,a)){a.ai.caught=false;const st=statsFor(s,a);st.throws++;if(b.counter)st.counters++;if(precision)st.perfectReleases++;personal(s,a,'throw',{x:b.x,y:b.y,z:b.z,focus:b.counter,air:b.air,spike:b.spike,precision})}return true
}
// A pass is a separate, non-damaging projectile; it never awards Focus or style.
export function eligibleReceiver(s,a,b){
 return !!b&&b.id!==a.id&&b.team===a.team&&active(b)&&b.spawn<=0&&!b.hold&&(s.pool||b.reload>len(b.x-a.x,b.z-a.z)/22+.12)&&!s.balls.some(q=>q.pass&&q.receiver===b.id&&q.life>0)&&len(b.x-a.x,b.z-a.z)>=2&&len(b.x-a.x,b.z-a.z)<=20&&clearSight(s,a,b)
}
export function passTarget(s,a,yaw=a.yaw){
 return s.actors.filter(b=>eligibleReceiver(s,a,b)).map(b=>({b,error:Math.abs(angle(Math.atan2(b.x-a.x,b.z-a.z)-yaw)),distance:len(b.x-a.x,b.z-a.z)})).filter(o=>o.error<1.25).sort((x,y)=>x.error*8+x.distance*.15-y.error*8-y.distance*.15||x.b.id-y.b.id)[0]?.b||null
}
export function requestPass(s,a=s.player){
 if(s.ended||!active(a)||a.hold||a.spawn>0||a.requestLock>0||(a.reload<.45&&!s.pool)||!s.actors.some(b=>b!==a&&b.team===a.team&&active(b)))return false;
 a.requestTime=s.pool?1.25:Math.min(1.25,a.reload);a.requestLock=1.6;
 if(human(s,a))statsFor(s,a).requests++;else s.aiStats.requests++;
 emit(s,'passRequest',{requester:a.id,team:a.team});return true
}
export function passAction(s,a=s.player){return a.hold?passBall(s,a):requestPass(s,a)}
export function passBall(s,a=s.player,target=passTarget(s,a)){
 if(s.ended||!active(a)||a.spawn>0||!a.hold||a.cd>0||a.feint>0||a.passLock>0||!eligibleReceiver(s,a,target))return false;
 const origin=launchState(s,a,0),speed=22;
 let t=clamp(len(target.x-origin.x,target.z-origin.z)/speed,.08,1);
 let x=target.x,z=target.z;
 for(let i=0;i<3;i++){x=clamp(target.x+target.vx*t*.8,-s.map.w+.45,s.map.w-.45);z=clamp(target.z+target.vz*t*.8,-s.map.d+.45,s.map.d-.45);t=clamp(len(x-origin.x,z-origin.z)/speed,.08,1.25)}
 const futureY=Math.max(groundHeight(s.map,{...target,x,z}),target.y+target.vy*t-9*t*t),y=futureY+Math.max(.55,1.1-(target.crouch||0)*.35),vy=(y-origin.y)/t+5.1*(t+STEP);
 s.balls.push({...origin,id:s.nextBall++,pass:true,receiver:target.id,returnPass:target.returnMate===a.id&&target.returnUntil>s.time&&len(target.x-target.returnX,target.z-target.returnZ)>2,relay:!!a.ai.caught,kind:0,counter:false,precision:false,spike:false,spin:0,vx:(x-origin.x)/t,vz:(z-origin.z)/t,vy,life:Math.min(1.3,t+.24)});
 a.returnMate=target.id;a.returnUntil=s.time+2.65;a.returnX=a.x;a.returnZ=a.z;if(a.ai.caught){if(human(s,a))statsFor(s,a).relayPasses++;else s.aiStats.relayPasses++;a.ai.caught=false}a.hold=false;a.reload=2.65;a.cd=.32;a.release=.28;a.chargePose=0;a.passLock=1.25;a.assistFrom=null;a.assistUntil=0;
 if(human(s,a)){statsFor(s,a).passes++;personal(s,a,'pass',{x:origin.x,y:origin.y,z:origin.z,receiver:target.id})}else s.aiStats.passes++;
 return true
}
export function evade(s,a=s.player,dir=1,mode='side',dx=0,dy=0){
 const air=heightAboveSupport(s.map,a)>.15;
 if(s.ended||!active(a)||a.evade>0||a.motionTime>0||a.motionLock>0||a.dodgeLock>0||(air&&a.airDodge))return false;
 if((human(s,a)?meter(s,a):a.stamina)<.25){if(human(s,a))personal(s,a,'denied',{action:'evade',reason:'focus'});return false}
 const live=s.drill&&human(s,a)&&!!threatInfo(s,a);
 a.dir=dir<0?-1:1;a.evade=.38;a.dodgeLock=.52;a.dodgeMode=mode==='back'?'back':'side';
 // Omni-directional burst: (dx,dy) is the held direction in the athlete's frame (dx>0 left, dy>0 forward).
 const m=Math.hypot(dx,dy);
 if(m>.3){const nx=dx/m,ny=dy/m,sn=Math.sin(a.yaw),cs=Math.cos(a.yaw),fs=ny>0?11:8;a.dir=nx<-.01?-1:1;a.dodgeMode=Math.abs(ny)>.6&&Math.abs(nx)<.55?(ny<0?'back':'forward'):'side';a.vx=cs*nx*13+sn*ny*fs;a.vz=-sn*nx*13+cs*ny*fs}
 else if(a.dodgeMode==='back'){a.vx=-Math.sin(a.yaw)*7;a.vz=-Math.cos(a.yaw)*7}
 else{a.vx=Math.cos(a.yaw)*a.dir*13;a.vz=-Math.sin(a.yaw)*a.dir*13}
 if(air){a.airDodge=true;if(human(s,a))statsFor(s,a).airDodges++}
 if(human(s,a)){gain(s,a,-.25);if(live)statsFor(s,a).liveEvades=(statsFor(s,a).liveEvades||0)+1;personal(s,a,'evade',{mode:a.dodgeMode,air})}else{a.stamina-=.25;s.aiStats.evades++}return true
}
export function feint(s,a=s.player){
 if(s.ended||!active(a)||a.spawn>0||!a.hold||a.feintLock>0||a.cd>0)return false;
 a.feint=.25;a.feintLock=FEINT_COOLDOWN;a.chargePose=0;
 if(human(s,a)){statsFor(s,a).feints++;personal(s,a,'feint')}else s.aiStats.feints++;
 // A fake is a visible stimulus, not a command to dodge. Resolve after reaction delay.
 for(const b of s.actors){if(human(s,b)||b.team===a.team||!active(b)||b.ai.fake)continue;
 const d=len(a.x-b.x,a.z-b.z),f=(a.x-b.x)*Math.sin(b.yaw)+(a.z-b.z)*Math.cos(b.yaw);
 if(d<16&&f>d*.65&&clearSight(s,b,a)&&random(s)<[.65,.46,.25][s.difficulty])b.ai.fake={source:a.id,delay:AI_LEVELS[s.difficulty].reaction,dir:random(s)<.5?-1:1}}

 return true
}
export function jump(s,a=s.player){if(!s.ended&&active(a)&&a.motionTime<=0&&(a.y<.03||s.map.cover.some(([x,z,w,d,h])=>Math.abs(a.y-h)<.03&&Math.abs(a.x-x)<w/2+.42&&Math.abs(a.z-z)<d/2+.42))&&a.vy<=0){a.vy=padBoost(s.map,a)||7.7;if(!human(s,a))s.aiStats.jumps++;return true}return false}
export function catchBall(s,a=s.player){if(s.ended||!active(a)||a.spawn>0||a.catch>0||a.catchLock>0||a.hold)return false;a.catch=CATCH_WINDOW;a.catchPose=CATCH_WINDOW;return true}
export function startMotion(s,a,type,input={}){
 const spec=MOTION[type];if(!spec||s.ended||!active(a)||a.evade>0||a.dodgeLock>0||a.motionTime>0||a.motionLock>0)return false;
 const air=a.y-groundHeight(s.map,a)>.04||Math.abs(a.vy)>.05;
 if(type==='slide'){
  // A slide is a committed forward skid: grounded, at running speed, and moving the way the athlete faces. No backward or sideways slides.
  if(air)return false;const speed=Math.hypot(a.vx,a.vz),f=Math.sin(a.yaw)*a.vx+Math.cos(a.yaw)*a.vz;
  if(speed<spec.minSpeed||f<spec.minSpeed*.85||f<speed*.72)return false;
 }else if(type==='dive'){
  // Dive: a committed head-first leap. Works from rest, at speed and once per airtime; the input picks the direction.
  if(air&&a.airDive)return false;
 }
 if((human(s,a)?meter(s,a):a.stamina)<spec.cost){if(human(s,a))personal(s,a,'denied',{action:type,reason:'focus'});return false}
 Object.assign(a,motionVector(a,input,type),{motion:type,motionTime:spec.duration,motionLock:spec.lock});
 if(type==='dive'){a.diveYaw=Math.atan2(a.vx,a.vz);if(air){a.airDive=true;a.vy=clamp(a.vy,-1,2.6)}else{a.vy=spec.leap;a.y+=.01}}
 if(human(s,a)){gain(s,a,-spec.cost);statsFor(s,a)[type==='slide'?'slides':'dives']++;personal(s,a,'motion',{motion:type,air})}else{a.stamina-=spec.cost;s.aiStats[type==='slide'?'slides':'dives']++}
 return true
}
function applyAthleticInput(s,a,input){a.pace=input.pace==='walk'||input.pace==='sprint'?input.pace:'run';if(!active(a))return;if(input.shoulderSwitch){a.shoulder=a.shoulder===-1?1:-1;if(human(s,a))statsFor(s,a).shoulderSwaps++}if(input.dive)startMotion(s,a,'dive',input);else if(input.slide)startMotion(s,a,'slide',input)}
function move(s,a,dt,dx,dz){
 if(a.eliminated)return;
 if(a.dead>0){a.dead-=dt;if(a.dead<=0){const mind=a.ai.mind,fresh=spawnActor(s,a.id);Object.assign(a,fresh,{spawn:1.25});a.ai.mind=mind;if(s.online)a.focusTimer=0}return}
 if(!s.online||!a.human)a.stamina=clamp(a.stamina+dt*.16,0,1);
 for(const k of ['dodgeLock','motionLock','passLock','requestTime','requestLock','release','feint','feintLock','catchLock','catchPose','land'])a[k]=Math.max(0,a[k]-dt);
 a.cd=Math.max(0,a.cd-dt);const reaching=a.catch>0;a.catch=Math.max(0,a.catch-dt);
 // Only a window that runs out on its own is a whiff; a catch or interception zeroes it directly.
 if(reaching&&a.catch===0&&!a.hold){a.catchLock=CATCH_RECOVERY;if(human(s,a)&&!s.spectator)personal(s,a,'whiff')}
 a.flash=Math.max(0,a.flash-dt);a.spawn=Math.max(0,a.spawn-dt);
 if(!a.hold){a.reload-=dt;if(a.reload<=0){a.reload=0;if(!s.pool)a.hold=true}}
 if(a.hold){a.catch=0;a.requestTime=0;a.returnUntil=0}
 a.diveRecover=Math.max(0,(a.diveRecover||0)-dt);if(a.motionTime>0){a.motionTime=Math.max(0,a.motionTime-dt);const drag=MOTION[a.motion]?.drag||3;a.vx*=Math.exp(-drag*dt);a.vz*=Math.exp(-drag*dt);if(a.motionTime===0){if(a.motion==='dive')a.diveRecover=.45;a.motion=''}}else if(a.evade>0){a.evade=Math.max(0,a.evade-dt);a.vx*=Math.exp(-2.4*dt);a.vz*=Math.exp(-2.4*dt)}else{
 const wantDir=Math.hypot(dx,dz)>.1,fwd=forwardShare(a.yaw,dx,dz),sprinting=human(s,a)&&a.pace==='sprint'&&wantDir&&fwd>.55&&(a.sprintE??1)>.04;a.sprintE=sprinting?Math.max(0,(a.sprintE??1)-dt*.3):Math.min(1,(a.sprintE??1)+dt*.2);a.sprinting=sprinting;
 const speed=(human(s,a)?7.8:5.2+s.difficulty*.55)*bodySpeed(a)*directionalScale(fwd)*(sprinting?1.3:human(s,a)&&a.pace==='walk'?.55:1),grounded=a.vy<=0&&Math.abs(a.y-groundHeight(s.map,a))<.03;Object.assign(a,movementVelocity(a,dx,dz,speed,dt,grounded))}
 for(const axis of ['x','z']){const old=a[axis];const proposed=old+a['v'+axis]*dt;a[axis]=clamp(proposed,-(axis==='x'?s.map.w:s.map.d)+.45,(axis==='x'?s.map.w:s.map.d)-.45);if(a[axis]!==proposed)a['v'+axis]=0;
 if(axis==='z'&&halves(s)&&(a.team===0?old<=-CENTRE_GAP+1e-6:old>=CENTRE_GAP-1e-6)){const lim=a.team===0?Math.min(a.z,-CENTRE_GAP):Math.max(a.z,CENTRE_GAP);if(lim!==a.z){a.z=lim;a.vz=0}}
 if(s.map.cover.some(([x,z,w,d,h])=>a.y<h&&Math.abs(a.x-x)<w/2+.42&&Math.abs(a.z-z)<d/2+.42)){a[axis]=old;a['v'+axis]=0}}
 const support=groundHeight(s.map,a);a.groundY=support;if(a.vy===0&&Math.abs(a.y-support)<.025){a.y=support;return}
 if(a.y>0||a.vy>0){const oldY=a.y;a.vy-=18*dt;a.y+=a.vy*dt;const roof=s.map.cover.filter(([x,z,w,d,h])=>Math.abs(a.x-x)<w/2+.42&&Math.abs(a.z-z)<d/2+.42&&oldY>=h&&a.y<=h&&a.vy<0).reduce((h,c)=>Math.max(h,c[4]),0);if(roof){a.y=roof;a.groundY=roof;a.vy=0;a.airDodge=false;a.airDive=false;a.land=.2;if(human(s,a))personal(s,a,'land',{x:a.x,y:roof+.05,z:a.z})}if(a.y<=0){const boost=a.vy<-4?padBoost(s.map,a):0,bounce=boost>0;a.y=0;a.groundY=0;a.airDodge=false;a.airDive=false;a.land=a.motion==='dive'&&a.motionTime>0?0:.2;a.vy=boost*.875;if(!bounce&&human(s,a))personal(s,a,'land',{x:a.x,y:.05,z:a.z});if(bounce&&human(s,a))personal(s,a,'bounce',{x:a.x,y:.05,z:a.z})}}
}
// Search a small deterministic set of candidate curved and bank trajectories.
export function planTrickShot(s,a,t,kind){
 const base=Math.atan2(t.x-a.x,t.z-a.z),angles=kind===1?[-.85,-.55,-.3,.3,.55,.85]:[-1.25,-.9,-.55,.55,.9,1.25],pitches=[.08,.22,.35];
 let best=null;
 // One-wall geometric mirror candidates improve the chance of genuine bank routes.
 if(kind===4)for(const side of [-1,1]){angles.push(angle(Math.atan2(2*side*(s.map.w-BALL_R)-t.x-a.x,t.z-a.z)-base));angles.push(angle(Math.atan2(t.x-a.x,2*side*(s.map.d-BALL_R)-t.z-a.z)-base))}
 for(const offset of angles)for(const pitch of pitches){
  const yaw=base+offset,spinDir=offset>0?-1:1,b=launchState(s,{...a,yaw},kind,null,pitch,.95,spinDir);
  for(let i=1;i<=150&&b.life>0;i++){advanceBall(s.map,b,STEP*2);if(kind===4&&!b.wallBounces)continue;
   const time=i*STEP*2,tx=clamp(t.x+t.vx*Math.min(time,.45),-s.map.w+.5,s.map.w-.5),tz=clamp(t.z+t.vz*Math.min(time,.45),-s.map.d+.5,s.map.d-.5);
   const error=Math.hypot(b.x-tx,b.z-tz,Math.max(0,Math.abs(b.y-(t.y+1))-.45));
   if(!best||error<best.error)best={kind,yaw,pitch,spinDir,error};
  }
 }
 return best&&best.error<2.2?best:null
}
function noteOutcome(s,actor,kind){if(!actor)return;selfOutcome(actor.ai.mind,kind);for(const mate of s.actors){if(mate===actor||mate.team!==actor.team||!active(mate)||human(s,mate))continue;if(!['hit','catch','tagged'].includes(kind))continue;if(kind!=='tagged'&&!clearSight(s,mate,actor))continue;relationOutcome(mate.ai.mind,actor.id,kind);s.aiStats.relationshipUpdates++}}
function bot(s,a,dt){
 if(!active(a)){move(s,a,dt,0,0);return}
 if(a.spawn>0){a.ai.action='REDEPLOY';const f=a.team===0?1:-1;move(s,a,dt,0,f*.5);return}
 const brain=a.ai,originalProfile=PROFILES[brain.profile],memory=brain.opponents[brain.target],baseProfile=memory&&s.time-memory.time<1.5?adaptiveProfile(originalProfile,{throws:memory.releases||0,dodges:memory.dodges,catches:memory.catches}):originalProfile,level=AI_LEVELS[s.difficulty],strategy=strategicDecision(s,a,brain.mind);updateMind(brain.mind,strategy,dt);const profile={...baseProfile,range:baseProfile.range*strategy.rangeMul,feint:baseProfile.feint*strategy.feintMul};if(strategy.holdLead)s.aiStats.leadTicks++;if(strategy.intention==='CHASE SCORE')s.aiStats.chaseTicks++;if(strategy.role==='PROTECTOR')s.aiStats.supportTicks++;
 brain.think-=dt;brain.focusCounter=Math.max(0,brain.focusCounter-dt);brain.trickLock=Math.max(0,brain.trickLock-dt);brain.react=Math.max(0,brain.react-dt);brain.postureTime=Math.max(0,brain.postureTime-dt);if(!brain.postureTime){brain.posture=null;brain.defenseLabel=''}updateBody(a,brain.posture||{},dt);brain.teamWait=Math.max(0,brain.teamWait-dt);if(brain.fake){brain.fake.delay-=dt;if(brain.fake.delay<=0){const fake=brain.fake;brain.fake=null;const source=s.actors.find(b=>b.id===fake.source&&active(b));if(source&&clearSight(s,a,source)&&evade(s,a,fake.dir)){brain.planned=null;brain.windup=0;a.chargePose=0;brain.action='BIT ON FAKE'}}}
 const incoming=threatInfo(s,a,true);
 // Remember individual projectile decisions until the projectile expires, even if threats alternate.
 const liveIds=new Set(s.balls.map(b=>b.id));for(const id of Object.keys(brain.observed))if(!liveIds.has(Number(id)))delete brain.observed[id];
 for(const obs of Object.values(brain.observed))obs.react=Math.max(0,obs.react-dt);
 if(incoming&&incoming.time<level.notice){
  let obs=brain.observed[incoming.id];if(!obs)obs=brain.observed[incoming.id]={react:level.reaction,roll:random(s),done:false};
  brain.threatId=incoming.id;brain.react=obs.react;
  if(!obs.done&&obs.react<=0&&incoming.time<=(incoming.pass?.32:Math.max(.34,level.notice-level.reaction))&&(!incoming.pass||incoming.frontal)&&a.evade<=0&&a.motionTime<=0&&brain.postureTime<=0){
   obs.done=true;brain.defended=true;
   if(obs.roll<level.defense){
    const cancel=()=>{brain.planned=null;brain.windup=0;a.chargePose=0};
    const clearMove=(vx,vz,duration)=>routeClear(s.map,a,{x:a.x+vx*duration,z:a.z+vz*duration},.48);
    for(const choice of defenseChoices(profile,incoming,a,obs.roll).filter(c=>!incoming.pass||c.name==='catch')){
     let success=false;
     if(choice.name==='catch'&&catchBall(s,a)){cancel();brain.action='CATCH';success=true}
     else if(choice.name==='posture'){brain.posture=choice.input;brain.postureTime=Math.max(.2,Math.min(.65,incoming.time+.18));brain.defenseLabel=choice.label;s.aiStats.postures++;if(brain.planned?.yaw!==undefined)cancel();success=true}
     else if(choice.name==='jump'&&jump(s,a)){if(brain.planned?.yaw!==undefined)cancel();brain.action='JUMP';success=true}
     else if(choice.name==='slide'||choice.name==='dive'){
      const input={right:choice.dir||0},v=motionVector(a,input,choice.name);
      if(clearMove(v.vx,v.vz,choice.name==='slide'?.30:.25)&&startMotion(s,a,choice.name,input)){if(brain.planned?.yaw!==undefined)cancel();brain.action=choice.name.toUpperCase();success=true}
     }else if(choice.name==='evade'){
      const dir=choice.dir,c=Math.cos(a.yaw),si=Math.sin(a.yaw),back=choice.mode==='back';
      const vx=back?-si*7:c*dir*13,vz=back?-c*7:-si*dir*13;
      if(clearMove(vx,vz,.22)&&evade(s,a,dir,choice.mode)){cancel();brain.action='EVADE';success=true}
     }
     if(success)break
    }
   }
  }
 }
 let t=s.actors.find(b=>b.id===brain.target&&active(b)&&b.spawn<=0);
 if(brain.think<=0||!t){
  brain.think=level.think+random(s)*.05;t=selectTarget(s,a);const leader=s.actors.find(b=>b.id===strategy.leaderId&&b!==a&&b.team===a.team&&active(b));if(leader&&(brain.mind.relations[leader.id]?.trust??.5)>.60){const follow=s.actors.find(b=>b.id===leader.ai.planned?.target&&b.team!==a.team&&active(b)&&b.spawn<=0);if(follow&&clearSight(s,a,follow)&&len(a.x-follow.x,a.z-follow.z)<24)t=follow}brain.target=t?.id??-1;
  if(!t){move(s,a,dt,0,0);return}
  const d=len(t.x-a.x,t.z-a.z),visible=clearSight(s,a,t);
  if(visible)brain.opponents[t.id]=observeOpponent(brain.opponents[t.id],t,s.time);
  const obs=brain.opponents[t.id],coord=teamCoordination(s,a,t);
  if(!a.hold&&(s.pool||a.reload>.85)&&a.requestLock<=0&&visible&&d<18&&s.actors.some(b=>b.team===a.team&&b!==a&&b.hold&&b.passLock<=0&&eligibleReceiver(s,b,a)&&len(b.x-t.x,b.z-t.z)>d+3))requestPass(s,a);
  if(brain.bait&&(brain.bait.target!==t.id||s.time>brain.bait.until||!a.hold))brain.bait=null;
  if(brain.bait&&visible&&obs?.evade&&obs.time>brain.bait.started)brain.bait.triggered=true;
  if(!brain.planned&&!a.evade){
   if(brain.caught&&a.hold&&a.cd<=0&&a.passLock<=0){const mate=choosePass(s,a,t,strategy,eligibleReceiver);if(mate){brain.planned={pass:true,target:mate.id};brain.windup=.18;brain.action='COUNTER RELAY'}}
   if(!brain.planned&&(brain.caught||brain.focusCounter>0)&&a.hold&&a.cd<=0&&visible&&random(s)<profile.counter){brain.planned={kind:0,target:t.id};brain.windup=Math.max(.14,level.windup*.55);brain.action='COUNTER'}
   else if(!brain.planned&&a.hold&&a.cd<=0&&a.feint<=0&&a.passLock<=0&&!brain.bait){const mate=choosePass(s,a,t,strategy,eligibleReceiver);if(mate){brain.planned={pass:true,target:mate.id};brain.windup=.18;brain.action='PASS WINDUP'}}
   if(!brain.planned&&a.hold&&a.cd<=0&&a.feint<=0&&d<strategy.attackRange&&shouldInitiate(strategy,a,t,d)){
    if(brain.bait&&brain.bait.triggered&&visible){brain.planned={kind:obs.low?2:0,target:t.id,bait:true};brain.windup=Math.max(.15,level.windup*.65);brain.bait=null;brain.action='BAIT PUNISH'}
    else if(brain.bait){brain.action='WATCH REACTION'}
    else if(visible&&d<14&&!obs?.evade&&a.feintLock<=0&&random(s)<profile.feint*(obs?.dodges>=1.6?.65:.32)&&feint(s,a)){brain.bait={target:t.id,started:s.time,until:s.time+.85,triggered:false};s.aiStats.baits++;brain.action='BAIT'}
    else if(coord.delay&&brain.teamWait<=0&&s.difficulty>0){brain.teamWait=.28;s.aiStats.teamStaggers++;brain.action='SUPPORT'}
    else if(!coord.delay||brain.teamWait<=.12){
     const kind=offensiveKind(profile,visible?obs:null,random(s),!clearSight(s,a,t));
     let trick=null;if((kind===1||kind===4)&&s.difficulty>0&&d<24&&brain.trickLock<=0){brain.trickLock=1.5;trick=planTrickShot(s,a,t,kind)}
     if(trick||visible||kind===3){brain.planned=trick?{...trick,target:t.id}:{kind:kind===1||kind===4?0:kind,target:t.id};brain.windup=level.windup*strategy.windupMul;brain.planned.adapted=!!(visible&&obs&&(obs.low||obs.crouches>=1.6||obs.catches>=1.6||obs.dodges>=1.6));brain.action=trick?'TRICK SHOT':'WINDUP'}
    }
   }
   if(!brain.planned&&!brain.bait&&a.evade<=0&&brain.teamWait<=0){brain.seekPad=!strategy.holdLead&&profile.pad>.5&&random(s)<profile.pad*.55;brain.action=brain.seekPad?'PAD ROUTE':a.hold?'POSITION':'RECOVER'}
  }
  if(!brain.planned){if(!strategy.holdLead&&nearPad(s,a)&&a.y<.03&&profile.pad>.5&&random(s)<.4)jump(s,a);let goal=tacticalGoal(s,a,t,strategy.holdLead?{...profile,range:Math.max(profile.range,strategy.retreatRange+3)}:profile);const ally=s.actors.find(b=>b.id===strategy.supportId);if(ally&&len(ally.x-t.x,ally.z-t.z)<len(a.x-t.x,a.z-t.z)+5){const dx=ally.x-t.x,dz=ally.z-t.z,m=Math.hypot(dx,dz)||1,side=a.id%2?1:-1;goal={x:ally.x+dx/m*1.5+dz/m*side*3,z:ally.z+dz/m*1.5-dx/m*side*3}}const tactic=offBallGoal(s,a,t,strategy,goal);if(s.pool&&!a.hold){const lb=nearestLoose(s,a);if(lb){tactic.goal={x:lb.x,z:lb.z};tactic.role='RETRIEVE'}}brain.tactic=tactic.role;brain.waypoint=routeWaypoint(s.map,a,tactic.goal);s.aiStats.tacticTicks[tactic.role]=(s.aiStats.tacticTicks[tactic.role]||0)+1;if(tactic.role==='GIVE AND GO'&&(s.pool||a.reload>.6)&&a.requestLock<=0&&len(a.x-a.returnX,a.z-a.returnZ)>2)requestPass(s,a)}
 }
 if(!t){move(s,a,dt,0,0);return}
 if(brain.planned){const plan=brain.planned,op=s.actors.find(b=>b.id===plan.target&&active(b)&&b.spawn<=0);
  if(!op||a.evade>0||!a.hold){brain.planned=null;brain.windup=0;a.chargePose=0}
  else{
   brain.windup-=dt;a.chargePose=clamp(1-brain.windup/level.windup,.08,1);
   if(!brain.postureTime)a.yaw=plan.yaw??Math.atan2(op.x-a.x,op.z-a.z);
   if(brain.windup<=0){
    const error=level.aimError,spreadX=(random(s)-.5)*error,spreadZ=(random(s)-.5)*error;
    let fired=false;
    if(plan.pass){fired=passBall(s,a,op)}
    else if(plan.yaw!==undefined){a.yaw+=spreadX*.045;fired=throwBall(s,a,plan.kind,null,plan.pitch,.95,plan.spinDir)}
    else if(clearSight(s,a,op)){
     const seen=brain.opponents[op.id],charge=.88+random(s)*.12;
     const target=seen&&s.time-seen.time<.5?predictedAim(s.map,a,seen,s.time,THROW_SPECS[plan.kind].speed*charge,s.difficulty):{x:op.x,y:op.y,z:op.z,vx:0,vz:0};
     target.x+=spreadX;target.z+=spreadZ;
     const spike=plan.kind===0&&heightAboveSupport(s.map,a)>1.1&&profile.pad>.7&&len(a.x-op.x,a.z-op.z)<7;
     fired=throwBall(s,a,plan.kind,target,spike?-.28:0,charge);
     if(fired&&seen)s.aiStats.predictedThrows++
    }
    if(fired&&!plan.pass){if(plan.bait)s.aiStats.baitPunishes++;if(plan.adapted)s.aiStats.adaptedThrows++;if(teamCoordination(s,a,op).crossfire){s.aiStats.crossfireThrows++;for(const mate of s.actors)if(mate!==a&&mate.team===a.team&&mate.ai.planned?.target===op.id&&!human(s,mate)){relationOutcome(a.ai.mind,mate.id,'crossfire');relationOutcome(mate.ai.mind,a.id,'crossfire');s.aiStats.relationshipUpdates+=2}}}
    brain.planned=null;a.chargePose=0;a.cd=Math.max(a.cd,.4+random(s)*.45+(strategy.holdLead?strategy.releasePatience:0));brain.action='RECOVER'
   }
   const mobile=!plan.pass&&!strategy.holdLead&&profile.strafe>.55&&!brain.postureTime&&plan.yaw===undefined&&a.y<.1&&a.motionTime<=0;
   const gx=mobile?Math.cos(a.yaw)*(a.id%2?1:-1)*.5:0,gz=mobile?-Math.sin(a.yaw)*(a.id%2?1:-1)*.5:0;
   const safe=mobile&&routeClear(s.map,a,{x:a.x+gx,z:a.z+gz},.5);move(s,a,dt,safe?gx:0,safe?gz:0);return
  }
 }
 if(!brain.postureTime)a.yaw=Math.atan2(t.x-a.x,t.z-a.z);const g=brain.waypoint||a,dx=g.x-a.x,dz=g.z-a.z,d=Math.hypot(dx,dz);
 move(s,a,dt,!brain.postureTime&&d>.2?dx/Math.max(1,d):0,!brain.postureTime&&d>.2?dz/Math.max(1,d):0)
}
// Relative swept collision against a vertical capsule. Closest point on the segment to the capsule's axis.
// Upper-body capsules extend at most .72 horizontally from the athlete center.
// A 2.4-unit broad phase is conservative for the 1.65-unit near-miss envelope.
export function sweepMayApproach(b0,b1,a){return a.x>=Math.min(b0.x,b1.x)-2.4&&a.x<=Math.max(b0.x,b1.x)+2.4&&a.z>=Math.min(b0.z,b1.z)-2.4&&a.z<=Math.max(b0.z,b1.z)+2.4}
export function sweep(b0,b1,a,neutral=false,radius=0){
 const dx=b1.x-b0.x,dy=b1.y-b0.y,dz=b1.z-b0.z;
 const cx=a.x,cz=a.z,lo=a.y+.36,hi=a.y+(a.evade>0?(a.dodgeMode==='back'?.86:1.10):1.55);
 // Convex distance function; ternary search over short fixed-step segment.
 const point=t=>({x:b0.x+dx*t,y:b0.y+dy*t,z:b0.z+dz*t});
 const segments=!neutral&&bodyPose(a).amount>.001?bodySegments(a):[[{x:cx,y:lo,z:cz},{x:cx,y:neutral?a.y+1.55:hi,z:cz}]];
 // Minimize each convex capsule distance independently; min of two need not be convex.
 let best={d:Infinity,t:0},entry=Infinity;for(const [from,to] of segments){const distance=t=>pointSegmentDistance(point(t),from,to);let l=0,r=1;for(let i=0;i<14;i++){let m=(2*l+r)/3,n=(l+2*r)/3;if(distance(m)<distance(n))r=n;else l=m}
 let local={d:Infinity,t:0};for(const t of [0,(l+r)/2,1]){const d=distance(t);if(d<local.d)local={d,t}}
 if(local.d<best.d)best=local;
 if(radius>0&&local.d<radius){let lo=0,hi=local.t;if(distance(0)<radius)entry=0;else{for(let i=0;i<16;i++){const mid=(lo+hi)/2;if(distance(mid)<radius)hi=mid;else lo=mid}entry=Math.min(entry,hi)}}
 }return {...best,entry}
}
function grade(s,b){if(b.seen||b.near===null||!active(s.player))return;b.seen=true;const d=b.near;let label=d<.75?'PERFECT EVADE':d<1.05?'GRAZE':'CLOSE CALL';let points=d<.75?300:d<1.05?200:100;s.stats.dodges++;if(b.manualNear)s.stats.manualDodges++;if(d<.75)s.stats.perfect++;addStyle(s,s.player,points);s.focus=clamp(s.focus+.17,0,1);s.slow=Math.max(s.slow,d<.75?1.05:.8);emit(s,'near',{label,points,x:b.x,y:b.y,z:b.z});if(d<.75)highlight(s,'perfect',s.player,{x:b.x,y:b.y,z:b.z})}
// Swept sphere vs expanded obstacle box. Ground and side walls share the same earliest-contact solver.
function boxContact(p,v,lo,hi,remaining){
 let enter=0,exit=remaining,normal=null;
 for(let i=0;i<3;i++){if(Math.abs(v[i])<1e-9){if(p[i]<lo[i]||p[i]>hi[i])return null;continue}
 let n=v[i]>0?-1:1,t0=((n<0?lo[i]:hi[i])-p[i])/v[i],t1=((n<0?hi[i]:lo[i])-p[i])/v[i];
 if(t0>=enter){enter=t0;normal=[0,0,0];normal[i]=n}
 exit=Math.min(exit,t1);if(enter>exit)return null}
 return normal&&enter>=0&&enter<=remaining?{time:enter,normal}:null
}
export function advanceBall(map,b,dt){
 const spec=THROW_SPECS[b.kind]||THROW_SPECS[0],segments=[],r=BALL_R;
 b.life-=dt;if(b.life<=0)return segments;
 const theta=(b.spin||0)*dt,c=Math.cos(theta),q=Math.sin(theta),vx=b.vx;
 b.vx=vx*c+b.vz*q;b.vz=b.vz*c-vx*q;
 b.vy-=spec.gravity*dt;
 let remaining=dt;
 for(let iter=0;iter<4&&remaining>1e-8;iter++){
  const p=[b.x,b.y,b.z],v=[b.vx,b.vy,b.vz];let best=null;
  const add=(time,normal,type)=>{if(time>=-1e-8&&time<=remaining&&(!best||time<best.time))best={time:Math.max(0,time),normal,type}};
  if(v[1]<0)add((r-p[1])/v[1],[0,1,0],'floor');
  for(const [i,bound] of [[0,map.w-r],[2,map.d-r]])if(Math.abs(v[i])>1e-8){const sign=Math.sign(v[i]),n=[0,0,0];n[i]=-sign;add((sign*bound-p[i])/v[i],n,'wall')}
  for(const [x,z,w,d,h] of map.cover){
   const lo=[x-w/2-r,-r,z-d/2-r],hi=[x+w/2+r,h+r,z+d/2+r];
   const hit=boxContact(p,v,lo,hi,remaining);if(hit)add(hit.time,hit.normal,'cover');
  }
  const travel=best?best.time:remaining;
  b.x+=b.vx*travel;b.y+=b.vy*travel;b.z+=b.vz*travel;remaining-=travel;
  segments.push({from:{x:p[0],y:p[1],z:p[2]},to:{x:b.x,y:b.y,z:b.z},bounce:best?.type||null,wallBounces:b.wallBounces||0});
  if(!best)break;
  const [nx,ny,nz]=best.normal,dot=b.vx*nx+b.vy*ny+b.vz*nz,rest=ny?spec.floor:spec.wall;
  if(dot<0){b.vx-=(1+rest)*dot*nx;b.vy-=(1+rest)*dot*ny;b.vz-=(1+rest)*dot*nz}
  if(ny){b.vx*=1-spec.drag;b.vz*=1-spec.drag}else{b.wallBounces=(b.wallBounces||0)+1}
  b.x+=nx*.0002;b.y+=ny*.0002;b.z+=nz*.0002;b.bounces=(b.bounces||0)+1;
  if(b.bounces>spec.limit||Math.hypot(b.vx,b.vy,b.vz)<3){b.life=0;break}
 }
 return segments
}
export function predictTrajectory(s,a,kind=0,target=null,pitch=0,charge=1,spinDir=1,precision=false){
 const b=launchState(s,a,kind,target,pitch,charge,spinDir,precision),points=[{x:b.x,y:b.y,z:b.z,bounce:null}];
 for(let i=0;i<240&&b.life>0;i++){const segments=advanceBall(s.map,b,STEP);for(const seg of segments)if(seg.bounce)points.push({...seg.to,bounce:seg.bounce});if(i%6===5)points.push({x:b.x,y:b.y,z:b.z,bounce:null})}
 return points
}
function finalizePasses(s,b){
 if(b.botNear)for(const [id,d] of Object.entries(b.botNear)){const a=s.actors.find(x=>x.id===Number(id));if(a&&active(a)&&(b.life<=0||len(b.x-a.x,b.z-a.z)>2.1)){const points=d<.75?300:d<1.05?200:100;addStyle(s,a,points);a.stamina=clamp(a.stamina+.17,0,1);if(s.online&&a.human){const st=statsFor(s,a);st.dodges++;if(b.manualNearBy?.[id])st.manualDodges++;if(d<.75)st.perfect++;a.focusTimer=Math.max(a.focusTimer,d<.75?1.05:.8);s.slow=Math.max(s.slow,a.focusTimer);personal(s,a,'near',{label:d<.75?'PERFECT EVADE':d<1.05?'GRAZE':'CLOSE CALL',points,x:b.x,y:b.y,z:b.z})}else{a.ai.focusCounter=1.05;s.aiStats.nearMisses++;if(d<.75)highlight(s,'perfect',a,{x:b.x,y:b.y,z:b.z});if(s.spectator)emit(s,'near',{label:d<.75?'PERFECT EVADE':d<1.05?'GRAZE':'CLOSE CALL',points,x:b.x,y:b.y,z:b.z});const owner=s.actors.find(x=>x.id===b.owner);if(owner&&!human(s,owner))opponentOutcome(owner.ai.mind,a.id,'evaded');if(b.manualNearBy?.[id])s.aiStats.manualDodges++}b.botScored[id]=true;delete b.botNear[id]}}
 if(!s.online&&!s.spectator&&b.near!==null&&!b.seen&&(b.life<=0||len(b.x-s.player.x,b.z-s.player.z)>2.1))grade(s,b)
}
function passStep(s,b,segments){
 const owner=s.actors.find(a=>a.id===b.owner);
 for(const seg of segments){
  const hits=[];
  for(const a of s.actors){
   if(a.id===b.owner||!active(a)||a.spawn>0||!sweepMayApproach(seg.from,seg.to,a))continue;
   const friendly=a.team===b.team;if(friendly&&a.hold)continue;
   const frontal=(seg.from.x-a.x)*Math.sin(a.yaw)+(seg.from.z-a.z)*Math.cos(a.yaw)>0,intercept=!friendly&&!a.hold&&a.catch>0&&frontal;
   const hit=sweep(seg.from,seg.to,a,false,friendly||intercept?1.02:.61);
   if(Number.isFinite(hit.entry))hits.push({a,friendly,intercept,entry:hit.entry})
  }
  hits.sort((x,y)=>x.entry-y.entry||x.a.id-y.a.id);
  if(hits.length){
   const {a,friendly,intercept,entry}=hits[0];for(const k of ['x','y','z'])b[k]=seg.from[k]+(seg.to[k]-seg.from[k])*entry;b.life=0;b.consumed=!!(friendly||intercept);
   if(friendly||intercept){
    a.hold=true;a.reload=0;a.cd=Math.max(a.cd,.16);a.catch=0;a.catchPose=.24;a.passLock=friendly?.65:1.25;a.requestTime=0;a.ai.planned=null;a.ai.windup=0;
    a.assistFrom=friendly?b.owner:null;a.assistUntil=friendly?s.time+3:0;a.ai.caught=!friendly;
    if(friendly){if(owner){if(human(s,owner))statsFor(s,owner).completedPasses++;else s.aiStats.completedPasses++;relationOutcome(owner.ai.mind,a.id,'pass');relationOutcome(a.ai.mind,owner.id,'pass')}
     if(human(s,a))statsFor(s,a).receives++;else s.aiStats.receives++;if(heightAboveSupport(s.map,a)>1.1){highlight(s,'aerial',a,{x:b.x,y:b.y,z:b.z});if(human(s,a))statsFor(s,a).aerialReceives++;else s.aiStats.aerialReceives++}if(b.returnPass&&a.id===b.receiver){if(owner&&human(s,owner))statsFor(s,owner).returnPasses++;else s.aiStats.returnPasses++;emit(s,'giveAndGo',{owner:b.owner,receiver:a.id,team:a.team});highlight(s,'return',a,{x:b.x,y:b.y,z:b.z})}
     emit(s,'passComplete',{owner:b.owner,receiver:a.id,team:a.team,x:b.x,y:b.y,z:b.z})
    }else{if(human(s,a))statsFor(s,a).interceptions++;else s.aiStats.interceptions++;emit(s,'interception',{owner:b.owner,receiver:a.id,team:a.team,x:b.x,y:b.y,z:b.z});highlight(s,'interception',a,{x:b.x,y:b.y,z:b.z})}
   }else emit(s,'passBlocked',{owner:b.owner,receiver:a.id,team:a.team,x:b.x,y:b.y,z:b.z});
   return
  }
  if(seg.bounce){b.life=0;emit(s,'passBlocked',{owner:b.owner,team:b.team,x:seg.to.x,y:seg.to.y,z:seg.to.z});return}
 }
}
// Elimination rule (GAP 2): a clean catch of a live thrown ball puts the thrower out for the round. It never applies to pass
// interceptions (nobody threw at you), to other modes, or to a thrower who is already out.
function catchOut(s,b,catcher){
 if(s.gameMode!=='elimination')return;
 const t=s.actors.find(x=>x.id===b.owner);if(!t||t.team===catcher.team||!active(t)||t.spawn>0)return;
 t.hp=0;t.eliminated=true;t.dead=2;t.flash=.24;noteOutcome(s,t,'tagged');if(s.pool&&t.hold)dropLoose(s,t.x,t.z);t.hold=false;t.vx=t.vz=t.vy=0;t.ai.planned=null;t.ai.windup=0;t.catch=0;
 emit(s,'tag',{team:catcher.team,player:t===s.player,victim:t.id,owner:catcher.id,caught:true});
 if(s.actors.filter(q=>q.team===t.team&&active(q)).length===0)highlight(s,'decisive',catcher,{x:b.x,y:b.y,z:b.z})
}
function ballStep(s,b,dt){
 const segments=advanceBall(s.map,b,dt);
 if(b.pass){passStep(s,b,segments);return}
 for(const segment of segments){const old=segment.from,end=segment.to;
 // Resolve the first intersection, independent of roster order. Catch volume is larger but only frontal.
 const candidates=[];for(const a of s.actors){if(!active(a)||a.spawn>0||a.team===b.team||!sweepMayApproach(old,end,a))continue;
 const facing=(old.x-a.x)*Math.sin(a.yaw)+(old.z-a.z)*Math.cos(a.yaw),canCatch=a.catch>0&&!a.hold&&facing>0,hit=sweep(old,end,a,false,canCatch?1.02:.61);
 if(hit.d<1.65)candidates.push({a,hit,canCatch,order:Number.isFinite(hit.entry)?hit.entry:hit.t})}
 candidates.sort((a,b)=>a.order-b.order||a.a.id-b.a.id);
 for(const {a,hit,canCatch} of candidates){
 const contact=()=>{const t=hit.entry;for(const k of ['x','y','z'])b[k]=old[k]+(end[k]-old[k])*t};
 if(canCatch&&hit.d<1.02){contact();if(b.botNear)delete b.botNear[a.id];a.catch=0;a.catchPose=.24;a.hold=true;a.reload=0;a.cd=0;a.assistFrom=null;a.assistUntil=0;a.ai.caught=true;b.life=0;b.consumed=true;noteOutcome(s,a,'catch');highlight(s,'catch',a,{x:b.x,y:b.y,z:b.z});if(!human(s,a)){s.aiStats.catches++;a.stamina=clamp(a.stamina+.3,0,1);a.ai.caught=true;addStyle(s,a,150);if(s.spectator)emit(s,'catch',{x:b.x,y:b.y,z:b.z})}if(human(s,a)){b.seen=true;statsFor(s,a).catches++;addStyle(s,a,150);gain(s,a,.3);personal(s,a,'catch',{x:b.x,y:b.y,z:b.z})}catchOut(s,b,a);finalizePasses(s,b);return}
 if(hit.d<.61){contact();if(b.botNear)delete b.botNear[a.id];b.life=0;if(human(s,a))b.seen=true;if(!(s.drill&&s.trainingPreset==='tutorial'))a.hp--;a.flash=.24;s.mix.hit[b.kind]++;if(human(s,a)){statsFor(s,a).taken++;personal(s,a,'damage',{x:b.x,y:b.y,z:b.z,hp:a.hp})}const owner=s.actors.find(x=>x.id===b.owner);noteOutcome(s,a,'damage');noteOutcome(s,owner,'hit');if(owner&&human(s,owner))s.mix.humanHit[b.kind]++;if(owner){opponentOutcome(a.ai.mind,owner.id,'damage');opponentOutcome(owner.ai.mind,a.id,'hit')}const assister=s.actors.find(x=>x.id===b.assistFrom&&x.team===b.team&&x.id!==b.owner);if(assister&&b.assistUntil>s.time){if(human(s,assister))statsFor(s,assister).assists++;else s.aiStats.assists++;relationOutcome(assister.ai.mind,b.owner,'crossfire');emit(s,'assist',{owner:b.owner,assister:assister.id,team:b.team});highlight(s,'assist',owner,{x:b.x,y:b.y,z:b.z})}if(owner&&(b.counter||b.spike||segment.wallBounces>0))highlight(s,b.counter?'counter':b.spike?'spike':'bank',owner,{x:b.x,y:b.y,z:b.z});if(owner&&!human(s,owner)){s.aiStats.hits++;if(segment.wallBounces>0)s.aiStats.bankHits++;if(b.air)s.aiStats.airHits++;if(s.spectator)emit(s,'hit',{hp:a.hp,x:b.x,y:b.y,z:b.z,bank:segment.wallBounces>0,spike:!!b.spike})}if(owner&&human(s,owner)){const st=statsFor(s,owner);st.hits++;if(segment.wallBounces>0){st.bankHits++;addStyle(s,owner,100)}if(b.air)st.airHits++;if(s.gameMode==='untouchable'&&b.counter)addStyle(s,owner,200);personal(s,owner,'hit',{hp:a.hp,x:b.x,y:b.y,z:b.z,counter:!!b.counter,bank:segment.wallBounces>0,spike:!!b.spike})}if(s.gameMode==='untouchable'&&owner&&!human(s,owner)){const attacker=s.actors.find(x=>x.id===b.owner);if(attacker){if(b.counter)addStyle(s,attacker,200);if(segment.wallBounces>0)addStyle(s,attacker,100)}}if(a.hp<=0){for(const q of s.balls){if(q.botNear)delete q.botNear[a.id];if(q.manualNearBy)delete q.manualNearBy[a.id];if(!s.online&&!s.spectator&&a===s.player){q.near=null;q.manualNear=false}}noteOutcome(s,a,'tagged');a.dead=s.drill&&a===s.player?.8:2;a.eliminated=s.elimination;if(s.pool&&a.hold)dropLoose(s,a.x,a.z);a.hold=false;a.vx=a.vz=a.vy=0;if(!s.elimination&&s.gameMode!=='untouchable')s.score[b.team]++;emit(s,'tag',{team:b.team,player:a===s.player,victim:a.id,owner:b.owner});highlight(s,(!s.elimination&&s.gameMode!=='untouchable'&&s.score[b.team]>=s.target)||s.elimination&&s.actors.filter(q=>q.team===a.team&&active(q)).length===0?'decisive':'tag',owner||a,{x:b.x,y:b.y,z:b.z})}finalizePasses(s,b);return}
 const deliberate=bodyPose(a).amount>.12&&hit.d>=.61&&sweep(old,end,a,true).d<.61;
 if((s.spectator||s.online||a!==s.player)&&hit.d<1.65&&Math.hypot(b.vx,b.vy,b.vz)>6&&(deliberate||a.evade>0||a.y-(a.groundY||0)>.25||len(a.vx,a.vz)>4)){b.botNear??={};b.botScored??={};if(!b.botScored[a.id]){b.botNear[a.id]=Math.min(b.botNear[a.id]??Infinity,hit.d);if(deliberate){b.manualNearBy??={};b.manualNearBy[a.id]=true}}}
 if(!s.online&&!s.spectator&&a===s.player&&!b.seen&&hit.d<1.65&&Math.hypot(b.vx,b.vy,b.vz)>6&&(deliberate||a.evade>0||a.y-(a.groundY||0)>.25||len(a.vx,a.vz)>4)){b.near=Math.min(b.near??Infinity,hit.d);if(deliberate)b.manualNear=true}
 }
 if(segment.bounce&&Math.hypot(b.vx,b.vy,b.vz)>6)emit(s,'ricochet',{x:end.x,y:end.y,z:end.z});
 }
 finalizePasses(s,b)
}
export function setDrillPattern(s,pattern){
 if(!s.drill||!['guided','free','tutorial'].includes(s.trainingPreset)||!DRILL_PATTERNS.includes(pattern))return false;
 s.drillPattern=pattern;s.drillTimer=.75;s.drillCount=0;s.balls=s.balls.filter(b=>b.owner!==-1);return true
}
export function spawnDrillFeed(s){
 const p=s.player;if(!s.drill||s.drillPattern==='off'||!active(p))return false;
 const index=s.drillCount,pattern=s.drillPattern,kind=pattern==='mixed'||pattern==='pressure'?['body','high','low'][index%3]:pattern;
 const height={body:1.05,high:1.92,low:.48}[kind]||1.05,speed=s.feedSpeed||(pattern==='pressure'?28:23),dx=Math.sin(p.yaw),dz=Math.cos(p.yaw);
 // Use the facing lane and shorten it before obstacles, never spawn behind a wall.
 let range=9;for(const [v,dir,bound] of [[p.x,dx,s.map.w],[p.z,dz,s.map.d]])if(Math.abs(dir)>.001)range=Math.min(range,(bound-.3-Math.sign(dir)*v)/Math.abs(dir));
 for(const [x,z,w,d,h] of s.map.cover){if(p.y+height>h+.65)continue;const hit=boxContact([p.x,p.y+height,p.z],[dx,0,dz],[x-w/2-.3,-.3,z-d/2-.3],[x+w/2+.3,h+.65,z+d/2+.3],Math.max(0,range));if(hit)range=Math.min(range,hit.time-.15)}
 if(range<1.5)return false;const flight=range/speed,y=p.y+height;
 s.balls.push({id:s.nextBall++,x:p.x+dx*range,y,z:p.z+dz*range,vx:-dx*speed,vy:5.1*flight,vz:-dz*speed,team:1,owner:-1,kind:0,spin:0,bounces:0,life:1.6,near:null,seen:false});
 s.drillCount++;emit(s,'drill',{high:kind==='high',height:kind});return true
}
export function createSpectatorMatch(options={}){const gameMode=['exhibition','elimination','untouchable','survival'].includes(options.gameMode)?options.gameMode:'exhibition';const s=createMatch({...options,gameMode});s.spectator=true;s.player.cd=.6;return s}
export function step(s,input={},real=STEP){
 if(s.ended)return;if(s.roundBreak>0){s.roundBreak=Math.max(0,s.roundBreak-real);if(s.roundBreak===0)nextRound(s);return}s.time+=real;s.clock=Math.max(0,s.clock-real);s.slow=Math.max(0,s.slow-real);s.focus=clamp(s.focus+real*.16,0,1);
 if(s.spectator){for(const a of s.actors)bot(s,a,real);for(const b of s.balls)ballStep(s,b,real);if(s.pool)poolStep(s);s.balls=s.balls.filter(b=>b.life>0);evaluateMatch(s);return}
 const p=s.player;if(Number.isFinite(input.yaw))p.yaw=input.yaw;updateBody(p,input,s.slow>0?real*.78:real);applyAthleticInput(s,p,input);
 p.chargePose=active(p)&&p.hold?clamp(input.charging||0,0,1):0;
 if(input.jump)jump(s);if(input.evade)evade(s,p,input.evade,input.dodgeMode,input.dodgeX||0,input.dodgeY||0);if(input.feint)feint(s,p);if(input.catch)catchBall(s);if(input.pass)passAction(s,p);else if(input.throw)throwBall(s,p,input.kind||0,input.assist===false?null:aimTarget(s,p),input.pitch||0,input.charge??1,input.spinDir??1,!!input.precision);
 const scale=s.slow>0?.28:1,dt=real*scale,pt=s.slow>0?real*.78:real,f=input.forward||0,r=input.right||0;
 move(s,p,pt,Math.sin(p.yaw)*f+Math.cos(p.yaw)*r,Math.cos(p.yaw)*f-Math.sin(p.yaw)*r);
 for(const a of s.actors)if(a!==p){if(s.drill){move(s,a,dt,0,0);if(s.trainingPreset==='passing'&&a.team===p.team&&active(a)&&a.spawn<=0){a.yaw=Math.atan2(p.x-a.x,p.z-a.z);if(a.hold&&a.cd<=0&&a.passLock<=0){if(eligibleReceiver(s,a,p))passBall(s,a,p);else if(p.hold){a.hold=false;a.reload=30;a.assistFrom=null;a.assistUntil=0}}}}else bot(s,a,dt)}
 if(s.drill&&s.drillPattern!=='off'&&(s.drillTimer-=real)<=0){s.drillTimer=s.feedEvery||(s.drillPattern==='pressure'?1.1:2.8);spawnDrillFeed(s)}
 for(const b of s.balls)ballStep(s,b,b.counter&&s.slow>0?real*.78:dt);if(s.pool)poolStep(s);s.balls=s.balls.filter(b=>b.life>0);
 evaluateMatch(s)
}

export function createOnlineMatch(options={},ids=[]){
 const gameMode=['exhibition','elimination','untouchable'].includes(options.gameMode)?options.gameMode:'exhibition';
 const s=createMatch({...options,gameMode,drill:false});s.online=true;
 for(const a of s.actors){a.human=ids.includes(a.id);a.personalStats={...s.stats};a.focusTimer=0;if(a.human)a.cd=0}
 return s
}
export function stepOnline(s,inputs={},real=STEP){
 if(s.ended)return;if(s.roundBreak>0){s.roundBreak=Math.max(0,s.roundBreak-real);if(s.roundBreak===0)nextRound(s);return}
 s.time+=real;s.clock=Math.max(0,s.clock-real);for(const a of s.actors){a.focusTimer=Math.max(0,(a.focusTimer||0)-real);if(a.human)a.stamina=clamp(a.stamina+real*.16,0,1)}
 s.slow=Math.max(0,...s.actors.filter(a=>a.human).map(a=>a.focusTimer));const dt=real*(s.slow>0?.28:1);
 for(const a of s.actors){if(!a.human){bot(s,a,dt);continue}
  const input=inputs[a.id]||{};if(Number.isFinite(input.yaw))a.yaw=input.yaw;updateBody(a,input,a.focusTimer>0?real*.78:dt);applyAthleticInput(s,a,input);
  a.chargePose=active(a)&&a.hold?clamp(input.charging||0,0,1):0;
  if(input.jump)jump(s,a);if(input.evade)evade(s,a,input.evade,input.dodgeMode,input.dodgeX||0,input.dodgeY||0);if(input.feint)feint(s,a);if(input.catch)catchBall(s,a);
  if(input.pass)passAction(s,a);else if(input.throw)throwBall(s,a,input.kind||0,input.assist===false?null:aimTarget(s,a),input.pitch||0,input.charge??1,input.spinDir??1,!!input.precision);
  const f=input.forward||0,r=input.right||0,pt=a.focusTimer>0?real*.78:dt;move(s,a,pt,Math.sin(a.yaw)*f+Math.cos(a.yaw)*r,Math.cos(a.yaw)*f-Math.sin(a.yaw)*r)
 }
 for(const b of s.balls){const owner=s.actors.find(a=>a.id===b.owner);ballStep(s,b,b.counter&&owner?.focusTimer>0?real*.78:dt)}s.balls=s.balls.filter(b=>b.life>0);evaluateMatch(s)
}
export function onlineSnapshot(s,id){
 const p=s.actors.find(a=>a.id===id);if(!p)return null;
 const actors=s.actors.map(({personalStats,ai,...a})=>({...a,ai:{profile:ai.profile,focusCounter:ai.focusCounter,action:ai.action,defenseLabel:ai.defenseLabel,tactic:ai.tactic,mind:{temperament:ai.mind.temperament,intention:ai.mind.intention,role:ai.mind.role,urgency:ai.mind.urgency,margin:ai.mind.margin,holdLead:ai.mind.holdLead,confidence:ai.mind.confidence,frustration:ai.mind.frustration,mood:ai.mind.mood,motivation:ai.mind.motivation,leaderId:ai.mind.leaderId}}}));
 const events=s.events.filter(e=>e.recipient===undefined||e.recipient===id).map(e=>e.type==='tag'?{...e,player:e.victim===id}:e);
 return {map:s.map,mapIndex:s.mapIndex,formation:s.formation,gameMode:s.gameMode,stage:s.stage,round:s.round,roundBreak:s.roundBreak,elimination:s.elimination,drill:false,online:true,size:s.size,score:s.score.slice(),clock:s.clock,target:s.target,focus:p.stamina,slow:s.slow,localFocus:p.focusTimer,time:s.time,pool:s.pool,loose:s.loose,actors,balls:s.balls.map(({botNear,botScored,manualNearBy,...b})=>b),player:actors.find(a=>a.id===id),events,stats:{...p.personalStats},ended:s.ended,winner:s.winner}
}
