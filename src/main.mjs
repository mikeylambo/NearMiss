import * as T from 'three';
import {MAPS,THROWS,STEP,createMatch,step,aimTarget,threatInfo,predictTrajectory,chargePower,PROFILES} from './sim.mjs';
import {athletePose} from './pose.mjs';
import {MODES,CIRCUIT,sanitizeProgress,recordResult} from './modes.mjs';
const $=id=>document.getElementById(id);
let scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.1,140),renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.outputColorSpace=T.SRGBColorSpace;$('world').append(renderer.domElement)}catch(e){$('subtitle').textContent='WebGL unavailable on this device.';$('start').disabled=true;throw e}
const canvas=renderer.domElement,colors=[0x59dfff,0xff5376,0xf6c45b,0xa18bff,0x7ce5a4,0xff9a62],dark=[0x143b57,0x621c3c,0x594323,0x3c306c,0x24553c,0x623b25];
const light=new T.HemisphereLight(0xd3eaff,0x364050,2.4),sun=new T.DirectionalLight(0xffeddb,2.1);sun.position.set(5,18,-10);scene.add(light,sun);
let arena=new T.Group(),players=new T.Group(),projectiles=new T.Group();scene.add(arena,players,projectiles);
const mats=new Map(),geos=new Map();
const guideGeo=new T.BufferGeometry(),guidePositions=new Float32Array(256*3);
guideGeo.setAttribute('position',new T.BufferAttribute(guidePositions,3).setUsage(T.DynamicDrawUsage));
guideGeo.setDrawRange(0,0);
const guide=new T.Line(guideGeo,new T.LineBasicMaterial({color:0xffe2a2,transparent:true,opacity:.85,depthTest:true}));guide.frustumCulled=false;scene.add(guide);
const markerGeo=new T.BufferGeometry(),markerPositions=new Float32Array(24*3);
markerGeo.setAttribute('position',new T.BufferAttribute(markerPositions,3).setUsage(T.DynamicDrawUsage));markerGeo.setDrawRange(0,0);
const markers=new T.Points(markerGeo,new T.PointsMaterial({color:0xffbd63,size:.25,sizeAttenuation:true,depthTest:true}));markers.frustumCulled=false;scene.add(markers);
let guideTime=0;
function mat(c,em=0){let key=c+':'+em;if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color:c,roughness:.72,emissive:c,emissiveIntensity:em}));return mats.get(key)}
function geo(kind){if(!geos.has(kind))geos.set(kind,kind==='sphere'?new T.SphereGeometry(1,16,12):kind==='cylinder'?new T.CylinderGeometry(1,1,1,28):new T.BoxGeometry(1,1,1));return geos.get(kind)}
function mesh(parent,kind,c,x,y,z,w,h,d,em=0){let m=new T.Mesh(geo(kind),mat(c,em));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m}
const box=(p,c,x,y,z,w,h,d,em=0)=>mesh(p,'box',c,x,y,z,w,h,d,em);
function makeCourt(map){arena.clear();scene.background=new T.Color(0x101d30);scene.fog=new T.Fog(0x101d30,45,100);
 box(arena,map.floor,0,-.22,0,map.w*2,.4,map.d*2);
 for(let x=-map.w+2;x<map.w;x+=2)box(arena,0x40546a,x,.006,0,.018,.012,map.d*2);
 for(let z=-map.d+2;z<map.d;z+=2)box(arena,0x40546a,0,.008,z,map.w*2,.012,.018);
 box(arena,0xd9e8ef,0,.025,0,map.w*2,.025,.13);
 for(const side of [-1,1]){const c=colors[side>0?1:0];
 box(arena,0x233347,side*(map.w+.2),.8,0,.4,1.6,map.d*2);
 box(arena,c,side*(map.w+.2),1.61,0,.43,.055,map.d*2,.6);
 box(arena,0x233347,0,.8,side*(map.d+.2),map.w*2+.8,1.6,.4);
 box(arena,c,0,1.61,side*(map.d+.2),map.w*2+.8,.06,.43,.8);
 box(arena,c,0,.03,side*(map.d-2),map.w*2,.045,.15,.25);
 for(let z=-map.d;z<=map.d;z+=5){box(arena,0x24364c,side*(map.w+3),3,z,.4,6,.4);box(arena,c,side*(map.w+3),5.6,z,.45,.12,.45,.7)}
 }
 for(const [x,z] of map.pads){box(arena,0x172536,x,.035,z,4.3,.07,4.3);box(arena,0x48a8bc,x,.075,z,4,.05,4,.12);box(arena,0x122334,x,.11,z,3.7,.04,3.7);
 for(let i=-1.5;i<=1.5;i+=.5){box(arena,0x3a7586,x+i,.14,z,.025,.01,3.6);box(arena,0x3a7586,x,.14,z+i,3.6,.01,.025)}}
 for(const [x,z,w,d,h] of map.cover){box(arena,0x536a80,x,h/2,z,w,h,d);box(arena,0x8dacc1,x,h-.1,z,w+.04,.16,d+.04);box(arena,0x25364b,x,.12,z,w+.04,.22,d+.04)}
 for(let i=0;i<22;i++){let x=(i%11-5)*7,z=i<11?-map.d-10:map.d+10,h=4+(i*17%11);box(arena,0x172537,x,h/2,z,5,h,5)}
}
function limb(parent,c,x,y,z,w,h,d){let pivot=new T.Group();pivot.position.set(x,y,z);parent.add(pivot);box(pivot,c,0,-h/2,0,w,h,d);return pivot}
function model(a){let root=new T.Group(),body=new T.Group();root.add(body);players.add(root);
 let c=colors[a.team],base=dark[a.team];
 let torso=box(body,base,0,1.1,0,.58,.7,.38);box(body,c,0,1.34,0,.62,.13,.41,.2);
 let head=mesh(body,'sphere',0xe5ecf3,0,1.65,0,.23,.26,.23);box(body,0x142536,0,1.66,.20,.35,.10,.08);
 let legs=[limb(body,base,-.17,.8,0,.21,.36,.23),limb(body,base,.17,.8,0,.21,.36,.23)];const knees=legs.map(l=>limb(l,base,0,-.35,0,.18,.31,.20));for(const leg of knees)box(leg,0xd4e3ef,0,-.31,.08,.23,.14,.35);
 let arms=[limb(body,c,-.38,1.38,0,.17,.27,.18),limb(body,c,.38,1.38,0,.17,.27,.18)];const elbows=arms.map(l=>limb(l,c,0,-.27,0,.15,.23,.16));
 const ball=mesh(elbows[1],'sphere',c,0,-.27,.06,.23,.23,.23,.65);
 let ring=mesh(root,'cylinder',c,0,.022,0,.47,.025,.47,.15);
 return {root,body,head,torso,legs,knees,arms,elbows,ball,ring};
}
let state,actorMeshes=new Map(),ballMeshes=new Map(),mode='menu',yaw=0,pitch=0,kind=0,noticeUntil=0,acc=0,last=performance.now(),chargeAt=null,releaseCharge=1,releasePrecision=false,spinDir=1,keys=new Set(),edge={},stick={x:0,y:0},drag=null,gamepadPrev=[],padCharge=false;
let settings={map:0,size:3,difficulty:1,duration:180,target:12,assist:true,drill:false,reducedMotion:false,trajectory:true,rival:-1,gameMode:'exhibition',stage:0};
let progress=sanitizeProgress(null);try{progress=sanitizeProgress(JSON.parse(localStorage.getItem('near-miss-progress')||'null'))}catch{}
try{Object.assign(settings,JSON.parse(localStorage.getItem('near-miss-settings')||'{}'))}catch{}
for(const k of ['map','size','difficulty','duration','target','rival']){if(!Array.from($(k).options).some(o=>o.value===String(settings[k])))settings[k]=Number($(k).value);$(k).value=String(settings[k]);}$('assist').checked=!!settings.assist;$('reducedMotion').checked=!!settings.reducedMotion;$('trajectory').checked=settings.trajectory!==false;
function refreshModes(){const gameMode=$('gameMode').value;$('modeDesc').textContent=MODES[gameMode]?.description||'';$('stageWrap').hidden=gameMode!=='circuit';$('stage').replaceChildren(...CIRCUIT.map((c,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=(progress.cleared.includes(i)?'✓ ':i>progress.unlocked?'LOCKED · ':'')+(i+1)+' · '+PROFILES[i].name;o.disabled=i>progress.unlocked;return o}));$('stage').value=String(Math.min(settings.stage||0,progress.unlocked));for(const k of ['map','size','difficulty','rival','duration','target'])$(k).disabled=gameMode==='circuit'||(gameMode==='survival'&&k==='size')||(['elimination','untouchable','survival'].includes(gameMode)&&k==='target')||(gameMode==='practice'&&k!=='map');$('progressInfo').textContent=progress.wins+'/'+progress.matches+' wins · '+progress.cleared.length+'/6 rivals cleared · best style '+progress.bestStyle}
$('gameMode').value=Object.hasOwn(MODES,settings.gameMode)?settings.gameMode:'exhibition';$('gameMode').onchange=refreshModes;$('stage').onchange=()=>{settings.stage=Number($('stage').value)};refreshModes();
function build(options){state=createMatch(options);yaw=state.player.yaw;pitch=0;kind=0;spinDir=1;releasePrecision=false;guideTime=0;guideGeo.setDrawRange(0,0);markerGeo.setDrawRange(0,0);acc=0;noticeUntil=0;chargeAt=null;edge={};keys.clear();stick={x:0,y:0};$('stick').firstElementChild.style.transform='';players.clear();projectiles.clear();actorMeshes.clear();ballMeshes.clear();makeCourt(state.map);for(const a of state.actors)actorMeshes.set(a.id,model(a));camera.position.set(state.player.x,3.8,state.player.z-5.5);showNotice('ROUND START')}
function readSettings(){for(const k of ['map','size','difficulty','duration','target','rival'])settings[k]=Number($(k).value);settings.assist=$('assist').checked;settings.reducedMotion=$('reducedMotion').checked;settings.trajectory=$('trajectory').checked;settings.gameMode=$('gameMode').value;settings.stage=Math.min(progress.unlocked,Number($('stage').value)||0);try{localStorage.setItem('near-miss-settings',JSON.stringify(settings))}catch{}}
function lock(){if(matchMedia('(pointer:fine)').matches){try{canvas.requestPointerLock?.()?.catch?.(()=>{})}catch{}}}
function unlock(){if(document.pointerLockElement)document.exitPointerLock?.()}
function setMode(next){mode=next;$('hud').hidden=next==='menu';$('overlay').style.display=next==='play'?'none':'grid';$('setup').hidden=next!=='menu';$('practice').hidden=next!=='menu';$('nextStage').hidden=!(next==='end'&&state.gameMode==='circuit'&&state.winner===state.player.team&&state.stage<5);if(next==='menu')refreshModes();$('resume').hidden=next!=='pause';$('menu').hidden=next==='menu';$('start').hidden=next==='pause';$('start').textContent=next==='end'?'PLAY AGAIN':'PLAY MATCH';if(next!=='play'){unlock();keys.clear();edge={};chargeAt=null;stickId=null;drag=null;stick={x:0,y:0};$('stick').firstElementChild.style.transform=''}if(next==='menu')$('subtitle').textContent='The best attack starts with a miss.';if(next==='pause')$('subtitle').textContent='Match paused.'}
function start(drill=false,advance=false){try{const A=window.AudioContext||window.webkitAudioContext;if(A){audio??=new A();audio.resume().catch(()=>{})}}catch{}const lastMode=state?.gameMode,lastStage=state?.stage;readSettings();const selected=mode==='end'?lastMode:settings.gameMode;const gameMode=drill===true?'practice':selected;settings.drill=gameMode==='practice';const stage=mode==='end'?Math.min(progress.unlocked,lastStage+(advance?1:0)):settings.stage;settings.stage=stage;build({...settings,gameMode,stage});setMode('play');lock()}
$('practice').onclick=()=>start(true);
$('start').onclick=()=>start(mode==='end'&&settings.drill);$('nextStage').onclick=()=>start(false,true);$('pause').onclick=()=>setMode('pause');$('resume').onclick=()=>{setMode('play');lock()};$('menu').onclick=()=>setMode('menu');
function showNotice(label){$('notice').textContent=label;noticeUntil=performance.now()+1350}
function beginCharge(){if(mode==='play'&&chargeAt===null&&state.player.hold&&state.player.dead<=0)chargeAt=performance.now()}
function endCharge(){if(chargeAt===null)return;const seconds=(performance.now()-chargeAt)/1000;releaseCharge=chargePower(seconds);releasePrecision=seconds>=.54&&seconds<=.72;chargeAt=null;edge.throw=true}
function act(a){if(mode!=='play')return;if(a==='feint'){chargeAt=null;edge.throw=false;edge.feint=true;return}if(a==='back'){edge.evade=1;edge.dodgeMode='back';return}if(a==='spin'){spinDir*=-1;return}if(a==='kind')kind=(kind+1)%THROWS.length;else if(a==='evade')edge.evade=(keys.has('a')||stick.x<-.15)?1:-1;else edge[a]=true}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(mode==='play'&&[' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys.add(k);if(e.repeat)return;if(k==='escape'){if(mode==='play')setMode('pause');else if(mode==='pause'){setMode('play');lock()}return}if(mode!=='play')return;if(k===' ')act('jump');if(k==='f')act('catch');if(k==='c')act('feint');if(k==='x')act('back');if(k==='q')edge.evade=1;if(k==='e')edge.evade=-1;if(k==='shift')act('evade');if(k==='r')beginCharge();if(k==='v')act('spin');if(['1','2','3','4','5'].includes(k))kind=Number(k)-1});
addEventListener('keyup',e=>{let k=e.key.toLowerCase();keys.delete(k);if(k==='r')endCharge()});
addEventListener('blur',()=>{keys.clear();if(mode==='play')setMode('pause')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')setMode('pause')});
canvas.addEventListener('pointerdown',e=>{if(mode!=='play')return;if(e.pointerType==='touch'){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}else if(e.button===0){beginCharge();lock()}});
addEventListener('pointerup',e=>{if(e.pointerType!=='touch'&&e.button===0)endCharge();if(drag?.id===e.pointerId)drag=null});
canvas.addEventListener('pointercancel',()=>{drag=null;chargeAt=null});
addEventListener('pointermove',e=>{if(mode!=='play')return;if(document.pointerLockElement===canvas){yaw-=e.movementX*.003;pitch=Math.max(-.45,Math.min(.6,pitch-e.movementY*.0025))}else if(drag?.id===e.pointerId){yaw-=(e.clientX-drag.x)*.008;pitch=Math.max(-.45,Math.min(.6,pitch-(e.clientY-drag.y)*.006));drag.x=e.clientX;drag.y=e.clientY}});
const stickEl=$('stick');let stickId=null;
function stickMove(e){const r=stickEl.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.38),y=(e.clientY-r.top-r.height/2)/(r.height*.38),d=Math.max(1,Math.hypot(x,y));stick={x:x/d,y:y/d};stickEl.firstElementChild.style.transform='translate('+stick.x*32+'px,'+stick.y*32+'px)'}
stickEl.onpointerdown=e=>{if(stickId!==null)return;stickId=e.pointerId;stickEl.setPointerCapture(e.pointerId);stickMove(e)};stickEl.onpointermove=e=>{if(e.pointerId===stickId)stickMove(e)};stickEl.onpointerup=stickEl.onpointercancel=e=>{if(e.pointerId===stickId){stickId=null;stick={x:0,y:0};stickEl.firstElementChild.style.transform=''}};
for(const b of document.querySelectorAll('[data-act]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.dataset.act==='throw'?beginCharge():act(b.dataset.act)};b.onpointerup=e=>{if(b.dataset.act==='throw')endCharge()};b.onpointercancel=()=>{if(b.dataset.act==='throw')chargeAt=null}}
function padInput(dt){let g=Array.from(navigator.getGamepads?.()||[]).find(Boolean);if(!g){gamepadPrev=[];padCharge=false;return [0,0]}let btn=i=>g.buttons[i]?.pressed||false,press=i=>btn(i)&&!gamepadPrev[i],axis=i=>Math.abs(g.axes[i]||0)>.16?g.axes[i]:0;
 if(press(9)){if(mode==='play')setMode('pause');else if(mode==='pause')setMode('play');else start()}
 if(mode==='play'){yaw-=axis(2)*dt*2.5;pitch=Math.max(-.45,Math.min(.6,pitch-axis(3)*dt*1.6));if(press(0))act('jump');if(press(1))act('evade');if(press(2))act('catch');if(press(3))act('kind');if(press(10))act('spin');if(press(4))act('feint');if(press(5))act('back');if(btn(7)&&!padCharge)beginCharge();if(!btn(7)&&padCharge)endCharge();padCharge=btn(7)}
 gamepadPrev=g.buttons.map(b=>b.pressed);return [axis(0),-axis(1)]}
function update(dt){let [gx,gy]=padInput(dt);if(mode!=='play')return;
 yaw+=((keys.has('arrowleft')?1:0)-(keys.has('arrowright')?1:0))*dt*1.8;pitch=Math.max(-.45,Math.min(.6,pitch+((keys.has('arrowup')?1:0)-(keys.has('arrowdown')?1:0))*dt*.85));
 const forward=Math.max(-1,Math.min(1,Number(keys.has('w'))-Number(keys.has('s'))-stick.y+gy)),right=-Math.max(-1,Math.min(1,Number(keys.has('d'))-Number(keys.has('a'))+stick.x+gx));
 acc=Math.min(.1,acc+dt);
 while(acc>=STEP){step(state,{...edge,yaw,pitch,forward,right,kind,assist:settings.assist,charge:releaseCharge,spinDir,precision:releasePrecision,charging:chargeAt===null?0:Math.max(.05,Math.min(1,(performance.now()-chargeAt)/600))});edge={};acc-=STEP}
 for(const e of state.events.splice(0)){if(e.type==='near'){showNotice(e.label+'  +'+e.points);feel('near',e)}if(e.type==='feint')showNotice('FEINT');if(e.type==='bounce')feel('bounce',e);if(e.type==='drill')showNotice(e.high?'HIGH BALL':'INCOMING');if(e.type==='catch'){showNotice('PERFECT CATCH');feel('catch',e)}if(e.type==='hit'){showNotice(e.bank?'BANK HIT +100':e.spike?'SPIKE HIT':e.hp?'DIRECT HIT':'TAGGED OUT');feel('hit',e)}if(e.type==='round')showNotice(e.winner===null?'ROUND DRAW':e.winner===0?'ROUND WON':'ROUND LOST');if(e.type==='roundStart'){yaw=state.player.yaw;pitch=0;chargeAt=null;showNotice('ROUND '+e.round)}if(e.type==='tag'&&e.player)showNotice(state.elimination?'ELIMINATED':'REDEPLOYING');if(e.type==='throw'){feel('throw',e);if(e.focus)showNotice('COUNTER THROW');else if(e.spike)showNotice('AIR SPIKE');else if(e.precision)showNotice('PERFECT RELEASE')}}
 if(state.ended){progress=recordResult(progress,state);try{localStorage.setItem('near-miss-progress',JSON.stringify(progress))}catch{}setMode('end');let s=state.stats;const result=state.gameMode==='practice'?'LAB COMPLETE':state.winner===null?'DRAW':state.winner===state.player.team?'VICTORY':'DEFEAT';$('subtitle').textContent=result+' · '+MODES[state.gameMode].name+(state.gameMode==='survival'?'':' · '+state.score.join('–'))+' | '+s.hits+' hits · '+s.dodges+' dodges · '+s.catches+' catches · '+s.style+' style'+(state.gameMode==='circuit'?' · '+progress.cleared.length+'/6 rivals cleared':'')}

}
function render(dt){const p=state.player;
 for(const a of state.actors){const m=actorMeshes.get(a.id);m.root.visible=a.dead<=0&&!a.eliminated;m.root.position.set(a.x,a.y,a.z);m.root.rotation.y=a.yaw;const pose=athletePose(a,state.time);m.body.rotation.set(pose.arch,pose.twist,pose.lean);m.body.position.y=pose.drop;for(let j=0;j<2;j++){m.legs[j].rotation.x=pose.legs[j];m.knees[j].rotation.x=pose.knees[j];m.arms[j].rotation.x=pose.arms[j];m.arms[j].rotation.z=pose.spread[j];m.elbows[j].rotation.x=pose.elbows[j]}m.ball.visible=a.hold;m.torso.material=mat(a.flash>0?0xffffff:dark[a.team]);m.ring.position.y=-a.y+.022}
 const live=new Set();for(const b of state.balls){live.add(b.id);let m=ballMeshes.get(b.id);if(!m){const g=new T.Group(),head=mesh(g,'sphere',colors[b.team],0,0,0,.22,.22,.22,.9),trail=mesh(g,'cylinder',colors[b.team],0,0,0,.045,1,.045,.5);projectiles.add(g);m={g,head,trail};ballMeshes.set(b.id,m)}m.g.position.set(b.x,b.y,b.z);let v=new T.Vector3(b.vx,b.vy,b.vz),l=Math.min(2.4,v.length()*.07);v.normalize();m.trail.position.copy(v).multiplyScalar(-l/2-.2);m.trail.scale.y=l;m.trail.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v)}
 for(const [id,m] of ballMeshes)if(!live.has(id)){projectiles.remove(m.g);ballMeshes.delete(id)}
 const view=p.eliminated?(state.actors.find(a=>a.team===p.team&&!a.eliminated&&a.dead<=0)||state.actors.find(a=>!a.eliminated&&a.dead<=0)||p):p,viewYaw=view===p?yaw:view.yaw,viewPitch=view===p?pitch:0;
 let fx=Math.sin(viewYaw),fz=Math.cos(viewYaw),cinema=settings.reducedMotion?0:Math.min(1,state.slow*2),shoulder=.85+cinema*.52,offset=new T.Vector3(view.x-fx*(5.7+cinema*.55)-fz*shoulder,view.y+3.0+cinema*.18,view.z-fz*(5.7+cinema*.55)+fx*shoulder);
 offset.x=Math.max(-state.map.w-2,Math.min(state.map.w+2,offset.x));offset.z=Math.max(-state.map.d-2,Math.min(state.map.d+2,offset.z));
 // Shorten the camera arm against cover instead of cutting through obstacles.
 const anchor=new T.Vector3(view.x,view.y+1.45,view.z);for(let i=1;i<=16;i++){const t=i/16,q=anchor.clone().lerp(offset,t);if(state.map.cover.some(([x,z,w,d,h])=>q.y<h+.22&&Math.abs(q.x-x)<w/2+.22&&Math.abs(q.z-z)<d/2+.22)){offset.copy(anchor).lerp(offset,Math.max(.1,(i-1)/16));break}}
 camera.position.lerp(offset,1-Math.exp(-dt*14));if(!settings.reducedMotion){camera.position.y+=Math.sin(performance.now()*.08)*shake*.08;shake*=Math.exp(-dt*12)}camera.lookAt(view.x+fx*18,view.y+1.25+viewPitch*18,view.z+fz*18);if(!settings.reducedMotion)camera.rotateZ(cinema*.055*(p.dir||1));let fov=settings.reducedMotion?65:65-cinema*8;camera.fov+=(fov-camera.fov)*(1-Math.exp(-dt*7));camera.updateProjectionMatrix();
 const showGuide=mode==='play'&&p.hold&&p.dead<=0&&chargeAt!==null&&(state.drill||settings.trajectory);
 guide.visible=markers.visible=showGuide;
 if(showGuide&&performance.now()-guideTime>45){guideTime=performance.now();const seconds=(guideTime-chargeAt)/1000,target=settings.assist?aimTarget(state,p,yaw):null,points=predictTrajectory(state,{...p,yaw},kind,target,pitch,chargePower(seconds),spinDir,seconds>=.54&&seconds<=.72);let count=0,hits=0;for(const point of points){if(count<256){guidePositions.set([point.x,point.y,point.z],count*3);count++}if(point.bounce&&hits<24){markerPositions.set([point.x,point.y,point.z],hits*3);hits++}}guideGeo.setDrawRange(0,count);markerGeo.setDrawRange(0,hits);guideGeo.attributes.position.needsUpdate=true;markerGeo.attributes.position.needsUpdate=true}
 renderer.render(scene,camera);
 const aliveCount=state.actors.filter(a=>!a.eliminated&&a.dead<=0).length;$('blue').textContent=state.gameMode==='survival'?aliveCount:state.score[0];$('red').textContent=state.gameMode==='survival'?state.actors.length:state.score[1];$('clock').textContent=Math.floor(state.clock/60)+':'+String(Math.floor(state.clock%60)).padStart(2,'0');$('goal').textContent=state.gameMode==='survival'?'ATHLETES LEFT':state.gameMode==='elimination'?'ROUND '+state.round+' · FIRST TO 2':state.gameMode==='untouchable'?'STYLE · FIRST TO 1500':state.gameMode==='circuit'?'RIVAL '+(state.stage+1)+'/6':state.drill?'REFLEX LAB':'FIRST TO '+state.target;$('hud').classList.toggle('spectating',p.eliminated);const opponent=p.eliminated?null:aimTarget(state,p,yaw);$('rivalInfo').textContent=opponent&&!state.drill?PROFILES[opponent.ai.profile].name.toUpperCase()+' · '+opponent.hp+' HP'+(opponent.chargePose>0?' · WINDUP':''):'';$('hp').textContent=p.eliminated?'ELIMINATED · '+(view===p?'SPECTATE':PROFILES[view.ai.profile].name.toUpperCase()):p.dead>0?'REDEPLOYING':'HP '+p.hp+'/'+(state.elimination?1:3);$('ball').textContent=(p.hold?'● READY':'○ RELOADING')+' · '+THROWS[kind].toUpperCase()+(kind===1?(spinDir>0?' ↶':' ↷'):'');$('focus').style.width=state.focus*100+'%';$('focuslabel').textContent=state.slow>0?'BULLET TIME':'FOCUS';$('focusTime').style.width=100*Math.min(1,state.slow/1.05)+'%';$('style').textContent='STYLE '+state.stats.style;$('hud').classList.toggle('focused',state.slow>0);const threat=threatInfo(state,p);$('threat').textContent=threat&&p.dead<=0?threat.side+' · '+threat.height:'';$('threat').classList.toggle('urgent',!!threat&&threat.time<.25);$('reticle').style.color=settings.assist&&kind!==1&&kind!==4&&aimTarget(state,p)?'#62e5ff':'white';$('charge').style.setProperty('--charge',chargeAt===null?'0%':Math.min(100,(performance.now()-chargeAt)/6)+'%');document.querySelector('[data-act=kind]').textContent=THROWS[kind].toUpperCase();document.querySelector('[data-act=spin]').textContent=spinDir>0?'SPIN ↶':'SPIN ↷';const elapsed=chargeAt===null?0:(performance.now()-chargeAt)/1000;$('charge').classList.toggle('perfect',elapsed>=.54&&elapsed<=.72);$('releaseHint').textContent=chargeAt!==null?(elapsed>=.54&&elapsed<=.72?'RELEASE NOW':elapsed>.72?'FULL POWER':'CHARGING'):'';if(performance.now()>noticeUntil)$('notice').textContent='';
}
let shake=0,audio=null;
function feel(type,event){if(!settings.reducedMotion)shake=Math.max(shake,type==='hit'?.9:type==='near'?.5:.2);try{if(!audio||audio.state!=='running')return;const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();const [f,end,d]=({hit:[110,44,.11],near:[220,660,.18],catch:[420,920,.09],throw:[160,65,.08],bounce:[180,360,.10]})[type]||[220,110,.06];o.type=type==='hit'?'triangle':'sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d);g.gain.setValueAtTime(.065,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+d+.01)}catch{}}
function resize(){let w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}addEventListener('resize',resize);resize();
build({...settings,drill:false});setMode('menu');function frame(now){let dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;update(dt);render(dt);requestAnimationFrame(frame)}requestAnimationFrame(frame);
window.__nearMiss={get state(){return state},get mode(){return mode},start,step,debugIncoming(){if(mode!=='play')return;const p=state.player;state.balls.push({id:state.nextBall++,x:p.x+.85,y:p.y+.8,z:p.z+3,vx:0,vy:0,vz:-22,life:2,team:1,owner:state.size,kind:0,spin:0,bounces:0,seen:false,near:null})}};
