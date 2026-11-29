import test from 'node:test';
import assert from 'node:assert/strict';
import {COURT_LOOKS,THROW_LOOKS,effectEnvelope,trailLength} from '../src/visuals.mjs';
test('court visual palettes are distinct and complete',()=>{assert.equal(COURT_LOOKS.length,3);assert.equal(new Set(COURT_LOOKS.map(x=>x.architecture)).size,3);for(const look of COURT_LOOKS)assert(Number.isFinite(look.floor)&&Number.isFinite(look.sky))});
test('all five throw visual profiles have finite bounded trails',()=>{assert.equal(THROW_LOOKS.length,5);for(let k=0;k<5;k++)for(const speed of [0,10,30,100]){const x=trailLength(k,speed,true);assert(x>=.12&&x<=3.1)}assert(trailLength(0,27,true)>trailLength(0,27));});
test('effect envelope fades and expands without negative values',()=>{assert.equal(effectEnvelope(0,1).alpha,1);assert.equal(effectEnvelope(1,1).alpha,0);assert(effectEnvelope(.5,1).scale>effectEnvelope(0,1).scale);assert.equal(effectEnvelope(2,1).alpha,0)});
