import {test,expect,seedOnboarding,home,goSetup,openSetup,openAdvanced,goSettings,startLab} from './helpers.mjs';
test('desktop match lifecycle, all maps, settings and practice',async({page})=>{
 test.setTimeout(300000); // six full court loads; software rendering needs minutes
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await openSetup(page);await expect(page.locator('h1 img')).toHaveAttribute('alt','NEAR MISS');
 for(let map=0;map<6;map++){
  await page.locator('#map').selectOption(String(map));await page.locator('#start').click();
  await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.mapIndex)).toBe(map);
  await expect.poll(()=>page.evaluate(()=>window.__nearMiss.mode)).toBe('play');
  await page.keyboard.press('Escape');await expect(page.locator('#resume')).toBeVisible();
  await page.locator('#menu').click();await goSetup(page);
 }
 await page.locator('#practice').click();await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.drill)).toBe(true);
 await page.keyboard.press('v');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.stats.feints)).toBe(1);
 await page.keyboard.press('Escape');let before=await page.evaluate(()=>window.__nearMiss.state.clock);await page.waitForTimeout(200);expect(await page.evaluate(()=>window.__nearMiss.state.clock)).toBe(before);
 expect(errors).toEqual([]);
});
test('touch-only devices see the desktop notice',async({browser})=>{
 const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:844,height:390}});
 await context.addInitScript(seedOnboarding);const page=await context.newPage();await page.goto('/');
 await expect(page.locator('#deviceNotice')).toBeVisible();await page.locator('#deviceNoticeGo').tap();await expect(page.locator('#deviceNotice')).toBeHidden();await context.close();
});
test('touch layout and action controls at phone sizes',async({browser})=>{
 const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:844,height:390}});
 await context.addInitScript(seedOnboarding);const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await home(page);if(await page.locator('#deviceNotice').isVisible())await page.locator('#deviceNoticeGo').tap();await goSetup(page,true);await page.locator('#practice').tap();await expect(page.locator('#stick')).toBeVisible();
 await page.locator('[data-act=kind]').tap();await expect(page.locator('[data-act=kind]')).toHaveText('CURVE');
 await expect(page.locator('[data-act=back]')).toBeVisible();await page.locator('[data-act=evade]').tap();await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.player.evade)).toBeGreaterThan(0);
 await page.setViewportSize({width:390,height:844});await expect(page.locator('[data-act=throw]')).toBeInViewport();
 await page.locator('#pause').tap();await expect(page.locator('#resume')).toBeVisible();expect(errors).toEqual([]);await context.close();
});

test('mode setup and circuit unlock flow',async({page})=>{
 await openSetup(page);
 await page.locator('#modeCards [data-v=circuit]').click();
 await expect(page.locator('#stage option').nth(1)).toHaveJSProperty('disabled',true);
 await expect(page.locator('#map')).toBeDisabled();
 await page.locator('#start').click();
 await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.gameMode)).toBe('circuit');
 await page.evaluate(()=>{window.__nearMiss.state.score[0]=4});
 await expect(page.locator('#nextStage')).toBeVisible();
 await page.locator('#nextStage').click();
 await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.stage)).toBe(1);
 await page.reload();await goSetup(page);
 await page.locator('#modeCards [data-v=circuit]').click();
 await expect(page.locator('#stage option').nth(1)).toHaveJSProperty('disabled',false);
});

test('season zero visual identity loads without exceptions',async({page})=>{test.setTimeout(300000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await home(page);await expect(page.locator('.brand .wordmark')).toBeVisible();await expect(page.locator('.brand .wordmark')).toHaveJSProperty('complete',true);await goSetup(page);for(let map=0;map<6;map++){await page.locator('#map').selectOption(String(map));await page.locator('#start').click();await expect(page.locator('#courtName')).toHaveText(['LAUNCH COURT','SWITCHYARD','SKYLINE','PARKING DECK','APEX','HOTEL LOBBY'][map]);await page.keyboard.press('Escape');await page.locator('#menu').click();await goSetup(page)}expect(errors).toEqual([])});

test('settings persist and lab objective can be skipped',async({page})=>{await home(page);await goSettings(page);await page.locator('#quality').selectOption('performance');await page.locator('#showFps').check();await page.reload();await goSettings(page);await expect(page.locator('#quality')).toHaveValue('performance');await expect(page.locator('#showFps')).toBeChecked();await page.locator('#backHome').click();await startLab(page);await expect(page.locator('#lessonTitle')).toContainText('RELEASE');await page.keyboard.press('k');await expect(page.locator('#lessonTitle')).toContainText('EVADE');await page.keyboard.press('Escape');await expect(page.locator('#presentation')).toBeVisible()});

test('body control held input and release',async({page})=>{await openSetup(page);await page.locator('#practice').click();await page.keyboard.down('j');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.player.lean)).toBeGreaterThan(.6);await page.keyboard.up('j');await expect.poll(()=>page.evaluate(()=>Math.abs(window.__nearMiss.state.player.lean))).toBeLessThan(.1);await page.keyboard.down('n');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.player.crouch)).toBeGreaterThan(.6);await page.keyboard.up('n');});

test('athletic movement and shoulder controls',async({page})=>{await openSetup(page);await page.locator('#practice').click();await page.keyboard.press('t');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.player.shoulder)).toBe(-1);await page.keyboard.press('x');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.player.motion)).toBe('dive');});

test('experimental rig picker reports invalid input without breaking game',async({page})=>{await openSetup(page,'/?dev');await page.locator('#start').click();await page.keyboard.press('Escape');await page.locator('#rigPanel summary').click();await page.locator('#rigFile').setInputFiles({name:'invalid.glb',mimeType:'model/gltf-binary',buffer:Buffer.from('not a glb')});await expect(page.locator('#rigStatus')).toContainText('Import failed');await page.locator('#rigReset').click();await page.locator('#menu').click();await goSetup(page);await page.locator('#practice').click();await expect.poll(()=>page.evaluate(()=>window.__nearMiss.rigCount)).toBe(0);});

test('reflex lab feed selection responds to keyboard and shuts off',async({page})=>{await home(page);await startLab(page);await page.keyboard.press('h');await expect(page.locator('#drillFeed')).toContainText('HIGH');for(let i=0;i<4;i++)await page.keyboard.press('h');await expect(page.locator('#drillFeed')).toContainText('OFF');});

test('temperament selection and match broadcast render',async({page})=>{await openSetup(page);await openAdvanced(page);await page.locator('#temperament').selectOption('ace');await page.locator('#start').click();await expect(page.locator('#matchPressure')).not.toBeEmpty();await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.actors.filter(a=>a!==window.__nearMiss.state.player).every(a=>a.ai.mind.temperament==='ace'))).toBe(true);await expect(page.locator('#enemyRoster .athlete-tile')).not.toHaveCount(0);});

test('passing control and match report are present',async({page})=>{await openSetup(page);await page.locator('#size').selectOption('2');await page.locator('#start').click();await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.size)).toBe(2);await expect(page.locator('#passHint')).toHaveCount(1);await page.evaluate(()=>{const s=window.__nearMiss.state,p=s.player,b=s.actors.find(a=>a.team===p.team&&a!==p);Object.assign(p,{x:0,z:-8,yaw:0,cd:0,hold:true});Object.assign(b,{x:0,z:-2,hold:false,reload:2,cd:10})});await page.keyboard.press('Tab');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.stats.passes)).toBe(1)});

test('custom lineups configure each seat independently',async({page})=>{await openSetup(page);await page.locator('#size').selectOption('2');await page.locator('#lineupPanel summary').click();await page.getByLabel('CRIMSON seat 1 playstyle').selectOption('4');await page.getByLabel('CRIMSON seat 1 temperament').selectOption('ace');await openAdvanced(page);await page.locator('#formation').selectOption('wide');await page.locator('#start').click();await expect.poll(()=>page.evaluate(()=>{const s=window.__nearMiss.state;return [s.actors[2].ai.profile,s.actors[2].ai.mind.temperament,s.formation]})).toEqual([4,'ace','wide'])});

test('spectator mode starts and switches camera',async({page})=>{await openSetup(page);await page.locator('#watch').click();await expect(page.locator('#spectateControls')).toBeVisible();await page.locator('#spectateOverview').click();await expect(page.locator('#spectateReadout')).toContainText('COURT OVERVIEW');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.spectator)).toBe(true)});

test('specialized possession lab uses a teammate and fixed court',async({page})=>{await home(page);await startLab(page,'passing');await expect(page.locator('#lessonTitle')).toContainText('TEAM POSSESSION');await expect.poll(()=>page.evaluate(()=>{const s=window.__nearMiss.state;return [s.mapIndex,s.size,s.drillPattern]})).toEqual([0,2,'off']);await expect(page.locator('#lessonSkip')).toBeHidden()});

test('confirmed catch produces a replay without changing the paused match',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await openSetup(page);await page.locator('#size').selectOption('1');await page.locator('#start').click();
 await page.evaluate(()=>{const s=window.__nearMiss.state,p=s.player;Object.assign(p,{x:0,z:0,y:0,yaw:0,hold:false,reload:2,catch:.3,spawn:0,dead:0});s.balls.push({id:s.nextBall++,x:0,y:1,z:.8,vx:0,vy:0,vz:-20,team:1,owner:1,kind:0,life:2,spin:0,bounces:0,near:null,seen:false});});
 await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.stats.catches)).toBeGreaterThan(0);
 const caughtAt=await page.evaluate(()=>window.__nearMiss.state.time);
 await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.time),{timeout:45000}).toBeGreaterThan(caughtAt+1.4);
 await page.keyboard.press('Escape');await expect(page.locator('#highlightPanel')).toBeVisible();
 const before=await page.evaluate(()=>({time:window.__nearMiss.state.time,score:window.__nearMiss.state.score,stats:window.__nearMiss.state.stats}));
 await page.locator('#highlightList button').filter({hasText:'PERFECT CATCH'}).first().click();
 await expect(page.locator('#replayHud')).toBeVisible();await page.locator('#replayCamera').selectOption('court');await page.locator('#replaySpeed').selectOption('0');
 await page.locator('#replayScrub').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input',{bubbles:true}))});
 await page.locator('#replayClose').click();await expect(page.locator('#replayHud')).toBeHidden();await expect(page.locator('#resume')).toBeVisible();
 expect(await page.evaluate(()=>({time:window.__nearMiss.state.time,score:window.__nearMiss.state.score,stats:window.__nearMiss.state.stats}))).toEqual(before);
 expect(errors).toEqual([]);
});
