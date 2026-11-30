// Pure presentation helpers, independent of renderer and simulation.
export function matchPressure(s){
 if(s.drill)return {label:'TRAINING SESSION',tone:'neutral'};
 if(s.roundBreak>0)return {label:'ROUND INTERVAL',tone:'neutral'};
 if(s.ended)return {label:'FINAL',tone:'neutral'};
 if(s.gameMode==='survival'){const n=s.actors.filter(a=>!a.eliminated&&a.dead<=0).length;return {label:n<=2?'FINAL DUEL':n+' ATHLETES REMAIN',tone:n<=2?'urgent':'neutral'}}
 const own=s.score[s.player.team]||0,other=Math.max(0,...s.score.filter((_,i)=>i!==s.player.team));
 if(s.gameMode==='elimination'){const ownLive=s.actors.filter(a=>a.team===s.player.team&&!a.eliminated&&a.dead<=0).length,otherLive=s.actors.filter(a=>a.team!==s.player.team&&!a.eliminated&&a.dead<=0).length;
 if(ownLive===1&&otherLive===1)return {label:'FINAL EXCHANGE',tone:'urgent'};
 if(ownLive<otherLive)return {label:'NUMERICAL DISADVANTAGE',tone:'urgent'};if(ownLive>otherLive)return {label:'NUMERICAL ADVANTAGE',tone:'advantage'}}
 if(s.clock<=15)return {label:own===other?'FINAL SECONDS · TIED':own>other?'HOLD THE LEAD':'COMEBACK WINDOW',tone:own>other?'advantage':'urgent'};
 if(s.gameMode!=='elimination'&&s.target-own<=(s.gameMode==='untouchable'?200:1))return {label:'MATCH POINT',tone:'advantage'};
 if(s.gameMode!=='elimination'&&s.target-other<=(s.gameMode==='untouchable'?200:1))return {label:'OPPONENT MATCH POINT',tone:'urgent'};
 return {label:own===other?'EVEN MATCH':own>other?'LEADING':'TRAILING',tone:own>other?'advantage':own<other?'urgent':'neutral'}
}
export function teamPossession(s,team){const live=s.actors.filter(a=>a.team===team&&!a.eliminated&&a.dead<=0&&a.spawn<=0);return {ready:live.filter(a=>a.hold).length,active:live.length,inFlight:s.balls.filter(b=>b.team===team&&b.pass&&b.life>0).length}}
export function rosterStatus(a){
 return {hp:Math.max(0,a.hp),status:a.eliminated?'OUT':a.dead>0?'RETURN':a.spawn>0?'ENTRY':a.requestTime>0&&!a.hold?'CALLING':a.motionTime>0?a.motion.toUpperCase():a.hold?'READY':'RELOAD'}
}
export function threatDirection(p,b,yaw=p.yaw){
 const dx=b.x-p.x,dz=b.z-p.z,localX=dx*Math.cos(yaw)-dz*Math.sin(yaw),localZ=dx*Math.sin(yaw)+dz*Math.cos(yaw);
 return (Math.atan2(-localX,localZ)*180/Math.PI)||0
}
