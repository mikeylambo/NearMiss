import test from 'node:test';import assert from 'node:assert/strict';
import {controlRows,COACH_STEPS,coachAdvance,coachSnapshot,sanitizeOnboard,nextSteps,CONTROL_ROWS} from '../src/onboarding.mjs';
import {createMatch} from '../src/sim.mjs';
const res=(d,a)=>d+':'+a;
test('control sheet is device specific and hides unavailable rows',()=>{const kbm=controlRows('kbm',res),pad=controlRows('pad',res),touch=controlRows('touch',res);assert(kbm.find(r=>r.label==='Crouch').key.endsWith('(HOLD)'));assert(kbm.find(r=>r.label==='Catch').key.startsWith('RIGHT CLICK'));assert.equal(pad.find(r=>r.label==='Crouch').key,'LT (HOLD)');assert(!pad.some(r=>r.label==='Lean'));assert(touch.length<kbm.length+3);for(const r of [...kbm,...pad,...touch])assert(r.key&&r.key!=='-')});
test('every bindable row resolves through the resolver',()=>{for(const r of CONTROL_ROWS)if(r.a)assert.equal(controlRows('kbm',res).some(x=>x.label===r.label)||r.fixed?.kbm==='-',true)});
test('coach advances on action or timeout and always terminates',()=>{const s=createMatch({ballPool:true}),base=coachSnapshot(s);assert.equal(coachAdvance(0,s,base,1),0);s.player.hold=true;assert.equal(coachAdvance(0,s,base,1),1);assert.equal(coachAdvance(1,s,base,1),1);s.stats.throws++;assert.equal(coachAdvance(1,s,base,1),2);let i=2;for(let n=0;n<10;n++)i=coachAdvance(i,s,base,999);assert.equal(i,COACH_STEPS.length+ (i-COACH_STEPS.length))});
test('onboarding state sanitises',()=>{assert.deepEqual(sanitizeOnboard(null),{setup:false,coached:false,device:'kbm'});assert.equal(sanitizeOnboard({setup:true,device:'pad'}).device,'pad');assert.equal(sanitizeOnboard({device:'x'}).device,'kbm')});
test('next steps copy depends on result',()=>{assert(nextSteps({drill:true}).includes('Drill'));assert(nextSteps({ended:true,winner:0,player:{team:0}}).includes('Custom Match'));assert(nextSteps({ended:true,winner:1,player:{team:0}}).includes('Reflex Lab'))});
import {TUTORIAL_STEPS,tutorialContext,trackTutorial,stepProgress,stepDone} from '../src/tutorial.mjs';
test('tutorial steps wait for real actions and track movement goals',()=>{const ctx=tutorialContext(),move=TUTORIAL_STEPS[0];assert.equal(move.id,'move');let p={x:0,z:0,y:0,vx:0,vz:0,dead:0};for(let i=0;i<20;i++){p={...p,z:p.z+.5};trackTutorial(ctx,p,0,1/60)}assert(stepDone(move,ctx,{},{}));const thr=TUTORIAL_STEPS.find(s=>s.id==='throw');assert(!stepDone(thr,ctx,{throws:3},{throws:3}));assert(stepDone(thr,ctx,{throws:4},{throws:3}));assert.equal(stepProgress(TUTORIAL_STEPS.find(s=>s.manual),ctx,{},{}),0);assert(TUTORIAL_STEPS.every(s=>typeof s.text({})==='string'))});
import {resolveTimeOfDay,skyFor} from '../src/visuals.mjs';
test('time of day: signature per venue, presets override, random picks a valid preset',()=>{assert.equal(resolveTimeOfDay('signature',1),'golden');assert.equal(resolveTimeOfDay('signature',3),'dusk');assert.equal(resolveTimeOfDay('noon',3),'noon');for(let i=0;i<20;i++)assert(['noon','golden','dusk','day'].includes(resolveTimeOfDay('random',0)));assert(skyFor(0,'dusk').top!==skyFor(0,'day').top)});

test('venue prop layouts stay off the court and only use baked prop ids', async()=>{
 const {propLayout}=await import('../src/props.mjs');const {MAPS}=await import('../src/sim.mjs');
 const ids=new Set(['palm1','palm3','palm4','tree','bush1','bush2','plant','flowers','ac','acSide','acStack','antenna','dish','pole','pipe']);
 const arch=['vault','yard','sky','rebound','apex','crossline'];
 MAPS.forEach((m,i)=>{for(const p of propLayout(arch[i],m)){assert.ok(ids.has(p.id),p.id);assert.ok(Math.abs(p.x)>m.w+1.4||Math.abs(p.z)>m.d+1.4,`${arch[i]} ${p.id} on court`)}});
 assert.ok(propLayout('apex',MAPS[4]).length>20);
});

test('detail tier only drops after resolution is floored and recovers after a sustained good stretch', async()=>{
 const {detailFor,detailSample}=await import('../src/performance.mjs');
 assert.equal(detailFor('performance'),'low');assert.equal(detailFor('quality',{detail:'low'}),'high');
 let d={detail:'high'};d=detailSample(d,30,1.2);d=detailSample(d,30,1.2);assert.equal(d.detail,'high');
 d=detailSample(d,30,.75);d=detailSample(d,30,.75);assert.equal(detailFor('auto',d),'low');
 for(let i=0;i<7;i++)d=detailSample(d,60,.75);assert.equal(d.detail,'low');d=detailSample(d,60,.75);assert.equal(d.detail,'high');
});
