import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,createOnlineMatch,step,stepOnline,passBall,requestPass,eligibleReceiver,STEP} from '../src/sim.mjs';
import {choosePass} from '../src/ai.mjs';
import {teamPossession,rosterStatus} from '../src/match-display.mjs';
function fixture(){const s=createOnlineMatch({size:2},[0,1,2,3]),[a,b,c,d]=s.actors;Object.assign(a,{x:0,z:-8,yaw:0,cd:0});Object.assign(b,{x:0,z:-2,hold:false,reload:2,cd:0});Object.assign(c,{x:8,z:8});Object.assign(d,{x:-8,z:8});return {s,a,b,c,d}}
test('empty athlete can call once, request expires and does not reset reload',()=>{const {s,b}=fixture();stepOnline(s,{1:{pass:true}});assert(b.requestTime>0);assert.equal(b.personalStats.requests,1);const reload=b.reload;assert(!requestPass(s,b));for(let i=0;i<155;i++)stepOnline(s);assert.equal(b.requestTime,0);assert(b.reload<reload);assert.equal(b.personalStats.requests,1)});
test('receiver must have sufficient reload remaining for travel',()=>{const {s,a,b}=fixture();b.z=10;b.reload=.5;assert(!eligibleReceiver(s,a,b));assert(!passBall(s,a,b));assert(a.hold)});
test('request improves a safe pass opportunity without forcing a blocked pass',()=>{const {s,a,b,c,d}=fixture();Object.assign(a,{x:0,z:-8});Object.assign(b,{x:4,z:-8,requestTime:1});Object.assign(c,{x:0,z:8});assert.equal(choosePass(s,a,c,{holdLead:false},eligibleReceiver),b);d.x=2;d.z=-8;assert.equal(choosePass(s,a,c,{holdLead:false},eligibleReceiver),null)});
test('possession counts ready athletes and physical passes separately',()=>{const {s,a,b}=fixture();assert.equal(teamPossession(s,0).ready,1);assert(passBall(s,a,b));assert.equal(teamPossession(s,0).ready,0);assert.equal(teamPossession(s,0).inFlight,1);for(let i=0;i<65;i++)stepOnline(s);assert.equal(teamPossession(s,0).ready,1);assert.equal(teamPossession(s,0).inFlight,0)});
test('calls are team-only, not valid in duels',()=>{const s=createMatch({size:1});s.player.hold=false;s.player.reload=2;assert(!requestPass(s));assert.equal(rosterStatus({hp:3,hold:false,requestTime:1}).status,'CALLING')});
