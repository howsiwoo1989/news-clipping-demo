import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractArticleHtml, enrichArticle, cleanSubtitle } from '../lib/server/extract';
import { decodeLegacyLink, resolveOriginalUrl, parseGoogleRpc } from '../lib/server/resolve';
import { CollectionError, fetchText, createLimiter, publisherUrl, REQUEST_TIMEOUT_MS, USER_AGENT, type Fetcher } from '../lib/server/http';
import { collectSource } from '../lib/server/feeds';
import { mockArticles } from '../lib/data';
import { documentHtml } from '../lib/document';
import { Script } from 'node:vm';

const title='반도체 레이저 장비 투자 확대';
const first='첫 번째 본문입니다. 반도체 장비 제조사가 레이저 가공과 비전 검사 기술 개발을 확대하고 있습니다. 국내 생산기지에 적용할 공정 기술을 검증하고 고객사와 협력합니다.';
const last='마지막 본문입니다. 장비의 정밀도와 처리 속도를 함께 높여 생산 효율을 개선할 계획입니다. 기업은 연구개발과 현지 지원 역량을 강화하고 있습니다.';
const html=`<html><head><title>${title}</title><meta property="og:description" content="${title}"></head><body><nav>홈 광고</nav><h1>${title}</h1><h2 class="sub_title">레이저 정밀 가공과 검사 장비 수요 증가</h2><div id="article-view-content-div"><p>${first}</p><div class="ad">광고 내용</div><div class="related"><p>관련기사 제외</p></div><p>${last}</p><p>홍길동 기자 reporter@example.com</p><p>Copyright © 무단전재 및 재배포 금지</p></div><footer>사이트 하단</footer></body></html>`;
const article={...mockArticles('2026-12-18')[0],title,url:'https://www.tech.example/news/articleView.html?idxno=123',source:'테크 인사이트',sample:false};
const response=(body:string,url:string,status=200,headers:Record<string,string>={})=>new Response(body,{status,headers:{'Content-Type':'text/html; charset=utf-8',...headers}});
const stub=(fn:(url:string,init?:RequestInit)=>Response|Promise<Response>)=>((url:Parameters<Fetcher>[0],init?:RequestInit)=>Promise.resolve(fn(String(url),init))) as Fetcher;

test('failed-article preview and PDF pagination script remains valid JavaScript',()=>{
 const page=documentHtml([{...article,body:'',extractionStatus:'failed',extractionError:'접근 차단 (403)'}],'2026-12-18');const script=page.match(/<script>([\s\S]*)<\/script>/)?.[1];assert.ok(script);assert.doesNotThrow(()=>new Script(script));assert.ok(script.includes('본문 추출 실패:'));
});

test('publisher paragraphs, subtitle and noise removal retain the last paragraph',()=>{
 const result=extractArticleHtml(html,article.url,title);assert.equal(result.subtitle,'레이저 정밀 가공과 검사 장비 수요 증가');assert.equal(result.body,first+'\n\n'+last);assert.ok(!/광고|관련기사|@|Copyright|사이트 하단/.test(result.body));
});
test('empty/duplicate subtitle stays empty; <br> articles retain paragraphs',()=>{
 assert.equal(cleanSubtitle(title+'!',title),'');
 const result=extractArticleHtml(`<meta property="og:description" content="${title}"><div class="article_txt">${first}<br><br>${last}</div>`,'https://www.industry.example/20261218000001',title);assert.equal(result.subtitle,'');assert.equal(result.body,first+'\n\n'+last);
});
test('Readability fallback handles a publisher with no configured body selector',()=>{
 const result=extractArticleHtml(`<html><head><title>${title}</title></head><body><main><div id="story"><p>${first.repeat(5)}</p><p>${last.repeat(5)}</p></div></main></body></html>`,article.url,title);assert.ok(result.body.includes(first));assert.ok(result.body.includes(last));
});
test('mixed <p>/<br>/plain text is complete; og:description never consumes first body paragraph',()=>{
 const result=extractArticleHtml(`<meta property="og:description" content="${first}"><div class="article_txt"><p>${first}</p>중간 본문을 남깁니다.<br>${last}</div>`,'https://www.industry.example/20261218000001',title);
 assert.ok(result.body.startsWith(first));assert.ok(result.body.includes('중간 본문을 남깁니다.'));assert.ok(result.body.endsWith(last));
});
test('paid schema is reported instead of extracting restricted text',()=>{
 assert.throws(()=>extractArticleHtml(`<script type="application/ld+json">{"@type":"NewsArticle","isAccessibleForFree":false}</script>${html}`,article.url,title),(e:unknown)=>e instanceof CollectionError&&e.code==='paywall');
});
test('legacy protobuf Google link decodes to publisher URL',()=>{
 const url=article.url;const bytes=Buffer.from(url);const id=Buffer.concat([Buffer.from([8,19,34,bytes.length]),bytes,Buffer.from([216,1,1])]).toString('base64url');assert.equal(decodeLegacyLink('https://news.google.com/rss/articles/'+id,'tech.example'),url);assert.equal(decodeLegacyLink('https://news.google.com/rss/articles/'+id,'industry.example'),null);
});
test('modern Google link resolves with signature RPC and validates final URL',async()=>{
 const requests:string[]=[];const fetcher=stub((url,init)=>{requests.push(url);assert.equal(new Headers(init?.headers).get('User-Agent'),USER_AGENT);if(url.includes('batchexecute')){assert.equal(init?.method,'POST');assert.ok(new URLSearchParams(String(init?.body)).get('f.req')?.includes('garturlreq'));return response(`)]}'\n\n${JSON.stringify([['wrb.fr','Fbv4je',JSON.stringify(['garturlres',article.url]),null,null,'0']])}`,url)}return response('<c-wiz><div data-n-a-sg="signed" data-n-a-ts="123"></div></c-wiz>',url)});
 assert.equal((await resolveOriginalUrl('https://news.google.com/rss/articles/AU_yqL_test','tech.example',fetcher)).url,article.url);assert.equal(requests.length,2);assert.equal(parseGoogleRpc('not json'),null);
});
test('redirect path fetches real HTML and blocks cross-domain/internal redirects',async()=>{
 const fetcher=stub(url=>url.startsWith('https://news.google.com')?response('',url,302,{location:article.url}):response(html,url));
 const enriched=await enrichArticle({...article,url:'https://news.google.com/rss/articles/AU_yqL_redirect'},'tech.example',fetcher);assert.equal(enriched.extractionStatus,'ok');assert.equal(enriched.url,article.url);assert.ok(enriched.body.includes(last));
 let calls=0;await assert.rejects(fetchText(article.url,{domain:'tech.example',fetcher:stub(url=>{calls++;return response('',url,302,{location:'http://127.0.0.1/admin'})})}),(e:unknown)=>e instanceof CollectionError&&e.code==='unsafe_url');assert.equal(calls,1);assert.equal(publisherUrl('https://tech.example.evil.example'),false);assert.equal(publisherUrl('javascript:alert(1)'),false);
});
test('403, unresolved Google URL, and no article content produce explicit failures',async()=>{
 for(const [url,body,status,expected] of [[article.url,'blocked',403,'http_403'],[article.url,'<main>empty</main>',200,'empty_body'],['https://news.google.com/rss/articles/AU_yqL_no_signature','<html>no params</html>',200,'resolve']] as const){
  const result=await enrichArticle({...article,url},'tech.example',stub(u=>response(body,u,status)));assert.equal(result.extractionStatus,'failed');assert.equal(result.extractionCode,expected);assert.equal(result.body,'');assert.equal(result.subtitle,'');assert.ok(result.extractionError);
 }
});
test('5-second timeout covers stalled requests, headers and body reads',async()=>{
 assert.equal(REQUEST_TIMEOUT_MS,5000);const started=Date.now();
 const fetcher=stub((_url,init)=>new Promise<Response>((_resolve,reject)=>{init?.signal?.addEventListener('abort',()=>reject(init.signal?.reason),{once:true})}));
 await assert.rejects(fetchText(article.url,{domain:'tech.example',fetcher}),(e:unknown)=>e instanceof CollectionError&&e.code==='timeout');assert.ok(Date.now()-started<6500);
});
test('concurrency limiter never exceeds four tasks',async()=>{
 let active=0,peak=0;const limit=createLimiter(4);await Promise.all(Array.from({length:20},()=>limit(async()=>{active++;peak=Math.max(peak,active);await new Promise(r=>setTimeout(r,10));active--})));assert.equal(peak,4);
});
test('direct RSS supplements Google and provides original links with keyword/date filters',async()=>{
 const xml=`<rss><channel><item><title>${title}</title><link>${article.url}</link><pubDate>Fri, 18 Dec 2026 02:00:00 GMT</pubDate><description>반도체 투자</description></item><item><title>기간 밖</title><link>${article.url}2</link><pubDate>Thu, 17 Dec 2026 02:00:00 GMT</pubDate></item></channel></rss>`;
 const result=await collectSource('테크 인사이트','tech.example','2026-12-18','2026-12-18',['반도체'],stub(url=>url.includes('news.google.com')?response('blocked',url,403):response(xml,url)));
 assert.equal(result.articles.length,1);assert.equal(result.articles[0].url,article.url);assert.equal(result.status.status,'ok');assert.deepEqual(result.status.feeds,['direct']);assert.equal(result.status.warnings.length,1);
});
