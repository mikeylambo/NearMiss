// Deterministic gameplay clip frames: the sim and venue-effect clock advance one fixed step per frame, so the clip is reproducible.
// Usage: CHROME=... [FPS=20] [W=1280 H=720] [END=6.2] [VENUE=0] node scripts/capture-clip.mjs   (writes docs/env-art/clip/f%04d.png; ffmpeg assembles)
import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir,rm} from 'node:fs/promises';
import {resolve} from 'node:path';
const fps=Number(process.env.FPS||20),venue=Number(process.env.VENUE||0),out=resolve(process.env.CLIP_DIR||'docs/env-art/clip');await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
const SWEEP_AT=0,SCORE_AT=3.4,END=Number(process.env.END||6.2),VW=Number(process.env.W||1280),VH=Number(process.env.H||720),url='http://127.0.0.1:4174';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4174','--strictPort'],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const page=await (await browser.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:1})).newPage();
 await page.addInitScript(()=>{try{localStorage.setItem('near-miss-onboard',JSON.stringify({setup:true,coached:true,device:'kbm'}))}catch{}});
 await page.goto(url);await page.waitForFunction(()=>!!window.__nearMiss,null,{timeout:30000});
 await page.evaluate(v=>{window.__nearMiss.freezeAt=0;const m=document.getElementById('map');m.value=String(v);m.dispatchEvent(new Event('input',{bubbles:true}));m.dispatchEvent(new Event('change',{bubbles:true}));const g=document.getElementById('gameMode');g.value='exhibition';g.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('start').click()},venue);
 await page.waitForFunction(()=>window.__nearMiss.mode==='play',null,{timeout:30000});
 await page.addStyleTag({content:'#matchIntro,#coach{display:none!important}'});
 await page.evaluate(()=>{const v=window.__nearMiss.visuals;v.setFxClock(0);v.roundStart()});
 const n=Math.round(END*fps);
 for(let i=0;i<n;i++){
  const t=i/fps;
  await page.evaluate(([t,sc])=>{const nm=window.__nearMiss,v=nm.visuals;v.setFxClock(t);if(sc)v.scoreReaction(1);nm.freezeAt=t+.2},[t,Math.abs(t-SCORE_AT)<.5/fps]);
  await page.waitForFunction(t=>window.__nearMiss.state.time>=t+.2-1e-6,t,{timeout:60000});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await page.screenshot({path:resolve(out,`f${String(i).padStart(4,'0')}.png`)});
 }
}finally{await browser?.close();server.kill('SIGTERM')}
