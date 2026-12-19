import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 const page=await browser.newPage();const rows=Array.from({length:350},(_,i)=>({id:`old-${i}`,title:i%10===0?`반도체 장비 투자 ${i}`:`다른 산업 기사 ${i}`,subtitle:'',body:'생산 장비 투자에 관한 소식입니다.',category:i%10===0?'반도체':['디스플레이','이차전지','로봇'][i%3],source:'테크 인사이트',date:'2026-12-18',url:'',selected:false,duplicates:[]}));
 await page.addInitScript(rows=>localStorage.setItem('insightclip-demo-workspace-v1',JSON.stringify({articles:rows,date:'2026-12-18',mode:'live',terms:['반도체'],collectedTerms:['반도체']})),rows);
 await page.goto('http://localhost:3000');await page.locator('.article-card').first().waitFor();assert.equal(await page.locator('.article-card').count(),35);assert.equal(await page.locator('.category-tabs button').count(),2);assert.ok((await page.locator('.category-tabs').innerText()).includes('전체'));assert.equal(await page.locator('.keyword-evidence').count(),35);assert.equal(await page.locator('.category-tabs').getByRole('button',{name:/디스플레이|이차전지|로봇/}).count(),0);
 const card=page.locator('.article-card').first();await card.getByRole('button',{name:'편집',exact:true}).click();await page.getByRole('dialog').locator('input').first().fill('PDF용으로 편집한 제목');await page.getByRole('button',{name:'편집 완료'}).click();assert.equal(await page.locator('.article-card').count(),35);
 console.log('PASS: legacy 350 results -> 35 matching articles, category counts, keyword evidence, edit retention');
}finally{await browser.close()}
