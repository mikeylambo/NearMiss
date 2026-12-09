import test from 'node:test';
import assert from 'node:assert/strict';
import {offensiveKind,PROFILES} from '../src/ai.mjs';
import {createMatch,DEFAULT_SQUADS} from '../src/sim.mjs';

test('the AI lobs only when the target is behind cover',()=>{
 for(const p of PROFILES)for(let roll=0;roll<1;roll+=.05)assert.notEqual(offensiveKind(p,null,roll,false),3);
 const acrobat=PROFILES[1];
 assert.equal(offensiveKind(acrobat,null,.6,true),3);
 assert.equal(offensiveKind(acrobat,null,.6,false),0);
 const dodger={dodges:2,crouches:0,catches:0,low:false};
 assert.equal(offensiveKind(PROFILES[0],dodger,.9,false),0);
 assert.equal(offensiveKind(PROFILES[0],dodger,.9,true),3);
});

test('default squads follow DEFAULT_SQUADS at every team size',()=>{
 for(const size of [2,3,4]){
  const s=createMatch({size});
  for(const a of s.actors){
   const seat=a.id%size,squad=DEFAULT_SQUADS[a.team];
   assert.equal(a.ai.profile,squad.styles[seat]);
   assert.equal(a.ai.mind.temperament,squad.moods[seat]);
  }
 }
});

test('no default seat repeats a style within a team of three',()=>{
 for(const squad of DEFAULT_SQUADS)assert.equal(new Set(squad.styles.slice(0,3)).size,3);
});
