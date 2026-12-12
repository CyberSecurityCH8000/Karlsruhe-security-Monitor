const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {stripTypeScriptTypes} = require('node:module');
(async () => {
 const core = await import('../supabase/functions/security-push/kvv-events.mjs');
 const {handleKvvSubscription} = await import('../supabase/functions/security-push/kvv-subscriptions.mjs');
 const now = Date.parse('2026-12-04T08:30:00+01:00');
 const source = 'https://www.kvv.de/fahrplan/verkehrsmeldungen.html?tx_ixkvvticker_list%5BdetailID%5D=Nettro_CMS_282085';
 const item = {url:source,title:'Linie 4: Waldstadt',text:'Verkehrsmeldungen KVV Fahrplan Verkehrsmeldungen Neue Störung. Zurück zur Übersicht',
   lines:['4'],validityText:'Ende offen',listWindowText:null,positionType:'none',retrievedAt:new Date(now).toISOString()};
 const feed = {schemaVersion:1,retrievedAt:item.retrievedAt,sourceTime:null,items:[item],detailErrors:[]};
 const status = {ok:true,partial:false,checkedAt:item.retrievedAt,lastSuccessfulAt:item.retrievedAt,errors:[]};
 const inspect = (f=feed,s=status,t=now) => core.inspectKvvFeed(f,s,t);
 const clone = x => structuredClone(x);
 const first = await inspect();
 const initial = core.planKvvChanges(first,null,'waldstadt',now);
 assert.deepEqual(initial.changes,[]); assert.equal(initial.initialize,true);
 const baseline = initial.initialBaseline;
 assert.equal(core.planKvvChanges(first,baseline,'waldstadt',now).changes.length,0);
 const later=clone(feed);later.retrievedAt=later.items[0].retrievedAt=new Date(now+1000).toISOString();
 assert.equal((await inspect(later)).records[0].fingerprint,first.records[0].fingerprint);
 const list=clone(feed);list.items[0].listWindowText='Von 01.12. bis 31.12.';
 list.items[0].text='Verkehrsmeldungen KVV Fahrplan Verkehrsmeldungen Von 01.12. bis 31.12. Neue Störung. Zurück zur Übersicht';
 assert.equal((await inspect(list)).records[0].fingerprint,first.records[0].fingerprint);
 for(const field of ['title','text','validityText']) {
  const f=clone(feed);f.items[0][field]+=' fachlich geändert';
  assert.equal(core.planKvvChanges(await inspect(f),baseline,'waldstadt',now).changes[0].change,'changed');
 }
 const other=clone(feed);other.items[0].url=source.replace('282085','282086');other.items[0].lines=['S41'];other.items[0].title='Andere Linie';
 assert.equal(core.planKvvChanges(await inspect(other),baseline,'waldstadt',now).changes.length,0);
 assert.equal(core.planKvvChanges(await inspect(other),baseline,'alle',now).changes[0].change,'new');
 const empty=clone(feed);empty.items=[];
 assert.equal(core.planKvvChanges(await inspect(empty),baseline,'alle',now).changes.length,0);
 assert.deepEqual(core.planKvvChanges(await inspect(empty),baseline,'alle',now).initialBaseline,null);
 const quiet=core.planKvvChanges(await inspect(other),baseline,'alle',Date.parse('2026-12-04T23:00:00+01:00'));
 assert.equal(quiet.windowOpen,false);assert.equal(quiet.changes.length,0);assert.equal(quiet.initialBaseline,null);
 for(const [at,expected] of [['05:59',false],['06:00',true],['21:59',true],['22:00',false]])
  assert.equal(core.inKvvWindow(Date.parse('2026-12-04T'+at+':00+01:00')),expected);
 assert.equal(core.inKvvWindow(Date.parse('2026-07-04T04:00:00Z')),true);
 assert.equal(core.inKvvWindow(Date.parse('2026-07-04T20:00:00Z')),false);
 const mirror=clone(feed);mirror.items.push({...item,url:source.replace('www.kvv.de','www.vbk.info'),text:item.text.replace('KVV','VBK')});
 assert.equal((await inspect(mirror)).records.length,1);
 mirror.items[1].text+=' Unterschied';await assert.rejects(inspect(mirror),/Conflicting/);
 const avg=clone(feed);avg.items.push({...item,url:source.replace('www.kvv.de','www.avg.info').replace('Nettro_CMS_','')});
 assert.equal((await inspect(avg)).records.length,2);
 const legacy=clone(feed);legacy.items[0].url=source.replace('Nettro_CMS_282085','110009851_KVV_ICSKVV');
 assert.equal((await inspect(legacy)).records[0].key,'kvv:110009851_KVV_ICSKVV');
 for (const mutate of [f=>f.schemaVersion=2,f=>f.items=null,f=>f.detailErrors.push('failed'),
  f=>f.items[0].url='https://127.0.0.1/internal',f=>f.items[0].url=source.replace('https:','http:'),
  f=>f.items[0].positionType='gps',f=>f.items[0].archivedAt=item.retrievedAt,f=>f.items[0].lines=[null],
  f=>f.items[0].retrievedAt='2020-01-01T00:00:00Z',f=>f.retrievedAt='2020-01-01T00:00:00Z',
  f=>f.retrievedAt='2026-12-05T00:00:00Z',f=>f.items[0].text='',f=>f.items[0].text='x'.repeat(50001)]) {
  const f=clone(feed);mutate(f);await assert.rejects(inspect(f));
 }
 for(const s of [{...status,partial:true},{...status,errors:['failed']},{...status,ok:false},
  {...status,lastSuccessfulAt:new Date(now-120000).toISOString()}]) await assert.rejects(inspect(feed,s));
 assert.throws(()=>core.planKvvChanges(first,[]));assert.throws(()=>core.planKvvChanges(first,{'kvv:1':'bad'}));
 assert.throws(()=>core.planKvvChanges(first,baseline,'unsupported'));
 // Execute the current real production snapshot too, using its ORIGINAL retrieval time.
 const production=JSON.parse(fs.readFileSync('kvv-notices.json'));
 const productionStatus=JSON.parse(fs.readFileSync('kvv-source-status.json'));
 // A source outage must fail closed for push without blocking unrelated source refreshes.
 // Keep the production error state intact; fixture checks above exercise healthy data.
 if (production.detailErrors?.length || productionStatus.ok !== true ||
     productionStatus.partial !== false || productionStatus.errors?.length) {
  await assert.rejects(core.inspectKvvFeed(production,productionStatus,Date.parse(production.retrievedAt)),
    /Incomplete KVV source check/);
 } else {
  const actual=await core.inspectKvvFeed(production,productionStatus,Date.parse(production.retrievedAt));
  assert(actual.records.length>0);assert.equal(core.planKvvChanges(actual,null,'alle',now).changes.length,0);
 }
 // Regression: a retained partial production snapshot is rejected, never repaired by a test.
 const partialProduction=clone(feed);partialProduction.detailErrors=[{url:source,error:'HTTP 502'}];
 await assert.rejects(core.inspectKvvFeed(partialProduction,{...status,ok:false,partial:true,errors:['HTTP 502']},now),
   /Incomplete KVV source check/);
 const requests=[];
 const fakeFetch=async url=>{requests.push(url);return new Response(JSON.stringify(url.endsWith('kvv-notices.json')?feed:status));};
 const check=await core.checkKvvReadiness(fakeFetch,now);
 assert.equal(check.sent,0);assert.equal(check.storageWrites,0);assert.equal(check.initialNotifications,0);
 assert.equal(requests.length,2);assert(requests.every(x=>x.startsWith('https://cybersecuritych8000.github.io/Karlsruhe-security-Monitor/')));
 await assert.rejects(core.checkKvvReadiness(async()=>new Response('failed',{status:503}),now));
 // Exercise the real edge request handler. No real network, subscriptions or push.
 let handler,dbCalls=0,sends=0,checks=0,checkFails=false;
 const code=stripTypeScriptTypes(fs.readFileSync('supabase/functions/security-push/index.ts','utf8').replace(/^import .*;\n/gm,''));
 const sandbox={Deno:{env:{get:k=>k==='DISPATCH_SECRET'?'fixture-secret':'fixture'},serve:h=>handler=h},
  createClient:()=>({from(){dbCalls++;throw new Error('Dry run must not use DB');}}),
  webpush:{setVapidDetails(){},sendNotification(){sends++;throw new Error('No push');}},
  handleKvvSubscription,checkKvvReadiness:async()=>{checks++;if(checkFails)throw Error('fixture');return check;},
  URL,Request,Response,Date,Intl,AbortSignal,console};
 vm.runInNewContext(code,sandbox);
 const request=async(body,secret)=>handler(new Request('https://fixture.test',{method:'POST',headers:{'content-type':'application/json',...(secret?{'x-dispatch-secret':secret}:{})},body:JSON.stringify(body)}));
 const get=await (await handler(new Request('https://fixture.test'))).json();
 assert.equal(get.kvvReady,false);assert.equal(get.kvvDryRun,true);
 assert.equal((await request({action:'check-kvv'})).status,401);assert.equal(checks,0);
 assert.equal((await request({action:'check-kvv'},'wrong')).status,401);assert.equal(checks,0);
 assert.equal((await request({action:'check-kvv'},'fixture-secret')).status,200);
 checkFails=true;assert.equal((await request({action:'check-kvv'},'fixture-secret')).status,503);
 assert.equal((await request({action:'subscribe-kvv'})).status,400);
 assert.equal(dbCalls,0);assert.equal(sends,0);
 console.log('PASS KVV factual fingerprints, original-ID dedup, baseline/no replay, scope, Berlin quiet hours, freshness/schema/source failure, production snapshot, guarded dry run and zero writes/sends. Subscription/delivery E2E OPEN.');
})().catch(error=>{console.error(error);process.exit(1);});
