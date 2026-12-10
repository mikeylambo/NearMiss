// Local player profile: career totals, a record against each named opponent, trophies, and a portable profile code.
// Pure functions, unit tested. Nothing here talks to the network or to storage; main.mjs owns persistence.
//
// The profile code is a transfer aid (move a save between devices), not security: it carries a checksum so a mistyped or
// truncated code is rejected, but anyone can edit one on purpose. That is fine while nothing competitive depends on it. It
// must not be reused for ranked play or leaderboards; those need a server that owns the record.
import {sanitizeProgress,CIRCUIT} from './modes.mjs';
import {medalTotal,MEDAL_MAX} from './objectives.mjs';
import {cleanName} from './social.mjs';

export const PROFILE_KEY='near-miss-profile';
export const RIVAL_NAMES=['Sniper','Acrobat','Trickster','Counterpuncher','Predator','All-Rounder'];
const MAX_RIVALS=40;
const CAREER_KEYS=['matches','wins','losses','draws','hits','dodges','catches','style','throws','taken','onlineMatches','onlineWins','streak','bestStreak'];

const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;

export const initialProfile=()=>({version:1,career:Object.fromEntries(CAREER_KEYS.map(k=>[k,0])),rivals:{},trophies:[],daily:{days:{},streak:0,bestStreak:0,last:''}});

export function sanitizeProfile(raw){
 const p=initialProfile();if(!raw||typeof raw!=='object')return p;
 for(const k of CAREER_KEYS)p.career[k]=count(raw.career?.[k]);
 p.career.wins=Math.min(p.career.wins,p.career.matches);
 p.career.bestStreak=Math.max(p.career.bestStreak,p.career.streak);
 if(raw.rivals&&typeof raw.rivals==='object'){
  for(const [key,r] of Object.entries(raw.rivals).slice(0,MAX_RIVALS)){
   if(!/^(circuit:[0-5]|online:[^\s].{0,31})$/.test(key)||!r||typeof r!=='object')continue;
   const name=cleanName(String(r.name||'')).slice(0,16);if(!name)continue;
   const rec={name,played:count(r.played),wins:count(r.wins),draws:count(r.draws),hitsFor:count(r.hitsFor),hitsAgainst:count(r.hitsAgainst),last:count(r.last)};
   rec.wins=Math.min(rec.wins,rec.played);rec.draws=Math.min(rec.draws,rec.played-rec.wins);
   p.rivals[key]=rec
  }
 }
 if(Array.isArray(raw.trophies))p.trophies=[...new Set(raw.trophies.filter(id=>TROPHIES.some(t=>t.id===id)))];
 const d=raw.daily;
 if(d&&typeof d==='object'){
  p.daily.streak=count(d.streak);p.daily.bestStreak=Math.max(count(d.bestStreak),p.daily.streak);
  p.daily.last=/^\d{4}-\d{2}-\d{2}$/.test(d.last)?d.last:'';
  if(d.days&&typeof d.days==='object')for(const [key,day] of Object.entries(d.days).slice(-60)){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(key)||!day||typeof day!=='object')continue;
   const met=Array.isArray(day.met)?[...new Set(day.met.filter(id=>['win','clean','style'].includes(id)))]:[];
   p.daily.days[key]={won:!!day.won,met,objectives:met.length,style:count(day.style),hits:count(day.hits),taken:count(day.taken),attempts:Math.max(1,count(day.attempts))}
  }
 }
 return p
}

export const rivalKey=(kind,id)=>kind==='circuit'?'circuit:'+Math.min(5,Math.max(0,Math.floor(id)||0)):'online:'+cleanName(String(id)).toLowerCase();

// Folds one finished match into the career. `opponent` is {key,name} for a named opponent (a circuit rival or the other human
// in a private room); bot-filled exhibition matches count toward the career only. Spectated and drill matches are ignored.
export function recordMatch(profile,state,opponent=null,now=Date.now()){
 const p=sanitizeProfile(profile);
 if(!state?.ended||state.spectator||state.drill||state.gameMode==='practice')return p;
 const c=p.career,st=state.stats||{},won=state.winner!==null&&state.winner!==undefined&&state.winner===state.player.team,draw=state.winner===null||state.winner===undefined;
 c.matches++;if(won){c.wins++;c.streak++;c.bestStreak=Math.max(c.bestStreak,c.streak)}else{c.streak=0;if(draw)c.draws++;else c.losses++}
 for(const k of ['hits','dodges','catches','style','throws','taken'])c[k]+=count(Math.floor(st[k]));
 if(state.online){c.onlineMatches++;if(won)c.onlineWins++}
 if(opponent&&opponent.key&&opponent.name&&(p.rivals[opponent.key]||Object.keys(p.rivals).length<MAX_RIVALS)){
  const r=p.rivals[opponent.key]||(p.rivals[opponent.key]={name:cleanName(opponent.name).slice(0,16)||'RIVAL',played:0,wins:0,draws:0,hitsFor:0,hitsAgainst:0,last:0});
  r.played++;if(won)r.wins++;else if(draw)r.draws++;r.hitsFor+=count(Math.floor(st.hits));r.hitsAgainst+=count(Math.floor(st.taken));r.last=now
 }
 return p
}

export const rivalRecord=r=>({...r,losses:r.played-r.wins-r.draws});
// Most-played first, then most recent.
export const rivalList=p=>Object.entries(sanitizeProfile(p).rivals).map(([key,r])=>({key,...rivalRecord(r)})).sort((a,b)=>b.played-a.played||b.last-a.last);

// ---- Trophies: derived from totals, so they can never drift from the data behind them. ----
const circuitCleared=(progress)=>CIRCUIT.every((_,i)=>progress.cleared?.includes(i));
export const TROPHIES=[
 {id:'first-win',name:'First blood',text:'Win a match',test:({profile:p})=>p.career.wins>=1},
 {id:'wins-10',name:'Regular',text:'Win 10 matches',test:({profile:p})=>p.career.wins>=10},
 {id:'wins-50',name:'Veteran',text:'Win 50 matches',test:({profile:p})=>p.career.wins>=50},
 {id:'streak-5',name:'On a run',text:'Win 5 matches in a row',test:({profile:p})=>p.career.bestStreak>=5},
 {id:'hits-100',name:'Sharpshooter',text:'Land 100 hits',test:({profile:p})=>p.career.hits>=100},
 {id:'catches-25',name:'Safe hands',text:'Make 25 catches',test:({profile:p})=>p.career.catches>=25},
 {id:'dodges-100',name:'Untouchable',text:'Make 100 evasions',test:({profile:p})=>p.career.dodges>=100},
 {id:'circuit',name:'Circuit champion',text:'Clear all six Rival Circuit stages',test:({progress})=>circuitCleared(progress)},
 {id:'medals-12',name:'Medal rack',text:'Earn 12 stage medals',test:({progress})=>medalTotal(progress)>=12},
 {id:'medals-all',name:'Perfect circuit',text:'Earn every stage medal',test:({progress})=>medalTotal(progress)>=MEDAL_MAX},
 {id:'online-debut',name:'Going online',text:'Finish a private-room match',test:({profile:p})=>p.career.onlineMatches>=1},
 {id:'online-win',name:'Room winner',text:'Win a private-room match',test:({profile:p})=>p.career.onlineWins>=1},
 {id:'rival-3',name:'Rivalry',text:'Beat the same opponent 3 times',test:({profile:p})=>Object.values(p.rivals).some(r=>r.wins>=3)},
 {id:'daily-3',name:'Habit',text:'Play the daily challenge 3 days in a row',test:({profile:p})=>p.daily.bestStreak>=3},
 {id:'daily-7',name:'Creature of habit',text:'Play the daily challenge 7 days in a row',test:({profile:p})=>p.daily.bestStreak>=7},
 {id:'daily-sweep',name:'Clean sweep',text:'Complete all three daily objectives',test:({profile:p})=>Object.values(p.daily.days).some(d=>d.objectives>=3)}
];

export const earnedTrophies=(profile,progress)=>{const ctx={profile:sanitizeProfile(profile),progress:sanitizeProgress(progress)};return TROPHIES.filter(t=>t.test(ctx)).map(t=>t.id)};
// Stores newly earned trophies on the profile and returns them, so the results screen can announce them once.
export function awardTrophies(profile,progress){
 const p=sanitizeProfile(profile),now=earnedTrophies(p,progress),fresh=now.filter(id=>!p.trophies.includes(id));
 p.trophies=[...new Set([...p.trophies,...now])];return {profile:p,fresh:fresh.map(id=>TROPHIES.find(t=>t.id===id))}
}

// ---- Profile code ----
const PREFIX='NM1-';
function checksum(text){let h=0x811c9dc5;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(36).padStart(7,'0')}
const toB64=text=>btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const fromB64=b64=>new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(b64.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));

export function encodeProfile({name='',progress,profile}){
 const body=toB64(JSON.stringify({n:cleanName(name),p:sanitizeProgress(progress),f:sanitizeProfile(profile)}));
 return PREFIX+checksum(body)+'.'+body
}
// Returns {name,progress,profile} or null for anything that is not an intact code. Contents are re-sanitised, never trusted.
export function decodeProfile(code){
 try{
  const t=String(code||'').replace(/\s+/g,'');if(!t.startsWith(PREFIX)||t.length>60000)return null;
  const [sum,body,...rest]=t.slice(PREFIX.length).split('.');if(rest.length||!body||sum!==checksum(body))return null;
  const raw=JSON.parse(fromB64(body));if(!raw||typeof raw!=='object')return null;
  return {name:cleanName(String(raw.n||'')),progress:sanitizeProgress(raw.p),profile:sanitizeProfile(raw.f)}
 }catch{return null}
}
// One-line summary shown before an import replaces local data.
export const describeProfile=({progress,profile})=>`${profile.career.matches} matches, ${profile.career.wins} wins, ${progress.cleared.length}/6 stages cleared`;
