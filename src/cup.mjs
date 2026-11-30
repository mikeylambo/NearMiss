import {sanitizeLineup} from './modes.mjs';
const defaults=[
 {name:'Cyan Collective',formation:'auto',lineup:[{profile:3,temperament:'ace'},{profile:5,temperament:'steady'},{profile:1,temperament:'showboat'},{profile:0,temperament:'ace'}]},
 {name:'Crimson Rush',formation:'wide',lineup:[{profile:4,temperament:'madman'},{profile:2,temperament:'wildcard'},{profile:1,temperament:'madman'},{profile:5,temperament:'steady'}]},
 {name:'Violet Vector',formation:'wide',lineup:[{profile:2,temperament:'showboat'},{profile:0,temperament:'ace'},{profile:1,temperament:'wildcard'},{profile:3,temperament:'steady'}]},
 {name:'Iron Union',formation:'compact',lineup:[{profile:3,temperament:'steady'},{profile:0,temperament:'coward'},{profile:5,temperament:'ace'},{profile:4,temperament:'steady'}]}
];
const cleanName=(n,f)=>typeof n==='string'&&n.trim()?n.trim().slice(0,30):f;
export function sanitizeSquads(raw){return defaults.map((d,i)=>{const q=Array.isArray(raw)?raw[i]:null;return {id:i,name:cleanName(q?.name,d.name),formation:['auto','wide','compact'].includes(q?.formation)?q.formation:d.formation,lineup:sanitizeLineup([Array.isArray(q?.lineup)?q.lineup:d.lineup])[0]}})}
export function createCup(squads,options={}){
 return {version:1,id:typeof options.id==='string'&&options.id.length<=80?options.id:'cup-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9),squads:sanitizeSquads(squads),size:Number.isInteger(options.size)?Math.max(2,Math.min(4,options.size)):3,difficulty:[0,1,2].includes(options.difficulty)?options.difficulty:1,watch:!!options.watch,results:[],attempts:[0,0,0]}
}
export function cupFixture(c){
 if(!c||c.results.length>=3)return null;const i=c.results.length,teams=i===0?[0,1]:i===1?[2,3]:[c.results[0].winner,c.results[1].winner];
 // Human squad 0 is always on the cyan side when present.
 return {index:i,teams,label:i===2?'FINAL':'SEMIFINAL '+(i+1),watch:c.watch||!teams.includes(0),map:[0,5,4][i],seed:501+i*101+c.attempts[i]*17}
}
export function cupOptions(c){const f=cupFixture(c);if(!f)return null;const [a,b]=f.teams.map(i=>c.squads[i]);return {gameMode:'exhibition',map:f.map,size:c.size,difficulty:c.difficulty,duration:90,target:6,rival:-1,temperament:'',formation:a.formation,teamFormations:[a.formation,b.formation],lineup:[a.lineup,b.lineup],spectator:f.watch,seed:f.seed}}
export function submitCup(c,index,result){
 const f=cupFixture(c);if(!f||f.index!==index||!result?.ended||![0,1,null].includes(result.winner))return false;
 c.attempts[index]++;if(result.winner===null)return true;
 const score=result.score;if(!Array.isArray(score)||score.length!==2||!score.every(n=>Number.isSafeInteger(n)&&n>=0)||score[result.winner]<=score[1-result.winner])return false;
 c.results.push({winner:f.teams[result.winner],score:[...score]});return true
}
export function restoreCup(raw){
 if(!raw||raw.version!==1||!Array.isArray(raw.results))return null;
 const c=createCup(raw.squads,raw);
 for(const r of raw.results.slice(0,3)){const f=cupFixture(c);if(!f||!f.teams.includes(r?.winner)||!submitCup(c,f.index,{ended:true,winner:f.teams.indexOf(r.winner),score:r.score}))break}
 if(Array.isArray(raw.attempts))c.attempts=c.attempts.map((n,i)=>Number.isSafeInteger(raw.attempts[i])?Math.min(10000,Math.max(n,raw.attempts[i])):n);return c
}

export function sanitizeHistory(raw){
 const out=[];if(!Array.isArray(raw))return out;
 for(const e of raw){if(!e||typeof e.id!=='string'||e.id.length>80||out.some(x=>x.id===e.id)||!Array.isArray(e.names)||e.names.length!==4||!Array.isArray(e.wins)||e.wins.length!==4||!e.wins.every(x=>Number.isInteger(x)&&x>=0&&x<=2)||e.wins.reduce((a,b)=>a+b,0)!==3||!Number.isInteger(e.champion)||e.champion<0||e.champion>3||e.wins[e.champion]!==2)continue;out.push({id:e.id,names:e.names.map((x,i)=>cleanName(x,defaults[i].name)),wins:[...e.wins],champion:e.champion});if(out.length>=20)break}return out
}
export function archiveCup(raw,c){
 const h=sanitizeHistory(raw);if(!c||c.results.length!==3||h.some(e=>e.id===c.id))return h;
 const wins=[0,0,0,0];for(const r of c.results)wins[r.winner]++;
 return sanitizeHistory([{id:c.id,names:c.squads.map(s=>s.name),wins,champion:c.results[2].winner},...h])
}
export function squadRecords(raw){const rows=defaults.map((_,id)=>({id,appearances:0,wins:0,titles:0}));for(const h of sanitizeHistory(raw))for(const r of rows){r.appearances++;r.wins+=h.wins[r.id];if(h.champion===r.id)r.titles++}return rows}
