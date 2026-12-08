// Render-only replay. The simulation is never restored from these snapshots.
export const REPLAY_HZ=30,REPLAY_PRE=3,REPLAY_POST=1.25,REPLAY_LIMIT=5;
const weights={perfect:76,bank:65,spike:75,counter:85,catch:55,interception:85,assist:70,return:60,aerial:72,tag:40,decisive:100};
const titles={perfect:'PERFECT EVASION',bank:'RICOCHET STRIKE',spike:'AERIAL SPIKE',counter:'FOCUS COUNTER',catch:'PERFECT CATCH',interception:'INTERCEPTION',assist:'TEAM ASSIST',return:'GIVE AND GO',aerial:'AERIAL RECEPTION',tag:'TAGGED OUT',decisive:'DECISIVE PLAY'};
const fields='id team x y z groundY vx vy vz yaw phase evade dodgeMode dir release feint chargePose catchPose land hold lean bend crouch motion motionTime shoulder dead eliminated flash hp diveRecover diveYaw'.split(' ');
function copyKeys(o,keys){return Object.fromEntries(keys.map(k=>[k,o[k]]))}
export function replayFrame(s){return {time:s.time,score:[...s.score],clock:s.clock,slow:s.slow,actors:s.actors.map(a=>copyKeys(a,fields)),balls:s.balls.map(b=>copyKeys(b,'id team owner x y z vx vy vz kind spin counter pass'.split(' ')))}}
// A highlight reel is only good if it is varied: each repeat of a play type is worth sharply less,
// so repeats only fill the reel when nothing else happened.
export function curateClips(clips,limit=REPLAY_LIMIT,seen={}){
 const pool=[...clips].sort((a,b)=>b.rank-a.rank||b.time-a.time),picked=[],used={};
 // A play that keeps happening this match is less of a highlight than one that happened once.
 const common=c=>Math.min(30,3*Math.max(0,(seen[c.kind]||1)-1));
 const worth=c=>c.rank-common(c)-30*(used[c.kind]||0);
 while(picked.length<limit){
  let best=-1;for(let i=0;i<pool.length;i++)if(best<0||worth(pool[i])>worth(pool[best]))best=i;
  if(best<0)break;const[c]=pool.splice(best,1);used[c.kind]=(used[c.kind]||0)+1;picked.push(c);
 }
 return picked;
}
export function highlightInfo(e){if(e.type!=='highlight'||!Object.hasOwn(weights,e.kind))return null;return {kind:e.kind,title:titles[e.kind],rank:weights[e.kind],actor:e.actor,team:e.team,x:e.x,y:e.y,z:e.z}}
export class HighlightRecorder{
 constructor(){this.reset()}
 reset(){this.frames=[];this.clips=[];this.pending=null;this.seen={};this.last=-Infinity}
 sample(s,force=false){
  if(!force&&s.time-this.last<1/REPLAY_HZ-1e-6)return;
  if(this.frames.length&&s.time===this.last){if(force)this.frames[this.frames.length-1]=replayFrame(s);return}
  this.frames.push(replayFrame(s));this.last=s.time;
  this.frames=this.frames.filter(f=>f.time>=s.time-REPLAY_PRE-REPLAY_POST-.25);
  if(this.pending&&s.time>=this.pending.time+REPLAY_POST)this.finish()
 }
 event(e,s){const info=highlightInfo(e);if(!info)return false;
  this.seen[info.kind]=(this.seen[info.kind]||0)+1;
  if(this.pending){if(s.time-this.pending.time<=REPLAY_POST&&info.rank>this.pending.rank){this.pending={...info,time:s.time};return true}return false}
  if(this.clips.some(c=>Math.abs(c.time-s.time)<2))return false;
  this.pending={...info,time:s.time};return true
 }
 finish(){const p=this.pending;if(!p)return;this.pending=null;
  const frames=this.frames.filter(f=>f.time>=p.time-REPLAY_PRE&&f.time<=p.time+REPLAY_POST+.04);
  if(frames.length<2)return;
  this.clips.push({...p,frames});this.clips=curateClips(this.clips,REPLAY_LIMIT,this.seen)
 }
}
export function playbackFrame(clip,elapsed){
 const fs=clip.frames,t=fs[0].time+Math.max(0,elapsed);
 let i=fs.findIndex(f=>f.time>=t);if(i<0)return fs[fs.length-1];if(i===0||Math.abs(fs[i].time-t)<1e-7)return fs[i];
 const a=fs[i-1],b=fs[i],u=(t-a.time)/Math.max(1e-6,b.time-a.time);
 const interp=(x,y)=>{if(!y||x.dead>0||y.dead>0||x.eliminated!==y.eliminated||Math.hypot(x.x-y.x,x.y-y.y,x.z-y.z)>3)return x;const o={...x};for(const k of ['x','y','z','vx','vy','vz'])o[k]=x[k]+(y[k]-x[k])*u;if(Number.isFinite(x.yaw)&&Number.isFinite(y.yaw))o.yaw=x.yaw+Math.atan2(Math.sin(y.yaw-x.yaw),Math.cos(y.yaw-x.yaw))*u;return o};
 return {...a,time:t,actors:a.actors.map(x=>interp(x,b.actors.find(y=>y.id===x.id))),balls:a.balls.map(x=>interp(x,b.balls.find(y=>y.id===x.id)))}
}
export function atmosphere(s){
 if(s.drill)return {intensity:0,kind:'training'};
 if(s.ended)return {intensity:.65,kind:'final'};
 if(s.slow>0)return {intensity:.45,kind:'focus'};
 if(s.clock<=15)return {intensity:.8,kind:'pressure'};
 const max=Math.max(...s.score),threshold=s.gameMode==='untouchable'?200:1;
 if(s.gameMode!=='survival'&&s.target-max<=threshold)return {intensity:.55,kind:'pressure'};
 return {intensity:.08,kind:'normal'}
}

export function replayCamera(frame,clip,map,mode='orbit',elapsed=0,reduced=false){
 const a=frame.actors.find(a=>a.id===clip.actor)||frame.actors[0]||{x:0,y:0,z:0,yaw:0};
 let anchor={x:a.x,y:a.y+1,z:a.z},position;
 if(mode==='court')return {position:{x:0,y:Math.max(map.w,map.d)*1.65,z:map.d*.75},anchor:{x:0,y:0,z:0},fov:58};
 if(mode==='ball'){
  const ball=frame.balls.slice().sort((x,y)=>Math.hypot(x.x-a.x,x.z-a.z)-Math.hypot(y.x-a.x,y.z-a.z))[0];
  if(ball)anchor={x:ball.x,y:ball.y,z:ball.z}
 }
 const angle=reduced?.7:.7+elapsed*.18;
 position=mode==='ball'?{x:anchor.x+Math.cos(angle)*6,y:anchor.y+3.5,z:anchor.z+Math.sin(angle)*6}:{x:a.x+Math.cos(angle)*7,y:a.y+4.2,z:a.z+Math.sin(angle)*7};
 position.x=Math.max(-map.w-1,Math.min(map.w+1,position.x));position.z=Math.max(-map.d-1,Math.min(map.d+1,position.z));
 for(let i=1;i<=16;i++){const t=i/16,p={x:anchor.x+(position.x-anchor.x)*t,y:anchor.y+(position.y-anchor.y)*t,z:anchor.z+(position.z-anchor.z)*t};if(map.cover.some(([x,z,w,d,h])=>p.y<h+.2&&Math.abs(p.x-x)<w/2+.2&&Math.abs(p.z-z)<d/2+.2)){const k=Math.max(0,(i-1)/16);position={x:anchor.x+(position.x-anchor.x)*k,y:Math.max(anchor.y+.5,anchor.y+(position.y-anchor.y)*k),z:anchor.z+(position.z-anchor.z)*k};break}}
 return {position,anchor,fov:62}
}
