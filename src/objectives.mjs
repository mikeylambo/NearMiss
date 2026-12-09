// Rival Circuit objectives and medals. Pure functions, unit tested.
//
// Every stage has four medals: win the duel, win while taking few hits, reach a style score, and one signature task that
// matches the rival (catch the Sniper's throws, hit the Trickster with a curve, and so on). Medals are kept once earned, so a
// stage can be replayed for the ones that are missing. They never change how an athlete plays: they unlock cosmetics only
// (see cosmetics.mjs), in line with the design stance of personality over stats.
//
// PLACEHOLDER BALANCE: the thresholds below are first guesses. Calibrate them against the playtest session log.
import {rankFor} from './rank.mjs';

export const MEDAL_IDS=['win','clean','style','signature'];
const sum=a=>a.reduce((n,v)=>n+v,0);
const kinds=a=>a.filter(n=>n>0).length;

// Signature task per stage, in the same order as CIRCUIT. `test` receives the normalised result from `normalise`.
const SIGNATURES=[
 {text:'Catch 2 throws',test:r=>r.stats.catches>=2},
 {text:'Hit 2 times from the air',test:r=>r.stats.airHits>=2},
 {text:'Hit with a Curve or a Bank throw',test:r=>r.mix.humanHit[1]+r.mix.humanHit[4]>=1},
 {text:'Land a counter-throw',test:r=>r.stats.counters>=1},
 {text:'Slide or dive 3 times',test:r=>r.stats.slides+r.stats.dives>=3},
 {text:'Hit with 3 different throw types',test:r=>kinds(r.mix.humanHit)>=3}
];
const MAX_TAKEN=[2,2,2,1,1,1];
const STYLE_GOAL=[500,600,700,800,900,1000];

export const stageObjectives=stage=>{
 const i=Math.min(5,Math.max(0,Math.floor(stage)||0));
 return [
  {id:'win',text:'Win the duel'},
  {id:'clean',text:'Win and take '+MAX_TAKEN[i]+' hit'+(MAX_TAKEN[i]===1?'':'s')+' or fewer'},
  {id:'style',text:'Score '+STYLE_GOAL[i]+' style'},
  {id:'signature',text:SIGNATURES[i].text}
 ]
};

const zeros=()=>[0,0,0,0,0];
// Accepts the match state (or any object with the same fields) and fills what a result might lack.
export function normalise(result){
 const stats={taken:0,catches:0,airHits:0,counters:0,slides:0,dives:0,throws:0,hits:0,dodges:0,style:0,...(result?.stats||{})};
 const mix={humanHit:zeros(),humanThrown:zeros(),...(result?.mix||{})};
 const won=result?.winner!==null&&result?.winner!==undefined&&result?.winner===result?.player?.team;
 const draw=result?.winner===null||result?.winner===undefined;
 return {won,draw,stats,mix,time:Number.isFinite(result?.time)?result.time:0}
}

// Which medals a finished stage result earns, plus the match rank.
export function evaluateStage(stage,result){
 const i=Math.min(5,Math.max(0,Math.floor(stage)||0)),r=normalise(result),earned=[];
 if(r.won)earned.push('win');
 if(r.won&&r.stats.taken<=MAX_TAKEN[i])earned.push('clean');
 if(r.stats.style>=STYLE_GOAL[i])earned.push('style');
 if(SIGNATURES[i].test(r))earned.push('signature');
 const rank=rankFor({won:r.won,draw:r.draw,throws:r.stats.throws,hits:r.stats.hits,dodges:r.stats.dodges,catches:r.stats.catches});
 return {won:r.won,earned,rank}
}

const RANK_ORDER=['d','c','b','a','s'];
export const betterRank=(a,b)=>RANK_ORDER.indexOf(b)>RANK_ORDER.indexOf(a)?b:a;
export const cleanMedals=list=>MEDAL_IDS.filter(id=>Array.isArray(list)&&list.includes(id));
export const cleanRank=r=>RANK_ORDER.includes(r)?r:null;
export const mergeMedals=(have,earned)=>cleanMedals([...(have||[]),...(earned||[])]);

// Medal totals across a progress record, optionally for one medal kind.
export const medalTotal=(progress,id=null)=>sum(Object.values(progress?.stageRecords||{}).map(r=>cleanMedals(r?.medals).filter(m=>!id||m===id).length));
export const MEDAL_MAX=6*MEDAL_IDS.length;
