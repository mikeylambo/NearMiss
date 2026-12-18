import {sanitizeLineup} from '../src/modes.mjs';
import {bodyInput} from '../src/body.mjs';
import {cleanName,cleanChatId,CHAT_GAP_MS} from '../src/social.mjs';
import {sanitizeIdentity} from '../src/athlete-id.mjs';
import {createOnlineMatch,stepOnline,onlineSnapshot,STEP,MAPS} from '../src/sim.mjs';
export const VERSION=1;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const number=(v,fallback=0)=>typeof v==='number'&&Number.isFinite(v)?v:fallback;
export function cleanInput(raw={},previous={}){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;const seq=number(raw.seq,-1);if(!Number.isSafeInteger(seq)||seq<0||seq<=(previous.seq??-1))return null;
 return {seq,...bodyInput(raw),yaw:Math.atan2(Math.sin(number(raw.yaw)),Math.cos(number(raw.yaw))),pitch:clamp(number(raw.pitch),-.45,.6),forward:clamp(number(raw.forward),-1,1),right:clamp(number(raw.right),-1,1),kind:clamp(Math.trunc(number(raw.kind)),0,4),spinDir:raw.spinDir===-1?-1:1,assist:raw.assist!==false,charging:clamp(number(raw.charging),0,1),slide:raw.slide===true,dive:raw.dive===true,shoulderSwitch:raw.shoulderSwitch===true,pass:raw.pass===true,throw:raw.throw===true,jump:raw.jump===true,catch:raw.catch===true,feint:raw.feint===true,evade:raw.evade===-1?-1:raw.evade===1?1:0,dodgeMode:raw.dodgeMode==='back'?'back':'side',pace:raw.pace==='walk'||raw.pace==='sprint'?raw.pace:'run',dodgeX:clamp(number(raw.dodgeX),-1,1),dodgeY:clamp(number(raw.dodgeY),-1,1)}
}
export function cleanOptions(o={}){if(!o||typeof o!=='object')o={};
 return {lineup:sanitizeLineup(o.lineup),formation:['wide','compact'].includes(o.formation)?o.formation:'auto',map:clamp(Math.trunc(number(o.map)),0,MAPS.length-1),size:clamp(Math.trunc(number(o.size,2)),1,4),difficulty:clamp(Math.trunc(number(o.difficulty,1)),0,2),duration:clamp(Math.trunc(number(o.duration,180)),60,300),target:clamp(Math.trunc(number(o.target,12)),4,20),temperament:['steady','madman','coward','wildcard','showboat','ace'].includes(o.temperament)?o.temperament:null,gameMode:['exhibition','elimination','untouchable'].includes(o.gameMode)?o.gameMode:'exhibition'}
}
export function createRoom(code,options){return {code,options:cleanOptions(options),members:[],state:null,tick:0,created:0}}
export function addMember(room,token,name='',athlete=null){if(room.state||room.members.length>=2)return null;const member={token,athlete:sanitizeIdentity(athlete),name:cleanName(name)||'PLAYER '+(room.members.length+1),rematch:false,lastChat:-1e9,id:room.members.length===0?0:room.options.size,connected:true,input:{seq:-1},edges:{},lastTick:0,chargeStart:null,chargeHeld:false};room.members.push(member);return member}
export function startRoom(room,token){if(room.state||room.members[0]?.token!==token||room.members.length!==2||!room.members.every(m=>m.connected))return false;room.state=createOnlineMatch(room.options,room.members.map(m=>m.id));return true}
export function acceptInput(room,member,raw){if(!room.state||room.state.ended||!member.connected)return false;const input=cleanInput(raw,member.input);if(!input)return false;
 // Server measures charge duration, never trusts client power or perfect-release claims.
 if(input.charging>0&&!member.chargeHeld){member.chargeStart=room.tick;member.chargeHeld=true}
 if(input.feint||input.pass){member.chargeHeld=false;member.chargeStart=null}
 if(input.pass){member.edges.pass=true;delete member.edges.throw;delete member.edges.charge;delete member.edges.precision}
 else if(input.throw&&!member.edges.pass){const seconds=member.chargeStart===null?0:(room.tick-member.chargeStart)*STEP;member.edges.throw=true;member.edges.charge=.6+.4*clamp(seconds/.6,0,1);member.edges.precision=seconds>=.54&&seconds<=.72;member.chargeHeld=false;member.chargeStart=null}
 else if(input.charging===0){member.chargeHeld=false;member.chargeStart=null}
 for(const k of ['jump','catch','feint','slide','dive','shoulderSwitch'])if(input[k])member.edges[k]=true;
 if(input.evade){member.edges.evade=input.evade;member.edges.dodgeMode=input.dodgeMode;member.edges.dodgeX=input.dodgeX;member.edges.dodgeY=input.dodgeY}
 member.input=input;member.lastTick=room.tick;return true
}
export function advanceRoom(room){if(!room.state||room.state.ended)return;room.tick++;const inputs={};for(const m of room.members){if(m.connected&&room.tick-m.lastTick<60){const {throw:_t,pass:_p,jump:_j,catch:_c,feint:_f,evade:_e,slide:_s,dive:_d,shoulderSwitch:_ss,...held}=m.input;inputs[m.id]={...held,...m.edges}}m.edges={};if(room.tick-m.lastTick>=60||!m.connected){m.chargeStart=null;m.chargeHeld=false}}
 stepOnline(room.state,inputs,STEP)
}
export function roomSnapshot(room,member){return {...onlineSnapshot(room.state,member.id),ident:Object.fromEntries(room.members.map(m=>[m.id,m.athlete])),ack:member.input.seq,tick:room.tick}}
export function disconnect(member){member.connected=false;member.edges={};member.input={seq:member.input.seq,yaw:member.input.yaw};member.chargeStart=null;member.chargeHeld=false}

// ---- Room loop: rematch and quick chat ----
// After a match ends, each connected player can ask for a rematch. When every member has, the room starts a fresh match with the
// same options and seats. Returns true only on the call that actually restarts it.
export function requestRematch(room,member){
 if(!room.state?.ended||!member.connected)return false;
 member.rematch=true;
 if(!room.members.every(m=>m.connected&&m.rematch))return false;
 room.state=createOnlineMatch(room.options,room.members.map(m=>m.id));
 room.matches=(room.matches||0)+1;delete room.endedAt;
 for(const m of room.members){m.rematch=false;m.edges={};m.chargeStart=null;m.chargeHeld=false}
 return true
}
// One preset line, rate limited per player. Returns what to broadcast, or null.
export function acceptChat(room,member,id,now=Date.now()){
 const line=cleanChatId(id);if(line===null||!member.connected||now-member.lastChat<CHAT_GAP_MS)return null;
 member.lastChat=now;return {id:line,from:member.id,name:member.name}
}
