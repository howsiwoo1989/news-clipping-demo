import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const artifacts=path.join(os.tmpdir(),'insightclip-newsroom-review');
fs.mkdirSync(artifacts,{recursive:true});
const browser=await chromium.launch();
try{
 for(const width of [1440,390,850]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.goto(process.env.TEST_URL||'http://localhost:3000');
  await page.addInitScript(()=>{
   const articles=Array.from({length:40},(_,i)=>({id:`sort-${i}`,title:`반도체 테스트 기사 ${i}`,subtitle:'정렬과 선택 검증',body:'반도체 기사 본문입니다.',source:'테스트',date:i===0?'bad':i===1?'2026-12-24':'2026-01-01',category:'반도체',url:'',selected:i<2,sample:true,duplicates:[]}));
   localStorage.setItem('insightclip-demo-workspace-v1',JSON.stringify({articles,collectedTerms:['반도체']}));
  });
  await page.reload();await page.locator('.article-card').first().waitFor();
  await page.waitForFunction(()=>document.querySelectorAll('.article-card').length===40,null,{timeout:15000});
  const first=()=>page.locator('.article-card h3').first().innerText();
  assert.equal(await first(),'반도체 테스트 기사 1');
  await page.getByLabel('기사 정렬').selectOption('original');assert.equal(await first(),'반도체 테스트 기사 0');
  await page.getByLabel('기사 정렬').selectOption('newest');
  await page.locator('.article-card').nth(30).scrollIntoViewIfNeeded();
  const bar=await page.locator('.selected-summary').boundingBox();assert.ok(bar.y>=-1&&bar.y<100,JSON.stringify(bar));
  await page.locator('.selected-summary button').click();assert.equal(await page.locator('.article-card').count(),2);
  await page.getByLabel('기사 검색').fill('no-match');assert.equal(await page.locator('.article-card').count(),2);
  await page.locator('.article-check').first().click();
  await page.waitForFunction(()=>document.querySelectorAll('.article-card').length===1,null,{timeout:5000});
  assert.match(await page.locator('.selection-count').innerText(),/^1개/);
  await page.locator('.selection-count').click();assert.equal(await page.locator('.article-card').count(),0);
  await page.getByLabel('기사 검색').fill('');assert.equal(await page.locator('.article-card').count(),40);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  if(width<=850){await page.getByRole('tab',{name:/미리보기/}).click();assert.equal(await page.locator('.articles-panel').isVisible(),false)}
  const frame=page.frames().find(f=>f!==page.mainFrame());await frame.waitForFunction(()=>window.__ready===true);
  assert.equal(await frame.evaluate(()=>[...document.querySelectorAll('.content')].some(c=>c.scrollHeight>c.clientHeight+1)),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.locator('.toolbar-selection').click();
  assert.equal(await page.locator('.articles-panel').isVisible(),true);
  assert.equal(await page.locator('.article-card').count(),1);
  assert.equal(await page.locator('#sample-filters').isVisible(),false);
  const selectedCard=await page.locator('.article-card').boundingBox();
  assert.ok(selectedCard.y<850,JSON.stringify(selectedCard));
  await page.screenshot({path:path.join(artifacts,`selection-${width}.png`)});
  await page.close();console.log(`PASS list controls, sticky selection, deselection, A4 and overflow: ${width}px`);
 }
}finally{await browser.close()}
