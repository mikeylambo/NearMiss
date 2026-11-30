import {bodyPose} from './body.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function athletePose(a,time=0){
 const speed=Math.hypot(a.vx,a.vz),walk=Math.sin(time*9+a.phase)*Math.min(.75,speed*.10);
 const air=a.y>.12,ev=clamp(a.evade/.38,0,1),d=ev>0?Math.sin(Math.PI*(1-ev)*.93)*.82+.18:0;
 const back=a.dodgeMode==='back'&&d>0,side=!back?d:0,release=clamp(a.release/.28,0,1),fake=clamp(a.feint/.25,0,1),charge=a.chargePose||0,catching=a.catchPose>0,land=clamp(a.land/.2,0,1);
 let p={lean:side*a.dir*-.99,arch:back?-.98*d:air?-.12:0,twist:0,drop:-.34*d-.10*land,legs:[air?-.68:walk,air?.75:-walk],knees:[air?1.05:.15,air?.9:.15],arms:[catching?-1.65:-walk*.55,a.hold?-1.25:walk*.55],elbows:[.45,.65],spread:[-.14,.14]};
 if(d){p.legs=[-.45-side*.5,.65+side*.3];p.knees=[.7,.85];p.arms[0]=-1.0;p.spread=[-.6,.6];if(!a.hold)p.arms[1]=-.8}
 if(charge||fake){p.arms[1]=.65+Math.max(charge,fake)*.95;p.elbows[1]=1.25;p.twist=.42*Math.max(charge,fake);p.arms[0]=-1.0}
 if(release){p.arms[1]=-2.25+1.8*(1-release);p.elbows[1]=.12+(.55*(1-release));p.twist=-.36*release}
 if(catching&&!release){p.arms=[-1.55,-1.55];p.elbows=[.48,.48];p.spread=[-.22,.22]}
 const posture=bodyPose(a);p.upperArch=posture.arch;p.upperLean=posture.lean;p.drop+=posture.drop;
 if(posture.crouch>0&&!air){const q=posture.crouch;p.legs=p.legs.map(v=>v*(1-q*.65)-.52*q);p.knees=p.knees.map(v=>v+1.05*q)}
 if(a.motionTime>0){if(a.motion==='slide'){p.legs=[-1.15,.25];p.knees=[.25,1.3]}else if(a.motion==='dive'){p.legs=[.5,.78];p.knees=[.35,.5]}}
 if(a.shoulder===-1){p.arms.reverse();p.elbows.reverse();p.spread=p.spread.map(v=>-v).reverse();p.twist=-p.twist}
 return p
}
