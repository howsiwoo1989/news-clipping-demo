import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://localhost:3000');await page.locator('.selected-keywords').waitFor();
 const open=()=>page.getByRole('button',{name:'관심 키워드',exact:true}).click();
 await open();let dialog=page.getByRole('dialog');await dialog.getByRole('button',{name:'선택 해제',exact:true}).click();await dialog.getByPlaceholder('직접 키워드 입력').fill('초정밀 맞춤센서');await dialog.getByRole('button',{name:'추가',exact:true}).click();await dialog.getByRole('button',{name:'설정 적용'}).click();
 assert.ok(await page.locator('.selected-keywords').getByText('초정밀 맞춤센서',{exact:true}).isVisible());assert.ok(await page.getByText('키워드 변경됨 · 기사 수집을 누르면 적용됩니다.').isVisible());
 await page.reload();await open();dialog=page.getByRole('dialog');assert.equal(await dialog.locator('input[type=checkbox]:checked').count(),35);assert.equal(await dialog.getByRole('checkbox',{name:'초정밀 맞춤센서',exact:true}).isChecked(),true);
 await dialog.getByRole('checkbox',{name:'초정밀 맞춤센서',exact:true}).uncheck();await dialog.getByRole('button',{name:'설정 적용'}).click();await page.reload();await open();dialog=page.getByRole('dialog');assert.equal(await dialog.locator('input[type=checkbox]:checked').count(),35);assert.ok(await dialog.getByRole('checkbox',{name:'초정밀 맞춤센서',exact:true}).isVisible());
 await dialog.getByRole('button',{name:'선택 해제',exact:true}).click();await dialog.getByRole('checkbox',{name:'초정밀 맞춤센서',exact:true}).check();await dialog.getByRole('button',{name:'설정 적용'}).click();
 let submitted;await page.route('**/api/collect',async route=>{submitted=route.request().postDataJSON();await route.fulfill({json:{articles:[],statuses:[{source:'테크 인사이트',status:'ok',count:0}]}})});
 await page.getByRole('button',{name:'데모 프리셋 불러오기',exact:true}).click();await page.getByRole('status').filter({hasText:'0개 기사 후보 수집'}).waitFor();assert.deepEqual(submitted.keywords,['초정밀 맞춤센서']);assert.equal(await page.locator('.keywords-pending').count(),0);
 await page.reload();await page.locator('.selected-keywords').getByText('초정밀 맞춤센서',{exact:true}).waitFor();assert.equal(await page.locator('.keywords-pending').count(),1);
 assert.deepEqual(errors,[]);console.log('PASS: custom keywords, all-default selection on revisit, custom keyword persistence, exact API keywords, collection status');
}finally{await browser.close()}
