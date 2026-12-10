// Daily challenge: one match per calendar day, chosen from the date so everyone with the same date gets the same court,
// opponent temperament, difficulty and bot seed. Pure functions, unit tested. The date key is the player's local calendar day.
//
// Nothing here is competitive on a server. Players compare by sharing a result string, which is also how a daily challenge
// spreads. The share string never contains anything but the date, the court, the opponent and the result.
import {MAPS} from './sim.mjs';
import {LINEUP_TEMPERAMENTS} from './modes.mjs';

export const TEMPERAMENT_NAMES={steady:'Steady',madman:'Madman',coward:'Coward',wildcard:'Wildcard',showboat:'Showboat',ace:'Ace'};
export const DAILY_OBJECTIVES=[
 {id:'win',text:'Win the match'},
 {id:'clean',text:'Take 2 hits or fewer'},
 {id:'style',text:'Reach 500 style'}
];
const MAX_TAKEN=2,STYLE_GOAL=500;

export const dateKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
export const isDateKey=k=>/^\d{4}-\d{2}-\d{2}$/.test(String(k))&&!Number.isNaN(Date.parse(k+'T00:00:00Z'));
// Whole days from key a to key b, using UTC midnights so daylight saving never shifts the result.
export const daysBetween=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5);
export const shiftDate=(key,days)=>new Date(Date.parse(key+'T00:00:00Z')+days*864e5).toISOString().slice(0,10);

function hash(text){let h=0x811c9dc5;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)>>>0}h^=h>>>15;h=Math.imul(h,0x2c1b3c6d)>>>0;h^=h>>>12;return h>>>0}

export function dailyChallenge(key){
 if(!isDateKey(key))throw new Error('bad date key');
 const h=hash('near-miss:'+key),temperament=LINEUP_TEMPERAMENTS[(h>>>6)%LINEUP_TEMPERAMENTS.length];
 const map=h%MAPS.length,difficulty=1+((h>>>10)&1);
 return {key,seed:hash('seed:'+key)||1,map,mapName:MAPS[map].name,temperament,opponent:TEMPERAMENT_NAMES[temperament],difficulty,
  config:{map,size:1,difficulty,duration:90,target:6,temperament,rival:-1,gameMode:'exhibition',seed:hash('seed:'+key)||1}}
}

// Objectives met by a finished daily match.
export function evaluateDaily(state){
 const st=state?.stats||{},won=!!state?.ended&&state.winner!==null&&state.winner!==undefined&&state.winner===state.player?.team;
 const earned=[];if(won)earned.push('win');if(state?.ended&&(st.taken||0)<=MAX_TAKEN)earned.push('clean');if((st.style||0)>=STYLE_GOAL)earned.push('style');
 return {won,earned,count:earned.length,style:Math.floor(st.style||0),hits:Math.floor(st.hits||0),taken:Math.floor(st.taken||0),dodges:Math.floor(st.dodges||0),catches:Math.floor(st.catches||0),score:Array.isArray(state?.score)?state.score.slice(0,2):[0,0]}
}
const better=(a,b)=>!b||a.count>b.objectives||(a.count===b.objectives&&(a.won&&!b.won||a.won===b.won&&a.style>b.style));

// Folds a finished attempt into the profile's daily record: keeps the best attempt per day and maintains the streak.
// A day counts toward the streak when the match is played to the end, win or lose, so one bad day does not erase a streak.
export function recordDaily(profileDaily,key,result){
 if(!isDateKey(key))return profileDaily;
 const d={days:{...profileDaily.days},streak:profileDaily.streak||0,bestStreak:profileDaily.bestStreak||0,last:profileDaily.last||''},prev=d.days[key];
 const entry={won:result.won,met:result.earned,objectives:result.count,style:result.style,hits:result.hits,taken:result.taken,attempts:(prev?.attempts||0)+1};
 d.days[key]=better(result,prev)?entry:{...prev,attempts:entry.attempts};
 if(d.last!==key){d.streak=d.last&&daysBetween(d.last,key)===1?d.streak+1:1;d.last=key}
 d.bestStreak=Math.max(d.bestStreak,d.streak);
 const keys=Object.keys(d.days).sort();for(const k of keys.slice(0,Math.max(0,keys.length-60)))delete d.days[k];
 return d
}
// The streak shown today: a streak that was not extended yesterday or today has ended.
export const liveStreak=(daily,today)=>daily.last&&daysBetween(daily.last,today)<=1?daily.streak:0;

// The string people paste into a chat.
export function shareText(challenge,day,streak=0){
 if(!day)return '';
 const squares=DAILY_OBJECTIVES.map(o=>day.met?.includes(o.id)?'🟩':'⬛').join('');
 return ['NEAR MISS DAILY '+challenge.key,challenge.mapName+' vs '+challenge.opponent,squares+' '+(day.won?'WIN':'LOSS')+' · '+day.hits+' hits · '+day.taken+' taken · '+day.style+' style',streak>1?'Streak: '+streak+' days':''].filter(Boolean).join('\n')
}
