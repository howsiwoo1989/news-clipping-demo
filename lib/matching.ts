import type { Article } from './data';
export type KeywordMatch={keyword:string;fields:('title'|'subtitle'|'body')[]};
const normalize=(value:string)=>value.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
export function containsKeyword(text:string,keyword:string){
 const value=normalize(text),term=normalize(keyword);if(!term)return false;
 // Short Latin abbreviations must not match inside words: AR != smart.
 if(/^[a-z0-9]{1,3}$/.test(term))return new RegExp(`(^|[^a-z0-9])${term}($|[^a-z0-9])`,'i').test(value);
 return value.includes(term);
}
export function articleKeywordMatches(article:Pick<Article,'title'|'subtitle'|'body'>,terms:string[]):KeywordMatch[]{
 return Array.from(new Set(terms.map(t=>t.trim()).filter(Boolean))).flatMap(keyword=>{
  const fields=(['title','subtitle','body'] as const).filter(field=>containsKeyword(article[field]||'',keyword));
  return fields.length?[{keyword,fields}]:[];
 });
}
export function filterByKeywords(articles:Article[],terms:string[]):Article[]{
 return articles.flatMap(article=>{const keywordMatches=articleKeywordMatches(article,terms);return keywordMatches.length?[{...article,keywordMatches}]:[]});
}
// Keep verified collection evidence when a user edits text for the PDF.
export function filterCollectedArticles(articles:Article[],terms:string[]):Article[]{
 return articles.flatMap(article=>{
  const evidence=article.keywordMatches?.filter(m=>terms.some(t=>normalize(t)===normalize(m.keyword)));
  const keywordMatches=evidence?.length?evidence:articleKeywordMatches(article,terms);
  return keywordMatches.length?[{...article,keywordMatches}]:[];
 });
}
