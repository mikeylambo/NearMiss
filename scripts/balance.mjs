// Headless balance report: many seeded matches, no renderer.  npm run balance [-- matches]
// Run it before and after a rules change and compare. Same seeds, so differences come from the code.
import {createMatch,createSpectatorMatch,step,STEP,THROWS} from '../src/sim.mjs';
import {HighlightRecorder} from '../src/replay.mjs';
import {PROFILES} from '../src/ai.mjs';

const MATCHES=Math.max(6,Number(process.argv[2])||60);
const pct=(n,total)=>total?Math.round(n/total*100)+'%':'0%';
const table=(title,counts)=>{const total=Object.values(counts).reduce((a,b)=>a+b,0);console.log(title+': '+Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+pct(v,total)).join(', '))};

// 1. AI against AI: who wins, what gets thrown, what the highlight reel keeps.
function aiMatches(){
 const sides=[0,0,0],kinds={},kept={},top={},byStyle=PROFILES.map(()=>({tags:0,athletes:0}));
 for(let seed=1;seed<=MATCHES;seed++){
  const s=createSpectatorMatch({map:seed%6,size:2+seed%3,difficulty:seed%3,seed:seed*77,duration:180,target:12,ballPool:true});
  const recorder=new HighlightRecorder(),seen=new Set();
  for(let i=0;i<200/STEP&&!s.ended;i++){
   step(s);recorder.sample(s);
   for(const e of s.events){recorder.event(e,s);if(e.type==='tag'){const row=byStyle[s.actors.find(a=>a.id===e.owner)?.ai?.profile];if(row)row.tags++}}s.events.length=0;
   for(const b of s.balls)if(!seen.has(b.id)&&!b.pass&&b.owner>=0){seen.add(b.id);const k=THROWS[b.kind];kinds[k]=(kinds[k]||0)+1}
  }
  recorder.finish();
  for(const c of recorder.clips)kept[c.kind]=(kept[c.kind]||0)+1;
  const first=[...recorder.clips].sort((a,b)=>a.time-b.time)[0];if(first)top[first.kind]=(top[first.kind]||0)+1;
  sides[s.score[0]>s.score[1]?0:s.score[1]>s.score[0]?1:2]++;
  for(const a of s.actors){const row=byStyle[a.ai?.profile];if(row)row.athletes++}
 }
 console.log('AI v AI, '+MATCHES+' matches: cyan '+sides[0]+', crimson '+sides[1]+', drawn '+sides[2]);
 table('  throws',kinds);table('  highlight clips kept',kept);table('  first clip in the list',top);
 if(byStyle.some(r=>r.tags))console.log('  tags per athlete by style: '+PROFILES.map((p,i)=>p.name+' '+(byStyle[i].tags/Math.max(1,byStyle[i].athletes)).toFixed(1)).join(', '));
}

// 2. Catching: an empty-handed athlete who never moves, under four habits. A good rule makes timing matter.
function catching(){
 const habits={
  'never catches':()=>false,
  'taps 4 times a second':(s,i)=>i%Math.round(.25/STEP)===0,
  'presses as fast as possible':()=>true,
  'times the catch':(s,i,incoming)=>incoming!==null&&incoming<.28
 };
 console.log('Catching, '+MATCHES+' x 90s, standing still:');
 for(const [name,press] of Object.entries(habits)){
  let hits=0,catches=0;
  for(let seed=1;seed<=MATCHES;seed++){
   const s=createMatch({map:seed%6,size:3,difficulty:seed%3,seed:seed*131,duration:90,target:999,ballPool:true}),p=s.player;
   for(let i=0;i<90/STEP&&!s.ended;i++){
    // face the nearest rival, or the ball that is about to arrive
    const rival=s.actors.filter(a=>a.team!==p.team&&!a.eliminated).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
    let yaw=rival?Math.atan2(rival.x-p.x,rival.z-p.z):p.yaw,incoming=null;
    for(const b of s.balls){
     if(b.team===p.team||b.pass)continue;const v2=b.vx*b.vx+b.vz*b.vz;if(v2<1)continue;
     const dx=p.x-b.x,dz=p.z-b.z,t=(dx*b.vx+dz*b.vz)/v2;if(t<0||t>.6||Math.hypot(dx-b.vx*t,dz-b.vz*t)>=1)continue;
     if(incoming===null||t<incoming){incoming=t;yaw=Math.atan2(b.x-p.x,b.z-p.z)}
    }
    p.hold=false;p.reload=999;const hp=p.hp;
    step(s,{yaw,catch:press(s,i,incoming)});if(p.hp<hp)hits++;s.events.length=0;
   }
   catches+=s.stats.catches;
  }
  console.log('  '+name.padEnd(28)+'hits taken '+(hits/MATCHES).toFixed(2)+', catches '+(catches/MATCHES).toFixed(2));
 }
}
// 3. Class ladder: three of one style against three All-Rounders, sides alternating. Draws count half.
// Keep every style inside roughly 40-60%. Run with: npm run balance -- 60 classes
function classLadder(){
 const trio=p=>[0,1,2].map(()=>({profile:p,temperament:'steady'}));
 console.log('Class ladder vs All-Rounder, '+MATCHES+' matches each:');
 for(let p=0;p<PROFILES.length;p++){
  let win=0,draw=0;
  for(let seed=1;seed<=MATCHES;seed++){
   const side=Math.floor(seed/3)%2,s=createSpectatorMatch({map:seed%6,size:3,difficulty:seed%3,seed:seed*77,duration:180,target:12,ballPool:true,lineup:side?[trio(5),trio(p)]:[trio(p),trio(5)]});
   for(let i=0;i<200/STEP&&!s.ended;i++){step(s);s.events.length=0}
   const me=s.score[side],them=s.score[1-side];if(me>them)win++;else if(me===them)draw++;
  }
  console.log('  '+PROFILES[p].name.padEnd(15)+pct(win+draw/2,MATCHES));
 }
}
if(process.argv[3]==='classes')classLadder();else{aiMatches();catching()}
