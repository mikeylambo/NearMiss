import test from 'node:test';
import assert from 'node:assert/strict';
import {stageObjectives,evaluateStage,mergeMedals,medalTotal,betterRank,MEDAL_IDS,MEDAL_MAX} from '../src/objectives.mjs';
import {BALL_FINISHES,TITLES,unlocked,requirement,resolve,newlyUnlocked} from '../src/cosmetics.mjs';
import {summarizeMatch,appendMatch,sanitizeLog,formatLog,aggregate,LOG_MAX} from '../src/session-log.mjs';
import {initialProgress,sanitizeProgress,recordResult,CIRCUIT} from '../src/modes.mjs';
import {createMatch,step,STEP} from '../src/sim.mjs';

const zeros=()=>[0,0,0,0,0];
const result=(o={})=>({ended:true,gameMode:'circuit',stage:0,winner:0,player:{team:0},time:80,score:[4,1],
 stats:{throws:10,hits:4,taken:1,dodges:3,catches:0,style:100,airHits:0,counters:0,slides:0,dives:0,...(o.stats||{})},
 mix:{thrown:zeros(),hit:zeros(),humanThrown:zeros(),humanHit:zeros(),...(o.mix||{})},...o,stats:{throws:10,hits:4,taken:1,dodges:3,catches:0,style:100,airHits:0,counters:0,slides:0,dives:0,...(o.stats||{})}});

test('every stage lists four objectives, the last matching its rival',()=>{
 for(let i=0;i<CIRCUIT.length;i++){
  const o=stageObjectives(i);
  assert.deepEqual(o.map(x=>x.id),MEDAL_IDS);
  for(const x of o)assert.ok(x.text.length>3);
 }
 assert.equal(new Set(CIRCUIT.map((_,i)=>stageObjectives(i)[3].text)).size,6,'signature tasks are all different');
});

test('a plain win earns the win medal and only that',()=>{
 const ev=evaluateStage(0,result({stats:{taken:3}}));
 assert.deepEqual(ev.earned,['win']);
});

test('clean needs a win and few hits taken; losing earns no clean medal',()=>{
 assert.ok(evaluateStage(0,result({stats:{taken:2}})).earned.includes('clean'));
 assert.ok(!evaluateStage(0,result({stats:{taken:3}})).earned.includes('clean'));
 assert.ok(!evaluateStage(0,result({winner:1,stats:{taken:0}})).earned.includes('clean'));
 assert.ok(!evaluateStage(5,result({stage:5,stats:{taken:2}})).earned.includes('clean'),'late stages are stricter');
});

test('style medal does not need a win',()=>{
 const ev=evaluateStage(0,result({winner:1,stats:{style:500}}));
 assert.deepEqual(ev.earned,['style']);
});

test('each signature task is earned by its own action',()=>{
 const sig=(stage,o)=>evaluateStage(stage,result({stage,winner:1,...o})).earned.includes('signature');
 assert.ok(sig(0,{stats:{catches:2}}));assert.ok(!sig(0,{stats:{catches:1}}));
 assert.ok(sig(1,{stats:{airHits:2}}));
 assert.ok(sig(2,{mix:{humanHit:[0,1,0,0,0]}}));assert.ok(sig(2,{mix:{humanHit:[0,0,0,0,1]}}));assert.ok(!sig(2,{mix:{humanHit:[5,0,5,0,0]}}));
 assert.ok(sig(3,{stats:{counters:1}}));
 assert.ok(sig(4,{stats:{slides:2,dives:1}}));assert.ok(!sig(4,{stats:{slides:2}}));
 assert.ok(sig(5,{mix:{humanHit:[1,1,1,0,0]}}));assert.ok(!sig(5,{mix:{humanHit:[3,1,0,0,0]}}));
});

test('a draw or missing data earns nothing and never throws',()=>{
 assert.deepEqual(evaluateStage(0,{winner:null,player:{team:0}}).earned,[]);
 assert.deepEqual(evaluateStage(99,{}).earned,[]);
 assert.deepEqual(evaluateStage(-3,undefined).earned,[]);
});

test('medals merge, stay in canonical order and ignore junk',()=>{
 assert.deepEqual(mergeMedals(['style'],['win','style','bogus']),['win','style']);
 assert.deepEqual(mergeMedals(null,undefined),[]);
 assert.equal(betterRank('c','a'),'a');assert.equal(betterRank('s','b'),'s');
});

test('progress keeps medals and best rank, replays only add',()=>{
 let p=initialProgress();
 p=recordResult(p,result({stats:{taken:3,style:0,catches:0}}));
 assert.deepEqual(p.stageRecords[0].medals,['win']);
 p=recordResult(p,result({stats:{taken:0,style:600,catches:3,dodges:7,hits:7,throws:10}}));
 assert.deepEqual(p.stageRecords[0].medals,MEDAL_IDS);
 assert.equal(p.stageRecords[0].bestRank,'s');
 p=recordResult(p,result({winner:1,stats:{taken:4,style:0}}));
 assert.deepEqual(p.stageRecords[0].medals,MEDAL_IDS,'a worse replay does not take medals away');
 assert.equal(p.stageRecords[0].bestRank,'s');
 assert.equal(medalTotal(p),4);
 const again=sanitizeProgress(JSON.parse(JSON.stringify(p)));
 assert.deepEqual(again.stageRecords[0].medals,MEDAL_IDS);
 assert.equal(again.stageRecords[0].bestRank,'s');
});

test('old saves without medals still load',()=>{
 const p=sanitizeProgress({version:1,matches:3,wins:2,cleared:[0],stageRecords:{0:{attempts:2,wins:1,bestStyle:50,bestTime:60}}});
 assert.deepEqual(p.stageRecords[0].medals,[]);assert.equal(p.stageRecords[0].bestRank,null);
 assert.deepEqual(sanitizeProgress({stageRecords:{0:{medals:['win','nope',7],bestRank:'z'}}}).stageRecords[0].medals,['win']);
 assert.equal(sanitizeProgress({stageRecords:{0:{medals:[],bestRank:'z'}}}).stageRecords[0].bestRank,null);
});

test('cosmetics unlock from medals, wins, matches and cleared stages',()=>{
 let p=initialProgress();
 assert.ok(unlocked(BALL_FINISHES[0],p));assert.ok(unlocked(TITLES[0],p));
 assert.ok(!unlocked(BALL_FINISHES.find(x=>x.id==='ice'),p));
 p.wins=1;assert.ok(unlocked(TITLES.find(x=>x.id==='first-blood'),p));
 p.matches=25;assert.ok(unlocked(TITLES.find(x=>x.id==='regular'),p));
 p.cleared=[0,1,2];assert.ok(unlocked(TITLES.find(x=>x.id==='closer'),p));
 p=recordResult(p,result({stats:{taken:0,style:600,catches:2}}));
 assert.ok(unlocked(BALL_FINISHES.find(x=>x.id==='ice'),p),'4 medals unlock Ice (2 needed)');
 assert.ok(unlocked(TITLES.find(x=>x.id==='untouched'),p));
 assert.ok(!unlocked(TITLES.find(x=>x.id==='perfect'),p));
 assert.equal(MEDAL_MAX,24);
});

test('locked or unknown choices fall back to the default, and every locked item says what it needs',()=>{
 const p=initialProgress();
 assert.equal(resolve(BALL_FINISHES,'gold',p).id,'standard');
 assert.equal(resolve(TITLES,'nope',p).id,'rookie');
 assert.equal(resolve(TITLES,undefined,p).id,'rookie');
 for(const it of [...BALL_FINISHES,...TITLES].filter(x=>x.need))assert.ok(requirement(it).length>3,it.id);
 for(const it of BALL_FINISHES)assert.match(it.seam,/^#[0-9a-f]{6}$/i);
 assert.equal(new Set(BALL_FINISHES.map(x=>x.id)).size,BALL_FINISHES.length);
 assert.equal(new Set(BALL_FINISHES.map(x=>x.seam)).size,BALL_FINISHES.length,'finishes look different');
});

test('newlyUnlocked lists only what changed',()=>{
 const a=initialProgress(),b={...a,wins:1};
 assert.deepEqual(newlyUnlocked(a,b).map(x=>x.id),['first-blood']);
 assert.deepEqual(newlyUnlocked(b,b),[]);
});

test('the sim counts throws and hits by throw type',()=>{
 const s=createMatch({map:0,size:3,difficulty:1,seed:7,duration:60,target:999,ballPool:true});
 for(let i=0;i<60/STEP&&!s.ended;i++){s.player.hold=false;s.player.reload=999;step(s,{yaw:0});s.events.length=0}
 const sum=a=>a.reduce((n,v)=>n+v,0);
 assert.equal(sum(s.mix.thrown),s.aiStats.throws+s.stats.throws,'every throw is counted once');
 assert.ok(sum(s.mix.thrown)>0);
 assert.ok(sum(s.mix.hit)<=sum(s.mix.thrown));
 assert.equal(sum(s.mix.humanThrown),0,'the idle player threw nothing');
 assert.ok(s.stats.taken<=sum(s.mix.hit),'hits on the player are a subset of all hits');
});

test('hits the player takes are counted',()=>{
 const s=createMatch({map:0,size:1,difficulty:2,seed:11,duration:90,target:999,ballPool:true});
 let hits=0;
 for(let i=0;i<90/STEP&&!s.ended;i++){s.player.hold=false;s.player.reload=999;step(s,{yaw:0});for(const e of s.events)if(e.type==='damage'&&e.victim===s.player.id)hits++;s.events.length=0}
 assert.ok(s.stats.taken>0,'an idle player gets hit');
});

test('session log summarises, caps and formats a match',()=>{
 const state={gameMode:'circuit',stage:2,map:{name:'Parking Deck'},size:1,difficulty:1,time:71.26,winner:0,player:{team:0},score:[4,2],
  stats:{throws:12,hits:5,taken:2,dodges:4,catches:1,style:640},mix:{thrown:[6,2,3,1,0],hit:[2,1,2,0,0],humanThrown:[6,2,3,1,0],humanHit:[2,1,2,0,0]}};
 const m=summarizeMatch(state,{moods:[{t:12.34,text:'ACROBAT IS ON TILT'}],medals:['win','style'],rank:'a',now:Date.UTC(2026,11,9,18,30)});
 assert.equal(m.result,'win');assert.equal(m.seconds,71.3);assert.deepEqual(m.mix.humanThrown,[6,2,3,1,0]);
 let log=appendMatch(null,m);
 assert.equal(log.matches.length,1);
 const text=formatLog(log);
 assert.match(text,/1 matches · 1 W \/ 0 L \/ 0 D/);
 assert.match(text,/Skip\s+3 thrown\s+25% of throws\s+67% hit/);
 assert.match(text,/D6 C2 S3 L1 B0/);
 assert.match(text,/ACROBAT IS ON TILT/);
 assert.match(text,/2026-12-09 18:30/);
 for(let i=0;i<LOG_MAX+5;i++)log=appendMatch(log,m);
 assert.equal(log.matches.length,LOG_MAX);
 assert.equal(aggregate(log).matches,LOG_MAX);
});

test('session log tolerates empty, corrupt and hostile data',()=>{
 assert.deepEqual(sanitizeLog(null).matches,[]);
 assert.deepEqual(sanitizeLog({matches:'x'}).matches,[]);
 assert.deepEqual(sanitizeLog({matches:[null,1,{mode:1},{mode:'a'}]}).matches,[]);
 assert.match(formatLog(null),/no finished matches/);
 const m=summarizeMatch({mix:{thrown:[-1,'x',1.5,NaN,9]}},{});
 assert.deepEqual(m.mix.thrown,[0,0,0,0,9]);
 assert.equal(m.result,'draw');
});

test('setting a ball finish is safe without a DOM',async()=>{
 const {setBallFinish}=await import('../src/ball-look.mjs');
 setBallFinish('#59dfff');setBallFinish('#ff3fa4');
});
