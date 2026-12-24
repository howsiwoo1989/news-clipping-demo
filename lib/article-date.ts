/** Date-only and timezone-less dates use UTC, independent of the browser timezone. */
export function parseArticleDate(value: unknown): number | null {
 if (typeof value !== 'string' || !value.trim()) return null;
 const text = value.trim();
 const numeric = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})(.*)$/.exec(text);
 let normalized = text;
 if (numeric) {
  const [, y, m, d, rest] = numeric;
  const day = new Date(Date.UTC(+y, +m - 1, +d));
  if (day.getUTCFullYear() !== +y || day.getUTCMonth() !== +m - 1 || day.getUTCDate() !== +d) return null;
  if (rest && !/^[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})?$/.test(rest)) return null;
  const clock = /^[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(rest);
  if (clock && (+clock[1]>23 || +clock[2]>59 || +(clock[3]||0)>59)) return null;
  normalized = `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}${rest.replace(/^ /,'T')}`;
  if (rest && !/(Z|[+-]\d{2}:?\d{2})$/.test(rest)) normalized += 'Z';
 } else {
  const rfc = /^(?:[A-Za-z]{3},?\s+)?(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})\s+(\d{2}:\d{2}(?::\d{2})?)\s+(GMT|UTC|[+-]\d{4})$/.exec(text);
  if (!rfc) return null;
  const month = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(rfc[2].toLowerCase())+1;
  return parseArticleDate(`${rfc[3]}-${month}-${rfc[1]}T${rfc[4]}${/GMT|UTC/.test(rfc[5])?'Z':rfc[5]}`);
 }
 const timestamp = Date.parse(normalized);
 return Number.isFinite(timestamp) ? timestamp : null;
}

export function normalizeArticleDate(value: unknown): string | null {
 const timestamp = parseArticleDate(value);
 return timestamp === null ? null : new Date(timestamp).toISOString();
}

export type ArticleSort = 'newest' | 'original';
/** Stable ties and unknown dates preserve input order; the input is never mutated. */
export function sortArticles<T extends {date?: string | null}>(articles: readonly T[], order: ArticleSort = 'newest'): T[] {
 if (order === 'original') return [...articles];
 return articles.map((article,index)=>({article,index,date:parseArticleDate(article.date)}))
  .sort((a,b)=>a.date===b.date?a.index-b.index:a.date===null?1:b.date===null?-1:b.date-a.date)
  .map(item=>item.article);
}
