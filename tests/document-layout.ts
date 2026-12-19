import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {documentHtml} from '../lib/document';
import {withoutByline} from '../lib/article-text';
import {DEFAULT_KEYWORDS} from '../lib/preferences';
import {keywords, type Article} from '../lib/data';
assert.deepEqual(DEFAULT_KEYWORDS,keywords);
assert.equal(withoutByline('[서울=홍길동 기자] 첫 문장입니다.\n홍길동 기자 news@example.com'),'첫 문장입니다.');
const browser=await chromium.launch();
try {
 const page=await browser.newPage();
 const paragraphs=Array.from({length:50},(_,i)=>`문단 ${i+1}. 가상 자동차 제조사와 배터리 기업의 합작사가 부품 조달처에 변화를 줬다. `.repeat(3));
 const article={id:'test',title:'가상 합작사, 배터리 핵심부품 채택',subtitle:'가상 장비 기업과 공급계약 체결',body:'[서울=홍길동 기자] '+paragraphs.join('\n\n')+'\n홍길동 기자 news@example.com',date:'2026-12-17',source:'산업 브리프',selected:true,category:'이차전지',url:'',duplicates:[]} as Article;
 await page.setContent(documentHtml([article],'2026-12-18'));
 await page.waitForFunction('window.__ready === true');
 assert.ok(await page.locator('.page').count()>1);
 assert.equal(await page.locator('.head').count(),1);
 assert.equal(await page.locator('h2').count(),1);
 const text=await page.locator('#pages').innerText();assert.ok(!text.includes('홍길동'));assert.ok(!text.includes('(계속)'));
 for(let i=1;i<=50;i++)assert.ok(text.includes(`문단 ${i}.`));
 assert.equal(await page.locator('.content').evaluateAll(nodes=>nodes.every(n=>n.scrollHeight<=n.clientHeight+1)),true);
 const pageCount=await page.locator('.page').count();
 await page.emulateMedia({media:'print'});
 const pdf=await page.pdf({path:'test-results/updated-clipping.pdf',preferCSSPageSize:true,printBackground:true});
 assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,pageCount);
 await page.emulateMedia({media:'screen'});
 await page.locator('.page').first().screenshot({path:'test-results/updated-clipping.png'});
 console.log('PASS: all default keywords, byline removal, multi-page content, single header/title, no overflow');
}finally{await browser.close()}
