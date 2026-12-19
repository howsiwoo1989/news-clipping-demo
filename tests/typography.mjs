import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}});await page.goto('http://localhost:3000');await page.getByRole('button',{name:'샘플 모드',exact:true}).click();await page.getByRole('button',{name:'데모 프리셋 불러오기',exact:true}).click();await page.locator('.article-card').first().waitFor();
 assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).fontSize),'16px');
 assert.equal(await page.locator('.category-tabs button').first().evaluate(e=>getComputedStyle(e).fontSize),'14px');
 const frame=page.frames().find(f=>f!==page.mainFrame());await frame.waitForFunction('window.__ready === true');
 const sizes=await frame.evaluate(()=>Object.fromEntries(['.head h1','.head h1 small','.article h2','.article p','.subtitle','.source'].map(s=>[s,getComputedStyle(document.querySelector(s)).fontSize])));
 assert.equal(sizes['.head h1'],'32px');assert.equal(sizes['.head h1 small'],'14.6667px');assert.equal(sizes['.article h2'],'24px');for(const s of ['.article p','.subtitle','.source'])assert.ok(Math.abs(parseFloat(sizes[s])-40/3)<.001);
 for(const width of [1440,720,390]){
  await page.setViewportSize({width,height:1000});
  await page.evaluate(()=>document.documentElement.style.fontSize='200%');
  assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).fontSize),'32px');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`overflow at ${width}px`);
  for(const s of ['.primary.download','.collect','.category-tabs button']){
   const clipped=await page.locator(s).evaluateAll(es=>es.some(e=>e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2));assert.equal(clipped,false,`clipped ${s} at ${width}px`);
  }
 }
 await page.screenshot({path:'test-results/text-200-percent.png',fullPage:true});console.log('PASS: document point sizes, site rem fonts, 200% text at desktop/tablet/mobile');
}finally{await browser.close()}
