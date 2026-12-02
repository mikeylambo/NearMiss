// Read-only tactical map. Enemy contacts require a visible lane and forward awareness.
export function radarContacts(s,viewer,visible){
 if(!viewer)return [];
 return s.actors.filter(a=>!a.eliminated&&a.dead<=0&&a.spawn<=0).filter(a=>{
  if(s.spectator||a.team===viewer.team||a.id===viewer.id)return true;
  const dx=a.x-viewer.x,dz=a.z-viewer.z,d=Math.hypot(dx,dz),front=dx*Math.sin(viewer.yaw)+dz*Math.cos(viewer.yaw);
  return d<=24&&(d<4||front>=-.4)&&visible(s,viewer,a)
 }).map(a=>({id:a.id,team:a.team,x:a.x,z:a.z,yaw:a.yaw,hold:!!a.hold,calling:a.requestTime>0,self:a.id===viewer.id}))
}
export function mapProjection(map,x,z,width=180,height=110,pad=7){
 const scale=Math.min((width-2*pad)/(map.w*2),(height-2*pad)/(map.d*2));
 return {x:width/2+x*scale,y:height/2-z*scale,scale}
}
export function drawTactical(canvas,map,contacts,colors,preview=false){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const w=canvas.width,h=canvas.height,p=(x,z)=>mapProjection(map,x,z,w,h,8),a=p(-map.w,map.d),b=p(map.w,-map.d),scale=a.scale;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#0b1928';ctx.fillRect(0,0,w,h);ctx.fillStyle='#152e40';ctx.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);ctx.strokeStyle='#7897ae';ctx.lineWidth=1;ctx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
 ctx.beginPath();ctx.moveTo(a.x,h/2);ctx.lineTo(b.x,h/2);ctx.stroke();
 for(const [x,z] of map.pads){const q=p(x,z);ctx.beginPath();ctx.arc(q.x,q.y,1.9*scale,0,Math.PI*2);ctx.strokeStyle='#dbbc78';ctx.stroke()}
 for(const [x,z,cw,cd] of map.cover){const q=p(x-cw/2,z+cd/2);ctx.fillStyle='#8296a5';ctx.fillRect(q.x,q.y,cw*scale,cd*scale)}
 for(const c of contacts){const q=p(c.x,c.z),r=c.self?5:4;ctx.beginPath();ctx.arc(q.x,q.y,r,0,Math.PI*2);ctx.fillStyle='#'+colors[c.team].toString(16).padStart(6,'0');ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=2;if(c.hold||preview)ctx.fill();else ctx.stroke();ctx.lineWidth=1;if(c.self||c.calling){ctx.beginPath();ctx.arc(q.x,q.y,r+2,0,Math.PI*2);ctx.strokeStyle=c.calling?'#a9ffc7':'#ffffff';ctx.stroke()}if(c.self){ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x+Math.sin(c.yaw)*11,q.y-Math.cos(c.yaw)*11);ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.stroke();ctx.lineWidth=1}}
}
export function spawnPreview(map,size){return Array.from({length:2*size},(_,id)=>({team:Math.floor(id/size),x:(id%size-(size-1)/2)*4,z:(id<size?-1:1)*(map.d-5),hold:true}))}
