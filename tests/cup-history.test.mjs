import test from 'node:test';
import assert from 'node:assert/strict';
import {createCup,submitCup,archiveCup,squadRecords,restoreCup} from '../src/cup.mjs';
import {replayCamera} from '../src/replay.mjs';
test('completed cup records survive reload and are not double counted',()=>{const c=createCup(null,{id:'test'});submitCup(c,0,{ended:true,winner:0,score:[6,1]});assert.equal(archiveCup([],c).length,0);submitCup(c,1,{ended:true,winner:1,score:[2,6]});submitCup(c,2,{ended:true,winner:0,score:[6,3]});const h=archiveCup([],c);assert.equal(squadRecords(h)[0].titles,1);assert.equal(squadRecords(h)[0].wins,2);assert.equal(archiveCup(h,restoreCup(c)).length,1)});
test('replay cameras track selected subject without changing recorded frame',()=>{const f={actors:[{id:0,x:1,y:0,z:2}],balls:[{x:3,y:2,z:4}]},m={w:10,d:15,cover:[]},c={actor:0};assert.equal(replayCamera(f,c,m,'ball').anchor.x,3);assert.equal(replayCamera(f,c,m,'court').anchor.x,0);assert.equal(replayCamera(f,c,m,'orbit').anchor.x,1);assert.equal(f.actors[0].x,1)});
