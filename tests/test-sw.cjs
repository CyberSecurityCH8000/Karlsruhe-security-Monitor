const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const handlers={},stored=new Map(),origin='https://example.test/monitor/';let online=true,mode='ok';
const cache={put:async(k,v)=>stored.set(new URL(k,origin).href,v.clone()),match:async k=>stored.get(new URL(k,origin).href)?.clone()};
const self={registration:{scope:origin},clients:{claim:async()=>{},openWindow:async u=>u},addEventListener:(k,h)=>handlers[k]=h,skipWaiting:async()=>{}};
const sandbox={self,URL,Request,Response,Headers,DecompressionStream,caches:{open:async()=>cache,keys:async()=>[],delete:async()=>true},fetch:async req=>{if(online&&String(req.url||req).match(/(?:national-alerts|route-archive)\.json\.gz/))return new Response(mode==='bad'?'<bad>':require('node:zlib').gzipSync(JSON.stringify({sourceTime:'original-feed',items:[]})));if(!online)throw Error('offline');return new Response(mode==='bad'?'<html>broken</html>':JSON.stringify({updated_at:'2026-12-02T15:00:00Z',warnings:[]} ),{status:mode==='http-error'?503:200,headers:{'content-type':'application/json'}})}};
vm.runInNewContext(fs.readFileSync('sw.js','utf8'),sandbox);
async function request(path){let p;handlers.fetch({request:new Request(new URL(path,origin)),respondWith:x=>p=x});return p&&await p}
assert.equal((await request('warnings.json?v=1')).status,200);assert.equal(stored.size,1);
mode='http-error';assert.equal((await (await request('warnings.json?http=503')).json()).updated_at,'2026-12-02T15:00:00Z');assert.equal(stored.size,1);assert.equal((await request('germany.json?http=503')).status,503);
mode='bad';assert.equal((await (await request('warnings.json?v=2')).json()).updated_at,'2026-12-02T15:00:00Z');
online=false;assert.equal((await (await request('warnings.json?v=3')).json()).updated_at,'2026-12-02T15:00:00Z');assert.equal((await request('germany.json')).status,503);
assert.equal(await request('api/private'),undefined);assert.equal(await request('https://push.example.test/subscription'),undefined);assert.equal(stored.size,1);
online=true;mode='ok';const compressed=await request('traffic/national-alerts.json.gz?v=1');assert.equal(compressed.status,200);const gzKey=[...stored.keys()].find(k=>k.endsWith('traffic/national-alerts.json.gz'));assert.ok(gzKey);mode='bad';const restored=await request('traffic/national-alerts.json.gz?v=2');assert.equal(JSON.parse(require('node:zlib').gunzipSync(Buffer.from(await restored.arrayBuffer())).toString()).sourceTime,'original-feed');
mode='ok';await request('traffic/route-archive.json.gz?v=1');const archiveKey=[...stored.keys()].find(k=>k.endsWith('traffic/route-archive.json.gz'));assert.ok(archiveKey);mode='bad';const restoredArchive=await request('traffic/route-archive.json.gz?v=2');assert.equal(JSON.parse(require('node:zlib').gunzipSync(Buffer.from(await restoredArchive.arrayBuffer())).toString()).sourceTime,'original-feed');
// The new operator-notice route keeps its original saved timestamp on failures.
online=true;mode='ok';await request('traffic/rnv-notices.json?v=1');
assert.ok([...stored.keys()].some(k=>k.endsWith('/traffic/rnv-notices.json')));
mode='bad';assert.equal((await (await request('traffic/rnv-notices.json?v=2')).json()).updated_at,'2026-12-02T15:00:00Z');
online=false;assert.equal((await (await request('traffic/rnv-notices.json?offline=1')).json()).updated_at,'2026-12-02T15:00:00Z');
console.log('PASS rnv notices: allowed public route, malformed/offline retention, original clock');
online=true;mode='ok';await request('traffic/vrn-ems.json?v=1');assert.ok([...stored.keys()].some(k=>k.endsWith('/traffic/vrn-ems.json')));mode='bad';assert.equal((await (await request('traffic/vrn-ems.json?v=2')).json()).updated_at,'2026-12-02T15:00:00Z');online=false;assert.equal((await (await request('traffic/vrn-ems.json?offline=1')).json()).updated_at,'2026-12-02T15:00:00Z');console.log('PASS EMS offline/malformed response retains original archive clock');
// Real BW gzip must survive malformed refresh and offline reload without renewed clocks.
const bw=fs.readFileSync('traffic/construction/bw-current.json.gz');
online=true;sandbox.fetch=async()=>new Response(bw);
const bwpath='traffic/construction/bw-current.json.gz';
const decode=async r=>JSON.parse(require('node:zlib').gunzipSync(Buffer.from(await r.arrayBuffer())));
const first=await decode(await request(bwpath+'?online'));
assert.equal(first.sourceTime,null);assert.ok(first.featureCount>0);
sandbox.fetch=async()=>new Response(bw,{status:503});const bwHTTP=await request(bwpath+'?http-error');assert.equal(bwHTTP.headers.get('X-SOC-Archive'),'1');assert.deepEqual(await decode(bwHTTP),first);
sandbox.fetch=async()=>new Response('<html>broken</html>');
const bwBad=await request(bwpath+'?bad');assert.equal(bwBad.headers.get('X-SOC-Archive'),'1');assert.deepEqual(await decode(bwBad),first);
for(const invalid of [{...first,featureCount:0},{...first,retrievedAt:'2020-01-01T00:00:00Z'},{...first,data:{type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:null}]},featureCount:1}]){
 sandbox.fetch=async()=>new Response(require('node:zlib').gzipSync(JSON.stringify(invalid)));
 assert.deepEqual(await decode(await request(bwpath+'?invalid')),first,'invalid or older BW response must not replace the valid offline archive');
}
sandbox.fetch=async()=>{throw Error('offline')};
const bwOffline=await request(bwpath+'?offline');assert.equal(bwOffline.headers.get('X-SOC-Archive'),'1');assert.deepEqual(await decode(bwOffline),first);await cache.put(new URL(bwpath,origin).href,new Response(require('node:zlib').gzipSync('{}')));assert.equal((await request(bwpath+'?poisoned')).status,503);sandbox.fetch=async()=>new Response(bw);const bwRecovered=await request(bwpath+'?recover');assert.equal(bwRecovered.headers.get('X-SOC-Archive'),null);assert.deepEqual(await decode(bwRecovered),first);
assert.ok([...stored.keys()].some(k=>k.endsWith('/'+bwpath)));
console.log('PASS real BW gzip: HTTP503/malformed/older/offline archive flags, poisoned cache rejected, recovery, original clocks preserved');
// Real AA snapshot: disabled/partial/older responses must not poison the reload archive.
const aa=JSON.parse(fs.readFileSync('travel-updates.json','utf8')),aapath='travel-updates.json';
sandbox.fetch=async()=>new Response(JSON.stringify(aa));
assert.deepEqual(await (await request(aapath+'?good')).json(),aa);
for(const invalid of [{},{...aa,updates:[]},{...aa,countryCount:aa.countryCount+1},{...aa,updates:aa.updates.map((x,i)=>i?x:{...x,content:''})},{...aa,updated_at:'2020-01-01T00:00:00Z'},{...aa,updated_at:new Date(Date.parse(aa.updated_at)-60000).toISOString()},{...aa,updates:aa.updates.map((x,i)=>i===1?{...x,id:aa.updates[0].id}:x)},{...aa,updates:aa.updates.map((x,i)=>i?x:{...x,disclaimer:''})},{...aa,updated_at:new Date(Date.now()+3600000).toISOString()}]){
 sandbox.fetch=async()=>new Response(JSON.stringify(invalid));
 const restored=await request(aapath+'?invalid');assert.equal(restored.headers.get('X-SOC-Archive'),'1');assert.ok(JSON.stringify(await restored.json())===JSON.stringify(aa),'invalid/older AA JSON must not replace the offline country archive');
}
sandbox.fetch=async()=>{throw Error('offline')};
const offlineAA=await request(aapath+'?reload-offline');assert.equal(offlineAA.headers.get('X-SOC-Archive'),'1');assert.deepEqual(await offlineAA.json(),aa);
// An already poisoned archive must fail visibly rather than masquerade as a valid country list.
await cache.put(new URL(aapath,origin).href,new Response('{}'));assert.equal((await request(aapath+'?poisoned')).status,503);
sandbox.fetch=async()=>new Response(JSON.stringify(aa));assert.deepEqual(await (await request(aapath+'?recover')).json(),aa);
console.log('PASS real AA complete-country archive: disabled, partial, missing text, older/future, offline reload; genuine clocks preserved');
// Real BB geometry archive: incomplete/older content cannot poison offline reload.
const bb=JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync('traffic/construction/bb-current.json.gz'))),bbpath='traffic/construction/bb-current.json.gz';
sandbox.fetch=async()=>new Response(require('node:zlib').gzipSync(JSON.stringify(bb)));
assert.deepEqual(await decode(await request(bbpath+'?good')),bb);
const olderBB=JSON.parse(JSON.stringify(bb));olderBB.retrievedAt=new Date(Date.parse(bb.retrievedAt)-120000).toISOString();olderBB.responseTime=olderBB.retrievedAt;olderBB.data.timeStamp=olderBB.responseTime;
for(const invalid of [{},{...bb,featureCount:0},{...bb,data:{...bb.data,numberMatched:bb.featureCount+1}},olderBB]){
 sandbox.fetch=async()=>new Response(require('node:zlib').gzipSync(JSON.stringify(invalid)));
 const restored=await request(bbpath+'?invalid');assert.equal(restored.headers.get('X-SOC-Archive'),'1');assert.deepEqual(await decode(restored),bb);
}
sandbox.fetch=async()=>{throw Error('offline')};const bbOffline=await request(bbpath+'?offline');assert.equal(bbOffline.headers.get('X-SOC-Archive'),'1');assert.deepEqual(await decode(bbOffline),bb);
console.log('PASS BB real-gzip offline archive, invalid/partial/older rejection and explicit archive header');
// The root URL renders index.html. It must not overwrite lage.html offline.
online=true;mode='ok';
sandbox.fetch=async req=>{const path=new URL(req.url||req,origin).pathname;return new Response(path.endsWith('/lage.html')?'LAGE':'START',{headers:{'content-type':'text/html'}})};
assert.equal(await (await request('lage.html')).text(),'LAGE');
assert.equal(await (await request('./')).text(),'START');
online=false;sandbox.fetch=async()=>{throw Error('offline')};
assert.equal(await (await request('lage.html')).text(),'LAGE','root must not overwrite the offline situation view');
assert.equal(await (await request('./')).text(),'START','offline root must retain the start page');
assert.equal(await (await request('index.html')).text(),'START','root and index must share the same archive');
assert.equal(await (await request('./?home=1')).text(),'START','query variants must reuse the root archive');

// GDACS push routing, malformed payload handling, and legacy category isolation.
const notifications=[];
self.registration.showNotification=async(title,opts)=>notifications.push({title,opts});
async function simulatedPush(data){let p;handlers.push({data:{json:()=>data},waitUntil:x=>p=x});await p;return notifications.at(-1)}
const now=new Date().toISOString();
let n=await simulatedPush({kind:'gdacs',eventKey:'gdacs:FL123:1:red',body:'Test flood',sourceTime:now});
assert.equal(n.title,'GDACS – Rot');assert.equal(n.opts.tag,'gdacs:FL123:1:red');assert.equal(n.opts.data.url,'./lage.html#gdacsStatus');
n=await simulatedPush({kind:'gdacs',eventKey:'invalid',body:'Test flood',sourceTime:now});assert.equal(n.title,'GDACS – Datenhinweis');
n=await simulatedPush({kind:'gdacs',eventKey:'gdacs:FL123:1:orange',body:'Test flood',sourceTime:'2020-01-01T00:00:00Z'});assert.equal(n.title,'GDACS – Datenhinweis');
n=await simulatedPush({kind:'julia-news',edition:'2026-12-05'});assert.equal(n.opts.tag,'julia-news-2026-12-05');
n=await simulatedPush({title:'Amtliche DWD-Unwetterwarnung',body:'Test'});assert.equal(n.title,'Amtliche DWD-Unwetterwarnung');
console.log('PASS GDACS push routing; malformed/stale payload; Julia and DWD preserved');

console.log('PASS offline root/index identity and separate situation view; original timestamps, HTTP503/malformed retention, API/third-party exclusion');
})().catch(e=>{console.error(e);process.exit(1)});



