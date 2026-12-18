import {palette} from './team-palette.mjs';
import {DISPLAY,TEXT} from './type.mjs';
// Venue-specific broadcast branding and optional same-origin media.
export const VENUES=[
 {title:'LAUNCH COURT',district:'THE NATIONAL ATHLETICS CENTRE',motto:'THE STANDARD OF SPEED',ads:['NEAR MISS','PRECISION IS POWER','CATCH EVERYTHING'],accent:'#80d9f0'},
 {title:'SWITCHYARD',district:'INDUSTRIAL DISTRICT / DOCK 06',motto:'MAKE THE ANGLE',ads:['SHIFT SERIES','BANK THE IMPOSSIBLE','NEAR MISS'],accent:'#f5ad68'},
 {title:'SKYLINE',district:'METROPOLITAN ROOFTOP SERIES',motto:'ABOVE THE COMPETITION',ads:['SKYLINE NIGHT SERIES','OWN THE HORIZON','NEAR MISS'],accent:'#87f2d4'},
 {title:'PARKING DECK',district:'LEVEL P2 / DOWNTOWN GARAGE',motto:'CONTROL THE RETURN',ads:['REBOUND SERIES','CHANGE THE ANGLE','NEAR MISS'],accent:'#7dffb0'},
 {title:'APEX',district:'AIR PARK / TRAMPOLINE ARENA',motto:'BEYOND THE GROUND',ads:['APEX AIR SERIES','GET AIR. STAY LOOSE.','NEAR MISS'],accent:'#ff4fa3'},
 {title:'HOTEL LOBBY',district:'THE GRAND / AFTER HOURS',motto:'WIN THE SPACE',ads:['LOBBY SERIES','MAKE SPACE. TAKE SPACE.','NEAR MISS'],accent:'#e8c27a'}
];
export function cleanMedia(raw){
 if(!raw||typeof raw.src!=='string'||!/^\/arena-media\/[a-zA-Z0-9_/-]+\.(mp4|webm|png|jpg|jpeg|webp)$/i.test(raw.src)||raw.src.includes('..'))return null;
 const video=/\.(mp4|webm)$/i.test(raw.src);return {src:raw.src,type:video?'video':'image'}
}
export function screenContent(index,s,slot=0){
 const v=VENUES[index]||VENUES[0],clock=Math.max(0,Math.ceil(s.clock||0)),score=s.score||[0,0],time=Math.max(0,s.time||0);
 const status=s.ended?'FINAL':s.drill?'REFLEX LAB':s.slow>0?'FOCUS ACTIVE':clock<=15?'FINAL SECONDS':'LIVE COMPETITION';
 const survival=s.gameMode==='survival',names=survival?['ATHLETES LEFT','STARTING FIELD']:s.cupTeams||palette().names;
 return {title:v.title,subtitle:v.district,accent:v.accent,status,clock:Math.floor(clock/60)+':'+String(clock%60).padStart(2,'0'),score:survival?[s.actors.filter(a=>!a.eliminated&&a.dead<=0).length,s.actors.length]:score.slice(0,2),names:names.slice(0,2),ad:v.ads[(Math.floor(time/7)+slot)%v.ads.length],motto:v.motto}
}
export function createVenueDisplays(T,arena,map,index,config={},layout=null){
 if(typeof document==='undefined')return {update(){},dispose(){}};
 const v=VENUES[index]||VENUES[0],resources=[],boards=[],canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d');
 if(!ctx)return {update(){},dispose(){}};
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const material=new T.MeshBasicMaterial({map:texture,side:T.FrontSide,toneMapped:false});
 resources.push(()=>{texture.dispose();material.dispose()});
 function panel(mat,w,h,x,y,z,rot){
  const geometry=new T.PlaneGeometry(w,h),mesh=new T.Mesh(geometry,mat);mesh.position.set(x,y,z);mesh.rotation.y=rot;arena.add(mesh);resources.push(()=>{arena.remove(mesh);geometry.dispose()});return mesh
 }
 for(const side of [-1,1])layout?.board?panel(material,layout.board.w,layout.board.h,0,layout.board.y,side*layout.board.z,side>0?Math.PI:0):panel(material,Math.min(map.w*1.25,19),3.5,0,5.3,side*(map.d+1.05),side>0?Math.PI:0);
 for(const side of [-1,1]){
  const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d'),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const fallback=new T.MeshBasicMaterial({map:tex,toneMapped:false});const board=panel(fallback,Math.min(map.d*1.35,24),1.55,side*(map.w+.48),layout?.rail?.y??2.4,0,side>0?-Math.PI/2:Math.PI/2);
  const slot=side<0?0:1;boards.push({g,tex,board,slot,fallback,active:false,media:null,adKey:''});resources.push(()=>{tex.dispose();fallback.dispose()});
  const source=cleanMedia(config[slot]);if(source){
   let alive=true,external=null,media=null;const mount=t=>{if(!alive){t.dispose();return}external=t;external.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map:t,toneMapped:false});board.material=m;boards[slot].externalMaterial=m;boards[slot].active=true;last='';resources.push(()=>m.dispose())};
   if(source.type==='video'){media=document.createElement('video');boards[slot].media=media;media.muted=true;media.loop=true;media.playsInline=true;media.preload='metadata';media.src=source.src;media.addEventListener('loadeddata',()=>{if(!alive)return;mount(new T.VideoTexture(media));if(!reducedState)media.play().catch(()=>{if(alive){board.material=fallback;boards[slot].active=false}})},{once:true});media.addEventListener('error',()=>{if(alive){board.material=fallback;boards[slot].active=false}});media.load()}
   else{new T.TextureLoader().load(source.src,mount,undefined,()=>{})}
   resources.push(()=>{alive=false;if(media){media.pause();media.removeAttribute('src');media.load()}external?.dispose()})
  }
 }
 let last='',reducedState=false;
 function update(s,reduced=false,matrix=false,time=0){if(reduced!==reducedState){reducedState=reduced;for(const b of boards)if(b.media){if(reduced)b.media.pause();else if(b.active)b.media.play().catch(()=>{b.board.material=b.fallback;b.active=false;last=''})}}
  const q=screenContent(index,s),key=JSON.stringify([q,reduced,matrix,matrix&&!reduced?Math.floor(time*8):0]);if(key===last)return;last=key;
  ctx.fillStyle='#081321';ctx.fillRect(0,0,1024,256);if(matrix){ctx.fillStyle='#04140c';ctx.fillRect(0,0,1024,256);ctx.font='700 16px monospace';ctx.textAlign='left';const glyphs='ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿ0123456789';for(let c=0;c<64;c++){const speed=2.2+(c*37%7)*.5,head=((time*speed*6+c*53)%24);for(let r=0;r<12;r++){const y=((head-r+24)%24)*11-6;ctx.fillStyle=`rgba(56,255,140,${Math.max(0,.55-r*.05)})`;ctx.fillText(glyphs[(c*7+r*13+Math.floor(time*3))%glyphs.length],c*16,y)}}ctx.textAlign='center'}ctx.fillStyle=q.accent;ctx.fillRect(0,0,1024,8);ctx.fillRect(0,248,1024,8);ctx.textAlign='center';ctx.fillStyle='#b4cad8';ctx.font='700 28px '+TEXT;ctx.fillText(q.subtitle,512,36,980);ctx.font='900 62px '+DISPLAY;ctx.fillStyle='#eef7ff';ctx.fillText(q.title,512,94,980);
  ctx.font='900 108px '+DISPLAY;ctx.fillStyle=palette().board[0];ctx.fillText(String(q.score[0]||0),235,188);ctx.fillStyle=palette().board[1];ctx.fillText(String(q.score[1]||0),789,188);ctx.fillStyle='#fff';ctx.font='800 84px '+DISPLAY;ctx.fillText(q.clock,512,181);ctx.font='700 28px '+TEXT;ctx.fillStyle='#59dfff';ctx.fillText(String(q.names[0]||'CYAN').slice(0,24),235,224);ctx.fillStyle='#ff5376';ctx.fillText(String(q.names[1]||'CRIMSON').slice(0,24),789,224);ctx.fillStyle=q.accent;ctx.font='700 24px '+TEXT;ctx.fillText(q.status,512,236);texture.needsUpdate=true;
  for(const b of boards){if(reduced&&b.active){b.board.material=b.fallback}else if(b.active&&b.externalMaterial){b.board.material=b.externalMaterial}const p=screenContent(index,s,b.slot),adKey=reduced?v.motto:p.ad;if(!b.g||b.adKey===adKey)continue;b.adKey=adKey;const g=b.g;g.fillStyle='#102032';g.fillRect(0,0,1024,128);g.fillStyle=p.accent;g.fillRect(0,0,1024,6);g.fillRect(0,122,1024,6);g.textAlign='center';g.font='900 82px '+DISPLAY;g.fillStyle='#f2f9ff';g.fillText(reduced?v.motto:p.ad,512,80,980);g.font='700 27px '+TEXT;g.fillStyle=p.accent;g.fillText(p.motto,512,112,980);b.tex.needsUpdate=true}
 }
 return {update,dispose(){for(const dispose of resources.reverse())dispose()}}
}
