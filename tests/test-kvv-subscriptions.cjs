const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module');
(async()=>{
 const {handleKvvSubscription}=await import('../supabase/functions/security-push/kvv-subscriptions.mjs');
 const {checkKvvReadiness}=await import('../supabase/functions/security-push/kvv-events.mjs');
 const now=Date.parse('2026-12-04T09:00:00+01:00');
 const sub={endpoint:'https://fcm.googleapis.com/fcm/send/fixture',keys:{p256dh:'A'.repeat(87),auth:'B'.repeat(22)}};
 const flat={endpoint:sub.endpoint,p256dh:sub.keys.p256dh,auth_secret:sub.keys.auth};
 const body={action:'subscribe-kvv',subscription:sub,acceptPendingDelivery:true,scope:'waldstadt'};
 const snapshot={records:[{key:'kvv:282085',fingerprint:'a'.repeat(64),waldstadt:true}]};
 let row=null,reads=0,writes=0,loads=0,readError=false,writeError=false,race=false,duplicate=false,loadError=false;
 const db={from(name){assert.equal(name,'kvv_push_subscriptions');let action,values;const filters=[];
  const q={select(){return q},eq(k,v){filters.push([k,v]);return q},update(v){action='update';values=v;return q},
   insert(v){action='insert';values=v;return q},delete(){action='delete';return q},
   async maybeSingle(){reads++;return readError?{error:{code:'fixture'}}:{data:row?structuredClone(row):null,error:null}},
   async then(resolve,reject){try{
    writes++;if(writeError)return resolve({error:{code:'fixture'}});
    if(action==='insert'){if(duplicate||row)return resolve({error:{code:'23505'}});row=structuredClone(values);return resolve({error:null});}
    if(race){race=false;row.revision='concurrent';}
    if(!row||!filters.every(([k,v])=>row[k]===v))return resolve({data:[],error:null});
    const revision=row.revision;if(action==='delete')row=null;else Object.assign(row,structuredClone(values));
    return resolve({data:[{revision}],error:null});
   }catch(e){reject(e)}}};return q;}};
 const parseSub=s=>s?.endpoint===sub.endpoint&&s.keys?.p256dh===sub.keys.p256dh&&s.keys?.auth===sub.keys.auth?{...flat}:null;
 const deps={db,parseSub,now,newRevision:()=> 'f67d7ebd-3996-46ce-a0ea-821fa134a07d',loadSnapshot:async()=>{loads++;if(loadError)throw Error('fixture');return snapshot;}};
 const call=b=>handleKvvSubscription(b,deps);
 assert.equal((await call({action:'invalid'})).status,400);
 assert.equal((await call({...body,subscription:null})).status,400);
 assert.equal((await call({...body,scope:'unknown'})).status,400);
 assert.equal((await call({...body,acceptPendingDelivery:false})).status,409);
 assert.equal(reads,0);assert.equal(writes,0);assert.equal(loads,0);
 assert.equal((await call(body)).status,200);assert.equal(row.enabled,false);
 assert.deepEqual(row.baseline,{'kvv:282085':'a'.repeat(64)});assert.equal(row.created_at,new Date(now).toISOString());
 const first=structuredClone(row);const w=writes,l=loads;
 snapshot.records[0].fingerprint='b'.repeat(64);
 const again=await call(body);assert.equal(again.body.prepared,true);assert.equal(again.body.subscribed,false);
 assert.equal(again.body.deliveryEnabled,false);assert.equal(writes,w);assert.equal(loads,l);assert.deepEqual(row,first);
 for(const field of ['auth_secret','p256dh']){
  row={...first,[field]:'different-owner'};const saved=structuredClone(row),w0=writes,l0=loads;
  assert.equal((await call(body)).status,403);assert.equal((await call({...body,action:'unsubscribe-kvv'})).status,403);
  assert.deepEqual(row,saved);assert.equal(writes,w0);assert.equal(loads,l0);
 }
 row=structuredClone(first);loadError=true;
 assert.equal((await call({...body,scope:'alle'})).status,503);assert.deepEqual(row,first);loadError=false;
 assert.equal((await call({...body,scope:'alle'})).status,200);assert.equal(row.scope,'alle');
 assert.deepEqual(row.baseline,{'kvv:282085':'b'.repeat(64)});assert.equal(row.enabled,false);
 race=true;assert.equal((await call(body)).status,409);assert.equal(row.scope,'alle');
 row=structuredClone(first);readError=true;assert.equal((await call(body)).status,503);assert.deepEqual(row,first);readError=false;
 row=structuredClone(first);writeError=true;
 assert.equal((await call({...body,action:'unsubscribe-kvv'})).status,503);assert.deepEqual(row,first);writeError=false;
 race=true;assert.equal((await call({...body,action:'unsubscribe-kvv'})).status,409);assert(row);
 assert.equal((await call({...body,action:'unsubscribe-kvv'})).status,200);assert.equal(row,null);
 const l0=loads,w0=writes;assert.equal((await call({...body,action:'unsubscribe-kvv'})).status,200);
 assert.equal(loads,l0);assert.equal(writes,w0);
 duplicate=true;assert.equal((await call(body)).status,409);assert.equal(row,null);duplicate=false;
 writeError=true;assert.equal((await call(body)).status,503);assert.equal(row,null);writeError=false;
 row={...first,enabled:true};assert.equal((await call(body)).status,409);assert.equal(row.enabled,true);
 // Real request routing and actual subscription parsing, with fixture DB only.
 row=null;let handler;const sandbox={Deno:{env:{get:k=>k==='DISPATCH_SECRET'?'fixture-secret':'fixture'},serve:h=>handler=h},
  createClient:()=>db,webpush:{setVapidDetails(){},sendNotification(){throw Error('No push allowed');}},
  handleKvvSubscription:(b,d)=>handleKvvSubscription(b,{...deps,parseSub:d.parseSub}),checkKvvReadiness,
  URL,Request,Response,Date,Intl,AbortSignal,console};
 const code=stripTypeScriptTypes(fs.readFileSync('supabase/functions/security-push/index.ts','utf8').replace(/^import .*;\n/gm,''));
 vm.runInNewContext(code,sandbox);
 const req=async b=>handler(new Request('https://fixture.test',{method:'POST',headers:{'content-type':'application/json','origin':'https://cybersecuritych8000.github.io'},body:JSON.stringify(b)}));
 assert.equal((await req({...body,subscription:{...sub,endpoint:'https://127.0.0.1/private'}})).status,400);
 assert.equal((await req({...body,acceptPendingDelivery:false})).status,409);
 const registered=await req(body);assert.equal(registered.status,200);assert.equal((await registered.json()).deliveryEnabled,false);
 assert.equal((await req({...body,action:'unsubscribe-kvv'})).status,200);assert.equal(row,null);
 assert.equal((await req({action:'dispatch'})).status,401);
 const capabilities=await (await handler(new Request('https://fixture.test'))).json();
 assert.equal(capabilities.kvvReady,false);assert.equal(capabilities.kvvStoragePreparation,true);
 const sql=fs.readFileSync('supabase/kvv-push-schema.sql','utf8');
 assert(sql.includes('enable row level security'));assert(sql.includes('from public, anon, authenticated'));
 assert(sql.includes('check (enabled = false)'));assert(!/create policy|security definer|cron\.schedule/i.test(sql));
 console.log('PASS isolated KVV pending storage: consent, both-key ownership, no replay/reset, scope change, CAS/races, unique insert, failures retain state, unsubscribe isolation, real handler validation, disabled-only schema; fixture DB, no broadcast/device delivery.');
})().catch(e=>{console.error(e);process.exit(1)});
