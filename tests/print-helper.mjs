import assert from 'node:assert/strict';

export async function installPrintSpy(page){
 await page.addInitScript(()=>{
  if(window===window.top)window.__printCalls=[];
  window.print=()=>window.top.__printCalls.push({title:document.title,parentTitle:window.top.document.title,text:document.querySelector('#pages')?.innerText});
 });
}

export async function capturePrint(page,button=page.locator('.preview-export button')){
 const previousTitle=await page.title();
 const count=await page.evaluate(()=>window.__printCalls.length);
 await button.click();
 await page.waitForFunction(count=>window.__printCalls.length>count,count);
 const call=await page.evaluate(()=>window.__printCalls.at(-1));
 assert.equal(call.title,call.parentTitle);
 assert.match(call.title,/^News Clipping_\d{8}$/);
 const printFrame=await page.locator('.print-document-frame').elementHandle();
 return {call,frame:await printFrame.contentFrame(),previousTitle};
}

export async function closePrint(page,frame,previousTitle){
 await frame.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
 await page.waitForFunction(()=>!document.querySelector('.print-document-frame'));
 assert.equal(await page.title(),previousTitle);
}

// Browser automation renders a test artifact only; the app has no PDF server.
export async function savePrintArtifact(browser,frame,path){
 const snapshot=(await frame.content()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
 const output=await browser.newPage();
 try{
  await output.setContent(snapshot);
  await output.evaluate(()=>document.fonts.ready);
  await output.emulateMedia({media:'print'});
  const buffer=await output.pdf({path,preferCSSPageSize:true,printBackground:true});
  assert.equal(buffer.subarray(0,5).toString(),'%PDF-');
  const expected=await output.locator('.page').count();
  const actual=(buffer.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
  assert.equal(actual,expected,'Printed A4 page count differs from preview');
 }finally{await output.close()}
}
