const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('stuttgart-verkehr.js','utf8');
const start=source.indexOf('async function refresh(force=false)'),end=source.indexOf('\ntry{const d=JSON.parse(localStorage',start);
assert(start>0&&end>start);
let now=Date.parse('2026-12-13T14:00:00Z'),calls=0,mode='offline';
const prior={retrieved_at:'2026-12-13T13:00:00Z',marker:'retained'},fresh={retrieved_at:'2026-12-13T14:01:00Z',marker:'new'};
class Clock extends Date{static now(){return now}}
const ctx=vm.createContext({Date:Clock,navigator:{onLine:true},AbortController,setTimeout:()=>1,clearTimeout:()=>{},render:()=>{},valid:()=>true,currentService:()=>true,localStorage:{setItem:()=>{}},key:'test',prior,fetch:async()=>{calls++;if(mode==='offline')throw Error('offline');if(mode==='abort'){const e=Error('timeout');e.name='AbortError';throw e}if(mode==='http')return{ok:false,status:503};return{ok:true,text:async()=>JSON.stringify(fresh)}}});
vm.runInContext("let data=prior,busy=false,failed=false,attempt=0,retryAt=0,failures=0,lastError='';\n"+source.slice(start,end),ctx);
const state=()=>vm.runInContext('({data,busy,failed,retryAt,failures,lastError})',ctx);
(async()=>{
 await vm.runInContext('refresh()',ctx);assert.equal(calls,1);assert.equal(state().data.marker,'retained');assert.equal(state().failed,true);assert.equal(state().retryAt,now+60000);assert.match(state().lastError,/Netzwerk/);
 await vm.runInContext('refresh()',ctx);assert.equal(calls,1,'no request before backoff');
 now+=60001;mode='ok';await vm.runInContext('refresh()',ctx);assert.equal(calls,2);assert.equal(state().data.marker,'new');assert.equal(state().failed,false);assert.equal(state().lastError,'');
 await vm.runInContext('refresh()',ctx);assert.equal(calls,2,'successful refresh retains 15-minute cadence');
 mode='http';await vm.runInContext('refresh(true)',ctx);assert.equal(state().lastError,'HTTP 503');assert.equal(state().data.marker,'new');
 now+=60001;mode='abort';await vm.runInContext('refresh()',ctx);assert.equal(state().lastError,'Zeitlimit 30 Sekunden');assert.equal(state().retryAt,now+120000);assert.equal(state().busy,false);
 const screen={};const ui=vm.createContext({status:screen,result:{replaceChildren:()=>{}},q:{value:''},filter:{value:'all'},data:null,busy:false,failed:true,lastError:'',retryAt:0,navigator:{onLine:false},Date});
 vm.runInContext(source.slice(source.indexOf('function render()'),start)+'\nrender()',ui);
 assert.match(screen.textContent,/Offline; kein Abruf möglich/);assert.doesNotMatch(screen.textContent,/1970|01:00:00/);
 assert.match(source,/Letzter Abruf gestört/);
 console.log('PASS actual VVS refresh: archive retention, bounded backoff, recovery, normal cadence, HTTP/timeout diagnostics');
})().catch(e=>{console.error(e);process.exitCode=1});
