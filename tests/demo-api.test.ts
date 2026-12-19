import {test} from 'node:test';
import assert from 'node:assert/strict';
import {POST} from '../app/api/collect/route';
import {sources} from '../lib/data';
const request=(data:unknown)=>new Request('http://localhost/api/collect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
const input={start:'2026-12-01',end:'2026-12-19',mode:'mock',sources:sources.map(([name])=>name),keywords:['반도체','로봇','디스플레이','이차전지']};
test('both modes only return fictional samples without any network fetch',async()=>{
 const original=globalThis.fetch;globalThis.fetch=(()=>{throw Error('External request forbidden')}) as typeof fetch;
 try{for(const mode of ['mock','live']){const response=await POST(request({...input,mode}));assert.equal(response.status,200);const result=await response.json();assert.equal(result.mode,'mock');assert.equal(result.articles.length,4);assert.ok(result.articles.every((a:{sample:boolean;url:string})=>a.sample&&a.url===''));assert.deepEqual(result.appliedKeywords,input.keywords)}}finally{globalThis.fetch=original}
});
test('source and keyword filters and invalid request validation',async()=>{
 const response=await POST(request({...input,sources:[sources[0][0]],keywords:['반도체']}));assert.equal((await response.json()).articles.length,1);
 const empty=await POST(request({...input,keywords:['존재하지않는키워드']}));assert.deepEqual((await empty.json()).articles,[]);
 for(const patch of [{start:'bad'},{start:'2026-02-30'},{sources:[]},{keywords:[]},{mode:'unknown'}])assert.equal((await POST(request({...input,...patch}))).status,400);
 assert.equal((await POST(request(null))).status,400);
});
