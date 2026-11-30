// Original short synthesized sports cues.
const sounds={hit:[['triangle',110,44,.11,.09],['sine',60,38,.17,.065],['noise',1400,260,.065,.055]],catch:[['sine',420,920,.09,.06],['noise',900,240,.07,.04]],throw:[['triangle',160,65,.08,.05],['noise',2800,600,.09,.045]],pass:[['sine',330,190,.09,.045],['noise',1900,400,.065,.035]],land:[['sine',95,55,.07,.07],['noise',450,150,.08,.045]],interception:[['sine',380,760,.15,.07],['triangle',190,380,.14,.045]],assist:[['sine',520,780,.18,.06],['sine',780,1040,.15,.035]]};
export function eventLayers(type){return sounds[type]||null}
const noiseCache=new WeakMap();
function noiseBuffer(ctx){let b=noiseCache.get(ctx);if(b)return b;b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.22),ctx.sampleRate);const d=b.getChannelData(0);let seed=718;for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;d[i]=seed/2147483648-1}noiseCache.set(ctx,b);return b}
export function playLayers(ctx,type,volume){
 const layers=eventLayers(type);if(!layers)return false;const now=ctx.currentTime;
 for(const [wave,start,end,duration,level] of layers){const g=ctx.createGain();let src,filter=null;if(wave==='noise'){src=ctx.createBufferSource();src.buffer=noiseBuffer(ctx);filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.setValueAtTime(start,now);filter.frequency.exponentialRampToValueAtTime(end,now+duration);src.connect(filter);filter.connect(g)}else{src=ctx.createOscillator();src.type=wave;src.frequency.setValueAtTime(start,now);src.frequency.exponentialRampToValueAtTime(end,now+duration);src.connect(g)}g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(Math.max(.0001,level*volume),now+.005);g.gain.exponentialRampToValueAtTime(.0001,now+duration);g.connect(ctx.destination);src.start(now);src.stop(now+duration+.005);src.onended=()=>{src.disconnect();filter?.disconnect();g.disconnect()}}
 return true
}
