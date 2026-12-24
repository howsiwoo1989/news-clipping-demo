import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeArticleDate,parseArticleDate,sortArticles} from '../lib/article-date';
test('normalizes supported publication dates and timezones',()=>{
 assert.equal(normalizeArticleDate('2026.2.3'),'2026-02-03T00:00:00.000Z');
 assert.equal(normalizeArticleDate('2026-02-03 09:00:00'),'2026-02-03T09:00:00.000Z');
 assert.equal(normalizeArticleDate('2026-02-03T09:00:00+09:00'),'2026-02-03T00:00:00.000Z');
 assert.equal(normalizeArticleDate('Tue, 03 Feb 2026 00:00:00 GMT'),'2026-02-03T00:00:00.000Z');
});
test('unknown and malformed dates never throw or roll over',()=>{
 for(const value of [undefined,null,42,'','bad','2026-02-30','2026-13-01','2026-00-01','2026-02-03T99:00','03/04/2026'])assert.equal(parseArticleDate(value),null);
});
test('newest first, stable ties and unknown dates last without mutation',()=>{
 const input=[{id:1,date:''},{id:2,date:'2026-01-01'},{id:3,date:'2026-02-01'},{id:4,date:'2026.2.1'},{id:5,date:'bad'},{id:6}];
 assert.deepEqual(sortArticles(input).map(a=>a.id),[3,4,2,1,5,6]);
 assert.deepEqual(input.map(a=>a.id),[1,2,3,4,5,6]);
 assert.deepEqual(sortArticles(input,'original'),input);
 assert.notEqual(sortArticles(input,'original'),input);
});
