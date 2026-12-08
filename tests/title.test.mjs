import test from 'node:test';
import assert from 'node:assert/strict';
import {titleProgress} from '../src/title.mjs';
test('title progress is clamped and complete when there is nothing to load',()=>{assert.equal(titleProgress(3,6),.5);assert.equal(titleProgress(9,6),1);assert.equal(titleProgress(0,0),1)});
