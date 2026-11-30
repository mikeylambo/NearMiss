import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
const out=resolve(process.env.CAPTURE_DIR||'art-captures');await mkdir(out,{recursive:true});
const url='http://127.0.0.1:4173',server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit'});
const names=['launch-court','switchyard','skyline','rebound-hall','apex','crossline'],errors=[],report=[];let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(url)).ok)break}catch{}if(i===99)throw Error('Preview unavailable');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(let i=0;i<6;i++){
  const name=names[i],context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,recordVideo:{dir:out,size:{width:1280,height:720}}});let video;
  try{const page=await context.newPage();video=page.video();page.on('pageerror',e=>errors.push(name+': '+e.message));await page.goto(url);await page.waitForFunction(()=>!!window.__nearMiss,null,{timeout:20000});
   if(i===0)await page.screenshot({path:resolve(out,'main-menu.png')});
   await page.locator('#map').selectOption(String(i));await page.locator('#size').selectOption('3');await page.locator('#watch').click();await page.waitForFunction(i=>window.__nearMiss.state.mapIndex===i&&window.__nearMiss.state.spectator,i);
   await page.locator('#spectateOverview').click();await page.waitForFunction(()=>window.__nearMiss.state.time>=1,{},{timeout:60000});await page.waitForTimeout(500);await page.screenshot({path:resolve(out,name+'-overview.png')});
   await page.locator('#spectateAuto').click();await page.waitForFunction(()=>window.__nearMiss.state.time>=4,{},{timeout:90000});await page.waitForTimeout(500);await page.screenshot({path:resolve(out,name+'-action.png')});await page.waitForFunction(()=>window.__nearMiss.state.time>=8,{},{timeout:120000});report.push({court:name,status:'captured',score:await page.evaluate(()=>window.__nearMiss.state.score),simulatedSeconds:await page.evaluate(()=>window.__nearMiss.state.time)});
  }catch(e){errors.push(name+': '+e.message);report.push({court:name,status:'failed'})}
  finally{await context.close();if(video){try{await rename(await video.path(),resolve(out,name+'.webm'))}catch(e){errors.push(name+' video: '+e.message)}}}
 }
 const mobile=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 try{const p=await mobile.newPage();p.on('pageerror',e=>errors.push('mobile: '+e.message));await p.goto(url);await p.waitForFunction(()=>!!window.__nearMiss);await p.locator('#practice').tap();await p.waitForTimeout(2600);await p.screenshot({path:resolve(out,'phone-landscape.png')});await p.setViewportSize({width:390,height:844});await p.waitForTimeout(500);await p.screenshot({path:resolve(out,'phone-portrait.png')})}catch(e){errors.push('mobile: '+e.message)}finally{await mobile.close()}
 await writeFile(resolve(out,'README.txt'),'Actual WebGL browser captures of current build. AI matches, silent WebM clips, no scripted outcome.\n'+JSON.stringify(report,null,2)+'\nErrors:\n'+errors.join('\n'));
 if(errors.length)throw Error(errors.join('; '));
}finally{await browser?.close();server.kill('SIGTERM')}
