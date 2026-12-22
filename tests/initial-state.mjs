import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 const page=await browser.newPage();let calls=0;const external=[];page.on('request',r=>{if(r.url().endsWith('/api/collect'))calls++;if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(process.env.TEST_URL||'http://localhost:3000').origin)external.push(r.url())});
 await page.goto(process.env.TEST_URL||'http://localhost:3000');await page.locator('.article-card').first().waitFor();await page.waitForFunction(()=>localStorage.getItem('insightclip-demo-workspace-v1'));
 assert.equal(await page.locator('.article-card').count(),4);assert.equal(calls,0);assert.equal(await page.locator('.primary.download').isDisabled(),false);assert.ok((await page.getByRole('note').innerText()).includes('포트폴리오용 데모 환경입니다.'));
 if(await page.locator('[aria-controls=sample-filters]').getAttribute('aria-expanded')==='false')await page.getByRole('button',{name:'샘플 필터'}).click();await page.getByRole('button',{name:'데모 프리셋 불러오기',exact:true}).click();await page.getByRole('region',{name:'기사 목록 출처'}).waitFor();assert.equal(calls,1);
 await page.reload();await page.getByRole('heading',{name:'저장된 작업'}).waitFor();assert.equal(await page.locator('.article-card').count(),4);assert.equal(calls,1);assert.deepEqual(external,[]);
 await page.emulateMedia({media:'print'});assert.equal(await page.locator('.demo-banner').evaluate(el=>getComputedStyle(el).display),'none');
 console.log('PASS: immediate samples, no initial API or external requests, restore, demo banner hidden in print');
}finally{await browser.close()}
