import {TRAINING,trainingId} from './training.mjs';
import {evaluateStage,mergeMedals,cleanMedals,cleanRank,betterRank} from './objectives.mjs';
export const MODES={
 exhibition:{name:'Exhibition',description:'Score tags in a respawning team match.'},
 elimination:{name:'Elimination',description:'One hit eliminates. Win two rounds.'},
 survival:{name:'Last Athlete Standing',description:'Six athletes. One life each.'},
 untouchable:{name:'Untouchable',description:'Score style through evasions, catches and skill shots. First to 1500.'},
 circuit:{name:'Rival Circuit',description:'Six sequential rival duels.'},
 practice:{name:'Reflex Lab',description:'Practice against repeatable projectile feeds.'}
};
const STAGES=[
 {title:'THE LONG GAME',brief:'Sniper controls distance. Break the rhythm and close the angle.',map:0,temperament:'ace'},
 {title:'VERTICAL LIMIT',brief:'Acrobat attacks from above. Read the landing, not only the leap.',map:4,temperament:'showboat'},
 {title:'FALSE SIGNAL',brief:'Trickster uses curved releases and deception. Stay patient.',map:3,temperament:'wildcard'},
 {title:'RETURN TO SENDER',brief:'Counterpuncher invites your attack. Vary the trajectory and timing.',map:1,temperament:'steady'},
 {title:'NO BREATHING ROOM',brief:'Predator hunts relentlessly through staggered cover.',map:5,temperament:'madman'},
 {title:'THE COMPLETE ATHLETE',brief:'All-Rounder adapts to your habits. Win through variety.',map:2,temperament:'ace'}
];
export const CIRCUIT=STAGES.map((stage,i)=>({...stage,size:1,rival:i,difficulty:i<2?0:i<5?1:2,target:4,duration:120,gameMode:'circuit'}));
export function modeConfig(o={}){
 const gameMode=Object.hasOwn(MODES,o.gameMode)?o.gameMode:o.drill?'practice':'exhibition',stage=Math.min(5,Math.max(0,Number.isInteger(o.stage)?o.stage:0));
 const trainingPreset=trainingId(o.trainingPreset),lab=TRAINING[trainingPreset];
 return {...o,gameMode,stage,trainingPreset,drill:gameMode==='practice',...(gameMode==='circuit'?CIRCUIT[stage]:gameMode==='practice'?{size:lab.size||1,duration:lab.duration,...(lab.map===undefined?{}:{map:lab.map})}:gameMode==='survival'?{size:3}:gameMode==='untouchable'?{target:1500}:gameMode==='elimination'?{target:2}:{})}
}
export function initialProgress(){return {version:1,unlocked:0,cleared:[],matches:0,wins:0,bestStyle:0,bestByMode:{},stageRecords:{}}}
export function sanitizeProgress(raw){const p=initialProgress();if(!raw||typeof raw!=='object')return p;for(const k of ['matches','wins','bestStyle'])if(Number.isSafeInteger(raw[k])&&raw[k]>=0)p[k]=raw[k];p.wins=Math.min(p.wins,p.matches);if(Array.isArray(raw.cleared))for(let i=0;i<6&&raw.cleared.includes(i);i++)p.cleared.push(i);p.unlocked=Math.min(5,p.cleared.length);if(raw.bestByMode&&typeof raw.bestByMode==='object')for(const k of Object.keys(MODES))if(Number.isSafeInteger(raw.bestByMode[k])&&raw.bestByMode[k]>=0)p.bestByMode[k]=raw.bestByMode[k];if(raw.stageRecords&&typeof raw.stageRecords==='object')for(let i=0;i<6;i++){const r=raw.stageRecords[i];if(!r||typeof r!=='object')continue;const attempts=Number.isSafeInteger(r.attempts)?Math.max(0,r.attempts):0,wins=Number.isSafeInteger(r.wins)?Math.min(attempts,Math.max(0,r.wins)):0;p.stageRecords[i]={attempts,wins,bestStyle:Number.isSafeInteger(r.bestStyle)?Math.max(0,r.bestStyle):0,bestTime:typeof r.bestTime==='number'&&Number.isFinite(r.bestTime)&&r.bestTime>=0?r.bestTime:null,medals:cleanMedals(r.medals),bestRank:cleanRank(r.bestRank)}}return p}
export function recordResult(progress,result){const p=sanitizeProgress(progress);if(!result.ended||result.gameMode==='practice')return p;p.matches++;if(result.winner===result.player.team)p.wins++;const style=Math.max(0,Math.floor(result.stats.style||0));p.bestStyle=Math.max(p.bestStyle,style);p.bestByMode[result.gameMode]=Math.max(p.bestByMode[result.gameMode]||0,style);if(result.gameMode==='circuit'&&Number.isInteger(result.stage)&&result.stage>=0&&result.stage<6){const r=p.stageRecords[result.stage]??={attempts:0,wins:0,bestStyle:0,bestTime:null,medals:[],bestRank:null};r.attempts++;r.bestStyle=Math.max(r.bestStyle,style);const ev=evaluateStage(result.stage,result);r.medals=mergeMedals(r.medals,ev.earned);r.bestRank=r.bestRank?betterRank(r.bestRank,ev.rank):ev.rank;if(result.winner===result.player.team){r.wins++;if(Number.isFinite(result.time)&&result.time>=0)r.bestTime=r.bestTime===null?result.time:Math.min(r.bestTime,result.time)}}if(result.gameMode==='circuit'&&result.winner===result.player.team&&result.stage===p.cleared.length){p.cleared.push(result.stage);p.unlocked=Math.min(5,p.cleared.length)}return p}

// Per-seat choices override global defaults only in custom team matches.
export const LINEUP_TEMPERAMENTS=['steady','madman','coward','wildcard','showboat','ace'];
export function sanitizeLineup(raw){
 return Array.from({length:2},(_,team)=>Array.from({length:4},(_,slot)=>{
  const a=Array.isArray(raw?.[team])?raw[team][slot]:null;
  return {profile:Number.isInteger(a?.profile)&&a.profile>=0&&a.profile<6?a.profile:-1,temperament:LINEUP_TEMPERAMENTS.includes(a?.temperament)?a.temperament:''}
 }))
}
