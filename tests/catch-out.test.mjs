import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,step,STEP} from '../src/sim.mjs';
// Elimination (GAP 2): a clean catch eliminates the thrower. Setup: the player faces a ball thrown by an opposing athlete.
function scene(gameMode){
 const s=createMatch({size:2,gameMode,seed:7,difficulty:0}),p=s.player,thrower=s.actors.find(a=>a.team!==p.team);
 for(const a of s.actors){if(a!==p){a.cd=99;a.hold=false;a.reload=99}}
 p.hold=false;p.reload=99;p.spawn=0;p.catch=0.5;p.catchLock=0;p.x=0;p.z=0;p.yaw=0;p.vx=p.vz=0;
 thrower.x=0;thrower.z=14;thrower.spawn=0;thrower.yaw=Math.PI;
 s.balls.push({id:900,x:0,y:1.15,z:3,vx:0,vy:0,vz:-14,life:3,team:thrower.team,owner:thrower.id,kind:0,spin:0,bounces:0,near:null,seen:false});
 return {s,p,thrower}
}
const run=(s,n=40)=>{for(let i=0;i<n;i++)step(s,{yaw:s.player.yaw,catch:i===0})};
test('Elimination: catching a live throw puts the thrower out and the catcher holds the ball',()=>{
 const {s,p,thrower}=scene('elimination');run(s);
 assert(p.hold,'caught');assert(thrower.eliminated);assert.equal(thrower.hp,0);
 assert(s.events.some(e=>e.type==='tag'&&e.caught&&e.victim===thrower.id&&e.owner===p.id));
});
test('Exhibition: the same catch does not eliminate anyone',()=>{
 const {s,p,thrower}=scene('exhibition');run(s);
 assert(p.hold);assert(!thrower.eliminated);assert(thrower.hp>0)
});
test('Elimination: a thrower who is already out cannot be eliminated twice or revive state',()=>{
 const {s,p,thrower}=scene('elimination');thrower.eliminated=true;thrower.dead=2;run(s);
 assert(p.hold);assert(!s.events.some(e=>e.type==='tag'&&e.caught))
});
