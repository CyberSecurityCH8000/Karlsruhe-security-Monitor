const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const source=fs.readFileSync('stuttgart-verkehr.js','utf8'),start=source.indexOf('async function fetchSnapshot('),end=source.indexOf('\nasync function refresh(',start);
assert(start>=0&&end>start);
const fixture={source:'VVS',retrieved_at:'2026-12-28T23:05:55Z',checked_service_date:'20261229'};
const raw=JSON.stringify(fixture),packed=zlib.gzipSync(raw),calls=[];
let mode='ok',signal={aborted:false};
const fetch=async path=>{calls.push(path);if(signal.aborted)throw Error('aborted');if(path.endsWith('.gz')){if(mode==='404')return new Response('',{status:404});if(mode==='corrupt')return new Response('bad gzip');if(mode==='schema')return new Response(zlib.gzipSync('{}'));if(mode==='both')throw Error('network');return new Response(packed)}if(mode==='both')throw Error('network');return new Response(raw)};
function build(decompress=DecompressionStream){return vm.runInNewContext('('+source.slice(start,end)+')',{fetch,Response,DecompressionStream:decompress,valid:d=>d.source==='VVS'&&d.retrieved_at===fixture.retrieved_at})}
(async()=>{
 let load=build();
 assert.deepEqual(JSON.parse(JSON.stringify(await load(signal))),fixture);assert.equal(calls.length,1);assert(calls[0].endsWith('.gz'));
 for(mode of ['404','corrupt','schema']){calls.length=0;assert.equal((await load(signal)).retrieved_at,fixture.retrieved_at);assert.equal(calls.length,2)}
 calls.length=0;load=build(null);assert.equal((await load(signal)).source,'VVS');assert.equal(calls.length,1);assert(calls[0].endsWith('.json'));
 load=build();signal={aborted:true};calls.length=0;await assert.rejects(load(signal));assert.equal(calls.length,1);
 signal={aborted:false};mode='both';calls.length=0;await assert.rejects(load(signal));assert.equal(calls.length,2);
 console.log('PASS 7 VVS compressed transport/fallback/abort cases');
})().catch(e=>{console.error(e);process.exit(1)});
