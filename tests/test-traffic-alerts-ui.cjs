const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict'),z=require('node:zlib');
const file=process.argv[2]||'traffic-alerts.js',code=fs.readFileSync(file,'utf8');
function node(tag,text){return{tag,children:[],textContent:text||'',value:'',checked:false,attrs:{},dataset:{},append(...x){this.children.push(...x)},prepend(x){this.children.unshift(x)},replaceChildren(...x){this.children=x},setAttribute(k,v){this.attrs[k]=v},querySelectorAll(q){return this.children.flatMap(n=>[...(n.tag===q?[n]:[]),...(n.querySelectorAll?n.querySelectorAll(q):[])])},querySelector(q){const key=q.slice(6,-1);const walk=n=>Object.hasOwn(n.dataset||{},key)?n:n.children?.map(walk).find(Boolean);return walk(this)}}}
async function until(done){const end=Date.now()+3000;while(!done()){if(Date.now()>end)throw Error('Expected asynchronous UI state not reached');await new Promise(r=>setTimeout(r,5));}}
const stamp='2026-12-03T22:40:00+01:00';
function snapshot(title='Original A',sourceTime=stamp){return{schemaVersion:1,sourceTime,retrievedAt:stamp,documentationUrl:'https://example.test/',items:[{id:'one',title,description:'<img src=x onerror=alert(1)>',category:'Störung',validityNote:'Originaltext',sourceTime,lines:[{label:'4',mode:'Tram'}],modes:['Tram'],stops:[{name:'Originalhalt',coordinates:[8.4,49]}],periods:[],url:'https://example.test/original'}]}}
const dataset=file.includes('web-static')?file.replace('traffic-alerts.js','national-alerts.json'):'traffic/national-alerts.json.gz';
const payload=fs.readFileSync(dataset),production=JSON.parse(dataset.endsWith('.gz')?z.gunzipSync(payload):payload);
vm.runInNewContext(code.slice(code.indexOf(' function validate('),code.indexOf(' const active='))+';validate(production)',{production,Date,Number,Set});
(async()=>{
 const sidebar=node('div'),events={},timers=[];let response=snapshot(),points=[],fetches=0;
 const source={setData(fc){points=fc.features}};
 const ctx={window:{DecompressionStream,atlasMap:{isStyleLoaded:()=>true,getSource:()=>source,on(){}}},URL,Date,Number,Set,Response,DecompressionStream,document:{readyState:'complete',hidden:false,querySelector:()=>sidebar,createElement:node,createTextNode:text=>({textContent:text}),addEventListener:(k,fn)=>events[k]=fn},setInterval:fn=>timers.push(fn),fetch:async()=>{fetches++;const d=typeof response==='function'?await response():response;if(d instanceof Error)throw d;return /(?:^|\/)web-static\/traffic-alerts.js$/.test(file)?{ok:true,json:async()=>d}:new Response(z.gzipSync(JSON.stringify(d)));}};
 vm.runInNewContext(code,ctx);
 const panel=sidebar.children[0].children[0],age=panel.children[5],list=panel.children[7],search=panel.children[3],select=panel.children[4],toggle=panel.children[2].children[0];
 const title=()=>list.children[0]?.children[0].textContent;
 const refresh=()=>events.visibilitychange();
 await until(()=>title()==='Original A');a.equal(points.length,1);const originalCard=list.children[0];originalCard.open=true;timers[1]();a.equal(list.children[0],originalCard);a.equal(originalCard.open,true);a.deepEqual(Array.from(points[0].geometry.coordinates),[8.4,49]);
 a.equal(list.children[0].children.find(n=>n.textContent.startsWith('<img')).tag,'p');
 const mutations=[d=>d.items[0].lines=null,d=>d.items[0].stops=null,d=>d.items[0].modes=null,d=>d.items[0].periods=null,d=>d.items[0].stops[0].coordinates=[8,999],d=>d.items[0].stops[0].coordinates=['8',49],d=>d.items[0].stops[0].coordinates=[8,49,1],d=>d.items[0].lines=[null],d=>d.items[0].modes=[null],d=>d.items[0].periods=[{start:'bad'}],d=>d.items[0].periods=[{start:'2026-12-05',end:'2026-12-04'}],d=>d.items.push(d.items[0]),d=>d.sourceTime='bad',d=>d.retrievedAt=null,d=>d.items[0].description=null,d=>d.schemaVersion=99];
 for(const mutate of mutations){response=snapshot();refresh();await until(()=>!age.textContent.includes('konnte nicht'));const bad=snapshot('Must never replace A');mutate(bad);response=bad;refresh();await until(()=>age.textContent.includes('konnte nicht'));a.equal(title(),'Original A');a.equal(points.length,1);a.equal(list.children[0].open,true);}
 response=new Error('offline');refresh();await until(()=>age.textContent.includes('konnte nicht'));search.value='Original';search.oninput();timers[1]();a.match(age.textContent,/bleibt erhalten/);a.equal(title(),'Original A');
 select.value='Bus';select.onchange();a.equal(points.length,0);a.equal(list.children.length,0);a.match(age.textContent,/bleibt erhalten/);select.value='all';select.onchange();a.equal(points.length,1);
 toggle.checked=false;toggle.onchange();a.equal(points.length,0);a.match(age.textContent,/bleibt erhalten/);toggle.checked=true;toggle.onchange();a.equal(points.length,1);
 search.value='';search.oninput();response=snapshot('Recovered');refresh();await until(()=>title()==='Recovered');a.doesNotMatch(age.textContent,/konnte nicht/);
 // The later request wins even when an earlier body completes last.
 let release;response=()=>new Promise(r=>release=r);const olderRequest=refresh();await until(()=>!!release);response=snapshot('Newest','2026-12-03T22:42:00+01:00');refresh();await until(()=>title()==='Newest');release(snapshot('Late old request'));await olderRequest;a.equal(title(),'Newest');
 response=snapshot('Older feed','2026-12-03T22:41:00+01:00');refresh();await until(()=>age.textContent.includes('konnte nicht'));a.equal(title(),'Newest');
 response=snapshot('No credential URL','2026-12-03T22:43:00+01:00');response.items[0].url='https://name:secret@example.test/';refresh();await until(()=>title()==='No credential URL');a.equal(list.children[0].children.filter(n=>n.tag==='a').length,0);
 response=snapshot('empty','2026-12-03T22:44:00+01:00');response.items=[];refresh();await until(()=>list.children.length===0&&!age.textContent.includes('konnte nicht'));a.equal(points.length,0);a.match(panel.children[6].textContent,/0 passende Meldungen/);a.doesNotMatch(age.textContent,/Entwarnung/);
 console.log('PASS '+file+': detail node/open state retained across age timer and refresh; 16 malformed snapshots rejected atomically; last-good points/cards, persistent errors, filters/layer, recovery, concurrent requests, older feed, text/link safety and valid empty snapshot');
})().catch(e=>{console.error(e);process.exitCode=1});
