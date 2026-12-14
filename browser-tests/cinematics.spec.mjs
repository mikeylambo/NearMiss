import {test,expect,openSetup} from './helpers.mjs';
// Broadcast fly-in, near-miss bullet time, match finale and the arena audio: the flows added for the second playtest.
const N=(page,fn)=>page.evaluate(fn);
// The smoke suite turns the cinematics off; this suite turns them back on.
test.beforeEach(async({page})=>{await page.addInitScript(()=>{window.__NM_NO_INTRO=false;window.__NM_NO_FINALE=false})});
async function startMatch(page){await openSetup(page);await page.locator('#map').selectOption('1');await page.locator('#start').click();await expect.poll(()=>N(page,()=>window.__nearMiss.mode)).toBe('play')}
async function forceWin(page){await N(page,()=>{const s=window.__nearMiss.state;s.score=[s.target-1,0];s.clock=.1})}

test('fly-in holds the match, skips on input, and arena audio loads after the first click',async({page})=>{
 const errors=[],audio=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfinished',r=>{if(r.url().includes('/audio/'))audio.push(r.url())});
 await startMatch(page);
 await expect(page.locator('body')).toHaveAttribute('data-fly','1');
 const held=await N(page,()=>window.__nearMiss.state.time);await page.waitForTimeout(400);expect(await N(page,()=>window.__nearMiss.state.time)).toBe(held);
 await page.keyboard.press('Shift');
 await expect(page.locator('body')).not.toHaveAttribute('data-fly','1',{timeout:15000});
 await expect.poll(()=>N(page,()=>window.__nearMiss.state.time),{timeout:20000}).toBeGreaterThan(held);
 await expect.poll(()=>audio.filter(u=>u.includes('/crowd/')).length,{timeout:20000}).toBeGreaterThan(5);
 expect(errors).toEqual([]);
});

test('pausing during bullet time and resuming is clean',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await startMatch(page);await page.keyboard.press('Shift');await expect(page.locator('body')).not.toHaveAttribute('data-fly','1',{timeout:15000});
 await N(page,()=>{const s=window.__nearMiss.state,p=s.player;s.slow=1.05;s.events.push({type:'near',label:'PERFECT EVADE',points:300,x:p.x+.6,y:1.2,z:p.z})});
 await page.waitForTimeout(150);await page.keyboard.press('Escape');await expect(page.locator('#resume')).toBeVisible();
 await page.locator('#resume').click();await expect.poll(()=>N(page,()=>window.__nearMiss.mode)).toBe('play');
 expect(errors).toEqual([]);
});

test('match finale plays, skips to results, and a rematch starts cleanly',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await startMatch(page);await page.keyboard.press('Shift');await expect(page.locator('body')).not.toHaveAttribute('data-fly','1',{timeout:15000});
 await forceWin(page);
 await expect.poll(()=>N(page,()=>window.__nearMiss.finale),{timeout:20000}).toBe('freeze');
 await expect(page.locator('#finaleBanner')).toBeVisible();await expect(page.locator('#finaleBanner strong')).toHaveText('VICTORY');
 await expect(page.locator('#overlay')).toBeHidden();
 await page.waitForTimeout(900);await page.keyboard.press('Enter');
 await expect.poll(()=>N(page,()=>window.__nearMiss.finale)).toBe(null);
 await expect(page.locator('#overlay')).toBeVisible();await expect(page.locator('body')).not.toHaveAttribute('data-finale','1');
 await page.locator('#start').click();await expect.poll(()=>N(page,()=>window.__nearMiss.mode)).toBe('play');
 expect(await N(page,()=>window.__nearMiss.state.ended)).toBe(false);
 expect(errors).toEqual([]);
});

test('leaving to the menu from the finale replay restores the scene',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await startMatch(page);await page.keyboard.press('Shift');await expect(page.locator('body')).not.toHaveAttribute('data-fly','1',{timeout:15000});
 await expect.poll(()=>N(page,()=>window.__nearMiss.state.time),{timeout:20000}).toBeGreaterThan(.4);
 await N(page,()=>{const W=window.__nearMiss,s=W.state,a=s.player;W.recorder.event({type:'highlight',kind:'decisive',actor:a.id,team:a.team,x:a.x,y:a.y,z:a.z},s)});
 await expect.poll(()=>N(page,()=>{const W=window.__nearMiss;return W.state.time-(W.recorder.pending?.time??-9)}),{timeout:60000}).toBeGreaterThan(1.3);
 await forceWin(page);
 await expect.poll(()=>N(page,()=>window.__nearMiss.finale),{timeout:60000}).toBe('replay');
 await expect(page.locator('#replayBug')).toBeVisible();
 await page.keyboard.press('Escape');
 await expect.poll(()=>N(page,()=>window.__nearMiss.finale)).toBe(null);
 await expect(page.locator('#replayHud')).toBeHidden();await expect(page.locator('#overlay')).toBeVisible();
 await page.locator('#menu').click().catch(()=>{});
 expect(errors).toEqual([]);
});

test('watch mode: freeze and replay only, then the results card counts into the next match; input keeps the results',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await openSetup(page);await page.locator('#map').selectOption('1');await page.locator('#watch').click();
 await expect.poll(()=>N(page,()=>window.__nearMiss.mode)).toBe('play');
 await page.keyboard.press('Shift');await expect(page.locator('body')).not.toHaveAttribute('data-fly','1',{timeout:15000});
 const phases=[];
 const first=await N(page,()=>window.__nearMiss.state.time);
 await N(page,()=>{const s=window.__nearMiss.state;s.score=[s.target-1,0];s.clock=.1;s.actors.filter(a=>a.team===1).forEach(a=>{a.eliminated=false})});
 await page.evaluate(()=>{window.__phases=[];setInterval(()=>{const f=window.__nearMiss.finale;if(f&&window.__phases.at(-1)!==f)window.__phases.push(f)},50)});
 await expect.poll(()=>N(page,()=>window.__nearMiss.mode),{timeout:60000}).toBe('end');
 await expect(page.locator('#start')).toHaveText(/WATCH AGAIN · \d/,{timeout:60000});
 expect(await page.evaluate(()=>window.__phases)).not.toContain('celebrate');
 // input cancels the countdown and keeps the results up
 await page.waitForTimeout(700);await page.keyboard.press('Shift');
 await expect(page.locator('#start')).toHaveText('WATCH AGAIN');
 await page.waitForTimeout(7000);expect(await N(page,()=>window.__nearMiss.mode)).toBe('end');
 expect(errors).toEqual([]);
});

test('watch mode: untouched results card rolls into a fresh match',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await openSetup(page);await page.locator('#map').selectOption('1');await page.locator('#watch').click();
 await expect.poll(()=>N(page,()=>window.__nearMiss.mode)).toBe('play');
 await page.keyboard.press('Shift');await expect(page.locator('body')).not.toHaveAttribute('data-fly','1',{timeout:15000});
 await N(page,()=>{window.__firstState=window.__nearMiss.state;const s=window.__nearMiss.state;s.score=[s.target-1,0];s.clock=.1});
 await expect.poll(()=>N(page,()=>window.__nearMiss.mode),{timeout:60000}).toBe('end');
 await expect.poll(()=>N(page,()=>window.__nearMiss.mode),{timeout:60000}).toBe('play');
 expect(await N(page,()=>window.__nearMiss.state!==window.__firstState&&!window.__nearMiss.state.ended&&window.__nearMiss.state.spectator)).toBe(true);
 expect(errors).toEqual([]);
});
