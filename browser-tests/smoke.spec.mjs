import {test,expect} from '@playwright/test';
test('desktop match lifecycle, all maps, settings and practice',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await expect(page.locator('h1')).toContainText('NEAR');
 for(let map=0;map<3;map++){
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
