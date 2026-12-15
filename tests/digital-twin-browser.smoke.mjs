import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base=process.env.BNT_TEST_BASE||'http://127.0.0.1:8080';
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
page.setDefaultTimeout(20000);
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 const begin=Date.now();
 await page.goto(base+'/digital-twin?quality=fast&debug3d=1',{waitUntil:'domcontentloaded',timeout:60000});
 await page.locator('#dt-loading').waitFor({state:'hidden',timeout:90000});
 assert.equal(await page.locator('#dt-scene-error').isVisible(),false,'3D initialization');
 assert.equal(await page.locator('#dt-viewport canvas').count(),1,'WebGL canvas');
 console.log('Cold page to initialized canvas, software renderer ms:',Date.now()-begin);
 await page.locator('#dt-command-panel > summary').click();
 async function command(text){await page.locator('#dt-command-input').fill(text);await page.locator('#dt-command-form button[type=submit]').click();}
 await command('Покажи резервуар 16');
 await page.waitForFunction(()=>document.querySelector('#dt-viewport').dataset.selectedId==='r-16');
 await command('Покажи температуру');
 await page.locator('.dt3-industrial-detail').waitFor({state:'visible'});
 assert.equal(await page.locator('.dt3-industrial-detail table').first().locator('tbody tr').count(),8,'Eight temperature readings');
 await page.locator('#dt-command-panel > summary').click();
 await page.locator('[data-dt-scenario="water"]').click();
 await page.waitForFunction(()=>document.querySelector('.dt3-industrial-summary')?.textContent.includes('Рост воды'),{},{timeout:25000});
 await page.waitForFunction(()=>!document.querySelector('[data-dt-scenario="offline"]')?.disabled,{},{timeout:25000});
 const before=await page.locator('[data-dt-sample-time]').innerText();
 await page.locator('[data-dt-scenario="offline"]').click();
 assert.match(await page.locator('.dt3-industrial-summary').innerText(),/Нет связи/);
 assert.equal(await page.locator('[data-dt-sample-time]').innerText(),before,'Last sample timestamp preserved');
 assert.equal(await page.locator('#dt-fill').isDisabled(),true,'Stale fill cannot be edited');
 await page.locator('[data-dt-scenario="reset"]').click();
 assert.equal(await page.locator('#dt-fill').isDisabled(),false);
 assert.match(await page.locator('.dt3-industrial-summary').innerText(),/Симуляция/);
 await page.locator('#dt-command-panel > summary').click();
 await command('Покажи насос 101');
 await page.waitForFunction(()=>document.querySelector('#dt-viewport').dataset.selectedId==='pump101');
 await command('Верни общий вид');
 await page.waitForFunction(()=>document.querySelector('#dt-viewport').dataset.selectedId==='terminal');
 await command('Запусти насос 101');
 assert.match(await page.locator('#dt-command-result').innerText(),/не поддерживается/);
 assert.deepEqual(errors,[],'No uncaught browser errors');
 console.log('BNT browser smoke: scene, navigation, eight sensors, water scenario, offline timestamp, reset, read-only commands passed.');
}finally{await browser.close();}
