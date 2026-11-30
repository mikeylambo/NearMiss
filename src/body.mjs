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
 const p=bodyInput(a),amount=Math.max(Math.hypot(p.lean,p.bend),p.crouch);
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
 const p=bodyPose(a);if(p.amount<.001)return bodyWorld(a,{x:0,y:1.25,z:.65});
 const point=upperLocal(a,0,.42,.65);
 point.y=Math.max(.38,point.y);return bodyWorld(a,point)
}
export function pointSegmentDistance(p,a,b){
 const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,d=x*x+y*y+z*z;
 const t=d?bodyClamp(((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/d,0,1):0;
 return Math.hypot(p.x-a.x-x*t,p.y-a.y-y*t,p.z-a.z-z*t)
}
