import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {installPrintSpy,capturePrint,closePrint} from './print-helper.mjs';

const browser=await chromium.launch();
try{
 const page=await browser.newPage();await installPrintSpy(page);
 await page.addInitScript(()=>localStorage.setItem('insightclip-demo-workspace-v1',JSON.stringify({articles:[],date:'2026-12-18'})));
 await page.goto(process.env.TEST_URL||'http://localhost:3000');
 const end=page.getByLabel('종료일',{exact:true}),issue=page.getByLabel('발행일',{exact:true});
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('insightclip-demo-workspace-v1')).date===document.querySelector('[aria-label="종료일"]').value);
 assert.equal(await issue.inputValue(),await end.inputValue(),'stale saved issue date must follow current period');
 await page.getByLabel('시작일',{exact:true}).fill('2026-12-01');
 await end.fill('2026-12-17');assert.equal(await issue.inputValue(),'2026-12-17');
 await page.getByRole('button',{name:'샘플 모드',exact:true}).click();
 await page.getByRole('button',{name:'데모 프리셋 불러오기',exact:true}).click();
 await page.locator('.article-card').first().waitFor();
 await end.fill('2026-12-19');assert.equal(await issue.inputValue(),'2026-12-19');
 const preview=await page.locator('.preview-frame').elementHandle();const frame=await preview.contentFrame();
 await frame.waitForFunction(()=>window.__ready===true&&document.querySelector('.date time')?.textContent==='2026.12.19');
 await issue.fill('2026-12-16');assert.equal(await issue.inputValue(),'2026-12-16');
 await page.getByRole('button',{name:'데모 프리셋 불러오기',exact:true}).click();
 await page.getByRole('button',{name:'데모 프리셋 불러오기',exact:true}).waitFor();
 assert.equal(await issue.inputValue(),'2026-12-19','successful collection resets manual issue date to period end');
 const printed=await capturePrint(page);
 assert.equal(printed.call.title,'News Clipping_20261219');
 assert.equal(await printed.frame.locator('.date time').innerText(),'2026.12.19');
 await closePrint(page,printed.frame,printed.previousTitle);
 console.log('PASS: restored date, period changes, manual edits, collection, preview and PDF filename/date');
}finally{await browser.close()}
