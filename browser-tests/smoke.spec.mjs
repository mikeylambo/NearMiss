import {test,expect} from '@playwright/test';
test('desktop match lifecycle, all maps, settings and practice',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await expect(page.locator('h1')).toContainText('NEAR');
 for(let map=0;map<6;map++){
  await page.locator('#map').selectOption(String(map));await page.locator('#start').click();
  await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.mapIndex)).toBe(map);
  await expect.poll(()=>page.evaluate(()=>window.__nearMiss.mode)).toBe('play');
  await page.keyboard.press('Escape');await expect(page.locator('#resume')).toBeVisible();
  await page.locator('#menu').click();
 }
 await page.locator('#practice').click();await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.drill)).toBe(true);
 await page.keyboard.press('c');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.stats.feints)).toBe(1);
 await page.keyboard.press('Escape');let before=await page.evaluate(()=>window.__nearMiss.state.clock);await page.waitForTimeout(200);expect(await page.evaluate(()=>window.__nearMiss.state.clock)).toBe(before);
 expect(errors).toEqual([]);
});
test('touch layout and action controls at phone sizes',async({browser})=>{
 const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:844,height:390}});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await page.locator('#practice').tap();await expect(page.locator('#stick')).toBeVisible();
 await page.locator('[data-act=kind]').tap();await expect(page.locator('[data-act=kind]')).toHaveText('CURVE');
 await page.locator('[data-act=back]').tap();await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.player.dodgeMode)).toBe('back');
 await page.setViewportSize({width:390,height:844});await expect(page.locator('[data-act=throw]')).toBeInViewport();
 await page.locator('#pause').tap();await expect(page.locator('#resume')).toBeVisible();expect(errors).toEqual([]);await context.close();
});

test('mode setup and circuit unlock flow',async({page})=>{
 await page.goto('/');
 await page.locator('#gameMode').selectOption('circuit');
 await expect(page.locator('#stage option').nth(1)).toBeDisabled();
 await expect(page.locator('#map')).toBeDisabled();
 await page.locator('#start').click();
 await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.gameMode)).toBe('circuit');
 await page.evaluate(()=>{window.__nearMiss.state.score[0]=4});
 await expect(page.locator('#nextStage')).toBeVisible();
 await page.locator('#nextStage').click();
 await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.stage)).toBe(1);
 await page.reload();
 await page.locator('#gameMode').selectOption('circuit');
 await expect(page.locator('#stage option').nth(1)).toBeEnabled();
});

test('season zero visual identity loads without exceptions',async({page})=>{const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');await expect(page.locator('.brand img')).toBeVisible();await expect(page.locator('.brand img')).toHaveJSProperty('complete',true);for(let map=0;map<6;map++){await page.locator('#map').selectOption(String(map));await page.locator('#start').click();await expect(page.locator('#courtName')).toHaveText(['LAUNCH COURT','SWITCHYARD','SKYLINE','REBOUND HALL','APEX','CROSSLINE'][map]);await page.keyboard.press('Escape');await page.locator('#menu').click()}expect(errors).toEqual([])});

test('settings persist and lab objective can be skipped',async({page})=>{await page.goto('/');await page.locator('#presentation summary').click();await page.locator('#quality').selectOption('performance');await page.locator('#showFps').check();await page.reload();await page.locator('#presentation summary').click();await expect(page.locator('#quality')).toHaveValue('performance');await expect(page.locator('#showFps')).toBeChecked();await page.locator('#practice').click();await expect(page.locator('#lessonTitle')).toContainText('RELEASE');await page.keyboard.press('k');await expect(page.locator('#lessonTitle')).toContainText('EVADE');await page.keyboard.press('Escape');await expect(page.locator('#presentation')).toBeVisible()});

test('body control held input and release',async({page})=>{await page.goto('/');await page.locator('#practice').click();await page.keyboard.down('j');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.player.lean)).toBeGreaterThan(.6);await page.keyboard.up('j');await expect.poll(()=>page.evaluate(()=>Math.abs(window.__nearMiss.state.player.lean))).toBeLessThan(.1);await page.keyboard.down('n');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.player.crouch)).toBeGreaterThan(.6);await page.keyboard.up('n');});

test('athletic movement and shoulder controls',async({page})=>{await page.goto('/');await page.locator('#practice').click();await page.keyboard.press('t');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.player.shoulder)).toBe(-1);await page.keyboard.press('b');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.player.motion)).toBe('dive');});

test('experimental rig picker reports invalid input without breaking game',async({page})=>{await page.goto('/');await page.locator('#rigPanel summary').click();await page.locator('#rigFile').setInputFiles({name:'invalid.glb',mimeType:'model/gltf-binary',buffer:Buffer.from('not a glb')});await expect(page.locator('#rigStatus')).toContainText('Import failed');await page.locator('#rigReset').click();await page.locator('#practice').click();await expect.poll(()=>page.evaluate(()=>window.__nearMiss.rigCount)).toBe(0);});

test('reflex lab feed selection responds to keyboard and shuts off',async({page})=>{await page.goto('/');await page.locator('#practice').click();await page.keyboard.press('h');await expect(page.locator('#drillFeed')).toContainText('HIGH');for(let i=0;i<4;i++)await page.keyboard.press('h');await expect(page.locator('#drillFeed')).toContainText('OFF');});

test('temperament selection and match broadcast render',async({page})=>{await page.goto('/');await page.locator('#temperament').selectOption('ace');await page.locator('#start').click();await expect(page.locator('#matchPressure')).not.toBeEmpty();await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.actors.filter(a=>a!==window.__nearMiss.state.player).every(a=>a.ai.mind.temperament==='ace'))).toBe(true);await expect(page.locator('#enemyRoster .athlete-tile')).not.toHaveCount(0);});

test('passing control and match report are present',async({page})=>{await page.goto('/');await page.locator('#size').selectOption('2');await page.locator('#start').click();await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.size)).toBe(2);await expect(page.locator('#passHint')).toHaveCount(1);await page.evaluate(()=>{const s=window.__nearMiss.state,p=s.player,b=s.actors.find(a=>a.team===p.team&&a!==p);Object.assign(p,{x:0,z:-8,yaw:0,cd:0});Object.assign(b,{x:0,z:-2,hold:false,reload:2,cd:10})});await page.keyboard.press('p');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.stats.passes)).toBe(1)});

test('custom lineups configure each seat independently',async({page})=>{await page.goto('/');await page.locator('#size').selectOption('2');await page.locator('#lineupPanel summary').click();await page.getByLabel('CRIMSON seat 1 playstyle').selectOption('4');await page.getByLabel('CRIMSON seat 1 temperament').selectOption('ace');await page.locator('#formation').selectOption('wide');await page.locator('#start').click();await expect.poll(()=>page.evaluate(()=>{const s=window.__nearMiss.state;return [s.actors[2].ai.profile,s.actors[2].ai.mind.temperament,s.formation]})).toEqual([4,'ace','wide'])});

test('spectator mode starts and switches camera',async({page})=>{await page.goto('/');await page.locator('#watch').click();await expect(page.locator('#spectateControls')).toBeVisible();await page.locator('#spectateOverview').click();await expect(page.locator('#spectateReadout')).toContainText('COURT OVERVIEW');await expect.poll(()=>page.evaluate(()=>window.__nearMiss.state.spectator)).toBe(true)});

test('specialized possession lab uses a teammate and fixed court',async({page})=>{await page.goto('/');await page.locator('#trainingPreset').selectOption('passing');await page.locator('#practice').click();await expect(page.locator('#lessonTitle')).toContainText('TEAM POSSESSION');await expect.poll(()=>page.evaluate(()=>{const s=window.__nearMiss.state;return [s.mapIndex,s.size,s.drillPattern]})).toEqual([0,2,'off']);await expect(page.locator('#lessonSkip')).toBeHidden()});
