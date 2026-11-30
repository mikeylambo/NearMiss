import test from 'node:test';
import assert from 'node:assert/strict';
import {VENUES,cleanMedia,screenContent} from '../src/venue-media.mjs';
test('six unique venues with rotating original house advertisements',()=>{assert.equal(VENUES.length,6);assert.equal(new Set(VENUES.map(v=>v.motto)).size,6);assert(screenContent(0,{time:0}).ad!==screenContent(0,{time:8}).ad)});
test('media config accepts local image and video and rejects remote paths',()=>{assert.equal(cleanMedia({src:'/arena-media/apex/spot.mp4'}).type,'video');assert.equal(cleanMedia({src:'/arena-media/launch/poster.webp'}).type,'image');for(const src of ['https://example.com/ad.mp4','/arena-media/../x.mp4','/arena-media/x.html','//arena-media/a.mp4'])assert.equal(cleanMedia({src}),null)});
test('scoreboard uses actual score clock and cup names',()=>{const x=screenContent(4,{time:1,score:[3,2],clock:12.1,cupTeams:['A','B']});assert.equal(x.clock,'0:13');assert.equal(x.score.join(','),'3,2');assert.equal(x.names.join(','),'A,B');assert.equal(x.status,'FINAL SECONDS')});
