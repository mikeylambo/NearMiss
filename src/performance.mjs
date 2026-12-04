// Bounded render resource reuse and quality adjustment; no simulation changes.
export class RenderPool{
 constructor(limit=48){this.limit=limit;this.free=[]}
 acquire(key,make){const i=this.free.findIndex(e=>e.key===key);if(i>=0)return this.free.splice(i,1)[0].item;return make()}
 release(key,item){if(this.free.length>=this.limit)this.free.shift();this.free.push({key,item})}
 clear(){this.free.length=0}
 get size(){return this.free.length}
}
export function projectileKey(b){return [b.team,b.kind,!!b.counter,!!b.pass].join(':')}
export function qualitySample(q,fps,maxRatio){
 const cap=Math.max(.75,maxRatio),ratio=Math.max(.75,Math.min(cap,q.ratio));
 const low=fps<42?(q.low||0)+1:0,high=fps>57?(q.high||0)+1:0;
 if(low>=3)return {ratio:Math.max(.75,Math.round((ratio-.15)*100)/100),low:0,high:0};
 if(high>=5)return {ratio:Math.min(cap,Math.round((ratio+.10)*100)/100),low:0,high:0};
 return {ratio,low,high}
}
// Scene detail tier on top of resolution scaling. Auto drops to 'low' only once resolution is already at its floor and frames
// still miss (two 2 s samples), and climbs back after a sustained comfortable stretch, so it never oscillates.
export function detailFor(quality,auto){return quality==='performance'?'low':quality==='quality'?'high':auto?.detail||'high'}
export function detailSample(d={detail:'high',strain:0,ease:0},fps,ratio){
 const floor=ratio<=.76,strain=floor&&fps<42?(d.strain||0)+1:0,ease=d.detail==='low'&&fps>58?(d.ease||0)+1:0;
 if(d.detail!=='low'&&strain>=2)return {detail:'low',strain:0,ease:0};
 if(d.detail==='low'&&ease>=8)return {detail:'high',strain:0,ease:0};
 return {detail:d.detail||'high',strain,ease}
}
export function setText(node,value){const text=String(value??'');if(node.textContent!==text)node.textContent=text}
