// Local dev, LAN and a self-hosted `npm start` use the page's own /ws. A deployed static build points at the room host baked in
// at build time (VITE_ROOM_URL, see .env.production). `?server=host` overrides both for testing another host.
export function roomUrl(loc=globalThis.location,env=import.meta.env||{}){const q=new URLSearchParams(loc.search).get('server');if(q&&/^[\w.-]+(:\d+)?$/.test(q))return 'wss://'+q+'/ws';const local=/^(localhost|127\.|10\.|192\.168\.|\[::1\])/.test(loc.hostname);return !local&&env.VITE_ROOM_URL||'/ws'}
export class RoomClient{
 constructor(onMessage){this.onMessage=onMessage;this.seq=0;this.session=null;this.closed=false;this.retries=0}
 open(action){this.closed=false;clearTimeout(this.retry);const url=new URL(roomUrl(),location.href);if(url.protocol==='http:')url.protocol='ws:';if(url.protocol==='https:')url.protocol='wss:';const ws=new WebSocket(url);this.ws=ws;
 ws.onopen=()=>{if(this.ws===ws)this.send(action)};ws.onmessage=e=>{if(this.ws!==ws)return;try{const msg=JSON.parse(e.data);if(msg.type==='error'&&action.type==='resume'){this.session=null;this.onMessage(msg);this.close();return}if(msg.type==='joined'){this.session={code:msg.code,token:msg.token};this.seq=Math.max(this.seq,msg.seq+1);this.retries=0}this.onMessage(msg)}catch(err){console.error(err)}};
 ws.onclose=()=>{if(this.ws!==ws||this.closed)return;this.onMessage({type:'disconnected'});if(this.session&&this.retries>=10){this.session=null;this.onMessage({type:'error',message:'Reconnect window expired'});return}if(this.session&&this.retries++<10)this.retry=setTimeout(()=>this.open({type:'resume',...this.session}),1500)};ws.onerror=()=>this.onMessage({type:'connectionError'})}
 send(msg){if(this.ws?.readyState===WebSocket.OPEN){this.ws.send(JSON.stringify(msg));return true}return false}
 input(input){return this.send({type:'input',input:{...input,seq:this.seq++}})}
 close(){this.closed=true;clearTimeout(this.retry);this.send({type:'leave'});this.ws?.close();this.ws=null;this.session=null}
}
