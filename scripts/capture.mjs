import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const out=resolve(process.env.CAPTURE_DIR||'art-captures');
await mkdir(out,{recursive:true});
const url='http://127.0.0.1:4173';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit'});
let browser;
try {
 for(let i=0;i<100;i++){try{if((await fetch(url)).ok)break}catch{}if(i===99)throw new Error('Preview unavailable');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1600,height:900},deviceScaleFactor:1,recordVideo:{dir:out,size:{width:1280,height:720}}});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.waitForFunction(()=>!!window.__nearMiss);
 const shot=async name=>{await page.screenshot({path:resolve(out,name+'.png')});};
 await shot('01-main-menu');
 for(let i=0;i<6;i++){
  await page.locator('#map').selectOption(String(i));await page.locator('#start').click();
  await page.waitForFunction(i=>window.__nearMiss.state.mapIndex===i&&window.__nearMiss.mode==='play',i);
  await page.waitForTimeout(500);await shot('0'+(i+2)+'-'+['launch-court','switchyard','skyline','rebound-hall','apex','crossline'][i]);
  await page.keyboard.down('w');await page.waitForTimeout(650);await page.keyboard.up('w');
  await page.keyboard.press('Space');await page.keyboard.down('r');await page.waitForTimeout(600);await shot('airborne-charge-'+i);await page.keyboard.up('r');await page.waitForTimeout(400);
  await page.keyboard.press('Escape');await page.locator('#menu').click();
 }
 await page.locator('#practice').click();await page.waitForTimeout(500);
 await page.evaluate(()=>{const s=window.__nearMiss.state,p=s.player;p.evade=.25;p.vx=0;p.vz=0;s.balls.push({id:s.nextBall++,x:p.x+.85,y:p.y+.8,z:p.z-.5,vx:0,vy:0,vz:24,life:2,team:1,owner:-1,kind:0,spin:0,bounces:0,seen:false,near:null})});
 await page.waitForFunction(()=>window.__nearMiss.state.slow>0,null,{timeout:5000});await shot('05-focus-controlled-drill');
 await page.waitForTimeout(800);await context.close();
 const mobile=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const phone=await mobile.newPage();phone.on('pageerror',e=>errors.push(e.message));await phone.goto(url);await phone.waitForFunction(()=>!!window.__nearMiss);await phone.locator('#practice').tap();await phone.waitForTimeout(500);await phone.screenshot({path:resolve(out,'06-phone-landscape.png')});await phone.setViewportSize({width:390,height:844});await phone.waitForTimeout(300);await phone.screenshot({path:resolve(out,'07-phone-portrait.png')});await mobile.close();
 await writeFile(resolve(out,'README.txt'),'NEAR MISS actual browser captures. Focus frame uses a controlled projectile feed in Reflex Lab; other captures use normal controls. Desktop video is silent.\n'+errors.join('\n'));
 if(errors.length)throw new Error(errors.join('; '));
}finally{await browser?.close();server.kill('SIGTERM')}
