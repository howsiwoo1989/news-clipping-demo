import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const artifacts=path.join(os.tmpdir(),'insightclip-newsroom-review');fs.mkdirSync(artifacts,{recursive:true});
import {installPrintSpy,capturePrint,closePrint,savePrintArtifact} from './print-helper.mjs';

const base=process.env.TEST_URL||'http://localhost:3000';
const browser=await chromium.launch();
try{
 const page=await browser.newPage();
 await installPrintSpy(page);
 const pdfRequests=[];
 page.on('request',r=>{if(r.url().includes('/api/pdf'))pdfRequests.push(r.url())});
 await page.goto(base);
 assert.equal(await page.locator('.primary.download').isDisabled(),false);
 if(await page.locator('[aria-controls=sample-filters]').getAttribute('aria-expanded')==='false')await page.getByRole('button',{name:'샘플 필터'}).click();
 await page.getByRole('button',{name:'데모 프리셋 불러오기',exact:true}).click();
 await page.locator('.article-card').first().waitFor();
 await page.getByLabel('발행일',{exact:true}).fill('2026-12-19');
 assert.ok((await page.locator('.print-help').first().innerText()).includes("대상을 'PDF로 저장'"));
 const printed=await capturePrint(page);
 assert.equal(printed.call.title,'News Clipping_20261219');
 assert.ok(printed.call.text.includes('발행일:'));
 assert.ok(!printed.call.text.includes('기사 수집'));
 assert.equal(await printed.frame.locator('.head').count(),1);
 await printed.frame.evaluate(()=>{
  const control=document.createElement('div');control.className='print:hidden';control.textContent='출력 금지';document.body.append(control);
 });
 await page.emulateMedia({media:'print'});
 assert.equal(await printed.frame.locator('[class="print:hidden"]').evaluate(el=>getComputedStyle(el).display),'none');
 assert.equal(await printed.frame.locator('.page').first().evaluate(el=>getComputedStyle(el).printColorAdjust),'exact');
 assert.equal(await printed.frame.locator('h2').first().evaluate(el=>getComputedStyle(el).breakAfter),'avoid');
 await page.emulateMedia({media:'screen'});

 await savePrintArtifact(browser,printed.frame,path.join(artifacts,'browser-print.pdf'));
 await closePrint(page,printed.frame,printed.previousTitle);
 // Closing/cancelling printing must permit a new print with the latest content,
 // including when the visual preview has been collapsed.
 await page.setViewportSize({width:390,height:844});await page.getByRole('tab',{name:/편집/}).click();
 await page.getByLabel('표시된 기사 전체 선택').check();
 await page.getByLabel('표시된 기사 전체 선택').uncheck();
 await page.locator('.article-check').first().check();
 const next=await capturePrint(page,page.locator('.primary.download'));
 assert.equal(await next.frame.locator('#pages h2').count(),1);
 await closePrint(page,next.frame,next.previousTitle);
 assert.deepEqual(pdfRequests,[]);
 assert.equal((await page.request.post(base+'/api/pdf',{data:{}})).status(),404);
 console.log('PASS: browser print, filename, date, print-only document, exact colors, A4 pages, cancel/reprint, collapsed preview, no PDF API');
}finally{await browser.close()}
