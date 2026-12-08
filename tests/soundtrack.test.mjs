import test from 'node:test';
import assert from 'node:assert/strict';
import {pickTrack,trackName} from '../src/arena-audio.mjs';
const lists={menu:[],match:['a-side.mp3','b_side.mp3'],final:[]},mine={url:'blob:1',name:'Mine'};
test('file names read as titles',()=>assert.equal(trackName('music/final-minute.mp3'),'final minute'));
test('shuffle stays in its slot and avoids an immediate repeat',()=>{assert.equal(pickTrack(lists,[],'match','shuffle','a-side.mp3',()=>0),'b_side.mp3');assert.equal(pickTrack(lists,[],'menu'),null);assert.equal(pickTrack(lists,[],'final','shuffle','',()=>0),'a-side.mp3')});
test('a chosen track plays everywhere and added tracks reach the menu',()=>{assert.equal(pickTrack(lists,[],'menu','b_side.mp3'),'b_side.mp3');assert.equal(pickTrack(lists,[mine],'menu'),mine)});
test('off and built-in never pick a file',()=>{for(const choice of ['off','builtin'])assert.equal(pickTrack(lists,[mine],'match',choice),null)});
