import test from 'node:test';
import assert from 'node:assert/strict';
import {STYLE_GLYPHS,styleGlyph,moodCallout,moodBadge,NOTABLE_MOODS,createMoodWatcher,floorBounces,firstFloorBounce} from '../src/tells.mjs';
import {PROFILES} from '../src/ai.mjs';
import {createMatch,throwBall,step,STEP,THROW_SPECS} from '../src/sim.mjs';

test('every style has its own glyph',()=>{
 assert.equal(STYLE_GLYPHS.length,PROFILES.length);
 assert.equal(new Set(STYLE_GLYPHS).size,PROFILES.length);
 for(const g of STYLE_GLYPHS)assert.match(g,/^M[\d .\-aAcClLhHmMvVsSzZ,]+$/i);
 assert.equal(styleGlyph(99),STYLE_GLYPHS[PROFILES.length-1]);
});

test('only notable moods are announced',()=>{
 assert.equal(moodCallout('PREDATOR','TILT'),'PREDATOR IS ON TILT');
 assert.equal(moodCallout('SNIPER','COMPOSED'),null);
 assert.equal(moodBadge('COMPOSED'),'');
 assert.equal(moodBadge('FLOW'),'FLOW');
 assert.deepEqual(NOTABLE_MOODS.sort(),['APPREHENSIVE','CLUTCH','COMPLACENT','FLOW','TILT']);
});

const actor=(id,mood)=>({id,team:id%2,ai:{mind:{mood}}});
test('mood watcher speaks on a change, not on first sight, and rations itself',()=>{
 const w=createMoodWatcher({gap:3,perAthlete:20}),name=a=>'A'+a.id,list=[actor(0,'COMPOSED'),actor(1,'COMPOSED')];
 assert.equal(w.check(list,1,name),null);
 list[0].ai.mind.mood='TILT';
 assert.equal(w.check(list,2,name).text,'A0 IS ON TILT');
 list[1].ai.mind.mood='FLOW';
 assert.equal(w.check(list,3,name),null,'inside the gap');
 assert.equal(w.check(list,6,name),null,'the change was seen while rationed and is not replayed');
 list[1].ai.mind.mood='COMPOSED';w.check(list,7,name);list[1].ai.mind.mood='CLUTCH';
 assert.equal(w.check(list,9,name).text,'A1 GOES CLUTCH');
 list[0].ai.mind.mood='COMPOSED';w.check(list,10,name);list[0].ai.mind.mood='FLOW';
 assert.equal(w.check(list,14,name),null,'same athlete inside their own cooldown');
 assert.equal(w.check(list,30,name),null,'already seen');
});

test('mood watcher starts over when a new match restarts the clock',()=>{
 const w=createMoodWatcher({gap:1,perAthlete:1}),list=[actor(0,'COMPOSED')];
 w.check(list,100,a=>'A');list[0].ai.mind.mood='TILT';assert.ok(w.check(list,102,a=>'A'));
 list[0].ai.mind.mood='COMPOSED';w.check(list,1,a=>'A');list[0].ai.mind.mood='TILT';
 assert.ok(w.check(list,3,a=>'A'));
});

test('the Skip marker predicts where the ball really touches down',()=>{
 for(const [seed,map,z] of [[3,0,8],[5,2,12],[9,4,6]]){
  const s=createMatch({size:2,seed,map}),a=s.actors[0];Object.assign(a,{hold:true,cd:0,reload:0,spawn:0});
  assert.ok(throwBall(s,a,2,{x:1,y:1,z,vx:0,vz:0},0,1));
  const ball=s.balls[0],predicted=firstFloorBounce(s.map,ball);assert.ok(predicted);
  let actual=null;
  for(let i=0;i<200&&!actual;i++){step(s);const b=s.balls.find(x=>x.id===ball.id);if(!b)break;if(b.bounces>0)actual=b}
  assert.ok(actual,'ball bounced');
  assert.ok(Math.hypot(predicted.x-actual.x,predicted.z-actual.z)<.4,'within 40 cm');
 }
});

test('bounce prediction stops at a wall and never mutates the ball',()=>{
 const s=createMatch({size:2,seed:3,map:0}),a=s.actors[0];Object.assign(a,{hold:true,cd:0,reload:0,spawn:0});
 throwBall(s,a,0,{x:0,y:1,z:8,vx:0,vz:0},0,1);const ball=s.balls[0],before=JSON.stringify(ball);
 const list=floorBounces(s.map,ball);
 assert.equal(JSON.stringify(ball),before);
 for(const h of list)assert.ok(Number.isFinite(h.x)&&Number.isFinite(h.z)&&h.time>0);
});

test('Skip stays tuned: slower and less bouncy than before, still bouncier than Drive',()=>{
 const skip=THROW_SPECS[2],drive=THROW_SPECS[0];
 assert.ok(skip.floor>drive.floor);
 assert.ok(skip.floor<=.75,'the old .88 bounce beat Drive 88 to 12');
 assert.ok(skip.speed<drive.speed);
});
