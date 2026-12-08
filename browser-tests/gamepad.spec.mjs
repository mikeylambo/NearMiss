import {test as base,expect} from '@playwright/test';
import {test,home} from './helpers.mjs';

// A scriptable standard-mapping pad: window.__pad.tap(index) presses and releases one button.
const fakePad=()=>{
 const buttons=Array.from({length:17},()=>({pressed:false,value:0}));
 const pad={id:'054c DualSense',connected:true,mapping:'standard',index:0,axes:[0,0,0,0],buttons};
 navigator.getGamepads=()=>[pad];
 window.__pad={async tap(i){buttons[i].pressed=true;await new Promise(r=>setTimeout(r,350));buttons[i].pressed=false;await new Promise(r=>setTimeout(r,350))}};
};
const tap=(page,i)=>page.evaluate(i=>window.__pad.tap(i),i);

base('Quick Setup is fully drivable by D-pad',async({page})=>{
 await page.addInitScript(()=>{window.__NM_LITE=true;window.__NM_NO_INTRO=true});await page.addInitScript(fakePad);
 await page.goto('/');await expect(page.locator('#firstRun')).toBeVisible();
 await tap(page,13);await expect(page.locator('#firstRun .padfocus')).toHaveCount(1);
 const first=await page.evaluate(()=>document.activeElement.textContent);
 await tap(page,12);await tap(page,12);await tap(page,12);
 expect(await page.evaluate(()=>document.activeElement.textContent)).not.toBe(first);
 await tap(page,15);await tap(page,0);
 await expect(page.locator('#frDevice [aria-checked=true]')).toHaveCount(1);
 for(let i=0;i<4;i++)await tap(page,13);await tap(page,14);await tap(page,0);
 await expect(page.locator('#firstRun')).toBeHidden();
});

test('pad can skip a step, continue past the Focus card and choose on the final card',async({page})=>{
 await page.addInitScript(fakePad);await home(page);
 await page.locator('#homeTutorial').click();await expect(page.locator('#tutorialCard')).toBeVisible();
 await tap(page,8);await expect(page.locator('#tcStep')).toContainText('STEP 2');
 for(let guard=0;guard<24&&!await page.locator('#tcNext').isVisible();guard++)await tap(page,8);
 const before=await page.locator('#tcStep').textContent();
 await tap(page,0);await expect(page.locator('#tcStep')).not.toHaveText(before);
 for(let guard=0;guard<24&&!await page.locator('#tcMatch').isVisible();guard++){await tap(page,await page.locator('#tcNext').isVisible()?0:8)}
 await expect(page.locator('#tcMatch')).toBeVisible();
 await tap(page,15);await tap(page,0);await expect(page.locator('#homeMenu')).toBeVisible();
});
