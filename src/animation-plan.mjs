// Clip selection uses authoritative actor state; no animation root translation drives gameplay.
const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
export const THROW_MARKER=.35; // seconds, provisional: forward swing of supplied OverhandThrow
export const REQUIRED_CLIPS=['Fighting_Idle','Jog','Sprint','Strafe_left','Strafe_right','Walk_Backwards','Crouch_Idle','Crouch_Walk','Jump_air','Jump_Land','Dodge_left','Dodge_right','Dodge_back','Slide_Start','Slide','Slide_Exit','OverhandThrow','Defend'];
export function motionPlan(a,phase=0){
 const speed=Math.hypot(a.vx||0,a.vz||0),f=Math.sin(a.yaw||0)*(a.vx||0)+Math.cos(a.yaw||0)*(a.vz||0),r=Math.cos(a.yaw||0)*(a.vx||0)-Math.sin(a.yaw||0)*(a.vz||0),mirrored=a.shoulder!==-1;
 let base='Fighting_Idle',progress=null;
 if(a.motionTime>0&&a.motion==='slide'){const t=limit(1-a.motionTime/.64,0,1);if(t<.24){base='Slide_Start';progress=t/.24}else if(t>.8){base='Slide_Exit';progress=(t-.8)/.2}else{base='Slide';progress=(t-.24)/.56}}
 else if(a.motionTime>0&&a.motion==='dive'){base='Dodge_'+(Math.abs(r)>Math.abs(f)?((r>0)===mirrored?'left':'right'):'back');progress=limit(1-a.motionTime/.48,0,1)}
 else if(a.evade>0){base=a.dodgeMode==='back'?'Dodge_back':((a.dir>0)===mirrored?'Dodge_left':'Dodge_right');progress=limit(1-a.evade/.38,0,1)}
 else if(a.y-(a.groundY||0)>.12){base='Jump_air';progress=null}
 else if(a.land>.01){base='Jump_Land';progress=limit(1-a.land/.2,0,1)}
 else if(a.crouch>.35){base=speed>1?'Crouch_Walk':'Crouch_Idle'}
 else if(speed>1){base=f< -Math.abs(r)*.9?'Walk_Backwards':Math.abs(r)>Math.abs(f)*1.15?((r>0)===mirrored?'Strafe_left':'Strafe_right'):speed>6?'Sprint':'Jog'}
 let action=null;
 if(a.release>0){const t=limit(1-a.release/.28,0,1);action={clip:'OverhandThrow',seconds:THROW_MARKER+t*.49,weight:limit(a.release/.07,0,1),mask:'throw'}}
 else if(a.catchPose>0)action={clip:'Defend',progress:limit(1-a.catchPose/.36,0,1),weight:limit(a.catchPose/.08,0,1),mask:'both'};
 else if(a.feint>0)action={clip:'OverhandThrow',seconds:.09+.15*Math.sin(Math.PI*limit(1-a.feint/.25,0,1)),weight:1,mask:'throw'};
 else if(a.chargePose>0)action={clip:'OverhandThrow',seconds:.07+.16*limit(a.chargePose,0,1),weight:1,mask:'throw'};
 else if(a.hold)action={clip:'OverhandThrow',seconds:.02,weight:.75,mask:'throw'};
 return {base,progress,phase,action,mirrored,speed}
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

export function inspectGLB(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<20||buffer.byteLength>32*1024*1024)throw Error('Use a self-contained GLB smaller than 32 MB.');
 const v=new DataView(buffer);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength||v.getUint32(16,true)!==0x4e4f534a)throw Error('Invalid GLB 2.0 header.');
 const n=v.getUint32(12,true);if(n>buffer.byteLength-20)throw Error('Invalid GLB JSON chunk.');
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 if([...(j.buffers||[]),...(j.images||[])].some(x=>x.uri&&!x.uri.startsWith('data:')))throw Error('External GLB resources are not supported.');
 if(j.extensionsRequired?.length)throw Error('Compressed or extension-dependent GLB not supported in this lab.');
 if(!j.skins?.length||!j.meshes?.length)throw Error('A skinned model is required; animation-only GLBs belong in Motion Lab.');
 return j
}
