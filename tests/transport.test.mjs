import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {WebSocket} from 'ws';
function waitFor(check,ms=5000){return new Promise((resolve,reject)=>{const end=Date.now()+ms;function poll(){try{const v=check();if(v){resolve(v);return}}catch(e){reject(e);return}if(Date.now()>=end){reject(new Error('Timed out'));return}setTimeout(poll,15)}poll()})}
test('private WebSocket create, join, move, reconnect and forfeit',{timeout:20000},async t=>{
 const proc=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,PORT:'0',HOST:'127.0.0.1'},stdio:['ignore','pipe','pipe']});let log='';proc.stdout.on('data',d=>log+=d);proc.stderr.on('data',d=>log+=d);
 const sockets=[];t.after(()=>{for(const ws of sockets)ws.terminate();proc.kill('SIGTERM')});
 const port=Number((await waitFor(()=>log.match(/listening (\d+)/)))[1]),origin='http://127.0.0.1:'+port;assert.equal((await fetch(origin+'/health')).status,200);
 async function connect(){const ws=new WebSocket('ws://127.0.0.1:'+port+'/ws',{origin}),messages=[];sockets.push(ws);ws.on('message',data=>messages.push(JSON.parse(data)));await waitFor(()=>messages.find(m=>m.type==='hello'));return {ws,send:m=>ws.send(JSON.stringify(m)),get:(type,pred=()=>true)=>waitFor(()=>messages.find(m=>m.type===type&&pred(m)))}}
 const a=await connect(),b=await connect();a.send({type:'create',options:{size:1}});const j=await a.get('joined');b.send({type:'join',code:j.code});const k=await b.get('joined');await a.get('lobby',m=>m.members.length===2);a.send({type:'start'});
 const sa=(await a.get('snapshot')).state,sb=(await b.get('snapshot')).state;assert.notEqual(sa.player.id,sb.player.id);b.send({type:'input',input:{seq:1,yaw:Math.PI,forward:1}});await b.get('snapshot',m=>m.state.player.z<sb.player.z-.1&&m.state.ack===1);
 b.ws.terminate();await a.get('lobby',m=>m.members.some(p=>!p.connected));const c=await connect();c.send({type:'resume',code:k.code,token:k.token});assert.equal((await c.get('joined')).seq,1);assert.equal((await c.get('snapshot')).state.player.id,sb.player.id);c.send({type:'leave'});assert.equal((await a.get('snapshot',m=>m.state.ended)).state.winner,sa.player.team)
});
