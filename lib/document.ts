import { Article } from './data';
import { DOCUMENT_FONT_CSS } from './document-fonts';
import { logoDataUrl } from './logo';
import { withoutByline } from './article-text';
export const escapeHtml=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function documentHtml(articles:Article[],date:string){
 const cleaned=articles.map(a=>({...a,subtitle:withoutByline(a.subtitle),body:withoutByline(a.body)}));
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>News Clipping_${escapeHtml(date.replaceAll('-',''))}</title><style>
${DOCUMENT_FONT_CSS}
:root{--page-border:#0070C0;--paper:#fff;--ink:#000;--muted:#808080;--body-ink:#222;--page-top:72pt;--page-side:54pt;--page-bottom:72pt;--border-inset:24pt;--rule:#4f81bd;--rule-shadow:rgba(0,0,0,.38);--stage:#e8ecef}
*{box-sizing:border-box}body{margin:0;background:var(--stage);color:var(--ink);font-family:ClippingDocument,Dotum,"돋움","Malgun Gothic","맑은 고딕",sans-serif}.page{position:relative;width:210mm;height:297mm;background:var(--paper);margin:0 auto 20px;padding:var(--page-top) var(--page-side) var(--page-bottom);overflow:hidden}.page::after{content:"";position:absolute;inset:var(--border-inset);pointer-events:none;border:1pt solid var(--page-border)}.head{position:relative;height:calc(149.75pt - var(--page-top));width:483.75pt;margin-left:calc(51pt - var(--page-side));margin-bottom:26.5pt}.header-rule{position:absolute;left:0;top:calc(148.75pt - var(--page-top));width:483.75pt;height:3.575pt;overflow:visible}.rule-main{stroke:var(--rule);stroke-width:2}.rule-shadow{stroke:var(--rule-shadow);stroke-width:2}.masthead{position:absolute;left:-13.5pt;top:calc(58.05pt - var(--page-top));white-space:nowrap}.logo{display:block;width:151.5pt;height:39.9pt}.head h1{position:absolute;left:184.5pt;top:14.7pt;font-family:ClippingMasthead,"Times New Roman",serif;font-size:24pt;line-height:normal;margin:0;font-weight:700}.head h1 small{font-size:11pt;margin-left:11pt}.date{position:absolute;right:3.75pt;top:calc(136.75pt - var(--page-top));font-family:ClippingDate,"Times New Roman",serif;font-size:10pt;line-height:12pt}.date-label,.date-year{font-size:10.5pt}.content{height:calc(297mm - 176.25pt - var(--page-bottom));overflow:hidden}.continuation .content{height:calc(297mm - var(--page-top) - var(--page-bottom))}.article{margin:0 0 8mm;text-autospace:no-autospace}.article h2{word-spacing:.25em;position:relative;top:2pt}.subtitle,.article p,.source{word-spacing:.15em}.script-gap{margin-inline-end:.25em}.article h2{break-after:avoid;page-break-after:avoid;font-size:18pt;line-height:31.125pt;margin:0;font-weight:700;overflow-wrap:anywhere;word-break:keep-all}.subtitle{font-family:ClippingBody,"Malgun Gothic","맑은 고딕",sans-serif;break-after:avoid;page-break-after:avoid;font-size:10pt;line-height:17.25pt;color:var(--muted);margin-bottom:17.25pt}.article p{font-family:ClippingBody,"Malgun Gothic","맑은 고딕",sans-serif;break-inside:avoid;page-break-inside:avoid;orphans:3;widows:3;font-size:10pt;line-height:17.25pt;color:var(--body-ink);text-align:left;white-space:pre-wrap;margin:0 0 17.25pt;overflow-wrap:anywhere;word-break:keep-all}.article p:has(+ .source){margin-bottom:0}.source{font-family:ClippingBody,"Malgun Gothic","맑은 고딕",sans-serif;break-inside:avoid;page-break-inside:avoid;font-size:10pt;line-height:17.25pt;color:var(--body-ink)}.sample{font-size:9pt;color:var(--muted)}#measure{position:absolute;left:-10000px;top:0;width:calc(210mm - 2 * var(--page-side));visibility:hidden}/* Word reference: top/bottom 72pt, sides 54pt, page border inset 24pt.
   @page margin stays zero so these margins and the inset border are not applied twice. */
@page{size:A4;margin:0}
@media print{
 html,body{width:210mm;margin:0!important;padding:0!important;background:var(--paper);print-color-adjust:exact;-webkit-print-color-adjust:exact}
 *,*::before,*::after{print-color-adjust:exact;-webkit-print-color-adjust:exact}
 .print\\:hidden,button,input,select,textarea,nav,[data-print-ui]{display:none!important}
 .page{margin:0;box-shadow:none;break-after:page;page-break-after:always;break-inside:avoid;page-break-inside:avoid}
 .page:last-child{break-after:auto;page-break-after:auto}
 #measure{display:none}
}
</style></head><body><div id="pages"></div><div id="measure"></div><script>
(async()=>{await Promise.all([document.fonts.load('11pt ClippingDocument', 'ABC 123 \uBC1C\uD589\uC77C'),document.fonts.load('700 24pt ClippingMasthead', 'Daily Industry News Clipping'),document.fonts.load('10pt ClippingDate', '2026.12.18'),document.fonts.load('10pt ClippingBody', 'DEMO 123 \uD55C\uAE00'),document.fonts.load('700 18pt ClippingDocument', '\uAE30\uC0AC')].map(loading=>loading.catch(()=>[])));await document.fonts.ready;
const articles=${JSON.stringify(cleaned).replace(/</g,'\\u003c')};const date=${JSON.stringify(date).replace(/</g,'\\u003c')};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pages=document.getElementById('pages'),measure=document.getElementById('measure');let content;
function newPage(){const first=!pages.children.length;const p=document.createElement('section');p.className='page'+(first?'':' continuation');p.innerHTML=(first?'<header class="head"><svg class="header-rule" viewBox="0 0 483.75 3.575" aria-hidden="true"><path class="rule-shadow" d="M0 2.575H483.75"/><path class="rule-main" d="M0 1H483.75"/></svg><div class="masthead"><img class="logo" src="${logoDataUrl}" alt="InsightClip"><h1>Daily Industry<br><small>News Clipping</small></h1></div><div class="date"><span class="date-label">발행일:</span> <time>'+'<span class="date-year">'+esc(date.slice(0,4))+'.</span>'+esc(date.slice(5).replaceAll('-','.'))+'</time></div></header>':'')+'<main class="content"></main>';pages.append(p);content=p.querySelector('main')}
function text(s){return esc(s).replace(/([\uAC00-\uD7A3])(?=[A-Za-z])|([A-Za-z])(?=[\uAC00-\uD7A3])/g,'$&<span class="script-gap"></span>')}
function block(a,body,continued,last){return '<article class="article">'+(!continued?'<h2>'+text(a.title)+'</h2>'+(a.subtitle?'<div class="subtitle">'+text(a.subtitle)+'</div>':''):'')+body.map(p=>'<p>'+text(p)+'</p>').join('')+(last?'<div class="source">&lt; '+text(a.source)+' '+esc(a.date.replaceAll('-','.'))+' &gt;</div>':'')+(a.sample&&last?'<div class="sample">※ UI 검수용 가상 샘플 기사</div>':'')+'</article>'}
function fits(html){measure.innerHTML=content.innerHTML+html;return measure.getBoundingClientRect().height<=content.clientHeight+0.5}
newPage();
for(const a of articles){let paras=(a.body||(a.extractionStatus==='failed'?'본문 추출 실패: '+(a.extractionError||'원문 본문을 가져오지 못했습니다.'):'본문이 제공되지 않았습니다. 원문을 확인하고 내용을 편집해 주세요.')).split(/\\n\\s*\\n|\\n/).filter(Boolean);let continued=false;
while(paras.length){let part=[];
while(paras.length&&fits(block(a,[...part,paras[0]],continued,paras.length===1)))part.push(paras.shift());
if(part.length){content.insertAdjacentHTML('beforeend',block(a,part,continued,!paras.length));continued=true;if(paras.length)newPage();continue;}
if(content.children.length){newPage();continue;}
// Split oversized paragraphs at a measured character boundary, preserving all text.
let lo=0,hi=paras[0].length;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(fits(block(a,[paras[0].slice(0,mid)],continued,false)))lo=mid;else hi=mid-1;}
if(!lo)throw new Error('기사 제목 또는 부제가 한 페이지보다 큽니다. 분량을 줄여 주세요.');
content.insertAdjacentHTML('beforeend',block(a,[paras[0].slice(0,lo)],continued,false));paras[0]=paras[0].slice(lo);continued=true;newPage();
}}
Promise.all(Array.from(document.images).map(img=>img.decode().catch(()=>{}))).then(()=>{window.__ready=true;parent.postMessage({type:'clipping-pages',count:pages.children.length},'*')});
})();
</script></body></html>`;
}
