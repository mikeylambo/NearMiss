// Original procedural electronic underscore, no sampled or third-party music.
export const BPM=172;
export const GRID=60/BPM/4;
const roots=[43.65,43.65,51.91,38.89];
export function musicStep(index,pressure=false){
 const beat=((index%16)+16)%16,bar=Math.floor(index/16)%4;
 const notes=[];
 if(beat===0||beat===10||pressure&&beat===6)notes.push({kind:'kick',frequency:96,end:42,level:.13,duration:.13});
 if(beat===4||beat===12)notes.push({kind:'snare',frequency:185,end:92,level:.075,duration:.09});
 if(beat%2===0||pressure&&beat%4===3)notes.push({kind:'hat',frequency:7200,end:4100,level:beat%4===0?.018:.027,duration:.035});
 if([0,3,8,11].includes(beat))notes.push({kind:'bass',frequency:roots[(bar+4)%4],end:roots[(bar+4)%4]*.99,level:.10,duration:GRID*(beat===0?2.5:1.7)});
 return notes
}
export class ArenaMusic{
 constructor(ctx){this.ctx=ctx;this.bus=ctx.createGain();this.filter=ctx.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=6000;this.bus.gain.value=0;this.filter.connect(this.bus);this.bus.connect(ctx.destination);this.next=0;this.step=0;this.active=false}
 update(enabled,volume,focus,pressure){const c=this.ctx;if(c.state!=='running')return;
 const now=c.currentTime,v=enabled?Math.max(0,Math.min(1,volume)):0;
 this.bus.gain.setTargetAtTime(v,now,.045);this.filter.frequency.setTargetAtTime(focus?420:6500,now,.08);
 if(!enabled||v<=0){this.active=false;return}
 if(!this.active||this.next<now-.05){this.next=now+.015;this.step=0;this.active=true}
 let scheduled=0;while(this.next<now+.12&&scheduled++<4){for(const n of musicStep(this.step,pressure))this.voice(n,this.next);this.step++;this.next+=GRID}
 }
 voice(n,t){const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=n.kind==='bass'?'triangle':n.kind==='hat'?'square':'sine';o.frequency.setValueAtTime(n.frequency,t);o.frequency.exponentialRampToValueAtTime(n.end,t+n.duration);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(n.level,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+n.duration);o.connect(g);g.connect(this.filter);o.start(t);o.stop(t+n.duration+.01);o.onended=()=>{o.disconnect();g.disconnect()}}
}
