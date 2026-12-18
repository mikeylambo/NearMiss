import test from 'node:test';
import assert from 'node:assert/strict';
import {sanitizeIdentity,assignIdentities,ACCENTS,LOOK_COUNT,DEFAULT_IDENTITY,accentHex} from '../src/athlete-id.mjs';
const squad=n=>Array.from({length:n*2},(_,i)=>({id:i,team:Math.floor(i/n)}));
test('identity is sanitised to look, accent and number only',()=>{
 assert.deepEqual(sanitizeIdentity({look:3,accent:5,number:42,name:'X',stats:{speed:9}}),{look:3,accent:5,number:42});
 assert.deepEqual(sanitizeIdentity(null),DEFAULT_IDENTITY);assert.deepEqual(sanitizeIdentity([]),DEFAULT_IDENTITY);
 assert.deepEqual(sanitizeIdentity({look:99,accent:-1,number:100}),DEFAULT_IDENTITY);
 assert.equal(sanitizeIdentity({number:'7.9'}).number,7);assert.equal(sanitizeIdentity({number:0}).number,0);assert.equal(accentHex(99),ACCENTS[0].hex)
});
test('bot numbers are unique per team, never collide with the human, and are deterministic',()=>{
 for(const size of [1,2,3,4])for(const hn of [0,4,9,13,88]){
  const actors=squad(size),a=assignIdentities(actors,{0:{look:2,accent:1,number:hn}}),b=assignIdentities(actors,{0:{look:2,accent:1,number:hn}});
  assert.deepEqual([...a],[...b]);
  for(const team of [0,1]){const nums=actors.filter(x=>x.team===team).map(x=>a.get(x.id).number);assert.equal(new Set(nums).size,nums.length,`size ${size} team ${team}`)}
  assert.equal(a.get(0).number,hn)
 }
});
test('bots avoid the human look while a free look exists, and every look is valid',()=>{
 const actors=squad(3),m=assignIdentities(actors,{0:{look:4,accent:0,number:7}});
 for(const x of actors){const id=m.get(x.id);assert(id.look>=0&&id.look<LOOK_COUNT);assert(id.accent>=0&&id.accent<ACCENTS.length);if(x.id!==0)assert.notEqual(id.look,4)}
 assert.equal(assignIdentities(squad(4)).size,8)
});
test('two humans keep their own choices',()=>{
 const m=assignIdentities(squad(2),{0:{look:1,accent:2,number:5},2:{look:1,accent:3,number:5}});
 assert.equal(m.get(0).number,5);assert.equal(m.get(2).number,5);assert.equal(m.get(2).accent,3)
});
import {createRoom,addMember,startRoom,roomSnapshot} from '../server/rooms.mjs';
test('room members carry a sanitised identity into every snapshot',()=>{
 const r=createRoom('ABCDEF',{size:2}),a=addMember(r,'a','A',{look:2,accent:3,number:23,name:'nope'}),b=addMember(r,'b','B',{look:99,number:7});
 assert.deepEqual(a.athlete,{look:2,accent:3,number:23});assert.deepEqual(b.athlete,{look:0,accent:0,number:7});
 assert(startRoom(r,'a'));const s=roomSnapshot(r,b);assert.deepEqual(s.ident[a.id],a.athlete);assert.deepEqual(s.ident[b.id],b.athlete)
});
