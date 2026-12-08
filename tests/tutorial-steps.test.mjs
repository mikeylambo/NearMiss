import test from 'node:test';
import assert from 'node:assert/strict';
import {TUTORIAL_STEPS,tutorialContext,trackTutorial,stepDone} from '../src/tutorial.mjs';
import {PROFILES} from '../src/ai.mjs';
const step=id=>TUTORIAL_STEPS.find(s=>s.id===id),at=vy=>({x:0,y:0,z:0,vx:0,vy,vz:0,dead:0,groundY:0});
test('a pad launch completes the launch step and an ordinary jump does not',()=>{const c=tutorialContext();trackTutorial(c,at(7.7),0,.016);assert(!stepDone(step('launch'),c,{},{}));trackTutorial(c,at(0),0,.016);trackTutorial(c,at(11.8),0,.016);assert(stepDone(step('launch'),c,{},{}))});
test('changing throw type twice completes the types step',()=>{const c=tutorialContext();for(const kind of [0,0,1,1,2])trackTutorial(c,at(0),0,.016,kind);assert(stepDone(step('types'),c,{},{}))});
test('the rival card names every playing style in the game',()=>{const text=step('rivals').text({});for(const p of PROFILES)assert(text.includes(p.name+':'),p.name)});
