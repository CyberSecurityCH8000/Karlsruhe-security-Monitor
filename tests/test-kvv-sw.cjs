const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{
 const handlers={},notices=[],windows=[];let closed=0;
 const scope='https://cybersecuritych8000.github.io/Karlsruhe-security-Monitor/';
 const self={registration:{scope,showNotification:async(title,opts)=>notices.push({title,opts})},
  clients:{openWindow:async url=>windows.push(url)},addEventListener:(name,fn)=>handlers[name]=fn};
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self,URL,Date,Promise,console});
 const now=new Date().toISOString();
 const valid={kind:'kvv',recordKey:'kvv:282085',fingerprint:'a'.repeat(64),issuedAt:now,sourceRetrievedAt:now,
  title:'Linie4 – bestätigte Meldung',body:'Fixture: keine echte Störung.',sourceUrl:'https://www.kvv.de/fahrplan/verkehrsmeldungen.html'};
 async function push(data){let promise;handlers.push({data:{json:()=>data},waitUntil:p=>promise=p});await promise;return notices.at(-1)}
 let n=await push(valid);assert.equal(n.title,'KVV – '+valid.title);assert.equal(n.opts.data.url,'./#kvv-ticker');
 const tag=n.opts.tag;assert.equal((await push({...valid,issuedAt:new Date(Date.now()+1).toISOString()})).opts.tag,tag);
 assert.notEqual((await push({...valid,fingerprint:'b'.repeat(64)})).opts.tag,tag);
 for(const change of [{recordKey:'gdacs:123'}, {fingerprint:'invalid'}, {sourceUrl:'https://www.kvv.de.evil.test/fahrplan/verkehrsmeldungen.html'},
  {sourceUrl:'http://www.kvv.de/fahrplan/verkehrsmeldungen.html'}, {sourceUrl:'https://user@www.kvv.de/fahrplan/verkehrsmeldungen.html'},
  {sourceUrl:'https://www.kvv.de:444/fahrplan/verkehrsmeldungen.html'}, {sourceUrl:'https://www.kvv.de/private'},
  {title:{}}, {title:''}, {title:'x'.repeat(1001)}, {body:[]}, {body:''}, {body:'x'.repeat(10001)},
  {issuedAt:'2020-01-01T00:00:00Z'},{sourceRetrievedAt:'2020-01-01T00:00:00Z'},
  {issuedAt:new Date(Date.now()+120000).toISOString()}, {sourceRetrievedAt:new Date(Date.now()+120000).toISOString()},
  {issuedAt:null},{sourceRetrievedAt:undefined},{issuedAt:now.replace('Z','')},{sourceRetrievedAt:Date.now()}]) {
  n=await push({...valid,...change});assert.equal(n.title,'KVV – Datenhinweis');assert.equal(n.opts.tag,'kvv-invalid');
  assert(!n.title.includes('DWD'));assert.equal(n.opts.data.url,'./#kvv-ticker');
 }
 n=await push({...valid,recordKey:'kvv:110009851_KVV_ICSKVV',sourceUrl:'https://www.vbk.info/fahrplan/verkehrsmeldungen.html'});
 assert(n.title.startsWith('KVV – Linie4'));n=await push({...valid,recordKey:'avg:282097',sourceUrl:'https://www.avg.info/fahrplan/verkehrsmeldungen.html'});assert(n.title.startsWith('KVV – Linie4'));
 n=await push({...valid,title:'x'.repeat(200),body:'y'.repeat(500),url:'https://evil.test'});
 assert.equal(n.title.length,96);assert.equal(n.opts.body.length,220);assert.equal(n.opts.data.url,'./#kvv-ticker');
 let clicked;handlers.notificationclick({notification:{close:()=>closed++,data:n.opts.data},waitUntil:p=>clicked=p});await clicked;
 assert.equal(closed,1);assert.equal(windows.at(-1),scope+'#kvv-ticker');
 n=await push({kind:'gdacs',eventKey:'gdacs:FL123:1:red',body:'Fixture',sourceTime:now});assert.equal(n.title,'GDACS – Rot');
 n=await push({kind:'julia-news',edition:'2026-12-05'});assert.equal(n.opts.tag,'julia-news-2026-12-05');
 n=await push({title:'Amtliche DWD-Unwetterwarnung',body:'Fixture'});assert.equal(n.title,'Amtliche DWD-Unwetterwarnung');
 console.log('PASS KVV worker payload contract,21 invalid variants,age/source checks,stable event tags,safe click route,legacy GDACS/Julia/DWD isolation; simulated events only,no broadcast or device delivery.');
})().catch(e=>{console.error(e);process.exit(1)});
