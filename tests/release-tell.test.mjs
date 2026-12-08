import test from 'node:test';
import assert from 'node:assert/strict';
import {releaseState} from '../src/release-tell.mjs';
test('release tell closes during charge and lights up only inside the perfect window',()=>{
 assert.equal(releaseState(null).phase,'idle');
 assert.equal(releaseState(.27).phase,'charging');assert(Math.abs(releaseState(.27).close-.5)<.001);
 assert.equal(releaseState(.6).phase,'perfect');assert.equal(releaseState(.9).phase,'full');
});
