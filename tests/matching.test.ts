import {test} from 'node:test';
import assert from 'node:assert/strict';
import {articleKeywordMatches, containsKeyword, filterByKeywords, filterCollectedArticles} from '../lib/matching';
import {mockArticles} from '../lib/data';
const base=mockArticles('2026-12-18')[0];
test('semiconductor-only query rejects unrelated industries, even with matching category/publisher',()=>{
 const rows=[
  {...base,id:'semi',title:'반도체 장비 투자',subtitle:'',body:'장비 투자 확대',category:'반도체'},
  {...base,id:'battery',title:'배터리 생산 증설',subtitle:'',body:'자동차 배터리 투자',category:'반도체',source:'반도체신문'},
  {...base,id:'robot',title:'협동로봇 시장 확대',subtitle:'',body:'유럽 물류 자동화',category:'로봇'},
  {...base,id:'display',title:'차세대 디스플레이',subtitle:'',body:'XR 패널 개발',category:'디스플레이'},
  {...base,id:'cross',title:'배터리 검사 장비',subtitle:'',body:'반도체 제조 기술도 활용한다.',category:'이차전지'},
 ];
 const selected=filterByKeywords(rows,[' 반도체 ']);assert.deepEqual(selected.map(a=>a.id),['semi','cross']);assert.deepEqual(selected[1].keywordMatches,[{keyword:'반도체',fields:['body']}]);
});
test('subtitle-only match qualifies; absent text and empty terms never qualify',()=>{
 assert.deepEqual(articleKeywordMatches({title:'장비 투자',subtitle:'반도체 검사 공정',body:''},['반도체']),[{keyword:'반도체',fields:['subtitle']}]);
 assert.deepEqual(filterByKeywords([{...base,title:'비관련 뉴스',subtitle:'',body:'',category:'반도체'}],['반도체']),[]);assert.deepEqual(filterByKeywords([base],[]),[]);
});
test('short abbreviations respect Latin boundaries and multilingual terms normalize',()=>{
 assert.equal(containsKeyword('Smart Factory','AR'),false);assert.equal(containsKeyword('market','AR'),false);assert.equal(containsKeyword('XR/AR 장비','AR'),true);assert.equal(containsKeyword('AI반도체 제조','AI'),true);assert.equal(containsKeyword('Machine   Vision 기술',' machine vision '),true);
});
test('multiple selected keywords are OR, with evidence for each actual field',()=>{
 assert.deepEqual(articleKeywordMatches({title:'AMR 로봇',subtitle:'반도체 공정',body:'로봇 검사 시스템'},['반도체','로봇']),[{keyword:'반도체',fields:['subtitle']},{keyword:'로봇',fields:['title','body']}]);
});
test('legacy saved results are filtered; verified evidence survives editorial changes',()=>{
 const collected=filterByKeywords([{...base,title:'반도체 기술',subtitle:'',body:''}],['반도체'])[0];
 assert.equal(filterCollectedArticles([{...collected,title:'편집한 제목'}],['반도체']).length,1);
 assert.equal(filterCollectedArticles([{...base,title:'물류 로봇',subtitle:'',body:'검사 장비'}],['반도체']).length,0);
});
