import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {installPrintSpy,capturePrint,closePrint,savePrintArtifact} from './print-helper.mjs';

const artifacts=path.join(os.tmpdir(),'insightclip-newsroom-review');
fs.mkdirSync(artifacts,{recursive:true});
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:1440,height:1100}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await installPrintSpy(page);
 await page.goto(process.env.TEST_URL||'http://localhost:3218');
 await page.locator('.article-card').first().waitFor();
 await page.frameLocator('.preview-frame').locator('.page').first().waitFor();
 const proof=()=>page.frames().find(f=>f!==page.mainFrame()&&f.url()==='about:srcdoc');
 await proof().waitForFunction('window.__ready === true');
 const initialPages=await proof().locator('.page').count();
 await page.waitForFunction(count=>document.querySelector('.preview-tools')?.textContent.includes(`${count}페이지`),initialPages);
 assert.equal(await page.locator('.sidebar').count(),0);
 assert.equal(await page.locator('.article-card').count(),4);
 assert.equal(await page.locator('.toolbar-date').count(),1);
 const filterToggle=page.getByRole('button',{name:'샘플 필터'});
 assert.equal(await filterToggle.getAttribute('aria-expanded'),'true');
 assert.equal(await page.locator('#sample-filters').isVisible(),true);
 assert.equal(await page.locator('.studio-toolbar [aria-controls=sample-filters]').count(),0);
 await filterToggle.click();
 assert.equal(await page.locator('#sample-filters').isVisible(),false);
 await filterToggle.click();
 await page.screenshot({path:path.join(artifacts,'newsroom-desktop.png'),fullPage:true});
 const first=await page.locator('.article-card h3').first().innerText();
 await page.locator('.article-check').first().uncheck();
 await proof().waitForFunction(title=>window.__ready===true&&!document.body.innerText.includes(title),first);
 await page.locator('.article-check').first().check();
 await page.locator('.article-actions button').filter({hasText:'편집'}).first().click();
 await page.getByRole('dialog').locator('input').first().fill('에디토리얼 실시간 반영 검증');
 await page.getByRole('button',{name:'편집 완료'}).click();
 await proof().waitForFunction(()=>window.__ready===true&&document.body.innerText.includes('에디토리얼 실시간 반영 검증'));
 await page.getByRole('button',{name:/아래로 이동/}).first().click();
 await proof().waitForFunction(()=>window.__ready===true&&document.querySelectorAll('h2')[1]?.textContent==='에디토리얼 실시간 반영 검증');
 await page.getByLabel('기사 검색').fill('에디토리얼 실시간');
 assert.equal(await page.locator('.article-card').count(),1);
 await page.getByLabel('기사 검색').fill('');
 for(const width of [1024,850,768,390,360]){
  await page.setViewportSize({width,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`overflow at ${width}`);
  if(width<=850){
   await page.getByRole('tab',{name:/미리보기/}).click();
   await page.waitForFunction(()=>{const frame=document.querySelector('.frame-holder');return frame&&frame.getBoundingClientRect().width<=document.querySelector('.paper-stage').clientWidth});
   assert.equal(await page.locator('.articles-panel').isVisible(),false);
   assert.equal(await page.locator('.preview-panel').isVisible(),true);
   const ratio=await proof().locator('.page').first().evaluate(el=>el.clientWidth/el.clientHeight);
   assert.ok(Math.abs(ratio-210/297)<.002);
   if(width===390)await page.screenshot({path:path.join(artifacts,'newsroom-mobile-preview.png'),fullPage:true});
   await page.getByRole('tab',{name:/편집/}).click();
   if(width===390)await page.screenshot({path:path.join(artifacts,'newsroom-mobile-edit.png'),fullPage:true});
  }
 }
 // The toolbar can print while the mobile preview panel is hidden.
 const printed=await capturePrint(page,page.locator('.primary.download'));
 assert.ok(printed.call.text.includes('에디토리얼 실시간 반영 검증'));
 await savePrintArtifact(browser,printed.frame,path.join(artifacts,'newsroom-a4.pdf'));
 await page.emulateMedia({media:'print'});
 const printPreview=await browser.newPage({viewport:{width:794,height:1123}});
 await printPreview.setContent((await printed.frame.content()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,''));
 await printPreview.emulateMedia({media:'print'});
 await printPreview.locator('.page').first().screenshot({path:path.join(artifacts,'newsroom-print-preview.png')});
 await printPreview.close();
 assert.equal(await printed.frame.locator('.page').first().evaluate(el=>getComputedStyle(el).breakInside),'avoid');
 await page.emulateMedia({media:'screen'});
 await closePrint(page,printed.frame,printed.previousTitle);
 if(await page.locator('[aria-controls=sample-filters]').getAttribute('aria-expanded')==='false')await page.getByRole('button',{name:'샘플 필터'}).click();
 assert.equal(await page.locator('#sample-filters').isVisible(),true);
 await page.getByRole('button',{name:'데모 프리셋 불러오기',exact:true}).click();
 await page.getByRole('region',{name:'기사 목록 출처'}).waitFor();
 assert.equal(await page.locator('.article-card').count(),4);
 assert.deepEqual(errors,[]);
 console.log('PASS: newsroom split, live selection/edit/order, search, 5 responsive widths, mobile tabs, hidden-preview print and A4 PDF. Artifacts: '+artifacts);
}finally{await browser.close()}
