import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
const port=3217,base=process.env.TEST_URL||'http://localhost:'+port;
const server=process.env.TEST_URL?null:spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--webpack','--hostname','127.0.0.1','--port',String(port)],{stdio:['ignore','ignore','inherit'],env:{...process.env,NEXT_TELEMETRY_DISABLED:'1'}});
const run=args=>new Promise((resolve,reject)=>{const child=spawn(process.execPath,args,{stdio:'inherit',env:{...process.env,TEST_URL:base}});child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(Error(args.join(' ')+' failed: '+code)))});
try{
 let ready=false;for(let i=0;i<90;i++){if(server&&server.exitCode!==null)throw Error('Test server exited');try{if((await fetch(base)).ok){ready=true;break}}catch{}await delay(500)}if(!ready)throw Error('Test server did not start');
 await run(['--import','tsx','--test','tests/article-date.test.ts','tests/byline.test.ts','tests/matching.test.ts','tests/extraction.test.ts','tests/demo-api.test.ts']);
 await run(['--import','tsx','tests/document-layout.ts']);
 await run(['--import','tsx','tests/document-fonts.ts']);
 for(const file of ['initial-state','integration','browser-print','newsroom','list-controls'])await run(['tests/'+file+'.mjs']);
}finally{if(server){server.kill();await new Promise(resolve=>server.exitCode!==null?resolve():server.once('exit',resolve))}}
