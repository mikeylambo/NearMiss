import {test as base,expect} from '@playwright/test';
export {expect};
// Skip the first-run setup modal so tests start on the real main menu.
export const seedOnboarding=()=>{window.__NM_LITE=true;window.__NM_NO_INTRO=true;window.__NM_NO_FINALE=true;try{localStorage.setItem('near-miss-onboard',JSON.stringify({setup:true,coached:true,device:'kbm'}))}catch{}};
export const test=base.extend({page:async({page},use)=>{await page.addInitScript(seedOnboarding);await use(page)}});
// Navigation that follows the real menu flow (home -> setup / lab / settings).
export const home=async(page,url='/')=>{await page.goto(url);await expect(page.locator('#homeMenu')).toBeVisible()};
export const goSetup=async(page,tap=false)=>{const b=page.locator('#homeMenu [data-go=setup]');await (tap?b.tap():b.click());await expect(page.locator('#start')).toBeVisible()};
export const openSetup=async(page,url='/')=>{await home(page,url);await goSetup(page)};
export const openAdvanced=async page=>{await page.locator('#matchAdv').evaluate(e=>{e.open=true})};
export const goSettings=async page=>{await page.locator('#homeMenu [data-go=settings]').click();await expect(page.locator('#quality')).toBeVisible()};
export const startLab=async(page,preset)=>{await page.locator('#homeMenu [data-go=lab]').click();if(preset)await page.locator(`#labCards button[data-v=${preset}]`).click();await page.locator('#labStart').click()};
