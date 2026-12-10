import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {WebSocket} from 'ws';
import {QUICK_CHAT,cleanName,cleanChatId,nameOr,NAME_MAX,CHAT_GAP_MS} from '../src/social.mjs';
import {createRoom,addMember,startRoom,requestRematch,acceptChat} from '../server/rooms.mjs';

test('names are cleaned, capped and never empty by accident',()=>{
 assert.equal(cleanName('  Dani   Q  '),'Dani Q');
 assert.equal(cleanName('<b>Bo</b>\u0000\n'),'bBob');
 assert.equal(cleanName('<script>alert(1)</script>'),'scriptalert1scri','markup characters are stripped, then the name is capped');
 assert.equal(cleanName('x'.repeat(40)).length,NAME_MAX);
 assert.equal(cleanName('Zoë-Ann_O\'Neil'),"Zoë-Ann_O'Neil");
 assert.equal(cleanName('日本語 name'),'日本語 name');
 assert.equal(cleanName(null),'');assert.equal(cleanName(42),'');assert.equal(cleanName({}),'');
 assert.equal(cleanName('💥💥'),'');
 assert.equal(nameOr('💥','PLAYER'),'PLAYER');
});

test('quick chat ids are validated against the preset list',()=>{
 assert.equal(QUICK_CHAT.length,6);
 for(let i=0;i<QUICK_CHAT.length;i++)assert.equal(cleanChatId(i),i);
 for(const bad of [-1,6,1.5,'1',null,undefined,NaN,{}])assert.equal(cleanChatId(bad),null);
 for(const line of QUICK_CHAT)assert.ok(line.length<=16);
});

test('members get a cleaned name or a numbered default',()=>{
 const r=createRoom('ABCDEF',{size:1}),a=addMember(r,'a','  Alice '),b=addMember(r,'b','###');
 assert.equal(a.name,'Alice');assert.equal(b.name,'PLAYER 2');
});

test('quick chat is rate limited per player and rejects junk',()=>{
 const r=createRoom('ABCDEF',{size:1}),a=addMember(r,'a','Alice'),b=addMember(r,'b','Bo');
 assert.deepEqual(acceptChat(r,a,3,1000),{id:3,from:a.id,name:'Alice'});
 assert.equal(acceptChat(r,a,1,1000+CHAT_GAP_MS-1),null,'too soon');
 assert.equal(acceptChat(r,a,1,1000+CHAT_GAP_MS).id,1);
 assert.deepEqual(acceptChat(r,b,0,1000),{id:0,from:b.id,name:'Bo'},'each player has their own limit');
 assert.equal(acceptChat(r,b,99,9e9),null);
 b.connected=false;assert.equal(acceptChat(r,b,0,9e9),null,'a disconnected player cannot chat');
});

test('rematch needs a finished match and every player, then restarts the same room',()=>{
 const r=createRoom('ABCDEF',{size:1}),a=addMember(r,'a','A'),b=addMember(r,'b','B');
 assert.equal(requestRematch(r,a),false,'no match yet');
 startRoom(r,'a');
 assert.equal(requestRematch(r,a),false,'match still running');
 r.state.ended=true;r.endedAt=5;a.edges={throw:true};
 assert.equal(requestRematch(r,a),false,'one vote is not enough');assert.equal(a.rematch,true);
 const old=r.state;
 assert.equal(requestRematch(r,b),true);
 assert.notEqual(r.state,old);assert.equal(r.state.ended,false);
 assert.equal(a.rematch,false);assert.equal(b.rematch,false);assert.deepEqual(a.edges,{});
 assert.equal(r.endedAt,undefined);assert.equal(r.matches,1);
 assert.equal(requestRematch(r,a),false,'the new match is running again');
});

test('a disconnected player blocks the rematch',()=>{
 const r=createRoom('ABCDEF',{size:1}),a=addMember(r,'a','A'),b=addMember(r,'b','B');
 startRoom(r,'a');r.state.ended=true;b.connected=false;
 assert.equal(requestRematch(r,a),false);
});

// ---- Real server, two WebSocket clients ----
function startServer(){
 return new Promise((resolve,reject)=>{
  const p=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,PORT:'0',HOST:'127.0.0.1',STATIC_DIR:'dist'},stdio:['ignore','pipe','inherit']});
  const timer=setTimeout(()=>{p.kill();reject(new Error('server did not start'))},8000);
  p.stdout.on('data',d=>{const m=/listening (\d+)/.exec(String(d));if(m){clearTimeout(timer);resolve({p,port:Number(m[1])})}});
  p.on('error',reject)
 })
}
function client(port){
 const ws=new WebSocket('ws://127.0.0.1:'+port+'/ws',{headers:{origin:'http://127.0.0.1:'+port}}),log=[],waiters=[];
 ws.on('message',d=>{const m=JSON.parse(String(d));log.push(m);for(const w of [...waiters])if(w.test(m)){waiters.splice(waiters.indexOf(w),1);w.res(m)}});
 const opened=new Promise((res,rej)=>{ws.on('open',res);ws.on('error',rej)});
 return {ws,log,opened,send:m=>ws.send(JSON.stringify(m)),next:(test,ms=4000)=>{const hit=log.find(test);if(hit)return Promise.resolve(hit);return new Promise((res,rej)=>{const w={test,res};waiters.push(w);setTimeout(()=>rej(new Error('timeout waiting for message; got '+log.map(x=>x.type).join(','))),ms)})}}
}

test('server: names reach the lobby, quick chat reaches both players, junk is ignored',async()=>{
 const {p,port}=await startServer();
 const a=client(port),b=client(port);
 try{
  await Promise.all([a.opened,b.opened]);
  a.send({type:'create',name:'  Alice<>  ',options:{size:1}});
  const joined=await a.next(m=>m.type==='joined');
  b.send({type:'join',code:joined.code,name:'x'.repeat(50)});
  const lobby=await a.next(m=>m.type==='lobby'&&m.members.length===2);
  assert.equal(lobby.you,0);
  assert.deepEqual(lobby.members.map(m=>m.name),['Alice','x'.repeat(NAME_MAX)]);
  assert.equal(lobby.members.every(m=>m.rematch===false),true);
  const bLobby=await b.next(m=>m.type==='lobby'&&m.members.length===2);
  assert.equal(bLobby.you,1);
  b.send({type:'chat',id:3});
  const heardA=await a.next(m=>m.type==='chat'),heardB=await b.next(m=>m.type==='chat');
  assert.deepEqual(heardA,{type:'chat',id:3,from:1,name:'x'.repeat(NAME_MAX)});
  assert.deepEqual(heardB,heardA);
  b.send({type:'chat',id:99});b.send({type:'chat',id:1});
  await new Promise(r=>setTimeout(r,250));
  assert.equal(a.log.filter(m=>m.type==='chat').length,1,'invalid id and rate-limited line are dropped');
  b.send({type:'rematch'});
  await new Promise(r=>setTimeout(r,150));
  assert.equal(a.log.some(m=>m.type==='rematchStart'),false,'rematch before a match ends does nothing');
 }finally{a.ws.close();b.ws.close();p.kill('SIGTERM')}
});
