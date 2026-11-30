// Render-only replay. The simulation is never restored from these snapshots.
export const REPLAY_HZ=30,REPLAY_PRE=3,REPLAY_POST=1.25,REPLAY_LIMIT=5;
const weights={perfect:90,bank:65,spike:75,counter:85,catch:55,interception:85,assist:80,return:95,aerial:70,tag:40,decisive:100};
const titles={perfect:'PERFECT EVASION',bank:'RICOCHET STRIKE',spike:'AERIAL SPIKE',counter:'FOCUS COUNTER',catch:'PERFECT CATCH',interception:'INTERCEPTION',assist:'TEAM ASSIST',return:'GIVE AND GO',aerial:'AERIAL RECEPTION',tag:'TAGGED OUT',decisive:'DECISIVE PLAY'};
const fields='id team x y z vx vy vz yaw phase evade dodgeMode dir release feint chargePose catchPose land hold lean bend crouch motion motionTime shoulder dead eliminated flash hp'.split(' ');
function copyKeys(o,keys){return Object.fromEntries(keys.map(k=>[k,o[k]]))}
export function replayFrame(s){return {time:s.time,score:[...s.score],clock:s.clock,slow:s.slow,actors:s.actors.map(a=>copyKeys(a,fields)),balls:s.balls.map(b=>copyKeys(b,'id team owner x y z vx vy vz kind spin counter pass'.split(' ')))}}
export function highlightInfo(e){if(e.type!=='highlight'||!Object.hasOwn(weights,e.kind))return null;return {kind:e.kind,title:titles[e.kind],rank:weights[e.kind],actor:e.actor,team:e.team,x:e.x,y:e.y,z:e.z}}
export class HighlightRecorder{
 constructor(){this.reset()}
 reset(){this.frames=[];this.clips=[];this.pending=null;this.last=-Infinity}
 sample(s,force=false){
  if(!force&&s.time-this.last<1/REPLAY_HZ-1e-6)return;
  if(this.frames.length&&s.time===this.last){if(force)this.frames[this.frames.length-1]=replayFrame(s);return}
  this.frames.push(replayFrame(s));this.last=s.time;
  this.frames=this.frames.filter(f=>f.time>=s.time-REPLAY_PRE-REPLAY_POST-.25);
  if(this.pending&&s.time>=this.pending.time+REPLAY_POST)this.finish()
 }
 event(e,s){const info=highlightInfo(e);if(!info)return false;
  if(this.pending){if(s.time-this.pending.time<=REPLAY_POST&&info.rank>this.pending.rank){this.pending={...info,time:s.time};return true}return false}
  if(this.clips.some(c=>Math.abs(c.time-s.time)<2))return false;
  this.pending={...info,time:s.time};return true
 }
 finish(){const p=this.pending;if(!p)return;this.pending=null;
  const frames=this.frames.filter(f=>f.time>=p.time-REPLAY_PRE&&f.time<=p.time+REPLAY_POST+.04);
  if(frames.length<2)return;
  this.clips.push({...p,frames});this.clips.sort((a,b)=>b.rank-a.rank||b.time-a.time);this.clips.length=Math.min(this.clips.length,REPLAY_LIMIT)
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
