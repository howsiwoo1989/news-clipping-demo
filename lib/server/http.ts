// Server-only network boundary: every redirect is checked before it is followed.
import { sources } from '../data';

export const REQUEST_TIMEOUT_MS=5000;
export const MAX_CONCURRENT_REQUESTS=4;
export const USER_AGENT='Mozilla/5.0 (compatible; InsightClip/1.0; NewsClipping)';
export type Fetcher=typeof fetch;
export class CollectionError extends Error {
 constructor(public code:string,message:string){super(message);this.name='CollectionError'}
}
export function publisherUrl(value:string,domain?:string){
 try{const u=new URL(value);const domains=domain?[domain]:sources.map(s=>s[1]);
 return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&(!u.port||u.port==='80'||u.port==='443')&&domains.some(d=>u.hostname===d||u.hostname.endsWith('.'+d));
 }catch{return false}
}
export function allowedUrl(value:string,domain?:string){
 try{const u=new URL(value);return publisherUrl(value,domain)||(u.protocol==='https:'&&u.hostname==='news.google.com'&&!u.username&&!u.password&&!u.port)}catch{return false}
}
export function createLimiter(max:number){let active=0;const queue:(()=>void)[]=[];
 return async function limit<T>(task:()=>Promise<T>):Promise<T>{
  await new Promise<void>(resolve=>{const enter=()=>{active++;resolve()};if(active<max)enter();else queue.push(enter)});
  try{return await task()}finally{active--;queue.shift()?.()}
 }
}
const networkLimit=createLimiter(MAX_CONCURRENT_REQUESTS);
export type TextResponse={text:string;url:string;contentType:string};
export async function fetchText(url:string,options:{domain?:string;method?:string;body?:string;signal?:AbortSignal;fetcher?:Fetcher}={}):Promise<TextResponse>{
 return networkLimit(async()=>{
 const signal=options.signal?AbortSignal.any([options.signal,AbortSignal.timeout(REQUEST_TIMEOUT_MS)]):AbortSignal.timeout(REQUEST_TIMEOUT_MS);
 const fetcher=options.fetcher||fetch;let current=url;let method=options.method||'GET';let body=options.body;
 try{
 for(let hop=0;hop<=5;hop++){
  if(!allowedUrl(current,options.domain))throw new CollectionError('unsafe_url','허용된 언론사 원문 주소가 아닙니다.');
  const res=await fetcher(current,{method,body,redirect:'manual',cache:'no-store',signal,headers:{'User-Agent':USER_AGENT,'Accept':'text/html,application/xhtml+xml,application/rss+xml,application/xml,text/xml;q=0.9,*/*;q=0.8','Accept-Language':'ko-KR,ko;q=0.9,en;q=0.7',...(body?{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'}:{})}});
  if([301,302,303,307,308].includes(res.status)){
   const location=res.headers.get('location');await res.body?.cancel();if(!location)throw new CollectionError('redirect','원문 리다이렉트 주소가 없습니다.');
   current=new URL(location,current).href;if(res.status===303||([301,302].includes(res.status)&&method==='POST')){method='GET';body=undefined}continue;
  }
  if(!res.ok){await res.body?.cancel();throw new CollectionError(`http_${res.status}`,res.status===403?'언론사가 원문 접근을 차단했습니다 (403).':res.status===429?'요청이 제한되었습니다 (429).':`원문 서버 응답 오류 (${res.status}).`)}
  const contentType=res.headers.get('content-type')||'';
  if(contentType&&!/text\/|xml|json|javascript/i.test(contentType)){await res.body?.cancel();throw new CollectionError('content_type','읽을 수 있는 문서 형식이 아닙니다.')}
  const reader=res.body?.getReader();const chunks:Uint8Array[]=[];let size=0;
  if(reader){try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>3_000_000){await reader.cancel();throw new CollectionError('too_large','원문 응답이 크기 제한을 초과했습니다.')}chunks.push(value)}}finally{reader.releaseLock()}}
  const bytes=Buffer.concat(chunks);const sniff=bytes.subarray(0,2048).toString('ascii');const charset=contentType.match(/charset\s*=\s*["']?([\w-]+)/i)?.[1]||sniff.match(/charset\s*=\s*["']?([\w-]+)/i)?.[1]||'utf-8';
  let text:string;try{text=new TextDecoder(charset).decode(bytes)}catch{text=new TextDecoder().decode(bytes)}
  return {text,url:current,contentType};
 }
 throw new CollectionError('redirect_limit','리다이렉트 횟수 제한을 초과했습니다.');
 }catch(e){if(signal.aborted)throw new CollectionError('timeout','원문 요청이 5초 안에 완료되지 않았습니다.');throw e}
 });
}
export async function mapConcurrent<T,R>(items:T[],max:number,fn:(item:T,index:number)=>Promise<R>):Promise<R[]>{
 const result:R[]=new Array(items.length);let cursor=0;
 await Promise.all(Array.from({length:Math.min(max,items.length)},async()=>{while(cursor<items.length){const i=cursor++;result[i]=await fn(items[i],i)}}));return result;
}
