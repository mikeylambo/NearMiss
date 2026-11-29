// NEAR MISS: renderer-independent 120 Hz simulation.
export const STEP=1/120;
export const MAPS=[
 {name:'Launch Court',w:13,d:19,pads:[[-8,-8],[8,-8],[-8,8],[8,8],[0,0]],cover:[[-6,0,3,2,1.45],[6,0,3,2,1.45]],floor:0x233b4e},
 {name:'Switchyard',w:15,d:20,pads:[[-9,-12],[9,12],[0,-6],[0,6],[9,-12],[-9,12]],cover:[[-7,3,3,2,2],[7,-3,3,2,2],[0,0,2,2,1.4]],floor:0x37364b},
 {name:'Skyline',w:12,d:23,pads:[[0,-13],[0,13],[-7,0],[7,0]],cover:[[-5,-5,2,5,1.5],[5,5,2,5,1.5]],floor:0x263e39}
];
export const THROWS=['Drive','Curve','Skip'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const len=(x,z)=>Math.hypot(x,z);
const norm=(x,z)=>{const d=len(x,z)||1;return [x/d,z/d]};
const angle=(x)=>Math.atan2(Math.sin(x),Math.cos(x));
function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
function actor(s,team,i,n){return {id:team*n+i,team,x:(i-(n-1)/2)*4,z:(team?1:-1)*(s.map.d-5),y:0,vx:0,vy:0,vz:0,yaw:team?Math.PI:0,hp:3,hold:true,reload:0,cd:.6+i*.25,evade:0,catch:0,dead:0,flash:0,phase:i*2+team,spawn:0,dir:1}}
export function createMatch({map=0,size=3,difficulty=1,seed=13,target=12,duration=180}={}){
 map=Number.isInteger(map)&&MAPS[map]?map:0;difficulty=Number.isInteger(difficulty)?clamp(difficulty,0,2):1;
 const s={map:MAPS[map],mapIndex:map,size:clamp(Math.round(size),1,4),difficulty:clamp(difficulty,0,2),seed:seed>>>0,score:[0,0],clock:duration,target,focus:1,slow:0,time:0,actors:[],balls:[],nextBall:1,events:[],stats:{throws:0,hits:0,dodges:0,catches:0,style:0},ended:false};
 for(let t=0;t<2;t++)for(let i=0;i<s.size;i++)s.actors.push(actor(s,t,i,s.size));
 s.player=s.actors[Math.floor(s.size/2)];s.player.cd=0;return s
}
function emit(s,type,extra={}){s.events.push({type,...extra});if(s.events.length>128)s.events.shift()}
function nearPad(s,a){return s.map.pads.some(([x,z])=>len(x-a.x,z-a.z)<2)}
function active(a){return a.dead<=0}
export function aimTarget(s,a,yaw=a.yaw){return s.actors.filter(b=>b.team!==a.team&&active(b)).map(b=>({b,d:len(b.x-a.x,b.z-a.z),error:Math.abs(angle(Math.atan2(b.x-a.x,b.z-a.z)-yaw))})).filter(o=>o.error<.22&&o.d<32).sort((x,y)=>x.error-y.error)[0]?.b||null}
export function throwBall(s,a,kind=0,target=null,pitch=0,charge=1){
 if(s.ended||!active(a)||!a.hold||a.cd>0)return false;
 kind=clamp(kind|0,0,2);charge=clamp(charge,.55,1);
 let speed=[26,22,24][kind]*charge,dx=Math.sin(a.yaw),dz=Math.cos(a.yaw),x=a.x+dx*.65,z=a.z+dz*.65,y=a.y+1.25,vy=2+pitch*speed;
 if(target){let t=clamp(len(target.x-x,target.z-z)/speed,.1,1.6);[dx,dz]=norm(target.x+target.vx*t*.65-x,target.z+target.vz*t*.65-z);vy=(target.y+1-y)/t+5.1*t}
 if(kind===2)vy=-4.4;
 s.balls.push({id:s.nextBall++,x,y,z,vx:dx*speed+a.vx*.24,vy,vz:dz*speed+a.vz*.24,team:a.team,owner:a.id,kind,spin:kind===1?a.dir*.8:0,bounces:0,life:5,near:null,seen:false});
 a.hold=false;a.reload=a===s.player?1.65:2.2+random(s)*1.1;a.cd=.32;
 if(a===s.player){s.stats.throws++;emit(s,'throw',{focus:s.slow>0})}return true
}
export function evade(s,a=s.player,dir=1){
 if(s.ended||!active(a)||a.evade>0||a===s.player&&s.focus<.25)return false;
 a.dir=dir<0?-1:1;a.evade=.38;a.vx=Math.cos(a.yaw)*a.dir*13;a.vz=-Math.sin(a.yaw)*a.dir*13;
 if(a===s.player){s.focus-=.25;emit(s,'evade')}return true
}
export function jump(s,a=s.player){if(!s.ended&&active(a)&&a.y<.03&&a.vy<=0){a.vy=nearPad(s,a)?12:7.7;return true}return false}
export function catchBall(s,a=s.player){if(s.ended||!active(a)||a.catch>0||a.hold)return false;a.catch=.36;return true}
function move(s,a,dt,dx,dz){
 if(a.dead>0){a.dead-=dt;if(a.dead<=0){const fresh=actor(s,a.team,a.id%s.size,s.size);Object.assign(a,fresh,{spawn:1.25})}return}
 a.cd=Math.max(0,a.cd-dt);a.catch=Math.max(0,a.catch-dt);a.flash=Math.max(0,a.flash-dt);a.spawn=Math.max(0,a.spawn-dt);
 if(!a.hold&&(a.reload-=dt)<=0)a.hold=true;
 if(a.evade>0){a.evade=Math.max(0,a.evade-dt);a.vx*=Math.exp(-2.4*dt);a.vz*=Math.exp(-2.4*dt)}else{
 let speed=a===s.player?7.8:5.2+s.difficulty*.55,m=Math.max(1,len(dx,dz)),k=1-Math.exp(-12*dt);a.vx+=(dx/m*speed-a.vx)*k;a.vz+=(dz/m*speed-a.vz)*k}
 for(const axis of ['x','z']){const old=a[axis];a[axis]=clamp(old+a['v'+axis]*dt,-(axis==='x'?s.map.w:s.map.d)+.45,(axis==='x'?s.map.w:s.map.d)-.45);
 if(s.map.cover.some(([x,z,w,d,h])=>a.y<h&&Math.abs(a.x-x)<w/2+.42&&Math.abs(a.z-z)<d/2+.42)){a[axis]=old;a['v'+axis]=0}}
 if(a.y>0||a.vy>0){a.vy-=18*dt;a.y+=a.vy*dt;if(a.y<=0){const bounce=a.vy<-4&&nearPad(s,a);a.y=0;a.vy=bounce?10.5:0}}
}
function bot(s,a,dt){
 if(!active(a)){move(s,a,dt,0,0);return}
 let t=s.actors.filter(b=>b.team!==a.team&&active(b)).sort((b,c)=>len(b.x-a.x,b.z-a.z)-len(c.x-a.x,c.z-a.z))[0];if(!t){move(s,a,dt,0,0);return}
 let x=t.x-a.x,z=t.z-a.z,d=len(x,z)||1;a.yaw=Math.atan2(x,z);
 const threat=s.balls.find(b=>b.team!==a.team&&len(b.x-a.x,b.z-a.z)<4&&((a.x-b.x)*b.vx+(a.z-b.z)*b.vz)>0);
 if(threat&&random(s)<dt*(.5+s.difficulty*2)){evade(s,a,random(s)<.5?-1:1)}
 if(a.hold&&a.cd<=0&&d<28){const spread=(random(s)-.5)*[3,1.7,.6][s.difficulty];throwBall(s,a,random(s)<.22?1:0,{...t,x:t.x+spread,z:t.z+spread});a.cd=.7+random(s)*.8}
 if(random(s)<dt*.22)jump(s,a);
 let drift=Math.sin(s.time*1.2+a.phase),advance=d>12?.8:d<6?-.7:.12;move(s,a,dt,(x*advance+z*drift*.8)/d,(z*advance-x*drift*.8)/d)
}
// Relative swept collision against a vertical capsule. Closest point on the segment to the capsule's axis.
function sweep(b0,b1,a){
 const dx=b1.x-b0.x,dy=b1.y-b0.y,dz=b1.z-b0.z;
 const cx=a.x,cz=a.z,lo=a.y+.36,hi=a.y+(a.evade>0?1.10:1.55);
 // Convex distance function; ternary search over short fixed-step segment.
 const distance=t=>{let x=b0.x+dx*t,y=b0.y+dy*t,z=b0.z+dz*t;return Math.hypot(x-cx,z-cz,y-clamp(y,lo,hi))};
 let l=0,r=1;for(let i=0;i<14;i++){let m=(2*l+r)/3,n=(l+2*r)/3;if(distance(m)<distance(n))r=n;else l=m}
 const t=(l+r)/2;return {d:Math.min(distance(t),distance(0),distance(1)),t}
}
function grade(s,b){if(b.seen||b.near===null)return;b.seen=true;const d=b.near;let label=d<.75?'PERFECT EVADE':d<1.05?'GRAZE':'CLOSE CALL';let points=d<.75?300:d<1.05?200:100;s.stats.dodges++;s.stats.style+=points;s.focus=clamp(s.focus+.17,0,1);s.slow=Math.max(s.slow,.85);emit(s,'near',{label,points})}
function ballStep(s,b,dt){
 b.life-=dt;if(b.life<=0){grade(s,b);return}
 let old={x:b.x,y:b.y,z:b.z},a=b.spin*dt,c=Math.cos(a),q=Math.sin(a),vx=b.vx;b.vx=vx*c-b.vz*q;b.vz=vx*q+b.vz*c;b.vy-=10.2*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
 if(b.y<.22){b.y=.22;b.vy=-b.vy*(b.kind===2?.83:.63);b.vx*=.87;b.vz*=.87;b.bounces++;if(b.bounces>(b.kind===2?4:2))b.life=0}
 for(const [axis,max] of [['x',s.map.w],['z',s.map.d]])if(Math.abs(b[axis])>max-.22){b[axis]=clamp(b[axis],-max+.22,max-.22);b['v'+axis]*=-.78;b.bounces++;if(b.bounces>5)b.life=0}
 for(const [x,z,w,d,h] of s.map.cover)if(b.y<h+.22&&Math.abs(b.x-x)<w/2+.22&&Math.abs(b.z-z)<d/2+.22){if(Math.abs(old.x-x)>=w/2+.22){b.x=old.x;b.vx*=-.75}else if(Math.abs(old.z-z)>=d/2+.22){b.z=old.z;b.vz*=-.75}else{b.y=old.y;b.vy=Math.abs(b.vy)*.7}if(++b.bounces>5)b.life=0;break}
 if(b.life<=0){grade(s,b);return}
 for(const a of s.actors){if(!active(a)||a.spawn>0||a.team===b.team)continue;const hit=sweep(old,b,a),facing=(old.x-a.x)*Math.sin(a.yaw)+(old.z-a.z)*Math.cos(a.yaw);
 if(a.catch>0&&facing>0&&hit.d<1.02){a.catch=0;a.hold=true;a.reload=0;a.cd=0;b.life=0;if(a===s.player){b.seen=true;s.stats.catches++;s.stats.style+=150;s.focus=clamp(s.focus+.3,0,1);emit(s,'catch')}return}
 if(hit.d<.61){b.life=0;if(a===s.player)b.seen=true;a.hp--;a.flash=.24;if(b.owner===s.player.id){s.stats.hits++;emit(s,'hit',{hp:a.hp})}if(a.hp<=0){a.dead=2;a.hold=false;a.vx=a.vz=a.vy=0;s.score[b.team]++;emit(s,'tag',{team:b.team,player:a===s.player})}return}
 if(a===s.player&&!b.seen&&hit.d<1.65&&(a.evade>0||a.y>.25||len(a.vx,a.vz)>4))b.near=Math.min(b.near??Infinity,hit.d)
 }
 if(b.near!==null&&!b.seen&&len(b.x-s.player.x,b.z-s.player.z)>2.1)grade(s,b)
}
export function step(s,input={},real=STEP){
 if(s.ended)return;s.time+=real;s.clock=Math.max(0,s.clock-real);s.slow=Math.max(0,s.slow-real);s.focus=clamp(s.focus+real*.16,0,1);
 const p=s.player;if(Number.isFinite(input.yaw))p.yaw=input.yaw;
 if(input.jump)jump(s);if(input.evade)evade(s,p,input.evade);if(input.catch)catchBall(s);if(input.throw)throwBall(s,p,input.kind||0,input.assist===false?null:aimTarget(s,p),input.pitch||0,input.charge??1);
 const scale=s.slow>0?.28:1,dt=real*scale,pt=s.slow>0?real*.78:real,f=input.forward||0,r=input.right||0;
 move(s,p,pt,Math.sin(p.yaw)*f+Math.cos(p.yaw)*r,Math.cos(p.yaw)*f-Math.sin(p.yaw)*r);
 for(const a of s.actors)if(a!==p)bot(s,a,dt);
 for(const b of s.balls)ballStep(s,b,dt);s.balls=s.balls.filter(b=>b.life>0);
 if(s.clock<=0||s.score.some(n=>n>=s.target)){s.ended=true;emit(s,'end')}
}
