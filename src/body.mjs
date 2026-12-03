// Continuous posture shared by authoritative physics and the presentation rig.
const bodyClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v)=>typeof v==='number'&&Number.isFinite(v)?v:0;
export function bodyInput(input={}){
 const side=bodyClamp(finite(input.lean),-1,1),bend=bodyClamp(finite(input.bend),-1,1),m=Math.max(1,Math.hypot(side,bend));
 return {lean:side/m,bend:bend/m,crouch:bodyClamp(finite(input.crouch),0,1)}
}
export function updateBody(a,input,dt){
 const p=bodyInput(input),k=1-Math.exp(-14*Math.max(0,dt));
 for(const key of ['lean','bend','crouch'])a[key]=(a[key]||0)+(p[key]-(a[key]||0))*k
}
export function bodyPose(a){
 if(a.evade>0)return {arch:0,lean:0,drop:0,crouch:0,amount:0};
 const p=bodyInput(a),motion=a.motionTime>0?a.motion:'',q=motion==='slide'?.92:motion==='dive'?.86:0;p.crouch=Math.max(p.crouch,q);if(motion==='dive')p.bend=Math.max(p.bend,.86);const amount=Math.max(Math.hypot(p.lean,p.bend),p.crouch);
 return {arch:p.bend*1.16,lean:-p.lean*1.12,drop:-p.crouch*.44,crouch:p.crouch,amount}
}
export function bodySpeed(a){const p=bodyPose(a);return 1-.27*Math.hypot(p.lean/1.12,p.arch/1.16)-.32*p.crouch}
export function upperLocal(a,x,y,z){
 const p=bodyPose(a),cz=Math.cos(p.lean),sz=Math.sin(p.lean),cx=Math.cos(p.arch),sx=Math.sin(p.arch);
 const u=x*cz-y*sz,v=x*sz+y*cz;
 return {x:u,y:.83+p.drop+v*cx-z*sx,z:v*sx+z*cx}
}
export function bodyWorld(a,p){const c=Math.cos(a.yaw),s=Math.sin(a.yaw);return {x:a.x+p.x*c+p.z*s,y:a.y+p.y,z:a.z-p.x*s+p.z*c}}
export function bodySegments(a){
 const lo=bodyWorld(a,{x:0,y:.36+bodyPose(a).drop*.42,z:0}),hip=bodyWorld(a,upperLocal(a,0,0,0)),head=bodyWorld(a,upperLocal(a,0,.72,0));
 return [[lo,hip],[hip,head]]
}
export function releasePoint(a){
 const p=bodyPose(a);const side=a.shoulder===-1?-1:1;if(p.amount<.001)return bodyWorld(a,{x:side*.24,y:1.25,z:.65});
 const point=upperLocal(a,side*.24,.42,.65);
 point.y=Math.max(.38,point.y);return bodyWorld(a,point)
}
export function pointSegmentDistance(p,a,b){
 const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,d=x*x+y*y+z*z;
 const t=d?bodyClamp(((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/d,0,1):0;
 return Math.hypot(p.x-a.x-x*t,p.y-a.y-y*t,p.z-a.z-z*t)
}

export const MOTION={slide:{duration:.64,cost:.18,minSpeed:4.5,drag:2.1,lock:.96},dive:{duration:.62,cost:.3,minSpeed:0,drag:2.4,lock:1.2,leap:3.6}};
// Athletes are fastest moving the way they face. Strafing costs a little pace, backpedalling a lot, as in every field sport.
export const STRAFE_SCALE=.8,BACK_SCALE=.6;
export function forwardShare(yaw,dx,dz){const m=Math.hypot(dx,dz);return m>1e-6?(dx*Math.sin(yaw||0)+dz*Math.cos(yaw||0))/m:1}
export function directionalScale(f){f=bodyClamp(finite(f),-1,1);return f>=0?STRAFE_SCALE+(1-STRAFE_SCALE)*f:STRAFE_SCALE+(BACK_SCALE-STRAFE_SCALE)*-f}
export function motionVector(a,input={},type='slide'){
 const speed=Math.hypot(a.vx,a.vz),f=bodyClamp(finite(input.forward),-1,1),r=bodyClamp(finite(input.right),-1,1),c=Math.cos(a.yaw),s=Math.sin(a.yaw);
 let x=s*f+c*r,z=c*f-s*r;
 if(type==='slide'&&speed>0){x=a.vx;z=a.vz}else if(Math.hypot(x,z)<.1){x=s;z=c}
 const n=Math.hypot(x,z)||1,mag=type==='slide'?Math.min(10.5,speed*1.24):10.5;
 return {vx:x/n*mag,vz:z/n*mag}
}

export function movementVelocity(a,dx,dz,speed,dt,grounded){
 const m=Math.max(1,Math.hypot(dx,dz)),tx=dx/m*speed,tz=dz/m*speed;
 const moving=Math.hypot(tx,tz)>.05,current=Math.hypot(a.vx,a.vz),dot=tx*a.vx+tz*a.vz;
 const rate=grounded?(moving?(current>.8&&dot<0?19:14):20):(moving?5.5:2.2);
 const k=1-Math.exp(-rate*Math.max(0,dt));
 return {vx:a.vx+(tx-a.vx)*k,vz:a.vz+(tz-a.vz)*k}
}
export function groundHeight(map,a){
 let floor=0;
 for(const [x,z,w,d,h] of map.cover)if(Math.abs(a.x-x)<w/2+.42&&Math.abs(a.z-z)<d/2+.42&&a.y>=h-.025)floor=Math.max(floor,h);
 return floor
}

export function heightAboveSupport(map,a){return Math.max(0,a.y-groundHeight(map,a))}
