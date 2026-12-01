import test from 'node:test';import assert from 'node:assert/strict';
import {rankFor,portraitSlug,COURT_SLUGS} from '../src/rank.mjs';
test('rank rewards winning and skill, never exceeds S or drops below D',()=>{
 assert.equal(rankFor({won:true,throws:10,hits:8,dodges:9,catches:4}),'s');
 assert.equal(rankFor({won:true,throws:10,hits:5,dodges:2,catches:0}),'b');
 assert.equal(rankFor({won:false,throws:10,hits:1,dodges:0,catches:0}),'d');
 assert.equal(rankFor({}),'d');
 assert.equal(rankFor({draw:true,throws:10,hits:5}),'c');
});
test('portrait slugs match asset names',()=>{
 for(const n of ['Sniper','Acrobat','Trickster','Counterpuncher','Predator'])assert.equal(portraitSlug(n),n.toLowerCase());
 assert.equal(portraitSlug('All-Rounder'),'all-rounder');assert.equal(COURT_SLUGS.length,6);
});
