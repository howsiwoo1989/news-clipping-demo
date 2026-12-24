import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const artifacts=path.join(os.tmpdir(),'insightclip-newsroom-review');fs.mkdirSync(artifacts,{recursive:true});
import {installPrintSpy,capturePrint,closePrint,savePrintArtifact} from './print-helper.mjs';
const base=process.env.TEST_URL||'http://localhost:3000';
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:1440,height:1100}});await installPrintSpy(page);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base);await page.locator('.studio-brand').waitFor();await page.locator('.article-card').first().waitFor();assert.equal(await page.locator('.article-card').count(),4);
 await page.frameLocator('.preview-frame').locator('.page').first().waitFor();
 const frame=page.frames().find(f=>f!==page.mainFrame());await frame.waitForFunction('window.__ready === true');
 const layout=await frame.evaluate(()=>({pages:document.querySelectorAll('.page').length,overflow:[...document.querySelectorAll('.content')].some(c=>c.scrollHeight>c.clientHeight+1),text:document.body.innerText}));assert.ok(layout.pages>=1&&layout.pages<=4,JSON.stringify(layout));assert.equal(layout.overflow,false);assert.ok(layout.text.includes('Daily Industry')&&layout.text.includes('News Clipping'));
 await page.locator('.article-actions button').filter({hasText:'편집'}).first().click();const title=page.getByRole('dialog').locator('input').first();await title.fill('편집 검증 <script> & 안전한 제목');await page.getByRole('button',{name:'편집 완료'}).click();assert.ok(await page.getByRole('button',{name:'편집 검증 <script> & 안전한 제목',exact:true}).isVisible());
 if(await page.locator('[aria-controls=sample-filters]').getAttribute('aria-expanded')==='false')await page.getByRole('button',{name:'샘플 필터'}).click();await page.locator('.filter-select').first().click();assert.equal(await page.getByRole('dialog').locator('input[type=checkbox]').count(),4);await page.getByRole('button',{name:'설정 적용'}).click();
 const printed=await capturePrint(page);await savePrintArtifact(browser,printed.frame,path.join(artifacts,'sample-clipping.pdf'));assert.ok(printed.call.text.includes('편집 검증 <script> & 안전한 제목'));await closePrint(page,printed.frame,printed.previousTitle);
 // Long bodies must continue across pages without clipping or losing paragraphs.
 await page.locator('.article-actions button').filter({hasText:'편집'}).first().click();
 const longBody=Array.from({length:35},(_,i)=>`문단${i}: `+'레이저 장비와 반도체 공정의 정밀도를 확인합니다. '.repeat(12)).join('\n\n');
 await page.getByRole('dialog').locator('textarea').fill(longBody);await page.getByRole('button',{name:'편집 완료'}).click();
 await page.waitForTimeout(250);const longFrame=page.frames().find(f=>f!==page.mainFrame());await longFrame.waitForFunction('window.__ready === true');
 const longLayout=await longFrame.evaluate(()=>({overflow:[...document.querySelectorAll('.content')].some(c=>c.scrollHeight>c.clientHeight+1),text:document.body.innerText}));assert.equal(longLayout.overflow,false);for(let i=0;i<35;i++)assert.ok(longLayout.text.includes(`문단${i}:`));
 await page.locator('.article-actions button').filter({hasText:'편집'}).first().click();await page.getByRole('dialog').locator('textarea').fill('검증을 마친 샘플 기사입니다.\n\n산업 뉴스와 장비 기술 동향을 확인합니다.');await page.getByRole('button',{name:'편집 완료'}).click();
 await page.screenshot({path:path.join(artifacts,'desktop.png'),fullPage:true});
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:path.join(artifacts,'mobile.png'),fullPage:true});
 const invalid=await fetch(base+'/api/collect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({start:'bad',end:'bad'})});assert.equal(invalid.status,400);
 const live=await fetch(base+'/api/collect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({start:'2026-12-01',end:'2026-12-18',mode:'live',sources:['テク'],keywords:['반도체']})});
 assert.equal(live.status,400);
 const demo=await fetch(base+'/api/collect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({start:'2026-12-01',end:'2026-12-18',mode:'live',sources:['테크 인사이트'],keywords:['반도체']})});
 const result=await demo.json();assert.equal(demo.status,200);assert.equal(result.mode,'mock');assert.equal(result.articles.length,1);assert.ok(result.articles.every(a=>a.sample&&a.url===''));assert.ok(result.statuses.every(s=>s.status==='sample'));
 assert.deepEqual(errors,[]);console.log('PASS: editing, 4 fictional sources, pagination, PDF, mobile, API validation and demo-only legacy live requests');
}finally{await browser.close()}
