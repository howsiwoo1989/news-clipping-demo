import { sources, keywords } from './data';
export const DEFAULT_KEYWORDS=[...keywords];
export function keywordList(value:unknown):string[]|undefined{
 if(!Array.isArray(value))return undefined;
 return Array.from(new Set(value.filter((v):v is string=>typeof v==='string').map(v=>v.trim()).filter(v=>v.length>0&&v.length<=80)));
}
export function sourceList(value:unknown):string[]|undefined{
 if(!Array.isArray(value))return undefined;
 return sources.map(([s])=>s).filter(s=>value.includes(s));
}
export function sameKeywords(a:string[],b:string[]){return a.length===b.length&&[...a].sort().every((v,i)=>v===[...b].sort()[i])}
