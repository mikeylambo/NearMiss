// Matching 1280x720 venue captures: spawn (gameplay camera), sideline (capture camera) and empty court (architecture).
// Usage: CAPTURE_TAG=before|after [VENUE=0] [CHROME=/usr/bin/google-chrome] node scripts/capture-venue.mjs
import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const tag=process.env.CAPTURE_TAG||'after',venue=Number(process.env.VENUE||0),out=resolve(process.env.CAPTURE_DIR||'docs/env-art');await mkdir(out,{recursive:true});
const url='http://127.0.0.1:4174',server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4174','--strictPort'],{stdio:'inherit'});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(url)).ok)break}catch{}if(i===99)throw Error('Preview unavailable');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const page=await (await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1})).newPage();
 await page.addInitScript(()=>{try{localStorage.setItem('near-miss-onboard',JSON.stringify({setup:true,coached:true,device:'kbm'}))}catch{}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.waitForFunction(()=>!!window.__nearMiss,null,{timeout:30000});
 await page.evaluate(v=>{const m=document.getElementById('map');m.value=String(v);m.dispatchEvent(new Event('input',{bubbles:true}));m.dispatchEvent(new Event('change',{bubbles:true}));const g=document.getElementById('gameMode');g.value='exhibition';g.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('start').click()},venue);
 await page.waitForFunction(()=>window.__nearMiss.mode==='play',null,{timeout:30000});
 // Freeze the simulation at an exact step so before/after shots show identical athletes.
 await page.evaluate(t=>{window.__nearMiss.freezeAt=t},Number(process.env.FREEZE_AT||2));
 await page.waitForFunction(()=>window.__nearMiss.state.time>=window.__nearMiss.freezeAt,null,{timeout:90000});
 await page.addStyleTag({content:'#hud,#tacticalRadar,#spectateReadout,#rivalInfo,#reticle,#matchIntro,#coach,#notice{display:none!important}'});
 if(process.env.POST==='0')await page.evaluate(()=>{window.__nearMiss.post.enabled=false});
 await page.evaluate(()=>window.__nearMiss.visuals.setFxClock(1e6));// settle venue effects so stills are deterministic
 await page.waitForTimeout(1500);
 const {w,d}=await page.evaluate(()=>({w:window.__nearMiss.state.map.w,d:window.__nearMiss.state.map.d}));
 await page.screenshot({path:resolve(out,`${tag}-spawn.png`)});
 // Sideline: inside the touchline (within the gameplay camera's clamp), looking diagonally across the court.
 await page.evaluate(([w,d])=>{window.__nearMiss.captureView={pos:[-w+1.2,3.2,-d*.5],look:[w*.45,1.4,d*.45],fov:65}},[w,d]);await page.waitForTimeout(600);
 await page.screenshot({path:resolve(out,`${tag}-sideline.png`)});
 // Empty court: no athletes, elevated end-line view showing the architecture.
 await page.evaluate(([w,d])=>{window.__nearMiss.captureView={pos:[0,5.2,-d-1.5],look:[0,3.2,d],fov:70,hideActors:true}},[w,d]);await page.waitForTimeout(600);
 await page.screenshot({path:resolve(out,`${tag}-empty.png`)});
 // Floor close-up: shows tile scale and macro variation at gameplay-ish distance.
 await page.evaluate(([w,d])=>{window.__nearMiss.captureView={pos:[0,2.2,-d*.35],look:[0,0,d*.12],fov:62,hideActors:true}},[w,d]);await page.waitForTimeout(600);
 await page.screenshot({path:resolve(out,`${tag}-floor.png`)});
 if(errors.length)console.error('PAGE ERRORS:',errors.join('; '));
}finally{await browser?.close();server.kill('SIGTERM')}
