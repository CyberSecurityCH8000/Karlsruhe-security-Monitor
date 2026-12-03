const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const handlers={},stored=new Map(),origin='https://example.test/monitor/';let online=true,mode='ok';
const cache={put:async(k,v)=>stored.set(new URL(k,origin).href,v.clone()),match:async k=>stored.get(new URL(k,origin).href)?.clone()};
const self={registration:{scope:origin},clients:{claim:async()=>{},openWindow:async u=>u},addEventListener:(k,h)=>handlers[k]=h,skipWaiting:async()=>{}};
const sandbox={self,URL,Request,Response,caches:{open:async()=>cache,keys:async()=>[],delete:async()=>true},fetch:async()=>{if(!online)throw Error('offline');return new Response(mode==='bad'?'<html>broken</html>':JSON.stringify({updated_at:'2026-12-02T15:00:00Z',warnings:[]} ),{status:mode==='http-error'?503:200,headers:{'content-type':'application/json'}})}};
vm.runInNewContext(fs.readFileSync('sw.js','utf8'),sandbox);
async function request(path){let p;handlers.fetch({request:new Request(new URL(path,origin)),respondWith:x=>p=x});return p&&await p}
assert.equal((await request('warnings.json?v=1')).status,200);assert.equal(stored.size,1);
mode='http-error';assert.equal((await (await request('warnings.json?http=503')).json()).updated_at,'2026-12-02T15:00:00Z');assert.equal(stored.size,1);assert.equal((await request('germany.json?http=503')).status,503);
mode='bad';assert.equal((await (await request('warnings.json?v=2')).json()).updated_at,'2026-12-02T15:00:00Z');
online=false;assert.equal((await (await request('warnings.json?v=3')).json()).updated_at,'2026-12-02T15:00:00Z');assert.equal((await request('germany.json')).status,503);
assert.equal(await request('api/private'),undefined);assert.equal(await request('https://push.example.test/subscription'),undefined);assert.equal(stored.size,1);
console.log('PASS offline retains timestamp, retains on HTTP503, rejects malformed replacement, excludes APIs and third-party endpoints');
})().catch(e=>{console.error(e);process.exit(1)});
