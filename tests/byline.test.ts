import {test} from 'node:test';
import assert from 'node:assert/strict';
import {withoutByline} from '../lib/article-text';

test('removes bracketed, inline, multiple and email bylines',()=>{
 for(const input of [
  '[서울=뉴스핌] 홍길동 기자 = 배터리 공급을 시작했다.',
  '(서울=연합뉴스) 홍길동 기자 = 배터리 공급을 시작했다.',
  '【서울=뉴시스】홍길동 기자 = 배터리 공급을 시작했다.',
  '배터리 공급을 시작했다. 홍길동 선임기자 reporter@example.com',
  '배터리 공급을 시작했다. 홍길동 기자, 김철수 기자',
  '배터리 공급을 시작했다.\n홍길동기자 reporter@example.com',
 ]) {
  const result=withoutByline(input);
  assert.ok(!/홍길동|김철수|기자|example.com/.test(result),result);
  assert.ok(result.includes('배터리 공급을 시작했다.'),result);
 }
});
test('retains names and normal article text',()=>{
 assert.equal(withoutByline('홍길동 대표는 배터리 공급을 시작했다.'),'홍길동 대표는 배터리 공급을 시작했다.');
});
