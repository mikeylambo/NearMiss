import test from 'node:test';
import assert from 'node:assert/strict';
import {matchPressure,rosterStatus,threatDirection} from '../src/match-display.mjs';
const s={player:{team:0},score:[4,2],clock:12,target:6,gameMode:'exhibition',actors:[]};
test('late score pressure is player-relative',()=>{assert.equal(matchPressure(s).label,'HOLD THE LEAD');assert.equal(matchPressure({...s,player:{team:1}}).label,'COMEBACK WINDOW');assert.equal(matchPressure({...s,score:[2,2]}).label,'FINAL SECONDS · TIED')});
test('match point and practice override regular scoreboard state',()=>{assert.equal(matchPressure({...s,clock:60,score:[5,2]}).label,'MATCH POINT');assert.equal(matchPressure({...s,drill:true}).label,'TRAINING SESSION')});
test('roster distinguishes eliminated and reloading athletes',()=>{assert.equal(rosterStatus({hp:0,eliminated:true}).status,'OUT');assert.equal(rosterStatus({hp:2,hold:false}).status,'RELOAD');assert.equal(rosterStatus({hp:2,motionTime:.2,motion:'slide'}).status,'SLIDE')});
test('threat arrow is relative to camera heading',()=>{const p={x:0,z:0,yaw:0};assert.equal(threatDirection(p,{x:0,z:4}),0);assert.equal(threatDirection(p,{x:4,z:0}),-90);assert.equal(threatDirection(p,{x:-4,z:0}),90);assert.equal(Math.abs(threatDirection(p,{x:0,z:-4})),180)});
