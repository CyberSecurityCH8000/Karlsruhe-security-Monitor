// Run with: node tests/test_kvv_resume.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','kvv-departures.js'),'utf8');
let now=Date.parse('2026-12-30T07:40:00Z'),requests=0,fail=false,stale=false;
class Clock extends Date{static now(){return now}}
class Element{constructor(){this.children=[];this.textContent=''}setAttribute(){}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}}
const listeners={},docListeners={},timers=[],events=[];
const main=new Element(),document={hidden:false,querySelector:s=>s==='main'?main:null,createElement:()=>new Element(),addEventListener:(n,f)=>docListeners[n]=f};
const navigator={onLine:true};
const origin='https://projekte.kvv-efa.de/sl3-alone/XSLT_DM_REQUEST?nameInfo_dm=7000408&useRealtime=1';
function board(t){const time=new Date(t).toISOString(),planned=new Date(t+600000).toISOString();return {schemaVersion:1,stopId:'7000408',stopName:'Waldstadt Zentrum',sourceTime:time,retrievedAt:time,gps:false,source:origin,license:'test',scope:'test',gaps:[],items:[{id:'a'.repeat(64),line:'4',direction:'Oberreut',platform:'1',positionType:'none',plannedAt:planned,expectedAt:planned,delayMinutes:0,status:'prediction'}]}}
const archive=board(now);
const window={dispatchEvent:e=>events.push(e.detail)};
const ctx={document,navigator,window,CustomEvent:class{constructor(type,opts){this.detail=opts.detail}},Date:Clock,Intl,URL,AbortSignal,addEventListener:(n,f)=>listeners[n]=f,setInterval:(f,ms)=>timers.push({f,ms}),fetch:async url=>{
 if(url.startsWith('https://luxiicqyioqgjhdxgfyz.supabase.co/')){requests++;if(fail)throw Error('test outage');const payload=board(now-(stale?240000:0));return {ok:true,url,json:async()=>[{id:'kvv:7000408',result:'ok',checked_at:payload.retrievedAt,retrieved_at:payload.retrievedAt,payload}]}}
 return {ok:true,json:async()=>archive};
}};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 vm.runInNewContext(src,ctx);await flush();
 const status=main.children[0].children[2];
 assert.equal(requests,1);assert.equal(events.at(-1).path,'server');
 assert.match(status.textContent,/Serverabruf vom KVV/);assert.doesNotMatch(status.textContent,/ARCHIVSTAND/);
 document.hidden=true;now+=14*60000;timers.find(x=>x.ms===60000).f();docListeners.visibilitychange();await flush();assert.equal(requests,1);
 document.hidden=false;docListeners.visibilitychange();await flush();assert.equal(requests,2);assert.equal(events.at(-1).sourceTime,new Date(now).toISOString());
 assert.match(status.textContent,/Quellenalter 0 Sek/);assert.doesNotMatch(status.textContent,/ARCHIVSTAND/);
 listeners.pageshow({persisted:true});await flush();assert.equal(requests,2,'duplicate lifecycle events must not double-fetch');
 now+=4*60000;listeners.pageshow({persisted:true});await flush();assert.equal(requests,3);
 navigator.onLine=false;document.hidden=true;docListeners.visibilitychange();document.hidden=false;docListeners.visibilitychange();await flush();assert.equal(requests,3);
 assert.match(status.textContent,/ARCHIVSTAND/);assert.match(status.textContent,/OFFLINEARCHIV/);
 now+=60000;navigator.onLine=true;listeners.online();await flush();assert.equal(requests,4);
 assert.doesNotMatch(status.textContent,/ARCHIVSTAND|OFFLINEARCHIV/);
 now+=4*60000;fail=true;docListeners.visibilitychange();await flush();assert.equal(requests,5);assert.equal(events.at(-1),null,'failed live request must not announce archival data as live');
 assert.match(status.textContent,/ARCHIVSTAND/);assert.match(status.textContent,/letzter geprüfter Stand bleibt erhalten/);
 now+=60000;fail=false;timers.find(x=>x.ms===60000).f();await flush();assert.equal(requests,6);
 assert.equal(events.at(-1).path,'server');assert.doesNotMatch(status.textContent,/ARCHIVSTAND|fehlgeschlagen/);
 now+=240000;stale=true;docListeners.visibilitychange();await flush();assert.equal(requests,7);
 assert.equal(events.at(-1),null,'stale server board must not become live');assert.match(status.textContent,/ARCHIVSTAND/);
 now+=60000;stale=false;timers.find(x=>x.ms===60000).f();await flush();assert.equal(requests,8);
 assert.equal(events.at(-1).sourceTime,new Date(now).toISOString());assert.doesNotMatch(status.textContent,/ARCHIVSTAND|fehlgeschlagen/);
 console.log('PASS actual KVV script in simulated DOM: startup, 14-minute background return, bfcache, deduplication, offline/reconnect, outage and stale-server archive visibility, automatic timer recovery; no Android device E2E claim');
})().catch(err=>{console.error(err);process.exitCode=1});

