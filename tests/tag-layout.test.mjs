import test from 'node:test';
import assert from 'node:assert/strict';
import {compactTag,TAG_FULL_RANGE} from '../src/tag-layout.mjs';

test('distant athletes collapse to a chip unless they are the aim target',()=>{
 assert.equal(compactTag({dist:TAG_FULL_RANGE+5}),true);
 assert.equal(compactTag({dist:TAG_FULL_RANGE+5,focused:true}),false);
});
test('near athletes and the spectator view keep full tags',()=>{
 assert.equal(compactTag({dist:TAG_FULL_RANGE-1}),false);
 assert.equal(compactTag({dist:40,spectator:true}),false);
});
