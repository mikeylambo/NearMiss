// Athlete identity. Athletes have no names, no stats and no ratings: an athlete is a number on a team. A player chooses a
// look (one of the six roster models), a personal accent colour and a number; none of it changes how anything plays.
// Team colour stays on the kit's team-accent zone, so the accent shows only in the number chip (tags, rosters, feed, results).
export const LOOK_COUNT=6;
export const ACCENTS=[
 {id:'gold',name:'Gold',hex:'#ffd23f'},{id:'amber',name:'Amber',hex:'#ff9a3c'},{id:'magenta',name:'Magenta',hex:'#ff4fd8'},{id:'violet',name:'Violet',hex:'#a98bff'},
 {id:'white',name:'White',hex:'#f4f9ff'},{id:'silver',name:'Silver',hex:'#aebccb'},{id:'sand',name:'Sand',hex:'#e8d3a0'},{id:'copper',name:'Copper',hex:'#d98b5f'}
];
export const DEFAULT_IDENTITY={look:0,accent:0,number:10};
const int=(v,lo,hi,fallback)=>{const n=Math.trunc(Number(v));return Number.isFinite(n)&&n>=lo&&n<=hi?n:fallback};
export function sanitizeIdentity(raw){
 const o=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 return {look:int(o.look,0,LOOK_COUNT-1,DEFAULT_IDENTITY.look),accent:int(o.accent,0,ACCENTS.length-1,DEFAULT_IDENTITY.accent),number:int(o.number,0,99,DEFAULT_IDENTITY.number)}
}
export const numberLabel=n=>'#'+n;
export const accentHex=i=>ACCENTS[int(i,0,ACCENTS.length-1,0)].hex;
// Numbers bots draw from (spread out so a roster reads as different people at a glance).
const POOL=[4,9,13,18,22,27,31,36,41,45,50,58,63,72,77,88];
// Identity for every actor in a match. `humans` maps actor id -> identity; everyone else gets a deterministic bot identity:
// a number unique within their team (and different from any human on that team), and a look that avoids the humans' looks.
export function assignIdentities(actors,humans={}){
 const out=new Map(),used=[new Set(),new Set()],looksTaken=new Set(),perTeam=[0,0];
 for(const a of actors){const h=humans[a.id];if(h){const id=sanitizeIdentity(h);out.set(a.id,id);used[a.team&1].add(id.number);looksTaken.add(id.look)}}
 const free=[...Array(LOOK_COUNT).keys()].filter(l=>!looksTaken.has(l)),pool=free.length?free:[...Array(LOOK_COUNT).keys()];
 for(const a of actors){
  if(out.has(a.id))continue;const t=a.team&1;let n=POOL[0];
  for(let k=0;k<POOL.length;k++){n=POOL[(a.id*7+k+3)%POOL.length];if(!used[t].has(n))break}
  used[t].add(n);
  out.set(a.id,{look:pool[(perTeam[t]++ +t*2)%pool.length],accent:(a.id*3+t*2)%ACCENTS.length,number:n})
 }
 return out
}
