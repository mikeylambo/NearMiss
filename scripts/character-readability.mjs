// Character readability harness: stand a character in the real venues at the real gameplay camera, in both team colours.
// Usage: CHROME=... [VENUES=0,3] [TAG=name] [KEY=59dfff] node scripts/character-readability.mjs path/to/character.glb
//        CHROME=... node scripts/character-readability.mjs --synthetic     (built-in test figure with a cyan team zone)
// Writes docs/env-art/chars/<tag>-v<venue>-spawn.png (full frame) and -zoom-ally.png and -zoom-enemy.png (3x crops of the two groups). Visual only.
import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile);
const arg=process.argv[2]||'--synthetic',tag=process.env.TAG||(arg==='--synthetic'?'synthetic':arg.split('/').pop().replace(/\.\w+$/,'')),venues=(process.env.VENUES||'0,3').split(',').map(Number);
const key=process.env.KEY?parseInt(process.env.KEY,16):undefined,out=resolve('docs/env-art/chars'),url='http://127.0.0.1:4174';await mkdir(out,{recursive:true});
const buffer=arg==='--synthetic'?null:(await readFile(arg)).toString('base64');
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4174','--strictPort'],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const page=await (await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1})).newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{try{localStorage.setItem('near-miss-onboard',JSON.stringify({setup:true,coached:true,device:'kbm'}))}catch{}});
 for(const v of venues){
  await page.goto(url);await page.waitForFunction(()=>!!window.__nearMiss,null,{timeout:30000});
  await page.evaluate(v=>{window.__nearMiss.freezeAt=2;const m=document.getElementById('map');m.value=String(v);m.dispatchEvent(new Event('input',{bubbles:true}));m.dispatchEvent(new Event('change',{bubbles:true}));const g=document.getElementById('gameMode');g.value='exhibition';g.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('start').click()},v);
  await page.waitForFunction(()=>window.__nearMiss.mode==='play',null,{timeout:30000});
  await page.waitForFunction(()=>window.__nearMiss.state.time>=window.__nearMiss.freezeAt,null,{timeout:90000});
  await page.addStyleTag({content:'#hud,#tacticalRadar,#spectateReadout,#rivalInfo,#reticle,#matchIntro,#coach,#notice{display:none!important}'});
  await page.evaluate(()=>window.__nearMiss.visuals.setFxClock(1e6));
  const n=await page.evaluate(async([b64,key,synthetic])=>{
   const nm=window.__nearMiss,T=nm.THREE;
   if(!synthetic){const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));return nm.previewModel(bin.buffer,key?{key}:undefined)}
   // Synthetic figure: slate base, cyan team zone (chest/sleeves/shoe stripe), yellow personal trim, skin head. Shaded canvases keep a lightness ramp.
   const tex=(hex,ramp=.22)=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,64);gr.addColorStop(0,'#'+hex);gr.addColorStop(1,'#'+hex);g.fillStyle=gr;g.fillRect(0,0,64,64);g.fillStyle=`rgba(0,0,0,${ramp})`;g.fillRect(0,32,64,32);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
   const mat=(hex)=>new T.MeshStandardMaterial({map:tex(hex),roughness:.7});
   const g=new T.Group(),add=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o};
   const slate=mat('5b6677'),cyan=mat('59dfff'),yellow=mat('f2c230'),skin=mat('c68a62');
   add(new T.CylinderGeometry(.16,.19,.7,16),slate,0,.35,0).position.x=-.15;add(new T.CylinderGeometry(.16,.19,.7,16),slate,.15,.35,0);
   add(new T.CylinderGeometry(.3,.24,.62,18),slate,0,1.0,0);add(new T.BoxGeometry(.34,.3,.3),cyan,0,1.08,.1);
   add(new T.CylinderGeometry(.075,.07,.6,12),cyan,-.4,1.0,0);add(new T.CylinderGeometry(.075,.07,.6,12),cyan,.4,1.0,0);
   add(new T.BoxGeometry(.3,.05,.34),yellow,-.15,.04,.06);add(new T.BoxGeometry(.3,.05,.34),yellow,.15,.04,.06);add(new T.BoxGeometry(.5,.06,.3),yellow,0,.74,0);
   add(new T.SphereGeometry(.2,20,16),skin,0,1.62,0);return nm.previewScene(g)
  },[buffer,key,arg==='--synthetic']);
  if(!n)throw Error('Preview mounted 0 models');
  await page.waitForTimeout(1500);
  const shot=resolve(out,`${tag}-v${v}-spawn.png`);await page.screenshot({path:shot});
  // 3x zoom of the two groups (ally in front-left, enemy far): crop the regions around the athletes from the same frame.
  const zoom=(x,y,w,h,name)=>run('ffmpeg',['-y','-loglevel','error','-i',shot,'-vf',`crop=${w}:${h}:${x}:${y},scale=${w*3}:${h*3}:flags=lanczos`,resolve(out,`${tag}-v${v}-${name}.png`)]);
  await zoom(440,360,400,140,'zoom-ally');await zoom(500,340,280,100,'zoom-enemy');
 }
 if(errors.length)console.error('PAGE ERRORS:',errors.join('; '));
}finally{await browser?.close();server.kill('SIGTERM')}
