// Arena sound: a recorded stadium crowd that breathes with the match, recorded impact layers under the synth cues,
// the near-miss "bullet time" treatment, and slots for the original soundtrack (public/audio/music/tracks.json).
// Everything is CC0 (public/audio/CREDITS.md). Nothing here touches the simulation.
const CROWD=['cheer_loop','chant_1','chant_4','goal_1','goal_3','ooh_1','roar_1','roar_2','roar_3','roar_4','surge'];
const FX=['hit','body','bounce','wall','step','tick'];
// Which recorded layers sit under each gameplay cue: [bank, gain, playbackRate]
export const FX_LAYERS={hit:[['hit',.85,1],['body',.55,.92]],damage:[['hit',.7,1.08]],catch:[['body',.7,1.12],['tick',.25,1.3]],
 interception:[['body',.75,1.05],['tick',.35,1.2]],ricochet:[['wall',.55,1]],bounce:[['bounce',.5,.78]],land:[['step',.6,.9]],pickup:[['tick',.4,1]],pass:[['tick',.18,1.4]]};
// Crowd reactions by event. Strength scales the clip gain; delay lets a gasp land just after the play.
export function crowdReaction(type,e={}){
 if(type==='near')return e.label==='PERFECT EVADE'?[{bank:'ooh',gain:.95,delay:.12},{bank:'roar',gain:.55,delay:.9}]:[{bank:'ooh',gain:.7,delay:.12}];
 if(type==='hit')return [{bank:'roar',gain:e.bank||e.spike?1:.8,delay:.08}];
 if(type==='catch'||type==='interception')return [{bank:'roar',gain:.7,delay:.1}];
 if(type==='round')return [{bank:'goal',gain:.9,delay:0}];
 if(type==='roundStart')return [{bank:'surge',gain:.65,delay:.2}];
 if(type==='chant_pressure')return [{bank:'chant',gain:.55,delay:0}];
 if(type==='end')return [{bank:'goal',gain:1,delay:0},{bank:'chant',gain:.6,delay:6}];
 return []
}
function pick(list,seed){return list[Math.floor(seed*list.length)%list.length]}
export class ArenaAudio{
 constructor(ctx,base='/'){
  this.ctx=ctx;this.base=base+'audio/';this.buffers=new Map();this.loading=null;this.energy=0;this.slow=0;this.chantAt=0;this.bedSrc=null;this.music=null;
  const g=n=>{const x=ctx.createGain();x.gain.value=n;return x};
  this.master=g(1);this.master.connect(ctx.destination);
  // Bullet-time: a shared low-pass + a reverb send that both open up during a near miss.
  this.slowFilter=ctx.createBiquadFilter();this.slowFilter.type='lowpass';this.slowFilter.frequency.value=18000;this.slowFilter.connect(this.master);
  this.reverb=ctx.createConvolver();this.reverb.buffer=this.impulse(2.2);this.wet=g(0);this.reverb.connect(this.wet);this.wet.connect(this.master);
  this.sfx=g(1);this.sfx.connect(this.slowFilter);this.sfxSend=g(.12);this.sfx.connect(this.sfxSend);this.sfxSend.connect(this.reverb);
  this.crowdBus=g(0);this.crowdTone=ctx.createBiquadFilter();this.crowdTone.type='lowpass';this.crowdTone.frequency.value=1200;this.crowdTone.connect(this.crowdBus);this.crowdBus.connect(this.slowFilter);
  this.crowdBus.connect(this.reverb);
  this.vol={sfx:1,crowd:1}
 }
 impulse(seconds){const c=this.ctx,n=Math.floor(c.sampleRate*seconds),b=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let s=91+ch*7;for(let i=0;i<n;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;d[i]=(s/2147483648-1)*Math.pow(1-i/n,3.2)}}return b}
 load(){
  if(this.loading)return this.loading;
  const get=(key,url)=>fetch(this.base+url).then(r=>{if(!r.ok)throw Error(url);return r.arrayBuffer()}).then(b=>new Promise((res,rej)=>this.ctx.decodeAudioData(b,res,rej))).then(buf=>this.buffers.set(key,buf)).catch(()=>{});
  const jobs=[...CROWD.map(n=>get(n,'crowd/'+n+'.mp3'))];for(const f of FX)for(let i=0;i<5;i++)jobs.push(get(f+i,'fx/'+f+i+'.mp3'));
  this.loading=Promise.all(jobs).then(()=>this.startBed());return this.loading
 }
 get ready(){return this.buffers.size>0}
 setVolumes(master,crowd,sfx){const t=this.ctx.currentTime;this.master.gain.setTargetAtTime(Math.max(0,master),t,.05);this.vol.crowd=crowd;this.vol.sfx=sfx;this.sfx.gain.setTargetAtTime(sfx,t,.05)}
 startBed(){const b=this.buffers.get('cheer_loop');if(!b||this.bedSrc)return;const s=this.ctx.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.08;s.loopEnd=b.duration-.08;s.connect(this.crowdTone);s.start();this.bedSrc=s}
 // Bank names map to clip families; seed picks the variation deterministically per call.
 clip(bank){const keys=CROWD.filter(n=>n.startsWith(bank)&&this.buffers.has(n));return keys.length?this.buffers.get(pick(keys,Math.random())):null}
 crowd(type,e){if(!this.ready)return;for(const r of crowdReaction(type,e)){const buf=this.clip(r.bank);if(!buf)continue;const c=this.ctx,s=c.createBufferSource(),g=c.createGain(),t=c.currentTime+r.delay;s.buffer=buf;s.playbackRate.value=.96+Math.random()*.08;g.gain.setValueAtTime(r.gain*.9*this.vol.crowd,t);g.gain.setTargetAtTime(0,t+Math.min(buf.duration*.8,r.bank==='chant'?9:5),.6);s.connect(g);g.connect(this.slowFilter);g.connect(this.reverb);s.start(t);s.stop(t+buf.duration);s.onended=()=>{s.disconnect();g.disconnect()}}
  this.energy=Math.min(1,this.energy+(type==='near'?.35:type==='hit'||type==='round'||type==='end'?.5:.25))}
 fx(type,gain=1,pan=0){if(!this.ready)return false;const layers=FX_LAYERS[type];if(!layers)return false;const c=this.ctx;let played=false;
  const p=c.createStereoPanner?.();if(p){p.pan.value=pan;p.connect(this.sfx)}
  for(const [bank,lv,rate] of layers){const buf=this.buffers.get(bank+Math.floor(Math.random()*5));if(!buf)continue;const s=c.createBufferSource(),g=c.createGain();s.buffer=buf;s.playbackRate.value=rate*(.94+Math.random()*.12)*(this.slow>.5?.72:1);g.gain.value=lv*gain;s.connect(g);g.connect(p||this.sfx);s.start();s.onended=()=>{s.disconnect();g.disconnect()};played=true}
  if(p)setTimeout(()=>p.disconnect(),2500);return played}
 // Near miss: a doppler pass-by (filtered noise sweeping high to low and across the stereo field), a sub "heartbeat" and the room opening up.
 nearMiss(pan=0,perfect=false){const c=this.ctx,t=c.currentTime;
  const n=c.createBufferSource(),len=Math.floor(c.sampleRate*.9),b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);let s=7;for(let i=0;i<len;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;d[i]=s/2147483648-1}n.buffer=b;
  const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=2.2;f.frequency.setValueAtTime(5200,t);f.frequency.exponentialRampToValueAtTime(420,t+.55);
  const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.55,t+.18);g.gain.exponentialRampToValueAtTime(.0001,t+.75);
  const p=c.createStereoPanner?.();n.connect(f);f.connect(g);if(p){p.pan.setValueAtTime(Math.max(-1,Math.min(1,-pan*1.4||-.6)),t);p.pan.linearRampToValueAtTime(Math.max(-1,Math.min(1,pan*1.4||.6)),t+.6);g.connect(p);p.connect(this.sfx)}else g.connect(this.sfx);
  n.start(t);n.stop(t+.8);
  for(const [at,lv] of [[.05,.5],[.33,.32]].slice(0,perfect?2:1)){const o=c.createOscillator(),og=c.createGain();o.type='sine';o.frequency.setValueAtTime(72,t+at);o.frequency.exponentialRampToValueAtTime(38,t+at+.22);og.gain.setValueAtTime(.0001,t+at);og.gain.exponentialRampToValueAtTime(lv,t+at+.012);og.gain.exponentialRampToValueAtTime(.0001,t+at+.3);o.connect(og);og.connect(this.master);o.start(t+at);o.stop(t+at+.32)}
 }
 // energy: 0..1 match excitement; slow: bullet-time weight 0..1
 update(dt,{active=false,energy=0,slow=0,pressure=false}={}){
  const c=this.ctx,t=c.currentTime;if(c.state!=='running')return;
  this.energy=Math.max(energy,this.energy-dt*.12);this.slow+=((slow>0?1:0)-this.slow)*(1-Math.exp(-dt*(slow>0?14:4)));
  const e=active?this.energy:0,crowd=(active?.16+e*.5:.07)*this.vol.crowd;
  this.crowdBus.gain.setTargetAtTime(crowd,t,.25);this.crowdTone.frequency.setTargetAtTime(700+e*7000,t,.3);
  if(this.bedSrc)this.bedSrc.playbackRate.setTargetAtTime(1-this.slow*.22,t,.08);
  this.slowFilter.frequency.setTargetAtTime(18000-this.slow*16200,t,.05);this.wet.gain.setTargetAtTime(.08+this.slow*.55,t,.08);
  if(active&&pressure&&t>this.chantAt){this.chantAt=t+22;this.crowd('chant_pressure',{})}
 }
}
// Original soundtrack slots. Streams through <audio> elements (no full decode), crossfades between menu / match / final.
export function soundtrackSlot({mode,drill,clock,ended}){if(mode==='play'&&!drill)return clock<30&&!ended?'final':'match';if(mode==='menu'||mode==='settings'||mode==='end'||mode==='pause')return 'menu';return null}
export const trackName=file=>String(file).split('/').pop().replace(/\.[a-z0-9]+$/i,'').replace(/[-_]+/g,' ').trim();
// Which track a slot should play. A named choice plays everywhere; shuffle stays inside the slot and avoids an
// immediate repeat. Menu falls back to your own tracks only, so match music never leaks into the menu by itself.
export function pickTrack(lists,extra,slot,choice='shuffle',last='',random=Math.random){
 if(!slot||choice==='off'||choice==='builtin')return null;
 const named=[...Object.values(lists).flat(),...extra].find(t=>t===choice||t?.url===choice);if(choice!=='shuffle'&&named)return named;
 const own=lists[slot]?.length?lists[slot]:slot==='final'?lists.match||[]:[],pool=[...own,...extra];if(!pool.length)return null;
 const fresh=pool.filter(t=>(t.url||t)!==last),from=fresh.length?fresh:pool;return from[Math.min(from.length-1,Math.floor(random()*from.length))];
}
export class Soundtrack{
 constructor(ctx,dest,base='/',choice='shuffle'){
  this.ctx=ctx;this.base=base+'audio/music/';this.lists={menu:[],match:[],final:[]};this.extra=[];this.choice=choice;this.decks=new Map();this.current=null;this.last='';this.now='';
  this.bus=ctx.createGain();this.filter=ctx.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=18000;this.bus.connect(this.filter);this.filter.connect(dest);
  this.ready=fetch(this.base+'tracks.json').then(r=>r.ok?r.json():null).then(j=>{if(j)for(const k of Object.keys(this.lists))this.lists[k]=Array.isArray(j[k])?j[k].filter(x=>typeof x==='string'):[]}).catch(()=>{})
 }
 // Everything the player can choose by name: bundled files first, then tracks added from this device.
 tracks(){const bundled=[...new Set(Object.values(this.lists).flat())].map(f=>({id:f,name:trackName(f)}));return [...bundled,...this.extra.map(t=>({id:t.url,name:t.name}))]}
 add(files){for(const f of files)this.extra.push({url:URL.createObjectURL(f),name:trackName(f.name)});this.reset()}
 has(slot){return !!pickTrack(this.lists,this.extra,slot,this.choice,'',()=>0)}
 setChoice(choice){if(choice===this.choice)return;this.choice=choice;this.reset()}
 drop(slot){const d=this.decks.get(slot);if(!d)return;d.el.pause();d.g.disconnect();d.src.disconnect();this.decks.delete(slot)}
 reset(){for(const slot of [...this.decks.keys()])this.drop(slot);this.now=''}
 next(){const slot=this.current;if(!slot)return;this.drop(slot)}
 deck(slot){let d=this.decks.get(slot);if(d)return d;const track=pickTrack(this.lists,this.extra,slot,this.choice,this.last);if(!track)return null;
  const url=track.url||this.base+track,el=new Audio(url);el.loop=true;el.crossOrigin='anonymous';el.preload='auto';this.last=track.url||track;
  const src=this.ctx.createMediaElementSource(el),g=this.ctx.createGain();g.gain.value=0;src.connect(g);g.connect(this.bus);d={el,g,src,name:track.name||trackName(track)};this.decks.set(slot,d);return d}
 update(slot,volume,focus){
  const t=this.ctx.currentTime;if(slot==='final'&&!this.lists.final.length)slot='match';
  this.bus.gain.setTargetAtTime(Math.max(0,volume),t,.1);this.filter.frequency.setTargetAtTime(focus?520:18000,t,.08);
  if(slot!==this.current){this.current=slot;if(slot==='match')this.drop('match')}
  for(const [k,d] of this.decks){const on=k===slot;d.g.gain.setTargetAtTime(on?1:0,t,on?.6:.9);if(on&&d.el.paused)d.el.play().catch(()=>{});if(!on&&!d.el.paused&&d.g.gain.value<.01)d.el.pause()}
  if(slot&&this.has(slot)&&!this.decks.has(slot)){const d=this.deck(slot);d?.el.play().catch(()=>{})}
  this.now=slot?this.decks.get(slot)?.name||'':'';
 }
}
