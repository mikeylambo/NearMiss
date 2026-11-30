import test from 'node:test';
import assert from 'node:assert/strict';
import {initialProgress,sanitizeProgress,recordResult} from '../src/modes.mjs';
import {presentationOptions} from '../src/polish.mjs';
import {musicStep,BPM,GRID} from '../src/arena-music.mjs';
test('circuit records preserve previous unlocks and distinguish attempts from wins',()=>{let p=sanitizeProgress({cleared:[0],matches:2,wins:1});const r={ended:true,gameMode:'circuit',stage:1,player:{team:0},stats:{style:300},time:21,winner:1};p=recordResult(p,r);p=recordResult(p,{...r,winner:0,time:18});p=recordResult(p,{...r,winner:0,time:20});assert.equal(p.stageRecords[1].attempts,3);assert.equal(p.stageRecords[1].wins,2);assert.equal(p.stageRecords[1].bestTime,18);assert.equal(p.unlocked,2);assert.equal(sanitizeProgress(p).stageRecords[1].bestTime,18)});
test('stage record migration rejects invalid values',()=>{const p=sanitizeProgress({stageRecords:{0:{attempts:1,wins:9,bestTime:-4,bestStyle:-1}}});assert.equal(p.stageRecords[0].wins,1);assert.equal(p.stageRecords[0].bestTime,null);assert.equal(p.stageRecords[0].bestStyle,0)});
test('original music grid is finite and pressure adds rhythmic events',()=>{assert.equal(BPM,172);assert(GRID>0);let basic=0,pressure=0;for(let i=0;i<64;i++){for(const n of musicStep(i)){assert(n.frequency>0&&n.end>0&&n.level>0&&n.duration>0);basic++}pressure+=musicStep(i,true).length}assert(pressure>basic)});
test('music level is persisted and clamped independently',()=>{assert.equal(presentationOptions({musicVolume:3}).musicVolume,1);assert.equal(presentationOptions({musicVolume:0,volume:.8}).volume,.8);assert.equal(presentationOptions({musicVolume:0}).musicVolume,0)});
