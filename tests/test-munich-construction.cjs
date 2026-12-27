const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict'),z=require('node:zlib');
const bytes=fs.readFileSync('traffic/construction/munich-current.json.gz'),original=JSON.parse(z.gunzipSync(bytes));
const pristine=JSON.stringify(original),retrieved=Date.parse(original.retrievedAt);let clock=retrieved+10*60000;
class TestDate extends Date{constructor(...v){super(...(v.length?v:[clock]))}static now(){return clock}}
function node(tag,text){return{tag,textContent:text||'',value:'',dataset:{},open:false,children:[],querySelectorAll(){return this.children.filter(n=>n.tag==='details'&&n.open)},append(...v){this.children.push(...v)},prepend(v){this.children.unshift(v)},after(v){this.afterNode=v},replaceChildren(...v){this.children=v},setAttribute(){}}}
const source=fs.readFileSync('munich-construction.js','utf8'),sw=fs.readFileSync('sw.js','utf8');
const validator=source.match(/ function validateMunich\(d\)\{[\s\S]*?\n }\n(?= const el=)/)[0];
a.ok(sw.includes(validator),'UI and service worker must validate the same record structure');
const anchor=node('div'),events={},timers=[];let data=original,broken=false,header=false,paths=0,center=null,fetches=0,clears=0;
const context={window:{securityMap:{setView:(...v)=>{center=v}},DecompressionStream},document:{hidden:false,addEventListener:(k,f)=>events[k]=f,createElement:node,createTextNode:s=>node('text',s),getElementById:()=>anchor},navigator:{onLine:true},L:{layerGroup:()=>({addTo(){return this},clearLayers(){paths=0;clears++}}),geoJSON:()=>({bindPopup(){return this},addTo(){paths++}})},Date:TestDate,Intl,Set,Object,Number,AbortController,Response,DecompressionStream,setTimeout,clearTimeout,setInterval:f=>timers.push(f),addEventListener:(k,f)=>events[k]=f,fetch:async()=>{fetches++;return new Response(z.gzipSync(JSON.stringify(broken?{}:data)),{headers:header?{'X-SOC-Archive':'1'}:{}})}};
async function settled(){for(let i=0;i<200;i++){if(anchor.afterNode&&!anchor.afterNode.children[2].textContent.includes('wird geladen'))return;await new Promise(r=>setTimeout(r,20))}throw Error('UI did not settle')}
(async()=>{
 vm.runInNewContext(source,context);await settled();
 const panel=anchor.afterNode,status=panel.children[2],toggle=panel.children[3].children[0],search=panel.children[4],past=panel.children[5].children[0],focus=panel.children[6];
 a.match(status.textContent,/Geprüfter Münchner Abruf/);a.ok(status.textContent.includes(original.count+' amtliche Datensätze'));
 toggle.checked=true;toggle.onchange();a.ok(paths>0&&paths<=300);const before=paths;
 search.value='no-such-munich-street';search.oninput();a.equal(paths,0);search.value='';search.oninput();a.equal(paths,before);
 const list=panel.children[7],openNode=list.children[0];openNode.open=true;const clearBefore=clears;
 await events.online();a.equal(list.children[0],openNode,'unchanged successful refresh preserves the actual open node');a.equal(openNode.open,true);a.equal(clears,clearBefore,'same content preserves map paths');
 const fetched=fetches;clock+=60000;timers[1]();a.match(status.textContent,/Abrufalter 11 Min/);a.equal(fetches,fetched);a.equal(clears,clearBefore);a.equal(list.children[0],openNode);
 context.document.hidden=true;clock+=60000;context.document.hidden=false;events.visibilitychange();a.match(status.textContent,/Abrufalter 12 Min/);a.equal(fetches,fetched);
 data=JSON.parse(pristine);data.contentSha256='a'.repeat(64);data.records.at(-1).properties.beschreibung='changed isolated fixture';await events.online();a.equal(list.children[0].open,true,'unaffected expanded record survives a changed snapshot');a.notEqual(list.children[0],openNode);data=original;await events.online();
 focus.onclick();a.equal(center[1],12);a.equal(center[0][0],48.137);
 for(const [minutes,archive] of [[59,false],[60,true],[1440,true],[10080,true]]){clock=retrieved+minutes*60000;timers[1]();a.equal(status.textContent.startsWith('Archivstand'),archive)}
 clock=retrieved+10*60000;broken=true;await events.online();a.match(status.textContent,/Archivstand/);a.match(status.textContent,/fehlgeschlagen/);a.equal(paths,before);
 broken=false;header=true;await events.online();a.match(status.textContent,/Archivstand/);a.equal(paths,before);
 header=false;await events.online();a.match(status.textContent,/Geprüfter Münchner Abruf/);
 context.navigator.onLine=false;events.offline();a.match(status.textContent,/Archivstand/);context.navigator.onLine=true;
 for(const mutate of [d=>d.count++,d=>d.records[0].geometry.coordinates=[],d=>d.records[0].properties.ende_datum_kombiniert='31.02.2026',d=>d.records[1].sourceResponseId=d.records[0].sourceResponseId,d=>d.retrievedAt=new Date(retrieved-60000).toISOString()]){
  data=JSON.parse(pristine);mutate(data);await events.online();a.match(status.textContent,/Archivstand/);a.equal(paths,before);
 }
 data=original;await events.online();a.match(status.textContent,/Geprüfter Münchner Abruf/);
 // Optional labels remain unknown; provider markup is rendered as text, never HTML.
 data=JSON.parse(pristine);data.records[0].properties.strasse_hausnr=null;data.records[0].properties.weitere_info='<img src=x onerror=attack()>';await events.online();past.checked=true;past.onchange();a.equal(data.records[0].properties.strasse_hausnr,null);const texts=n=>[n.textContent,...n.children.flatMap(texts)];a.ok(texts(panel).some(t=>t.includes('Straße nicht angegeben')));a.ok(texts(panel).some(t=>t.includes('<img src=x onerror=attack()>')));
 a.equal(JSON.stringify(original),pristine);a.deepEqual(fs.readFileSync('traffic/construction/munich-current.json.gz'),bytes);
 console.log('PASS Munich UI: minute age without downloads; same-content node/path retention; expanded details across changed snapshots; visibility recovery; real untouched official snapshot; layer/search, missing label, original local validity; 59/60-minute/day/week archive; invalid/older/offline/header retention and recovery');

 const handlers={},stored=new Map(),origin='https://example.test/monitor/';let response=()=>new Response(bytes);
 const cache={put:async(k,v)=>stored.set(new URL(k,origin).href,v.clone()),match:async k=>stored.get(new URL(k,origin).href)?.clone()};
 const self={registration:{scope:origin},clients:{claim:async()=>{}},addEventListener:(k,h)=>handlers[k]=h,skipWaiting:async()=>{}};
 const cacheAPI={open:async()=>cache,keys:async()=>[],delete:async()=>true};
 vm.runInNewContext(sw,{self,Date:TestDate,URL,Request,Response,Headers,DecompressionStream,caches:cacheAPI,fetch:async()=>response()});
 const path='traffic/construction/munich-current.json.gz';async function request(){let p;handlers.fetch({request:new Request(new URL(path,origin)),respondWith:x=>p=x});a.ok(p,'new public route must be intercepted');return await p}
 const decode=async r=>JSON.parse(z.gunzipSync(Buffer.from(await r.arrayBuffer())));
 a.deepEqual(await decode(await request()),original);
 for(const mutate of [d=>d.count++,d=>d.records[0].geometry=null,d=>d.sourceTime=d.retrievedAt,d=>d.retrievedAt=new Date(retrieved-120000).toISOString()]){
  const invalid=JSON.parse(pristine);mutate(invalid);response=()=>new Response(z.gzipSync(JSON.stringify(invalid)));const r=await request();a.equal(r.headers.get('X-SOC-Archive'),'1');a.deepEqual(await decode(r),original);
 }
 for(const failed of [()=>new Response('error',{status:503}),()=>new Response('<html>broken</html>'),()=>{throw Error('offline')}]){response=failed;const r=await request();a.equal(r.headers.get('X-SOC-Archive'),'1');a.deepEqual(await decode(r),original)}
 stored.set(new URL(path,origin).href,new Response(z.gzipSync('{}')));a.equal((await request()).status,503);
 response=()=>new Response(bytes);const recovered=await request();a.equal(recovered.headers.get('X-SOC-Archive'),null);a.deepEqual(await decode(recovered),original);
 console.log('PASS Munich service worker: real gzip; HTTP503/malformed/partial/invalid/older/offline; explicit archive flag; poisoned cache rejected; recovery with original clocks');
 const publicKey=new URL('warnings.json',origin).href,privateKey=new URL('api/private',origin).href,originalClock='2026-12-24T10:26:06+00:00';
 const prior=new Map([[publicKey,new Response(JSON.stringify({updated_at:originalClock,warnings:[]}))],[privateKey,new Response('private')]]);
 cacheAPI.keys=async()=>['ka-monitor-v34-bw-validated-archive','ka-monitor-v35-munich-archive'];
 cacheAPI.open=async name=>name==='ka-monitor-v34-bw-validated-archive'?{match:async key=>prior.get(key)?.clone()}:cache;
 response=()=>new Response('shell');let install;
 handlers.install({waitUntil:p=>install=p});await install;
 a.equal((await stored.get(publicKey).clone().json()).updated_at,originalClock);
 a.equal(stored.has(privateKey),false);a.deepEqual(await decode(stored.get(new URL(path,origin).href).clone()),original);
 console.log('PASS cache upgrade preserves public original clocks and existing newer snapshot; private routes excluded');

})().catch(e=>{console.error(e);process.exitCode=1});
