'use strict';
const fs=require('node:fs'),vm=require('node:vm'),a=require('node:assert/strict');
const source=fs.readFileSync('mannheim-netz.js','utf8'),M=require('../mannheim-netz.js');
const originalAt=Date.parse('2026-12-27T18:00:00Z'),originalSource=Date.parse('2026-12-20T12:00:00Z');
const feature={type:'Feature',properties:{name:'Original geprüfte Linie'},geometry:{type:'MultiLineString',coordinates:[[[8.46,49.48],[8.47,49.49]]]}};
const data={type:'FeatureCollection',features:[feature]};
function packed(at=originalAt,sourceTime=originalSource){return {schemaVersion:1,kind:'lines',source:M.feeds.lines.url,license:'DL-DE BY 2.0',retrievedAt:new Date(at).toISOString(),sourceTime:new Date(sourceTime).toISOString(),data}}
function node(tag,text){return{tag,textContent:text||'',style:{},children:[],append(...v){this.children.push(...v)},prepend(v){this.children.unshift(v)},setAttribute(){}}}
async function scenario(cacheValue,server,archive=false,options={}){
 let at=originalAt+600000,drawn=[],removed=0,fetches=0;const events={},timers=[],panel=node('section'),storage=new Map([['soc-vrn-netz-v1:lines',JSON.stringify(cacheValue)],['soc-vrn-netz-v1:lines:enabled','true']]);
 class Clock extends Date{constructor(...v){super(...(v.length?v:[at]))}static now(){return at}}
 const context={window:{securityMap:{removeLayer(){removed++},setView(){}}},document:{hidden:false,createElement:node,getElementById:()=>panel},navigator:{onLine:true},location:{origin:'https://example.test'},L:{canvas:()=>({}),geoJSON:d=>{if(options.drawError)throw new TypeError('renderer failed');drawn.push(JSON.parse(JSON.stringify(d)));return{addTo(){return this}}}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},Date:Clock,URL,AbortController,Uint8Array,TextDecoder,Blob,Response,DecompressionStream,console,Map,Set,setTimeout,clearTimeout,setInterval:f=>timers.push(f),addEventListener:(k,f)=>{const prior=events[k];events[k]=()=>{if(prior)prior();f()}},fetch:async()=>{fetches++;if(server instanceof Error)throw server;return{ok:options.http===undefined||options.http===200,status:options.http||200,headers:{get:()=>archive?'1':null},url:'https://example.test/traffic/vrn-netz/lines.json.gz',arrayBuffer:async()=>{if(options.readError)throw new TypeError('body failed');return options.bytes||new TextEncoder().encode(JSON.stringify(server)).buffer}}}};
 context.window.L=context.L;vm.runInNewContext(source,context);await new Promise(r=>setTimeout(r,40));const row=panel.children[0].children[4],status=row.children[1],toggle=row.children[0].children[0];
 return{status,storage,drawn,events,context,timers,toggle,fetches,removed,setTime:n=>at=n};
}
(async()=>{
 const cached={at:originalAt,sourceTime:originalSource,data};
 const errors=[
  [new TypeError('Failed to fetch'),{},/Transport · TypeError: Failed to fetch/],
  [Object.assign(new Error('aborted'),{name:'AbortError'}),{},/Transport · AbortError/],
  [packed(),{http:503},/Transport · Error: Serverexport HTTP 503/],
  [packed(),{readError:true},/Antwort lesen · TypeError/],
  [packed(),{bytes:new TextEncoder().encode('{').buffer},/JSON · SyntaxError/],
  [packed(),{bytes:new Uint8Array([31,139,0,0]).buffer},/Gzip · /],
  [{...packed(),source:'https://invalid.example/'},{},/Validierung · Error/],
  [packed(),{drawError:true},/Kartenaufbau · TypeError/],
 ];
 for(const [reply,options,message] of errors){
  const failed=await scenario(null,reply,false,options);
  a.match(failed.status.textContent,/Netzexport nicht bestätigt/);
  a.match(failed.status.textContent,message);
  a.equal(failed.drawn.length,0,'failed processing cannot publish a geometry');
  a.equal(failed.storage.get('soc-vrn-netz-v1:lines'),'null','failed processing cannot invent an archive or clocks');
 }
 console.log('PASS 8 actual VRN UI failure stages: transport/type, abort, HTTP503, body read, JSON, gzip, provenance, renderer; no synthetic archive/clocks');

 let s=await scenario(cached,packed(originalAt-60000));a.match(s.status.textContent,/Archivstand/);a.equal(s.drawn.length,1,'older server response must not replace the cached geometry');a.match(s.status.textContent,/19:00:00/,'original retrieval clock remains visible');a.match(s.status.textContent,/Quellenänderung/,'source clock survives archive restore');
 s=await scenario(cached,packed(originalAt+60000,originalSource-60000));a.equal(s.drawn.length,1,'new retrieval cannot hide a regressed source clock');a.match(s.status.textContent,/Archivstand/);
 s=await scenario(cached,new Error('offline'));a.equal(s.drawn.length,1);a.match(s.status.textContent,/Archivstand/);a.match(s.status.textContent,/Quellenänderung/);
 const poisoned={...cached,data:{type:'FeatureCollection',features:[{...feature,geometry:{type:'MultiLineString',coordinates:[[[999,49],[8.4,49]]]}}]}};
 s=await scenario(poisoned,new Error('offline'));a.equal(s.drawn.length,0,'malformed cached geometry must not be drawn');a.match(s.status.textContent,/nicht bestätigt/);
 const legacy={at:originalAt,data};s=await scenario(legacy,new Error('offline'));a.equal(s.drawn.length,1);a.doesNotMatch(s.status.textContent,/Quellenänderung/,'legacy source clock remains unknown');
 s=await scenario(cached,packed(originalAt+60000));a.equal(s.drawn.length,2);a.match(s.status.textContent,/^Netzexport/);const saved=JSON.parse(s.storage.get('soc-vrn-netz-v1:lines'));a.equal(saved.at,originalAt+60000);a.equal(saved.sourceTime,originalSource);
 const archiveReply=await scenario(cached,packed(originalAt+60000),true);a.match(archiveReply.status.textContent,/Archivstand/);a.match(archiveReply.status.textContent,/Offlinebestand/);
 s.context.navigator.onLine=false;s.events.offline();a.match(s.status.textContent,/Archivstand/);s.setTime(originalAt+60000+2*86400000);s.timers[0]();a.match(s.status.textContent,/Archivstand/);a.equal(JSON.parse(s.storage.get('soc-vrn-netz-v1:lines')).at,originalAt+60000);
 console.log('PASS actual VRN network UI: older retrieval/source rejected before draw; original cached clocks/geometry retained; poisoned cache rejected; legacy unknown source preserved; valid recovery saves both clocks; offline ageing without timestamp renewal');
})().catch(e=>{console.error(e);process.exitCode=1});

(async()=>{
 const z=require('node:zlib'),handlers={},stored=new Map(),origin='https://example.test/monitor/';let payload=packed(),http=200;
 const cache={put:async(k,v)=>stored.set(new URL(k,origin).href,v.clone()),match:async k=>stored.get(new URL(k,origin).href)?.clone()};
 const self={registration:{scope:origin},clients:{claim:async()=>{}},addEventListener:(k,h)=>handlers[k]=h,skipWaiting:async()=>{}};
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self,Date,URL,Request,Response,Headers,DecompressionStream,caches:{open:async()=>cache,keys:async()=>[]},fetch:async()=>new Response(z.gzipSync(JSON.stringify(payload)),{status:http})});
 const path='traffic/vrn-netz/lines.json.gz',decode=async r=>JSON.parse(z.gunzipSync(Buffer.from(await r.arrayBuffer())));
 async function request(){let p;handlers.fetch({request:new Request(new URL(path,origin)),respondWith:x=>p=x});a.ok(p);return await p}
 const good=packed();a.deepEqual(await decode(await request()),good);
 for(const mutate of [d=>d.retrievedAt=new Date(originalAt-1).toISOString(),d=>d.sourceTime=new Date(originalSource-1).toISOString(),d=>d.data.features[0].geometry.coordinates[0][0]=[999,49],d=>d.source='https://example.test/invalid',d=>d.data.features[0].properties.name='',d=>d.data.features.push({type:'Feature',properties:{},geometry:null})]){
  payload=JSON.parse(JSON.stringify(good));mutate(payload);const r=await request();a.equal(r.headers.get('X-SOC-Archive'),'1');a.deepEqual(await decode(r),good);
 }
 http=503;const archived=await request();a.equal(archived.headers.get('X-SOC-Archive'),'1');a.deepEqual(await decode(archived),good);
 stored.set(new URL(path,origin).href,new Response(z.gzipSync('{}')));a.equal((await request()).status,503,'poisoned cache must not become a public archive');
 http=200;payload=packed(originalAt+60000);const recovered=await request();a.equal(recovered.headers.get('X-SOC-Archive'),null);a.deepEqual(await decode(recovered),payload);
 console.log('PASS actual VRN service worker: canonical geometry/source validation; older retrieval/source rejected; last-good gzip retained with archive header; HTTP503; poisoned cache rejected; valid recovery with genuine clocks');
})().catch(e=>{console.error(e);process.exitCode=1});

(async()=>{
 const handlers={},stored=new Map(),scope='https://example.test/monitor/';
 const aa=at=>({type:'complete_official_country_details',updated_at:at,sourceTime:'2026-12-20T12:00:00Z',countryCount:1,
  updates:[{id:'212208',countryCode:'CU',title:'Kuba',url:'https://www.auswaertiges-amt.de/test',content:'Vollständiger Testinhalt',disclaimer:'Test-Haftungshinweis',lastChanges:'Test',warning:false,partialWarning:false,situationWarning:false,situationPartWarning:false}]});
 let payload=aa('2026-12-27T18:00:00Z'),writeFailure=false,readFailure=false;
 const cache={match:async k=>stored.get(String(k))?.clone(),put:async(k,r)=>{if(writeFailure)throw Object.assign(new Error('quota'),{name:'QuotaExceededError'});stored.set(String(k),r.clone())}};
 const cacheAPI={open:async()=>cache};
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self:{registration:{scope},clients:{claim:async()=>{}},addEventListener:(k,h)=>handlers[k]=h},caches:cacheAPI,Date,URL,Request,Response,Headers,DecompressionStream,fetch:async()=>{
  if(readFailure)return new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('{"updates":'));c.error(new TypeError('network body interrupted'))}}));
  return new Response(JSON.stringify(payload),{headers:{'Content-Type':'application/json','Content-Encoding':'br','Content-Length':'123'}});
 }});
 async function request(){let p;handlers.fetch({request:new Request(scope+'travel-updates.json'),respondWith:r=>p=r});return await p}
 writeFailure=true;
 let r=await request();a.equal(r.status,200,'cache quota must not turn valid current AA data into HTTP503');a.equal(r.headers.get('X-SOC-Cache-Error'),'write-failed');a.deepEqual(await r.json(),payload);a.equal(stored.size,0,'no invented archive');
 a.equal(r.headers.get('Content-Encoding'),null,'decoded bytes cannot retain upstream compression metadata');a.equal(r.headers.get('Content-Length'),null);
 writeFailure=false;r=await request();a.deepEqual(await r.json(),payload);const key=scope+'travel-updates.json',prior=payload;
 writeFailure=true;payload=aa('2026-12-27T18:01:00Z');r=await request();a.deepEqual(await r.json(),payload,'valid newer data remains available with a full cache');a.deepEqual(await stored.get(key).clone().json(),prior,'failed write preserves original archive');
 readFailure=true;r=await request();a.equal(r.headers.get('X-SOC-Archive'),'1');a.deepEqual(await r.json(),prior,'interrupted response is rejected before returning data and uses original archive');
 stored.clear();a.equal((await request()).status,503,'interrupted body without confirmed archive remains an error');
 console.log('PASS actual public SW storage/body regression: valid AA remains HTTP200 on quota error; cache limitation header; original archive retained; interrupted body selects validated archive or HTTP503; decoded transfer headers removed');
})().catch(e=>{console.error(e);process.exitCode=1});

(async()=>{
 const handlers={},scope='https://example.test/monitor/',oldName='ka-monitor-before-quota',entries=new Map(),deleted=[],fresh=new Map();
 const data={type:'complete_official_country_details',updated_at:'2026-12-27T18:00:00Z',sourceTime:'2026-12-20T12:00:00Z',countryCount:1,
  updates:[{id:'212208',countryCode:'CU',title:'Kuba',url:'https://www.auswaertiges-amt.de/test',content:'Geprüfter Testbestand',disclaimer:'Test-Haftung',lastChanges:'Test',warning:false,partialWarning:false,situationWarning:false,situationPartWarning:false}]};
 const key=scope+'travel-updates.json';entries.set(key,new Response(JSON.stringify(data)));
 let quota=true,networkDown=false,skipped=0,claimed=0;
 const old={match:async k=>entries.get(new URL(k,scope).href)?.clone()};
 const current={match:async k=>fresh.get(new URL(k,scope).href)?.clone(),put:async(k,r)=>{if(quota)throw Object.assign(new Error('full'),{name:'QuotaExceededError'});fresh.set(new URL(k,scope).href,r.clone())}};
 const cacheAPI={keys:async()=>[oldName],open:async name=>name===oldName?old:current,delete:async name=>{deleted.push(name);return true}};
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self:{registration:{scope},clients:{claim:async()=>claimed++},skipWaiting:async()=>skipped++,addEventListener:(k,h)=>handlers[k]=h},caches:cacheAPI,Date,URL,Request,Response,Headers,DecompressionStream,fetch:async()=>{if(networkDown)throw new TypeError('offline');return new Response('shell')}});
 async function lifecycle(name){let p;handlers[name]({waitUntil:x=>p=x});await p}
 await lifecycle('install');a.equal(skipped,1,'quota cannot block installation of the recovery worker');
 await lifecycle('activate');a.equal(claimed,1);a.deepEqual(deleted,[],'incomplete migration cannot delete the last confirmed archive');
 networkDown=true;let response;handlers.fetch({request:new Request(key),respondWith:p=>response=p});const r=await response;a.equal(r.headers.get('X-SOC-Archive'),'1');a.deepEqual(await r.json(),data,'new worker must read through the retained old archive with original clocks');
 quota=false;fresh.set(key,entries.get(key).clone());await lifecycle('activate');a.deepEqual(deleted,[oldName],'old cache may be retired only after all its known entries are present');
 console.log('PASS actual SW quota migration: installation/activation succeed; incomplete archive preserved and read through; original clocks; old cache retired only after verified copy');
})().catch(e=>{console.error(e);process.exitCode=1});
