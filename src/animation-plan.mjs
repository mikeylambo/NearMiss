// Clip selection uses authoritative actor state; no animation root translation drives gameplay.
const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
export const THROW_MARKER=.35; // seconds, provisional: forward swing of supplied OverhandThrow
export const REQUIRED_CLIPS=['Fighting_Idle','Jog','Sprint','Strafe_left','Strafe_right','Walk_Backwards','Crouch_Idle','Crouch_Walk','Jump_air','Jump_Land','Dodge_left','Dodge_right','Dodge_back','Slide_Start','Slide','Slide_Exit','OverhandThrow','Defend'];
// Approximate in-place travel speed (m/s) of each locomotion clip, used to match cadence to actual ground speed.
export const CLIP_SPEED={Jog:3.4,Sprint:4.6,Strafe_left:.95,Strafe_right:.95,Walk_Backwards:1.1,Crouch_Walk:.75};
const RUN_SPEED=2.6,SPRINT_CLIP=5.4,WARP_MAX=1.3,BACK_WARP_MAX=1.05,TWIST=.78;
// Locomotion uses orientation warping: at running pace the legs turn toward the travel direction and the spine counter-rotates so the
// chest (and throwing arm) stays on the aim line. Backpedalling plays the run cycle in reverse. Cadence follows real ground speed.
export function motionPlan(a,phase=0){
 const speed=Math.hypot(a.vx||0,a.vz||0),f=Math.sin(a.yaw||0)*(a.vx||0)+Math.cos(a.yaw||0)*(a.vz||0),r=Math.cos(a.yaw||0)*(a.vx||0)-Math.sin(a.yaw||0)*(a.vz||0),mirrored=a.shoulder!==-1;
 let base='Fighting_Idle',progress=null,rate=1,warp=0,twist=0,reverse=false,pitch=0;
 const travel=Math.atan2(r,f);// 0 forward, +left, -right, ±PI back
 const angleDiff=x=>Math.atan2(Math.sin(x),Math.cos(x));
 if(a.motionTime>0&&a.motion==='slide'){const t=limit(1-a.motionTime/.64,0,1);if(t<.24){base='Slide_Start';progress=t/.24}else if(t>.8){base='Slide_Exit';progress=(t-.8)/.2}else{base='Slide';progress=(t-.24)/.56}}
 else if(a.motionTime>0&&a.motion==='dive'){
  // Head-first dive: the whole body pitches along the dive line, then lies prone until the motion ends.
  const t=limit(1-a.motionTime/.62,0,1),air=a.y-(a.groundY||0)>.05;base='Sprint';progress=.3;warp=angleDiff((Number.isFinite(a.diveYaw)?a.diveYaw:a.yaw||0)-(a.yaw||0));pitch=air?limit(t/.16,0,1)*1.3:1.42;
 }
 else if(a.diveRecover>0&&!(a.motionTime>0)){base='Crouch_Idle';progress=null;warp=angleDiff((a.diveYaw??a.yaw??0)-(a.yaw||0));pitch=1.42*limit(a.diveRecover/.45,0,1)**2}
 else if(a.evade>0){base=a.dodgeMode==='back'?'Dodge_back':((a.dir>0)===mirrored?'Dodge_left':'Dodge_right');progress=limit(1-a.evade/.38,0,1)}
 else if(a.y-(a.groundY||0)>.12){base='Jump_air';progress=null}
 else if(a.land>.01){base='Jump_Land';progress=limit(1-a.land/.2,0,1)}
 else if(a.crouch>.35){base=speed>.6?'Crouch_Walk':'Crouch_Idle';if(speed>.6){const back=Math.abs(travel)>1.9;reverse=back;warp=limit(back?angleDiff(travel-Math.PI):travel,-BACK_WARP_MAX,BACK_WARP_MAX);twist=-warp*TWIST;rate=limit(speed/CLIP_SPEED.Crouch_Walk,.6,2.2)}}
 else if(speed>1){
  if(speed<RUN_SPEED){base=f< -Math.abs(r)*.9?'Walk_Backwards':Math.abs(r)>Math.abs(f)*1.15?((r>0)===mirrored?'Strafe_left':'Strafe_right'):'Jog';rate=limit(speed/(CLIP_SPEED[base]||3.4),.6,2)}
  else if(Math.abs(travel)<=1.95){base=speed>SPRINT_CLIP?'Sprint':'Jog';warp=limit(travel,-WARP_MAX,WARP_MAX);twist=-warp*TWIST;rate=limit(speed/CLIP_SPEED[base],.7,2)}
  else{base='Jog';reverse=true;warp=limit(angleDiff(travel-Math.PI),-BACK_WARP_MAX,BACK_WARP_MAX);twist=-warp*TWIST;rate=limit(speed/CLIP_SPEED.Jog,.6,1.7)}
 }
 let action=null;
 if(a.release>0){const t=limit(1-a.release/.28,0,1);action={clip:'OverhandThrow',seconds:THROW_MARKER+t*.49,weight:limit(a.release/.07,0,1),mask:'throw'}}
 else if(a.catchPose>0)action={clip:'Defend',progress:limit(1-a.catchPose/.36,0,1),weight:limit(a.catchPose/.08,0,1),mask:'both'};
 else if(pitch>.2&&a.motionTime>0)action={clip:'Defend',progress:.55,weight:.9,mask:'both'};
 else if(a.feint>0)action={clip:'OverhandThrow',seconds:.09+.15*Math.sin(Math.PI*limit(1-a.feint/.25,0,1)),weight:1,mask:'throw'};
 else if(a.chargePose>0)action={clip:'OverhandThrow',seconds:.07+.16*limit(a.chargePose,0,1),weight:1,mask:'throw'};
 else if(a.hold)action={clip:'OverhandThrow',seconds:.02,weight:.75,mask:'throw'};
 return {base,progress,phase,action,mirrored,speed,rate,warp,twist,reverse,pitch}
}
export function trackRole(name){
 const path=name.split('.').pop(),bone=name.slice(0,-path.length-1).replace(/^.*\//,'');
 if(/(?:^|mixamorig)Hips$/.test(bone)&&path==='position')return 'hips';
 if(path!=='quaternion')return 'ignore';
 if(/mixamorigRight(?:Shoulder|Arm|ForeArm|Hand)/.test(bone))return 'throw';
 if(/mixamorigLeft(?:Shoulder|Arm|ForeArm|Hand)/.test(bone))return 'offhand';
 return 'base'
}
export function clipTime(duration,progress,phase,seconds){
 if(Number.isFinite(seconds))return limit(seconds,0,duration);
 if(Number.isFinite(progress))return limit(progress,0,1)*duration;
 return duration>0?((phase%duration)+duration)%duration:0
}

// GLTFLoader decodes these natively; anything else (Draco, meshopt, KTX2) needs decoders we do not ship.
const SAFE_EXTENSIONS=new Set(['EXT_texture_webp']);
export function inspectGLB(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<20||buffer.byteLength>32*1024*1024)throw Error('Use a self-contained GLB smaller than 32 MB.');
 const v=new DataView(buffer);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength||v.getUint32(16,true)!==0x4e4f534a)throw Error('Invalid GLB 2.0 header.');
 const n=v.getUint32(12,true);if(n>buffer.byteLength-20)throw Error('Invalid GLB JSON chunk.');
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 if([...(j.buffers||[]),...(j.images||[])].some(x=>x.uri&&!x.uri.startsWith('data:')))throw Error('External GLB resources are not supported.');
 if(j.extensionsRequired?.some(x=>!SAFE_EXTENSIONS.has(x)))throw Error('Compressed or extension-dependent GLB not supported in this lab.');
 if(!j.skins?.length||!j.meshes?.length)throw Error('A skinned model is required; animation-only GLBs belong in Motion Lab.');
 return j
}
