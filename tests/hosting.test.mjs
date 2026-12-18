import test from 'node:test';
import assert from 'node:assert/strict';
import {roomUrl} from '../src/network.mjs';
test('deployed pages use the baked room host, local pages use their own /ws, ?server overrides',()=>{
 const env={VITE_ROOM_URL:'wss://nearmiss.duckdns.org/ws'};
 assert.equal(roomUrl({search:'',hostname:'near-miss-ten.vercel.app'},env),env.VITE_ROOM_URL);
 for(const h of ['localhost','127.0.0.1','192.168.1.20','10.0.0.4'])assert.equal(roomUrl({search:'',hostname:h},env),'/ws');
 assert.equal(roomUrl({search:'',hostname:'x.app'},{}),'/ws');
 assert.equal(roomUrl({search:'?server=a.example.com:443',hostname:'x.app'},env),'wss://a.example.com:443/ws');
 assert.equal(roomUrl({search:'?server=evil/x',hostname:'x.app'},env),env.VITE_ROOM_URL);
});
