import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMind,strategicDecision,emotionalState,shouldInitiate,selfOutcome,relationOutcome} from '../src/strategy.mjs';
import {createMatch,step} from '../src/sim.mjs';
test('frustrated volatile athlete tilts but disciplined athlete stays composed',()=>{const s=createMatch({size:1}),a=s.actors[1],m=makeMind(a.id,'madman'),ace=makeMind(a.id,'ace');m.frustration=ace.frustration=.8;const tilted=strategicDecision(s,a,m);assert.equal(tilted.mood,'TILT');assert(tilted.feintMul<1);assert.equal(strategicDecision(s,a,ace).mood,'COMPOSED')});
test('lead protection refuses needless close-range windups but allows finishing chances',()=>{const s=createMatch({size:1,temperament:'ace'}),a=s.actors[1],p=s.player;s.clock=20;s.score=[1,3];const d=strategicDecision(s,a);assert(!shouldInitiate(d,a,p,5));assert(shouldInitiate(d,a,p,15));p.hp=1;assert(shouldInitiate(d,a,p,5))});
test('damage is not a teammate contribution event',()=>{const m=makeMind(0);relationOutcome(m,1,'damage');assert.equal(m.relations[1],undefined)});
test('confidence reflects repeated success and can trigger flow',()=>{const s=createMatch({size:1}),a=s.actors[1],m=makeMind(a.id,'steady');for(let i=0;i<4;i++)selfOutcome(m,'hit');assert.equal(strategicDecision(s,a,m).mood,'FLOW')});
test('close lead protection changes live bot movement and does not start windup',()=>{const s=createMatch({size:1,rival:4,temperament:'ace'}),a=s.actors[1],p=s.player;s.clock=20;s.score=[1,3];a.x=p.x=0;a.z=4;p.z=0;a.cd=0;p.cd=100;for(let i=0;i<30;i++)step(s);assert.equal(a.ai.mind.intention,'PROTECT LEAD');assert.equal(a.ai.planned,null);assert(Math.hypot(a.x-p.x,a.z-p.z)>4.2)});
