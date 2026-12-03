import test from 'node:test';import assert from 'node:assert/strict';
import {ACTION_KEYS,sanitizeBindings,rebindAction} from '../src/game-feel.mjs';
import {presentationOptions} from '../src/polish.mjs';
test('key rebind swaps occupied keys and preserves uniqueness',()=>{const holder=Object.keys(ACTION_KEYS).find(k=>ACTION_KEYS[k]==='f'),b=rebindAction(ACTION_KEYS,'pass','f');assert.equal(b.pass,'f');assert.equal(b[holder],ACTION_KEYS.pass);assert.equal(new Set(Object.values(b)).size,Object.keys(b).length);assert.deepEqual(sanitizeBindings(b),b)});
test('reserved movement and invalid keys cannot override bindings',()=>{assert.deepEqual(rebindAction(ACTION_KEYS,'pass','w'),ACTION_KEYS);assert.deepEqual(rebindAction(ACTION_KEYS,'pass','l'),ACTION_KEYS);assert.deepEqual(sanitizeBindings({pass:'escape'}),ACTION_KEYS)});
test('camera and throw options validate persisted choices',()=>{assert.equal(presentationOptions({cameraMode:'steady',throwMode:'quick'}).throwMode,'quick');assert.equal(presentationOptions({cameraMode:'invalid'}).cameraMode,'wide');assert.equal(presentationOptions({cameraMode:'adaptive'}).cameraMode,'adaptive')});
