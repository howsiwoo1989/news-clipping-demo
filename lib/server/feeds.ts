import { XMLParser } from 'fast-xml-parser';
import { load } from 'cheerio';
import { createHash } from 'node:crypto';
import { categoryOf, similarity, type Article } from '../data';
import { allowedUrl, CollectionError, fetchText, publisherUrl, type Fetcher } from './http';
import { containsKeyword } from '../matching';

export const directFeeds:Record<string,string>={
 'automation.example':'https://www.automation.example/rss/40300001/',
 'digital.example':'https://www.digital.example/feed/all-news',
 'industry.example':'https://rss.industry.example/Section901.xml',
 'tech.example':'https://www.tech.example/rss/allArticle.xml',
};
export type FeedItem={title:string;url:string;date:string;summary:string};
export function parseFeed(xml:string):FeedItem[]{
 const feed=new XMLParser({ignoreAttributes:false,processEntities:true}).parse(xml);
 const channel=feed.rss?.channel;if(!channel)throw new CollectionError('rss_format','RSS 형식이 올바르지 않습니다.');
 const raw=channel.item;const items=raw?(Array.isArray(raw)?raw:[raw]):[];
 const text=(v:unknown)=>typeof v==='string'?v:typeof v==='number'?String(v):'';
 const clean=(s:unknown)=>load(text(s)).text().replace(/\s+/g,' ').trim();
 return items.slice(0,300).flatMap((item:Record<string,unknown>)=>{const date=new Date(text(item.pubDate)||text(item['dc:date']));if(!Number.isFinite(+date))return [];return [{title:clean(item.title),url:text(item.link),date:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(date),summary:clean(item.description)}]});
}
export type SourceResult={articles:Article[];status:{source:string;status:string;count:number;error?:string;warnings:string[];feeds:string[];extracted?:number;failed?:number}};
export async function collectSource(source:string,domain:string,start:string,end:string,terms:string[],fetcher?:Fetcher):Promise<SourceResult>{
 const next=new Date(end+'T00:00:00Z');next.setUTCDate(next.getUTCDate()+1);
 const previous=new Date(start+'T00:00:00Z');previous.setUTCDate(previous.getUTCDate()-1);
 // Fetch a wider search window, then filter exact inclusive Korean dates.
 const q=`site:${domain} (${terms.map(t=>'"'+t.replace(/["()]/g,'')+'"').join(' OR ')}) after:${previous.toISOString().slice(0,10)} before:${next.toISOString().slice(0,10)}`;
 const google='https://news.google.com/rss/search?'+new URLSearchParams({q,hl:'ko',gl:'KR',ceid:'KR:ko'});
 const urls=[google,...(directFeeds[domain]?[directFeeds[domain]]:[])];
 const results=await Promise.all(urls.map(async url=>{try{const page=await fetchText(url,{domain,fetcher});return {url,items:parseFeed(page.text),error:''}}catch(e){return {url,items:[],error:e instanceof Error?e.message:'RSS 수집 오류'}}}));
 const direct=results[1]?.items.filter(a=>publisherUrl(a.url,domain))||[];
 const matches=(item:FeedItem)=>item.date>=start&&item.date<=end&&terms.some(term=>containsKeyword(item.title+' '+item.summary,term));
 const rows=[...direct.filter(matches),...results[0].items.filter(a=>a.date>=start&&a.date<=end).map(a=>{
  const match=direct.find(d=>similarity(a.title.replace(/ - [^-]+$/,''),d.title)>.9);return match?{...a,url:match.url}:a;
 })];
 const seen=new Set<string>();const articles:Article[]=[];
 for(const row of rows){if(!allowedUrl(row.url,domain)||seen.has(row.url))continue;seen.add(row.url);const title=row.title.endsWith(' - '+source)?row.title.slice(0,-source.length-3):row.title;
  articles.push({id:createHash('sha256').update(source+row.url).digest('hex').slice(0,20),title,subtitle:'',body:'',source,date:row.date,category:categoryOf(title+' '+row.summary),url:row.url,selected:false,duplicates:[]});if(articles.length>=40)break;
 }
 const warnings=results.filter(r=>r.error).map(r=>(r.url===google?'Google RSS: ':'자체 RSS: ')+r.error);
 const failed=results.every(r=>r.error);
 return {articles,status:{source,status:failed?'error':'ok',count:articles.length,...(failed?{error:warnings.join(' / ')}:{}),warnings,feeds:results.filter(r=>!r.error).map(r=>r.url===google?'google':'direct')}};
}
