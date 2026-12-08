import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,step,catchBall,STEP,CATCH_WINDOW,CATCH_RECOVERY} from '../src/sim.mjs';
import {curateClips} from '../src/replay.mjs';

const run=(s,seconds)=>{for(let t=0;t<seconds;t+=STEP)step(s,{yaw:s.player.yaw})};
test('a whiffed catch locks your hands briefly, then they come back',()=>{
 const s=createMatch({size:1,drill:true,trainingPreset:'free'}),p=s.player;p.hold=false;p.reload=99;p.spawn=0;
 assert(catchBall(s));run(s,CATCH_WINDOW+.02);
 assert(p.catchLock>0);assert(s.events.some(e=>e.type==='whiff'));
 assert.equal(catchBall(s),false,'mashing does nothing during recovery');
 run(s,CATCH_RECOVERY+.02);assert(catchBall(s));
});
test('a highlight reel cannot be filled by one repeated play',()=>{
 const clips=[...Array(8).fill('return'),'perfect','bank','tag','catch'].map((kind,i)=>({kind,rank:{return:60,perfect:90,bank:65,tag:40,catch:55}[kind],time:i*5}));
 const reel=curateClips(clips),count=reel.filter(c=>c.kind==='return').length;
 assert(count<=2);assert.equal(reel[0].kind,'perfect');assert.equal(reel.length,5);assert(new Set(reel.map(c=>c.kind)).size>=4);
});
test('a play that happens all match no longer opens the reel over a rare one',()=>{
 const clips=[{kind:'perfect',rank:90,time:1},{kind:'interception',rank:85,time:9}];
 assert.equal(curateClips(clips,5,{perfect:12,interception:1})[0].kind,'interception');
});
