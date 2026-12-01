import {bodyPose} from './body.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function athletePose(a,time=0){
 const speed=Math.hypot(a.vx,a.vz),f=a.vx*Math.sin(a.yaw||0)+a.vz*Math.cos(a.yaw||0),r=a.vx*Math.cos(a.yaw||0)-a.vz*Math.sin(a.yaw||0),stride=Math.sin(time*(5+Math.min(5,speed*.6))+(a.phase||0)),walk=stride*Math.min(.75,Math.abs(f)*.10)*Math.sign(f),sideStride=stride*Math.min(.35,Math.abs(r)*.055)*Math.sign(r);
 const air=a.y-(a.groundY||0)>.12,ev=clamp(a.evade/.38,0,1),d=ev>0?Math.sin(Math.PI*(1-ev)*.93)*.82+.18:0;
 const back=a.dodgeMode==='back'&&d>0,fwdDodge=a.dodgeMode==='forward'&&d>0,side=!back&&!fwdDodge?d:0,release=clamp(a.release/.28,0,1),fake=clamp(a.feint/.25,0,1),charge=a.chargePose||0,catching=a.catchPose>0,land=clamp(a.land/.2,0,1);
 let p={lean:side*a.dir*-.99,arch:back?-.98*d:fwdDodge?.85*d:air?-.12:0,twist:0,drop:-.34*d-.10*land,legs:[air?-.68:walk,air?.75:-walk],knees:[air?1.05:.15,air?.9:.15],arms:[catching?-1.65:-walk*.55,a.hold?-1.25:walk*.55],elbows:[.45,.65],spread:[-.14,.14]};
 p.hipSpread=[-.05+sideStride,.05-sideStride];p.feet=[-walk*.35,walk*.35];if(!air&&!d){p.arch+=clamp(f/8,-1,1)*.12;p.lean+=clamp(r/8,-1,1)*-.12;p.drop-=.025*Math.abs(stride)*Math.min(1,speed/5);p.knees=p.knees.map((k,i)=>k+Math.max(0,(i===0?-walk:walk))*.65)}
 if(d){p.legs=[-.45-side*.5,.65+side*.3];p.knees=[.7,.85];p.arms[0]=-1.0;p.spread=[-.6,.6];if(!a.hold)p.arms[1]=-.8}
 if(charge||fake){p.arms[1]=.65+Math.max(charge,fake)*.95;p.elbows[1]=1.25;p.twist=.42*Math.max(charge,fake);p.arms[0]=-1.0}
 if(release){const t=1-release,settle=t*t*(3-2*t);p.arms[1]=-2.25+1.8*settle;p.elbows[1]=.12+.55*settle;p.twist=-.36*(1-settle);p.arms[0]-=.32*(1-settle)}
 if(catching&&!release){const receive=clamp(a.catchPose/.24,0,1);p.arms=[-1.15-.5*receive,-1.15-.5*receive];p.elbows=[.85-.4*receive,.85-.4*receive];p.spread=[-.20,.20]}
 const posture=bodyPose(a);p.upperArch=posture.arch;p.upperLean=posture.lean;p.drop+=posture.drop;
 if(posture.crouch>0&&!air){const q=posture.crouch;p.legs=p.legs.map(v=>v*(1-q*.65)-.52*q);p.knees=p.knees.map(v=>v+1.05*q)}
 if(a.motionTime>0){const duration=a.motion==='slide'?.64:.48,t=clamp(1-a.motionTime/duration,0,1),weight=Math.min(1,t/.12,(1-t)/.15),mix=(x,y)=>x+(y-x)*weight,legs=a.motion==='slide'?[-1.15,.25]:[.5,.78],knees=a.motion==='slide'?[.25,1.3]:[.35,.5];p.legs=p.legs.map((x,i)=>mix(x,legs[i]));p.knees=p.knees.map((x,i)=>mix(x,knees[i]));p.hipSpread=p.hipSpread.map(x=>x*(1-weight));p.feet=p.feet.map(x=>x*(1-weight))}
 if(a.shoulder===-1){p.arms.reverse();p.elbows.reverse();p.spread=p.spread.map(v=>-v).reverse();p.twist=-p.twist}
 return p
}
