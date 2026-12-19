import { load, type CheerioAPI } from 'cheerio';
import { Readability } from '@mozilla/readability';
import { JSDOM } from 'jsdom';
import type { AnyNode } from 'domhandler';
import { CollectionError, fetchText, type Fetcher } from './http';
import { resolveOriginalUrl } from './resolve';
import type { Article } from '../data';
import { withoutByline } from '../article-text';

const bodySelectors:Record<string,string[]>={
 'kdia.org':['.board_view','.view_cont','.view-content'],
 'automation.example':['.news_cnt_detail_wrap','.news_cnt_detail','#article_body'],
 'kidd.co.kr':['#articleBody','.article-body','.news_content'],
 'tech.example':['#article-view-content-div','.article-view-content'],
 'industry.example':['.article_txt','#articleBody','.article_body'],
 'irobotnews.com':['#articleBody','#article-view-content-div','.articleBody'],
 'epnc.co.kr':['#article-view-content-div','.article-view-content'],
 'korearobot.or.kr':['.board_view','.view_cont','.board-view-content'],
 'aitimes.kr':['#article-view-content-div','.article-view-content'],
 'biz.chosun.com':['.article-body','.article-body__content','section.article-body'],
 'ddaily.co.kr':['#news_content','.news_content','.article_body','#articleBody'],
 'industrynews.co.kr':['#article-view-content-div','.article-view-content'],
 'theguru.co.kr':['#news_body_area','.news_body_area','.article_body'],
 'thebell.co.kr':['.viewArticle','#article_body','.article_view'],
 'newspim.com':['#news-contents','.article_body','#articleBody'],
 'g-enews.com':['#articleBody','.articleBody','.article_view'],
 'smedaily.co.kr':['#article-view-content-div','.article-view-content'],
 'digital.example':['#articletxt','.article-body-text','.article-body'],
};
const genericBody=['[itemprop="articleBody"]','#article-view-content-div','#articleBody','#article_body','.article-body','.article_body','.article-content','article'];
const subtitleSelectors=['.sub_title','.sub-title','.subtitle','.subtit','.sub_tit','.sub_head','.subhead','.article-subtitle','.article_subtitle','.article-head-subtitle','.news_subtitle','.news_sub_title','.lead','[itemprop="alternativeHeadline"]','header h2','.article-head h2','.article_header h2','article h2'];
const junk='script,style,noscript,iframe,nav,footer,aside,form,button,figure,figcaption,.ad,.ads,.advertisement,.ad-container,[id^="div-gpt-ad"],.related,.related-news,.related_news,.related_article,.recommend,.recommend-news,.reporter,.reporter-area,.journalist,.byline,.copyright,.share,.sns,.tag,.tags,.article-tags,.subscription-banner,[aria-hidden="true"],[hidden]';
const normalize=(s:string)=>s.replace(/\u00a0|\u200b/g,' ').replace(/\s+/g,' ').trim();
const comparable=(s:string)=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export function cleanSubtitle(value:string,title:string){const text=normalize(value);return !text||comparable(text)===comparable(title)?'':text}

function cleanParagraph(value:string,title:string,subtitle:string):string{
 let text=normalize(value);
 if(!text||[title,subtitle].filter(Boolean).some(s=>comparable(s)===comparable(text)))return '';
 if(/^(?:관련\s*기사|추천\s*기사|인기\s*기사|함께\s*읽|많이\s*본|기사\s*제보|구독\s*신청|기자\s*프로필|저작권자|무단\s*전재|재배포\s*금지|AI\s*학습\s*이용\s*금지|사진\s*[=:]|자료\s*[=:])/.test(text))return '';
 text=text.replace(/\s*(?:[©ⓒ]|Copyright\s*(?:\(c\))?|저작권자\s*[©ⓒ]?|무단\s*전재\s*(?:및|·)?\s*재배포)[\s\S]*$/i,'').trim();
 if(/^[가-힣A-Za-z\s·,]+(?:기자|특파원|객원기자|편집장)\s*(?:[\w.+-]+@[\w.-]+\.[A-Za-z]{2,})?\s*$/.test(text))return '';
 text=text.replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g,'').replace(/\s*[가-힣]{2,5}\s*(?:기자|특파원)\s*$/,'').trim();
 return withoutByline(text);
}
function paragraphs($:CheerioAPI,selector:string,title:string,subtitle:string){
 const root=$(selector).first().clone();root.find(junk).remove();
 const lines:string[]=[];let buffer='';const flush=()=>{if(buffer.trim())lines.push(buffer);buffer=''};
 const blockTags=new Set(['p','div','section','li','h1','h2','h3','h4','blockquote','ul','ol','table','tr']);
 // Walk both <p> blocks and interleaved plain text/<br> without dropping either.
 const walk=(node:AnyNode)=>{if(node.type==='text'){buffer+=node.data;return}if('name' in node&&node.name==='br'){flush();return}if('children' in node){const block='name' in node&&blockTags.has(node.name);if(block)flush();for(const child of node.children)walk(child);if(block)flush()}};
 root.contents().each((_,node)=>walk(node));flush();
 return lines.map(s=>cleanParagraph(s,title,subtitle)).filter((s,i,all)=>s.length>1&&(i===0||s!==all[i-1]));
}
function hasPaidSchema($:CheerioAPI){
 let paid=false;
 $('script[type="application/ld+json"]').each((_,el)=>{try{
  const visit=(v:unknown)=>{if(!v||typeof v!=='object')return;if(Array.isArray(v)){v.forEach(visit);return}const o=v as Record<string,unknown>;const type=JSON.stringify(o['@type']||'');if(/Article|NewsArticle|Reportage/i.test(type)&&(o.isAccessibleForFree===false||o.isAccessibleForFree==='false'))paid=true;if(o['@graph'])visit(o['@graph'])};visit(JSON.parse($(el).text()));
 }catch{/* Malformed publisher metadata is ignored. */}});return paid;
}
export type Extracted={subtitle:string;body:string};
export function extractArticleHtml(html:string,url:string,title:string):Extracted{
 const $=load(html);if(hasPaidSchema($))throw new CollectionError('paywall','유료·구독 기사로 표시되어 본문을 자동 추출하지 않았습니다.');
 if($('title').text().match(/Access Denied|Just a moment|Security Verification|접근.*차단/i)||$('#cf-challenge-running,.g-recaptcha,#captcha').length)throw new CollectionError('blocked','원문에서 접근 차단 또는 보안 확인이 감지되었습니다.');
 $(junk).remove();
 let subtitle='',bodySubtitle='';
 for(const selector of subtitleSelectors){const value=cleanSubtitle($(selector).first().text(),title);if(value&&value.length<=1500){subtitle=value;bodySubtitle=value;break}}
 if(!subtitle)subtitle=cleanSubtitle($('meta[property="og:description"]').attr('content')||'',title);
 const domain=Object.keys(bodySelectors).find(d=>new URL(url).hostname===d||new URL(url).hostname.endsWith('.'+d));
 let body='';
 for(const selector of [...(domain?bodySelectors[domain]:[]),...genericBody]){
  if(!$(selector).length)continue;const candidate=paragraphs($,selector,title,bodySubtitle).join('\n\n');
  if(/(?:이\s*기사는|이\s*기사의\s*전문은|계속\s*읽으려면).{0,45}(?:유료|구독|로그인|회원)|(?:구독|로그인|회원가입).{0,20}(?:후|하시면).{0,20}(?:열람|읽|확인)/.test(candidate))throw new CollectionError('paywall','원문에서 로그인·구독 제한이 감지되었습니다.');
  if(candidate.length>=120){body=candidate;break}
 }
 if(!body){
  const dom=new JSDOM($.html(),{url}); // No runScripts or external resource loading.
  try{const parsed=new Readability(dom.window.document,{maxElemsToParse:15000,charThreshold:120}).parse();if(parsed?.content){const readable=load(`<main id="readability-body">${parsed.content}</main>`);body=paragraphs(readable,'#readability-body',title,bodySubtitle).join('\n\n')}}finally{dom.window.close()}
 }
 if(body.length<120)throw new CollectionError('empty_body','원문 본문을 찾지 못했습니다. 동적 페이지이거나 접근 제한이 있을 수 있습니다.');
 if(/(?:이\s*기사는|이\s*기사의\s*전문은).{0,45}(?:유료|구독|로그인)/.test(body))throw new CollectionError('paywall','원문에서 구독 제한이 감지되었습니다.');
 return {subtitle,body};
}
export async function enrichArticle(article:Article,domain:string,fetcher?:Fetcher):Promise<Article>{
 let url=article.url;
 try{
  const resolved=await resolveOriginalUrl(article.url,domain,fetcher);url=resolved.url;
  const page=resolved.html===undefined?await fetchText(url,{domain,fetcher}):{url,text:resolved.html};url=page.url;
  const extracted=extractArticleHtml(page.text,url,article.title);
  return {...article,...extracted,url,rssUrl:article.rssUrl||article.url,extractionStatus:'ok',extractionError:undefined,extractionCode:undefined,extractedAt:new Date().toISOString()};
 }catch(e){return {...article,url,rssUrl:article.rssUrl||article.url,subtitle:'',body:'',extractionStatus:'failed',extractionCode:e instanceof CollectionError?e.code:'parse',extractionError:e instanceof CollectionError?e.message:'원문 분석에 실패했습니다. 원문을 열고 본문을 붙여넣어 주세요.'}}
}
