const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict');
(async()=>{
 function el(tag){let text='';return{tag,children:[],style:{},append(...x){this.children.push(...x)},prepend(x){this.children.unshift(x)},replaceChildren(...x){this.children=x;text=''},setAttribute(){},get textContent(){return text},set textContent(v){text=v;this.children=[]}}}
 const main=el('main'),intervals=[],events={};let wall=Date.parse('2026-12-04T06:30:00Z');
 class Clock extends Date{static now(){return wall}}
 const stamp=()=>new Date(wall).toISOString();
 const snap=(name='nina')=>({checkedAt:stamp(),sources:{[name]:{ok:true,checkedAt:stamp(),lastSuccessfulAt:stamp(),sourceTime:null}}});
 let reply=fs.existsSync('source-status.json')?JSON.parse(fs.readFileSync('source-status.json','utf8')):snap(),deleted=[];wall=Math.max(wall,Date.parse(reply.checkedAt));
 const sandbox={document:{createElement:el,querySelector:()=>main,hidden:false},navigator:{onLine:true},window:{addEventListener:(k,f)=>events[k]=f},Date:Clock,addEventListener:(k,f)=>events[k]=f,setInterval:f=>intervals.push(f),caches:{keys:async()=>['ka-monitor-v6','another-app'],delete:async k=>deleted.push(k)},fetch:async()=>{const selected=reply;return{ok:true,json:async()=>typeof selected==='function'?selected():selected}}};
 vm.runInNewContext(fs.readFileSync('monitor-status.js','utf8'),sandbox);
 const settle=()=>new Promise(r=>setImmediate(r));await settle();
 const panel=main.children[0],list=panel.children.find(x=>x.tag==='div'),refresh=intervals[0];
 a.equal(list.children.length,Object.keys(reply.sources).length,'current production source status must validate');reply=snap();refresh();await settle();
 const original=list.children[0];a.match(original.textContent,/NINA/);
 for(const bad of [{checkedAt:stamp(),sources:{nina:null}},{checkedAt:stamp(),sources:[]},{checkedAt:stamp(),sources:{nina:{ok:true,checkedAt:stamp(),lastSuccessfulAt:'yesterday'}}}]){
  reply=bad;refresh();await settle();a.equal(list.children[0],original,'malformed refresh must preserve the last verified row');a.match(original.textContent,/NINA/);
 }
 const originalFetch=sandbox.fetch;
 for(const fail of [async()=>{throw Error('network')},async()=>({ok:false,status:503})]){sandbox.fetch=fail;refresh();await settle();a.equal(list.children[0],original,'network/HTTP errors must preserve verified sources')}
 sandbox.fetch=originalFetch;
 wall+=600000;reply={checkedAt:stamp(),sources:{nina:null}};refresh();await settle();a.match(original.textContent,/Alter 10 Min/,'retained row age must continue to increase');
 const error=panel.children.find(x=>x.tag==='p'&&/bleibt erhalten/.test(x.textContent));a.ok(error,'failure must remain visible alongside retained sources');
 sandbox.navigator.onLine=false;events.offline();a.match(error.textContent,/bleibt erhalten/);a.ok(panel.children.some(x=>/OFFLINEARCHIV/.test(x.textContent)));sandbox.navigator.onLine=true;
 reply=snap('dwd');refresh();await settle();a.match(list.children[0].textContent,/DWD/);a.equal(error.textContent,'');
 let release;reply=()=>new Promise(r=>release=r);refresh();await settle();reply=snap('cyber');refresh();await settle();release(snap('nina'));await settle();a.match(list.children[0].textContent,/CISA/,'late old request cannot replace the latest request');
 reply={checkedAt:'2026-12-04T05:00:00Z',sources:{nina:{ok:true,checkedAt:'2026-12-04T05:00:00Z',lastSuccessfulAt:'2026-12-04T05:00:00Z'}}};refresh();await settle();a.match(list.children[0].textContent,/CISA/,'older snapshot must not replace newer verified status');
 reply=snap('kvv-departures');reply.sources['kvv-departures'].sourceTime=stamp();refresh();await settle();
 const kvv=()=>list.children[0].textContent;const signal=(path)=>events['ka-kvv-live']({detail:path?{ok:true,checkedAt:stamp(),lastSuccessfulAt:stamp(),sourceTime:stamp(),path}:null});
 a.match(kvv(),/Veröffentlichter Archivstand/);
 signal('server');a.match(kvv(),/Serverabruf KVV/);a.doesNotMatch(kvv(),/Direktabruf/);
 signal('direct');a.match(kvv(),/Browser-Direktabruf KVV/);
 sandbox.navigator.onLine=false;events.offline();a.match(kvv(),/OFFLINEARCHIV/);a.doesNotMatch(kvv(),/Direktabruf/);
 sandbox.navigator.onLine=true;signal(null);a.match(kvv(),/Veröffentlichter Archivstand/);
 await panel.children.find(x=>x.tag==='button').onclick();a.deepEqual(deleted,['ka-monitor-v6']);
 console.log('PASS source status: atomic malformed retention, increasing retained age, persistent error, recovery, request order, older snapshot rejection and scoped archive clearing');
})().catch(e=>{console.error(e);process.exit(1)});
