import test from 'node:test';
import assert from 'node:assert/strict';
import {initialProfile,sanitizeProfile,recordMatch,rivalKey,rivalList,earnedTrophies,awardTrophies,TROPHIES,encodeProfile,decodeProfile,describeProfile,RIVAL_NAMES} from '../src/profile.mjs';
import {initialProgress,recordResult,CIRCUIT} from '../src/modes.mjs';
import {dateKey,isDateKey,daysBetween,shiftDate,dailyChallenge,evaluateDaily,recordDaily,liveStreak,shareText,DAILY_OBJECTIVES} from '../src/daily.mjs';
import {MAPS} from '../src/sim.mjs';

const match=(o={})=>({ended:true,spectator:false,drill:false,gameMode:'exhibition',online:false,winner:0,player:{team:0},score:[6,3],stats:{hits:5,dodges:4,catches:1,style:620,throws:9,taken:2},...o});

test('a won match feeds the career and the streak; a loss resets the streak',()=>{
 let p=recordMatch(initialProfile(),match());
 assert.deepEqual([p.career.matches,p.career.wins,p.career.streak,p.career.bestStreak],[1,1,1,1]);
 assert.equal(p.career.hits,5);assert.equal(p.career.taken,2);assert.equal(p.career.style,620);
 p=recordMatch(p,match());assert.equal(p.career.streak,2);
 p=recordMatch(p,match({winner:1}));
 assert.deepEqual([p.career.losses,p.career.streak,p.career.bestStreak],[1,0,2]);
 p=recordMatch(p,match({winner:null}));assert.equal(p.career.draws,1);
});

test('spectated, drill, practice and unfinished matches are ignored',()=>{
 for(const bad of [{spectator:true},{drill:true},{gameMode:'practice'},{ended:false}])
  assert.equal(recordMatch(initialProfile(),match(bad)).career.matches,0,JSON.stringify(bad));
 assert.equal(recordMatch(initialProfile(),null).career.matches,0);
});

test('missing stats never produce NaN',()=>{
 const p=recordMatch(initialProfile(),match({stats:undefined}));
 for(const v of Object.values(p.career))assert.ok(Number.isFinite(v));
});

test('rival records track wins, losses and hits per opponent',()=>{
 const key=rivalKey('circuit',2);assert.equal(key,'circuit:2');
 let p=recordMatch(initialProfile(),match(),{key,name:RIVAL_NAMES[2]},1000);
 p=recordMatch(p,match({winner:1,stats:{hits:2,taken:4}}),{key,name:RIVAL_NAMES[2]},2000);
 const [r]=rivalList(p);
 assert.deepEqual([r.name,r.played,r.wins,r.losses,r.hitsFor,r.hitsAgainst,r.last],['Trickster',2,1,1,7,6,2000]);
 assert.equal(rivalKey('online','  Bo  ').startsWith('online:bo'),true);
 assert.equal(rivalKey('circuit',99),'circuit:5');
});

test('the rival list is capped so a profile cannot grow without limit',()=>{
 let p=initialProfile();
 for(let i=0;i<60;i++)p=recordMatch(p,match(),{key:'online:player'+i,name:'P'+i});
 assert.equal(Object.keys(p.rivals).length,40);
 p=recordMatch(p,match(),{key:'online:player0',name:'P0'});assert.equal(p.rivals['online:player0'].played,2,'existing rivals still update at the cap');
});

test('online matches count separately',()=>{
 const p=recordMatch(initialProfile(),match({online:true}),{key:'online:bo',name:'Bo'});
 assert.deepEqual([p.career.onlineMatches,p.career.onlineWins],[1,1]);
});

test('sanitizeProfile repairs garbage and keeps invariants',()=>{
 for(const junk of [null,5,'x',[],{career:'no'},{career:{wins:-4,matches:'9'}}])assert.deepEqual(sanitizeProfile(junk).career,initialProfile().career);
 const p=sanitizeProfile({career:{matches:2,wins:10,streak:7,bestStreak:1},rivals:{'circuit:1':{name:'Acro<b>',played:2,wins:9,draws:9},'evil':{name:'x',played:1},'online:ok':{name:'💥',played:1}},trophies:['first-win','nope','first-win'],daily:{streak:2,last:'junk',days:{'2026-01-01':{won:1,met:['win','bogus'],style:5},'bad':{}}}});
 assert.equal(p.career.wins,2);assert.equal(p.career.bestStreak,7);
 assert.deepEqual(Object.keys(p.rivals),['circuit:1']);
 assert.equal(p.rivals['circuit:1'].name,'Acrob');assert.equal(p.rivals['circuit:1'].wins,2);assert.equal(p.rivals['circuit:1'].draws,0);
 assert.deepEqual(p.trophies,['first-win']);
 assert.equal(p.daily.last,'');assert.deepEqual(Object.keys(p.daily.days),['2026-01-01']);
 assert.deepEqual(p.daily.days['2026-01-01'].met,['win']);assert.equal(p.daily.days['2026-01-01'].objectives,1);
});

test('trophies are derived from data and announced once',()=>{
 let p=initialProfile();const progress=initialProgress();
 assert.deepEqual(earnedTrophies(p,progress),[]);
 p=recordMatch(p,match(),{key:'online:bo',name:'Bo'});
 let r=awardTrophies(p,progress);assert.deepEqual(r.fresh.map(t=>t.id),['first-win']);
 r=awardTrophies(r.profile,progress);assert.deepEqual(r.fresh,[],'second award announces nothing');
 const ids=new Set(TROPHIES.map(t=>t.id));assert.equal(ids.size,TROPHIES.length,'unique trophy ids');
 for(const t of TROPHIES)assert.ok(t.name&&t.text);
 // circuit trophy reads the real progress shape
 let pr=initialProgress();
 for(let i=0;i<6;i++)pr=recordResult(pr,{ended:true,gameMode:'circuit',stage:i,winner:0,player:{team:0},score:[4,0],stats:{style:900,throws:5,hits:4,dodges:6,catches:3,taken:0,airHits:3,counters:2,slides:3,dives:2},mix:{thrown:[1,1,1,1,1],hit:[1,1,1,1,1],humanThrown:[2,1,1,1,1],humanHit:[1,1,1,1,1]},elapsed:60});
 assert.ok(earnedTrophies(initialProfile(),pr).includes('circuit'));
});

test('profile codes round-trip, including unicode names',()=>{
 let profile=recordMatch(initialProfile(),match(),{key:'circuit:0',name:'Sniper'});
 const progress=recordResult(initialProgress(),match({stage:0,stats:{style:600,throws:5,hits:4,dodges:6,catches:3,taken:0},mix:{thrown:[1,1,1,1,1],hit:[1,1,1,1,1],humanThrown:[1,1,1,1,1],humanHit:[1,1,1,1,1]}}));
 const code=encodeProfile({name:'Zoë 日本',progress,profile});
 assert.match(code,/^NM1-[0-9a-z]{7}\.[A-Za-z0-9_-]+$/);
 const back=decodeProfile(code);
 assert.equal(back.name,'Zoë 日本');assert.deepEqual(back.profile.career,profile.career);assert.deepEqual(back.profile.rivals,profile.rivals);
 assert.equal(back.progress.matches,progress.matches);
 assert.match(describeProfile(back),/1 matches, 1 wins/);
 assert.deepEqual(decodeProfile('  '+code.slice(0,20)+'\n'+code.slice(20)+'  ')?.profile.career,profile.career,'whitespace from copy and paste is tolerated');
});

test('damaged, truncated or foreign codes are rejected',()=>{
 const code=encodeProfile({name:'A',progress:initialProgress(),profile:initialProfile()});
 for(const bad of [null,undefined,'',123,'hello',code.slice(0,-3),code.replace('NM1-','NM2-'),code.slice(0,12)+'X'+code.slice(13),code+'.extra','NM1-0000000.'+'!!!','NM1-'+'a'.repeat(70000)])
  assert.equal(decodeProfile(bad),null,String(bad).slice(0,30));
});

test('a hand-edited code with a valid checksum is still sanitised',()=>{
 const body=Buffer.from(JSON.stringify({n:'<x>',p:{matches:1,wins:999,bestStyle:-4},f:{career:{matches:-1,hits:'lots'},rivals:{bad:{}},trophies:['zzz']}})).toString('base64url');
 let h=0x811c9dc5;for(const ch of body){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0}
 const back=decodeProfile('NM1-'+h.toString(36).padStart(7,'0')+'.'+body);
 assert.ok(back);assert.equal(back.progress.wins,1);assert.equal(back.profile.career.matches,0);assert.equal(back.name,'x');assert.deepEqual(back.profile.trophies,[]);
});

// ---- daily ----
test('date helpers',()=>{
 assert.equal(dateKey(new Date(2026,11,9)),'2026-12-09');
 assert.ok(isDateKey('2026-12-09'));for(const bad of ['2026-13-40','abc','','2026-1-1',null])assert.equal(isDateKey(bad),false,String(bad));
 assert.equal(daysBetween('2026-12-09','2026-12-10'),1);assert.equal(daysBetween('2026-03-07','2026-03-09'),2);
 assert.equal(shiftDate('2026-12-31',1),'2027-01-01');
});

test('the daily challenge is deterministic, valid and varies by day',()=>{
 const a=dailyChallenge('2026-12-09'),b=dailyChallenge('2026-12-09');
 assert.deepEqual(a,b);
 const maps=new Set(),opps=new Set();
 for(let i=0;i<90;i++){const c=dailyChallenge(shiftDate('2026-12-01',i));
  assert.ok(c.map>=0&&c.map<MAPS.length);assert.ok([1,2].includes(c.difficulty));assert.ok(Number.isInteger(c.seed)&&c.seed>0);
  assert.equal(c.config.size,1);assert.equal(c.config.gameMode,'exhibition');assert.equal(c.config.temperament,c.temperament);
  maps.add(c.map);opps.add(c.temperament)}
 assert.equal(maps.size,MAPS.length);assert.equal(opps.size,6);
 assert.throws(()=>dailyChallenge('nope'));
});

test('daily objectives evaluate from the finished state',()=>{
 const win=evaluateDaily(match()); // taken 2, style 620, win
 assert.deepEqual(win.earned,['win','clean','style']);assert.equal(win.count,3);
 const loss=evaluateDaily(match({winner:1,stats:{taken:5,style:100,hits:1}}));
 assert.deepEqual(loss.earned,[]);assert.equal(loss.won,false);
 assert.deepEqual(evaluateDaily(match({ended:false})).earned,['style'],'an unfinished match cannot be won or clean');
 assert.equal(evaluateDaily(null).count,0);
 assert.equal(DAILY_OBJECTIVES.length,3);
});

test('daily records keep the best attempt per day and run the streak',()=>{
 const empty=initialProfile().daily;
 let d=recordDaily(empty,'2026-12-07',evaluateDaily(match({winner:1,stats:{taken:5,style:100}})));
 assert.deepEqual([d.streak,d.last,d.days['2026-12-07'].won,d.days['2026-12-07'].attempts],[1,'2026-12-07',false,1]);
 d=recordDaily(d,'2026-12-07',evaluateDaily(match()));
 assert.equal(d.days['2026-12-07'].objectives,3);assert.equal(d.days['2026-12-07'].attempts,2);assert.equal(d.streak,1,'same day does not extend the streak');
 d=recordDaily(d,'2026-12-07',evaluateDaily(match({winner:1,stats:{taken:5,style:100}})));
 assert.equal(d.days['2026-12-07'].objectives,3,'a worse retry never replaces the best');assert.equal(d.days['2026-12-07'].attempts,3);
 d=recordDaily(d,'2026-12-08',evaluateDaily(match()));assert.equal(d.streak,2);
 d=recordDaily(d,'2026-12-10',evaluateDaily(match()));assert.equal(d.streak,1,'a missed day resets it');assert.equal(d.bestStreak,2);
 assert.equal(liveStreak(d,'2026-12-10'),1);assert.equal(liveStreak(d,'2026-12-11'),1);assert.equal(liveStreak(d,'2026-12-12'),0);
 assert.equal(recordDaily(d,'junk',evaluateDaily(match())),d);
});

test('daily history is capped at sixty days',()=>{
 let d=initialProfile().daily;
 for(let i=0;i<80;i++)d=recordDaily(d,shiftDate('2026-01-01',i),evaluateDaily(match()));
 assert.equal(Object.keys(d.days).length,60);assert.equal(d.streak,80);assert.ok(d.days[shiftDate('2026-01-01',79)]);assert.equal(d.days['2026-01-01'],undefined);
});

test('the share string carries only date, court, opponent and result',()=>{
 const c=dailyChallenge('2026-12-09');
 let d=recordDaily(initialProfile().daily,'2026-12-09',evaluateDaily(match({stats:{taken:4,style:700,hits:5}})));
 const text=shareText(c,d.days['2026-12-09'],3);
 const lines=text.split('\n');
 assert.equal(lines[0],'NEAR MISS DAILY 2026-12-09');assert.equal(lines[1],c.mapName+' vs '+c.opponent);
 assert.match(lines[2],/^🟩⬛🟩 WIN · 5 hits · 4 taken · 700 style$/);
 assert.equal(lines[3],'Streak: 3 days');
 assert.equal(shareText(c,null),'');
 assert.equal(shareText(c,d.days['2026-12-09'],1).split('\n').length,3,'no streak line for a streak of one');
});
