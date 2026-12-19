import { load } from 'cheerio';
import { CollectionError, fetchText, publisherUrl, type Fetcher } from './http';

export function decodeLegacyLink(url:string,domain:string):string|null{
 try{
 const u=new URL(url);if(u.hostname!=='news.google.com')return null;
 const id=u.pathname.match(/\/(?:articles|read)\/([\w-]+)\/?$/)?.[1];if(!id)return null;
 const data=Buffer.from(id,'base64url');
 // Older Google News IDs contain a protobuf length-delimited publisher URL.
 let offset=0;const varint=()=>{let n=0,shift=0;while(offset<data.length&&shift<35){const b=data[offset++];n+=(b&127)*2**shift;if(!(b&128))return n;shift+=7}throw new Error('varint')};
 while(offset<data.length){const tag=varint(),wire=tag&7;if(wire===0){varint();continue}if(wire===1){offset+=8;continue}if(wire===5){offset+=4;continue}if(wire!==2)break;const len=varint();if(len<0||offset+len>data.length)break;const value=data.subarray(offset,offset+len).toString('utf8');offset+=len;if(publisherUrl(value,domain))return new URL(value).href;}
 return null;
 }catch{return null}
}
export function parseGoogleRpc(text:string):string|null{
 // batchexecute may contain an XSSI prefix and a length before each JSON row.
 const candidates=[text.replace(/^\)\]\}'\s*/,''),...text.split('\n').filter(line=>line.trim().startsWith('['))];
 for(const line of candidates){try{const walk=(value:unknown):string|null=>{
  if(typeof value==='string'){try{return walk(JSON.parse(value))}catch{return null}}
  if(!Array.isArray(value))return null;
  if(value[0]==='garturlres'&&typeof value[1]==='string')return value[1];
  for(const child of value){const result=walk(child);if(result)return result}return null;
 };const result=walk(JSON.parse(line));if(result)return result;}catch{/* Try the next length-framed JSON line. */}}
 return null;
}
export async function resolveOriginalUrl(url:string,domain:string,fetcher?:Fetcher):Promise<{url:string;html?:string}>{
 if(publisherUrl(url,domain))return {url:new URL(url).href};
 let u:URL;try{u=new URL(url)}catch{throw new CollectionError('resolve','기사 링크가 올바르지 않습니다.')}
 if(u.hostname!=='news.google.com'||u.protocol!=='https:'||u.username||u.password||u.port)throw new CollectionError('unsafe_url','해석할 수 없는 기사 링크입니다.');
 const legacy=decodeLegacyLink(url,domain);if(legacy)return {url:legacy};
 const id=u.pathname.match(/\/(?:articles|read)\/([\w-]+)\/?$/)?.[1];if(!id)throw new CollectionError('resolve','Google News 기사 식별자가 없습니다.');
 const response=await fetchText(`https://news.google.com/rss/articles/${id}?hl=ko&gl=KR&ceid=KR%3Ako`,{domain,fetcher});
 if(publisherUrl(response.url,domain))return {url:response.url,html:response.text};
 const $=load(response.text);
 // Some links still return a canonical/refresh publisher URL without RPC.
 const hints=[$('link[rel="canonical"]').attr('href'),$('meta[property="og:url"]').attr('content'),$('meta[http-equiv="refresh" i]').attr('content')?.match(/url\s*=\s*["']?([^"']+)/i)?.[1]];
 for(const hint of hints){if(hint){const target=new URL(hint,response.url).href;if(publisherUrl(target,domain))return {url:target}}}
 const node=$('[data-n-a-sg][data-n-a-ts]').first();const signature=node.attr('data-n-a-sg'),timestamp=node.attr('data-n-a-ts');
 if(!signature||!timestamp||!/^\d+$/.test(timestamp))throw new CollectionError('resolve','Google News에서 실제 원문 URL을 해석하지 못했습니다.');
 // Google's public article URL-resolution RPC; failure is reported, never bypassed.
 const context=[['X','X',['X','X'],null,null,1,1,'KR:ko',null,1,null,null,null,null,null,0,1],'X','X',1,[1,1,1],1,1,null,0,0,null,0];
 const payload=['garturlreq',context,id,Number(timestamp),signature];
 const body=new URLSearchParams({'f.req':JSON.stringify([[['Fbv4je',JSON.stringify(payload),null,'0']]])}).toString();
 const rpc=await fetchText('https://news.google.com/_/DotsSplashUi/data/batchexecute?rpcids=Fbv4je',{domain,fetcher,method:'POST',body});
 const decoded=parseGoogleRpc(rpc.text);
 if(!decoded||!publisherUrl(decoded,domain))throw new CollectionError('resolve','원문 URL 해석이 실패했거나 다른 매체 주소가 반환되었습니다.');
 return {url:new URL(decoded).href};
}
