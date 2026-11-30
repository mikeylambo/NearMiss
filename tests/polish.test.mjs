import test from 'node:test';
import assert from 'node:assert/strict';
import {presentationOptions,pixelRatio,LESSONS,lessonIndex,smoothPosition} from '../src/polish.mjs';
test('presentation clamps persisted settings and rejects invalid types',()=>{const s=presentationOptions({volume:5,fov:1,sensitivity:NaN,quality:'bad',haptics:'yes'});assert.equal(s.volume,1);assert.equal(s.fov,55);assert.equal(s.sensitivity,1);assert.equal(s.quality,'auto');assert.equal(s.haptics,true)});
test('performance preset caps pixel density',()=>{assert.equal(pixelRatio('performance',3,true),1);assert.equal(pixelRatio('auto',3,true),1.35);assert.equal(pixelRatio('quality',3),2)});
test('lab follows completed stats and optional skips',()=>{assert.equal(lessonIndex({}),0);assert.equal(lessonIndex({throws:1}),1);assert.equal(lessonIndex({throws:1},[1]),2);assert.equal(lessonIndex(Object.fromEntries(LESSONS.map(l=>[l.stat,1]))),-1)});
test('online visual smoothing snaps teleports and never overshoots',()=>{const a={x:0,y:0,z:0},b={x:2,y:0,z:0};const p=smoothPosition(a,b,1/60);assert(p.x>0&&p.x<2);assert.deepEqual(smoothPosition(a,{x:4,y:0,z:0},.01),{x:4,y:0,z:0});assert.deepEqual(smoothPosition(a,b,.01,true),b)});
