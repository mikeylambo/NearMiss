import {test,expect,home,goSettings} from './helpers.mjs';
// Title gate, spectate setup, drill court choice and soundtrack controls.
const N=(page,fn)=>page.evaluate(fn);

test('title holds until athletes load, and the key that leaves it does not start a match',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.__NM_TITLE=true});await page.goto('/');
 await expect(page.locator('#bootGo')).toBeVisible({timeout:60000});
 await page.keyboard.press('Enter');
 await expect(page.locator('#boot')).toHaveClass(/done/);
 await expect(page.locator('#homeMenu')).toBeVisible();expect(await N(page,()=>window.__nearMiss.mode)).toBe('menu');
 expect(errors).toEqual([]);
});

test('spectate opens full match setup and watches with the chosen settings',async({page})=>{
 await home(page);await page.locator('#homeSpectate').click();
 await expect(page.locator('#screenTitle')).toHaveText('Spectate');
 await expect(page.locator('#start')).toBeHidden();
 await page.locator('#map').selectOption('2');await page.locator('#size').selectOption('2');
 await page.locator('#watch').click();
 await expect.poll(()=>N(page,()=>[window.__nearMiss.state.spectator,window.__nearMiss.state.mapIndex,window.__nearMiss.state.size])).toEqual([true,2,2]);
});

test('open drills let you pick the court and fixed drills say why they cannot',async({page})=>{
 await home(page);await page.locator('#homeMenu [data-go=lab]').click();
 await page.locator('#labCards button[data-v=free]').click();await expect(page.locator('#labCourt')).toBeEnabled();
 await page.locator('#labCards button[data-v=aerial]').click();await expect(page.locator('#labCourt')).toBeDisabled();
 await expect(page.locator('#labCourtNote')).not.toBeEmpty();
 await page.locator('#labCards button[data-v=free]').click();await page.locator('#labCourt').selectOption('3');
 await page.locator('#labStart').click();
 await expect.poll(()=>N(page,()=>window.__nearMiss.state.mapIndex)).toBe(3);
});

test('soundtrack choice is offered and remembered',async({page})=>{
 await home(page);await goSettings(page);
 await page.locator('#musicTrack').selectOption('off');await expect(page.locator('#musicNow')).toHaveText('Music is off');
 await page.reload();await expect(page.locator('#homeMenu')).toBeVisible();await goSettings(page);
 await expect(page.locator('#musicTrack')).toHaveValue('off');
});
