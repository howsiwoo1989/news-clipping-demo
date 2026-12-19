import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installPrintSpy,capturePrint,closePrint,savePrintArtifact} from './print-helper.mjs';
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:1440,height:1100}});await installPrintSpy(page);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const failed={id:'failed-original',title:'반도체 원문 추출 실패 검증 기사',subtitle:'',body:'',source:'테크 인사이트',date:'2026-12-18',category:'반도체',url:'https://www.tech.example/news/articleView.html?idxno=123',selected:true,duplicates:[],extractionStatus:'failed',extractionCode:'http_403',extractionError:'언론사가 원문 접근을 차단했습니다 (403).'};
 const success={...failed,id:'ok-original',title:'반도체 본문 추출에 성공한 기사',body:'원문 페이지에서 추출한 첫 번째 문단입니다.\n\n마지막 문단도 누락 없이 유지합니다.',subtitle:'서로 다른 부제목',extractionStatus:'ok',extractionError:undefined,selected:false};
 await page.route('**/api/collect',route=>route.fulfill({json:{articles:[failed,success],statuses:[{source:'테크 인사이트',status:'ok',count:2,extracted:1,failed:1}],extraction:{ok:1,failed:1}}}));
 await page.goto('http://localhost:3000');await page.getByRole('button',{name:'샘플 모드',exact:true}).click();await page.getByRole('button',{name:'데모 프리셋 불러오기',exact:true}).click();await page.getByText('본문 추출 실패',{exact:true}).waitFor();
 const card=page.locator('.article-card').first();assert.equal(await card.getByRole('link',{name:'원문 열기',exact:true}).first().getAttribute('href'),failed.url);assert.ok(await card.getByRole('button',{name:'본문 붙여넣기'}).isVisible());
 let frame=page.frames().find(f=>f!==page.mainFrame());await frame.waitForFunction('window.__ready === true');assert.ok((await frame.locator('body').innerText()).includes('본문 추출 실패:'));
 await card.getByRole('button',{name:'본문 붙여넣기'}).click();const editor=page.getByRole('dialog');await editor.waitFor();assert.equal(await editor.locator('textarea').inputValue(),'');
 const pasted='복사한 본문을 붙여넣은 첫 문단입니다.\n\n두 번째 문단에는 반도체 레이저 장비 소식을 적었습니다.';
 await editor.locator('textarea').fill(pasted);await page.getByRole('button',{name:'편집 완료'}).click();await card.getByText('직접 입력한 본문 · 미리보기 반영됨').waitFor();
 frame=page.frames().find(f=>f!==page.mainFrame());await frame.waitForFunction('window.__ready === true');assert.ok((await frame.locator('body').innerText()).includes('복사한 본문을 붙여넣은 첫 문단입니다.'));
 const printed=await capturePrint(page);assert.ok(printed.call.text.includes(pasted.split('\n')[0]));fs.mkdirSync('test-results',{recursive:true});await savePrintArtifact(browser,printed.frame,'test-results/manual-body.pdf');await closePrint(page,printed.frame,printed.previousTitle);
 await page.reload();await page.locator('.article-card').first().getByText('직접 입력한 본문 · 미리보기 반영됨').waitFor();
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);console.log('PASS: extraction badges, fallback links, paste edit, preview, browser print and PDF artifact, persistence, mobile');
}finally{await browser.close()}
