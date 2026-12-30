const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict');
(async()=>{
function el(tag){let t='';return {tag,children:[],append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x;t=''},setAttribute(){},get textContent(){return t},set textContent(v){t=v;this.children=[]}}}
const text=e=>e.textContent+e.children.map(x=>typeof x==='string'?x:text(x)).join(' '),main=el('main'),timers=[],events={};let wall=Date.parse('2026-12-04T15:02:30Z');class Clock extends Date{static now(){return wall}}
const production={schemaVersion:1,stopId:'7000408',stopName:'Waldstadt Zentrum',sourceTime:'2026-12-04T16:02:18+01:00',retrievedAt:'2026-12-04T15:02:30Z',gps:false,source:'https://projekte.kvv-efa.de/sl3-alone/XSLT_DM_REQUEST?nameInfo_dm=7000408&useRealtime=1',license:'Original rights not established',scope:'one stop only',gaps:['No GPS'],items:[{id:'a'.repeat(64),line:'4',direction:'Waldstadt',platform:'Gleis 2',plannedAt:'2026-12-04T16:06:00+01:00',expectedAt:null,delayMinutes:null,status:'cancelled',positionType:'none'},{id:'b'.repeat(64),line:'4',direction:'Oberreut',platform:'Gleis 1',plannedAt:'2026-12-04T16:11:00+01:00',expectedAt:'2026-12-04T16:17:00+01:00',delayMinutes:6,status:'prediction',positionType:'none'},{id:'c'.repeat(64),line:'4',direction:'Waldstadt',platform:'Gleis 2',plannedAt:'2026-12-04T16:16:00+01:00',expectedAt:null,delayMinutes:null,status:'scheduled-only',positionType:'none'}]};let reply=structuredClone(production);
const sandbox={document:{querySelector:s=>s==='main'?main:null,createElement:el,hidden:false,addEventListener:(k,f)=>events[k]=f},navigator:{onLine:true},Date:Clock,Intl,URL,setInterval:(f,ms)=>timers.push({f,ms}),addEventListener:(k,f)=>events[k]=f,fetch:async()=>{const chosen=reply;if(chosen instanceof Error)throw chosen;return{ok:true,json:async()=>typeof chosen==='function'?chosen():chosen}}};
vm.runInNewContext(fs.readFileSync('kvv-departures.js','utf8'),sandbox);const settle=()=>new Promise(r=>setImmediate(r));await settle();const panel=main.children[0],status=panel.children[2],filter=panel.children[3],body=panel.children[4],reload=panel.children[5].onclick;
a.match(text(body),/Ausfall gemeldet/);a.match(text(body),/\+6 Min/);a.match(text(body),/nur Soll/);a.match(status.textContent,/ARCHIVSTAND/);a.match(text(body),/Historischer Stand/);filter.value='important';filter.onchange();a.match(text(body),/2 angezeigte/);a.doesNotMatch(text(body),/nur Soll/);filter.value='all';filter.onchange();
const mutate=[d=>d.items=null,d=>d.items.push(d.items[0]),d=>d.items[0].positionType='gps',d=>d.items[0].expectedAt=d.items[0].plannedAt,d=>d.items[1].delayMinutes=0,d=>d.source='https://example.org/',d=>d.stopId='wrong',d=>d.sourceTime='2099-01-01T00:00:00Z',d=>d.retrievedAt='2026-12-04T15:02:30',d=>d.gaps=[null],d=>d.items[0].plannedAt='invalid',d=>d.items[1].status='unknown'];
for(const f of mutate){reply=structuredClone(production);f(reply);await reload();a.match(status.textContent,/bleibt erhalten/);a.match(text(body),/Historischer Stand/);a.match(text(body),/Waldstadt/)}
reply=structuredClone(production);await reload();wall+=180001;timers.find(x=>x.ms===15000).f();a.match(status.textContent,/ARCHIVSTAND/);a.match(text(body),/Historischer Stand/);sandbox.navigator.onLine=false;events.offline();a.match(status.textContent,/OFFLINEARCHIV/);sandbox.navigator.onLine=true;
wall=Date.parse('2026-12-04T15:02:30Z');reply=structuredClone(production);reply.items[0].direction='<img onerror=alert(1)>';await reload();a.match(text(body),/<img onerror/);a.doesNotMatch(status.textContent,/bleibt erhalten/);reply=new Error('network');await reload();a.match(status.textContent,/bleibt erhalten/);
reply=structuredClone(production);await reload();let release;reply=()=>new Promise(r=>release=r);const old=reload();await settle();reply=structuredClone(production);reply.items[0].direction='Latest';await reload();release(production);await old;a.match(text(body),/Latest/);
reply=structuredClone(production);reply.sourceTime='2026-12-04T15:02:17Z';await reload();a.match(status.textContent,/bleibt erhalten/);a.match(text(body),/Latest/);
for(const f of ['index.html','lage.html'])a.match(fs.readFileSync(f,'utf8'),/src="\.\/kvv-departures.js"/);for(const n of ['kvv-departures.js','kvv-departures.json'])a.ok(fs.readFileSync('sw.js','utf8').includes(n));
const source=fs.readFileSync('kvv-departures.js','utf8');a.match(source,/credentials:'omit'/);a.match(source,/redirect:'error'/);a.match(source,/signal:AbortSignal.timeout\(10000\)/);a.match(source,/function parseBoard/);a.match(source,/data-server-now/);a.match(source,/ka-kvv-live/);

 // Exercise the new live path through the real production refresh function.
 // This fixture represents the DOM structure of the inspected operator response.
 wall=Date.parse('2026-12-04T15:02:30Z');
 let operatorTime='2026-12-04T16:02:18',liveEvents=[],directCalls=0,archiveCalls=0;
 const tn=t=>({nodeType:3,textContent:t});
 const values={'date':'20261204','stop':'7000408','rtime':'2026120416.0017.00','realtime-id':'s26-kvv-21004-R-E.277'};
 const fields={
 '.std3_dm-time:not(.std3_realtime-column)':{textContent:'16:11'},
 '.std3_realtime-column':{textContent:'16:17'},
 '.std3_mot-label':{childNodes:[{nodeType:1,textContent:'Straßenbahn ',classList:{contains:k=>k==='std3_sr-only'}},tn('4')]},
 '.std3_dm-mot-info':{childNodes:[{nodeType:1,textContent:'4'},tn('Oberreut'),{nodeType:1,textContent:'Gleis 1'}]},
 '.std3_secFont':{textContent:'Gleis 1'}
 };
 const boardRow={getAttribute:k=>k==='data-server-now'?operatorTime:values[k.slice(5)]??null,querySelectorAll:s=>fields[s]?[fields[s]]:[],querySelector:()=>null};
 sandbox.DOMParser=class{parseFromString(){return{querySelectorAll:s=>s==='.std3_departure-line'?[boardRow]:[]}}};
 sandbox.crypto=require('node:crypto').webcrypto;sandbox.TextEncoder=TextEncoder;sandbox.AbortSignal=AbortSignal;
 sandbox.CustomEvent=class{constructor(type,opts){this.type=type;this.detail=opts.detail}};
 sandbox.window={dispatchEvent:e=>liveEvents.push(e)};
 sandbox.fetch=async (url,options)=>{
  if(String(url).includes('supabase.co/'))throw Error('server fixture unavailable');
  if(String(url).startsWith('https://projekte.kvv-efa.de/')){
   directCalls++;a.equal(options.credentials,'omit');a.equal(options.redirect,'error');
   return{ok:true,url,headers:{get:()=> 'text/html'},text:async()=>'<html>fixture</html>'};
  }
  archiveCalls++;return{ok:true,json:async()=>structuredClone(production)};
 };
 await reload();
 a.equal(directCalls,1);a.equal(archiveCalls,0);a.match(status.textContent,/Direkt vom KVV/);a.match(text(body),/\+6 Min/);a.equal(liveEvents.at(-1).detail.sourceTime,'2026-12-04T15:02:18.000Z');a.equal(liveEvents.at(-1).detail.path,'direct');
 operatorTime='2026-12-04T15:02:18';await reload();
 a.equal(directCalls,2);a.equal(archiveCalls,1);a.equal(liveEvents.at(-1).detail,null);a.match(status.textContent,/ARCHIVSTAND/);
 operatorTime='2026-12-04T16:02:18';await reload();a.match(status.textContent,/Direkt vom KVV/);

 const operatorFetch23=sandbox.fetch;
 // Exercise the new server path through the same refresh and UI, with synthetic fixtures.
 let serverCalls=0;const board=structuredClone(production);
 sandbox.fetch=async(url,options)=>{if(String(url).includes('supabase.co/')){serverCalls++;a.equal(options.credentials,'omit');a.equal(options.redirect,'error');return {ok:true,url,json:async()=>[{id:'kvv:7000408',result:'ok',checked_at:production.retrievedAt,retrieved_at:production.retrievedAt,payload:structuredClone(board)}]}}throw Error('Fallback blocked in fixture')};
 await reload();a.match(status.textContent,/Serverabruf vom KVV/);a.match(text(body),/\+6 Min/);a.equal(serverCalls,1);a.equal(liveEvents.at(-1).detail.path,'server');
 wall+=180001;await reload();a.match(status.textContent,/ARCHIVSTAND/);a.match(text(body),/Historischer Stand/);
 sandbox.navigator.onLine=false;events.offline();a.match(status.textContent,/OFFLINEARCHIV/);
 sandbox.navigator.onLine=true;wall=Date.parse('2026-12-04T15:02:30Z');await reload();a.match(status.textContent,/Serverabruf vom KVV/);
 board.items[1].delayMinutes=0;await reload();a.match(status.textContent,/bleibt erhalten/);a.match(text(body),/\+6 Min/);
 console.log('PASS server cache path: genuine schema validation, current data, calculated delay, expiry, offline/invalid retention and recovery (simulated requests).');
 console.log('PASS direct KVV path: operator DOM fields, Berlin time, calculated delay, actual live refresh, stale-source rejection and archive fallback (simulated DOM).');

 sandbox.fetch=operatorFetch23;
 operatorTime='2026-12-04T23:58:00';wall=Date.parse('2026-12-04T22:58:30Z');
 values.date='20261205';values.rtime='20261205.005.00';
 fields['.std3_dm-time:not(.std3_realtime-column)'].textContent='00:01';
 fields['.std3_realtime-column'].textContent='00:05';
 await reload();a.match(status.textContent,/Direkt vom KVV/);a.match(text(body),/\+4 Min/);
 a.match(text(body),/00:05/);
 values.rtime='20261205.00.00';fields['.std3_realtime-column'].textContent='00:00';
 await reload();a.match(status.textContent,/Direkt vom KVV/);
 values.rtime='20261205.005.00';fields['.std3_realtime-column'].textContent='01:05';
 await reload();a.equal(liveEvents.at(-1).detail,null);a.match(status.textContent,/ARCHIVSTAND/);
 console.log('PASS midnight day rollover: omitted zero hour/minute accepted, displayed mismatch still rejected.');

a.equal(require('node:child_process').spawnSync(process.execPath,[require('node:path').join(__dirname,'test_kvv_resume.cjs')],{stdio:'inherit'}).status,0,'mobile lifecycle regression');
console.log('PASS actual KVV departures UI: predictions vs schedule, cancellation, >=5 filter, 12 malformed cases, age expiry, offline/error last-good, replay/race guards, text-only rendering, both views and SW; simulated DOM, not device E2E.');
})().catch(e=>{console.error(e);process.exit(1)});
