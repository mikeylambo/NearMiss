import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {randomBytes} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {WebSocketServer,WebSocket} from 'ws';
import {VERSION,createRoom,addMember,startRoom,acceptInput,advanceRoom,roomSnapshot,disconnect} from './rooms.mjs';
const root=resolve(process.env.STATIC_DIR||'dist'),rooms=new Map(),grace=30000;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json'};
const http=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(u.pathname==='/health'){res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({ok:true,protocol:VERSION}));return}if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}const path=resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!path.startsWith(root+sep)||!(await stat(path)).isFile()){res.writeHead(404).end();return}const data=await readFile(path);res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream','x-content-type-options':'nosniff'});res.end(req.method==='HEAD'?undefined:data)}catch{res.writeHead(404).end()}});
const wss=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false});
http.on('upgrade',(req,socket,head)=>{let valid=false;try{const origin=new URL(req.headers.origin);valid=req.url==='/ws'&&['http:','https:'].includes(origin.protocol)&&(origin.host===req.headers.host||origin.origin===process.env.ALLOWED_ORIGIN)}catch{}if(!valid||wss.clients.size>=80){socket.destroy();return}wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws))});
function send(ws,type,data={}){if(ws?.readyState!==WebSocket.OPEN)return;if(ws.bufferedAmount>256000){ws.terminate();return}ws.send(JSON.stringify({type,...data}))}
function lobby(r){for(const m of r.members)send(m.ws,'lobby',{code:r.code,host:m===r.members[0],members:r.members.map(x=>({id:x.id,connected:x.connected})),started:!!r.state})}
function bind(ws,r,m){m.ws=ws;m.connected=true;m.disconnectedAt=0;ws.room=r;ws.member=m;send(ws,'joined',{code:r.code,token:m.token,seq:m.input.seq});lobby(r);if(r.state)send(ws,'snapshot',{state:{...roomSnapshot(r,m),events:[]}})}
function leave(ws,explicit=false){const r=ws.room,m=ws.member;if(!r||!m||m.ws!==ws)return;disconnect(m);m.ws=null;m.disconnectedAt=Date.now()-(explicit?grace:0);ws.room=ws.member=null;lobby(r)}
wss.on('connection',ws=>{ws.alive=true;ws.on('pong',()=>ws.alive=true);ws.on('error',()=>{});ws.on('close',()=>leave(ws));let count=0,windowStart=Date.now();send(ws,'hello',{version:VERSION});
 ws.on('message',data=>{try{if(Date.now()-windowStart>1000){windowStart=Date.now();count=0}if(++count>90){ws.close(1008,'Rate limit');return}const msg=JSON.parse(data.toString());if(!msg||typeof msg!=='object')return;
 if(msg.type==='create'&&!ws.room){if(rooms.size>=32){send(ws,'error',{message:'Server full'});return}let code;do{code=randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code));const r=createRoom(code,msg.options);r.created=Date.now();rooms.set(code,r);bind(ws,r,addMember(r,randomBytes(24).toString('hex')));return}
 if(['join','resume'].includes(msg.type)&&!ws.room){const r=rooms.get(String(msg.code||'').toUpperCase());const m=r&&(msg.type==='join'?addMember(r,randomBytes(24).toString('hex')):r.members.find(x=>!x.connected&&x.token===msg.token&&Date.now()-x.disconnectedAt<grace));if(!m){send(ws,'error',{message:'Room unavailable or reconnect expired'});return}bind(ws,r,m);return}
 const r=ws.room,m=ws.member;if(!r||!m)return;if(msg.type==='start'){if(startRoom(r,m.token)){lobby(r);for(const p of r.members)send(p.ws,'snapshot',{state:roomSnapshot(r,p)});r.state.events=[]}else send(ws,'error',{message:'Host needs two connected players'})}if(msg.type==='input')acceptInput(r,m,msg.input);if(msg.type==='leave'){leave(ws,true);ws.close()}
 }catch{send(ws,'error',{message:'Invalid message'})}})});
let previous=performance.now(),acc=0,frame=0;
const timer=setInterval(()=>{const now=performance.now();acc=Math.min(.1,acc+(now-previous)/1000);previous=now;while(acc>=1/120){for(const r of rooms.values())if(r.state&&!r.state.ended)advanceRoom(r);acc-=1/120;frame++;if(frame%6===0)for(const r of rooms.values())if(r.state){for(const m of r.members)send(m.ws,'snapshot',{state:roomSnapshot(r,m)});r.state.events=[]}}
 const nowMs=Date.now();for(const [code,r] of rooms){const gone=r.members.filter(m=>!m.connected&&nowMs-m.disconnectedAt>=grace);if(r.state&&!r.state.ended&&gone.length){r.state.ended=true;r.state.winner=r.state.actors.find(a=>a.id===r.members.find(m=>m.connected)?.id)?.team??null}if(r.state?.ended&&!r.endedAt)r.endedAt=nowMs;if((!r.state&&(gone.length||nowMs-r.created>600000))||(r.endedAt&&nowMs-r.endedAt>60000)){for(const m of r.members)m.ws?.close(1000,'Room closed');rooms.delete(code)}}},8);
const heartbeat=setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue}ws.alive=false;ws.ping()}},10000);
http.listen(process.env.PORT===undefined?8080:Number(process.env.PORT),process.env.HOST||'0.0.0.0',()=>console.log('NEAR MISS room server listening',http.address().port));
function stop(){clearInterval(timer);clearInterval(heartbeat);for(const ws of wss.clients)ws.terminate();wss.close();http.close()}process.on('SIGTERM',stop);process.on('SIGINT',stop);
