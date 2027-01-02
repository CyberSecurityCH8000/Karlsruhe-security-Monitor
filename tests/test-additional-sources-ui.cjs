const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict');
(async()=>{
function el(tag){let text='';return {tag,children:[],append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x;text=''},setAttribute(){},get textContent(){return text},set textContent(v){text=v;this.children=[]}}}
const text=e=>e.textContent+e.children.map(x=>typeof x==='string'?x:text(x)).join(' ');
const main=el('main'),intervals=[],events={};let wall=Date.parse('2026-12-04T13:00:00Z');class Clock extends Date{static now(){return wall}}
const stamp=()=>new Date(wall).toISOString();
const cert=()=>({retrievedAt:stamp(),sourceTime:stamp(),items:[{title:'Verified advisory',url:'https://wid.cert-bund.de/portal/wid/securityadvisory?name=WID-SEC-2026-1',published:stamp()}]});
const water=()=>({retrievedAt:stamp(),sourceTime:stamp(),station:'MAXAU',unit:'cm',value:384});
let replies={'cert-bund.json':cert(),'pegel-maxau.json':water()};
let status=()=>({sources:Object.fromEntries(['cert-bund','pegel-maxau'].map(id=>[id,{ok:true,checkedAt:stamp()}]))});
const sandbox={document:{querySelector:()=>main,createElement:el,hidden:false},navigator:{onLine:true},Date:Clock,URL,addEventListener:(k,f)=>(events[k]??=[]).push(f),setInterval:(f,ms)=>intervals.push({f,ms}),fetch:async url=>{const key=url.replace('./','').split('?')[0];const chosen=key==='source-status.json'?status():replies[key];if(chosen instanceof Error)throw chosen;return{ok:true,json:async()=>typeof chosen==='function'?chosen():chosen}}};
vm.runInNewContext(fs.readFileSync('additional-sources.js','utf8'),sandbox);
const settle=()=>new Promise(r=>setImmediate(r));await settle();
const c=main.children[0],w=main.children[1],body=c.children[2],waterBody=w.children[2],reload=e=>e.children.find(x=>x.tag==='button').onclick();
a.match(text(c),/Verified advisory/);a.match(text(w),/384 cm/);
const original=body.children[0],originalWater=waterBody.children[0];
for(const modify of [d=>d.sourceTime='2027-01-01T00:00:00Z',d=>d.sourceTime='2026-12-04T13:00:00',d=>d.items[0].published='2026-12-04T13:01:00Z',d=>d.items[0].url='https://example.org/advisory',d=>d.items=null]){const bad=cert();modify(bad);replies['cert-bund.json']=bad;await reload(c);a.equal(body.children[0],original,'invalid snapshot cannot replace verified cards');a.match(text(c),/bleibt erhalten/)}
replies['cert-bund.json']=new Error('offline');await reload(c);wall+=600000;for(const x of intervals.filter(x=>x.ms===60000))x.f();a.match(text(c),/Datenalter 10 Min/);a.match(text(c),/bleibt erhalten/,'age timer must retain failure');
sandbox.navigator.onLine=false;for(const f of events.offline)f();a.match(text(c),/OFFLINE/);a.match(text(c),/bleibt erhalten/);sandbox.navigator.onLine=true;
replies['cert-bund.json']=cert();await reload(c);a.doesNotMatch(text(c),/bleibt erhalten/);
for(const value of [true,-1,3000,NaN]){replies['pegel-maxau.json']={...water(),value};await reload(w);a.equal(waterBody.children[0],originalWater)}
replies['pegel-maxau.json']=water();status=()=>({sources:{'pegel-maxau':{ok:false,checkedAt:stamp(),error:'HTTP 503'}}});await reload(w);a.match(text(w),/Quellenabruf fehlgeschlagen: HTTP 503/);a.match(text(w),/keine Entwarnung/);
let release;replies['cert-bund.json']=()=>new Promise(r=>release=r);const old=reload(c);await settle();const latest=cert();latest.items[0].title='Latest advisory';replies['cert-bund.json']=latest;await reload(c);release(cert());await old;a.match(text(c),/Latest advisory/);
replies['cert-bund.json']={...cert(),retrievedAt:'2026-12-04T12:00:00Z',sourceTime:'2026-12-04T12:00:00Z'};await reload(c);a.match(text(c),/Latest advisory/);
for(const path of ['index.html','lage.html'])a.match(fs.readFileSync(path,'utf8'),/src="\.\/additional-sources.js"/);
a.match(fs.readFileSync('sw.js','utf8'),/cert-bund.json/);a.match(fs.readFileSync('sw.js','utf8'),/pegel-maxau.json/);
const defs=[['wid','https://wid.cert-bund.de/content/public/securityAdvisory/rss'],['buerger-cert','https://wid.cert-bund.de/content/public/buergercert/rss'],['bsi-bits','https://www.bsi.bund.de/SiteGlobals/Functions/RSSFeed/RSSNewsfeed/RSSNewsfeed_CSW.xml']];
function multi(){const d=cert();d.feeds=defs.map(([id,url])=>({id,url,sourceTime:stamp(),retrievedAt:stamp(),items:1}));d.items=defs.map(([feedId],i)=>({...d.items[0],feedId,title:'Verified '+feedId,url:d.items[0].url+'&id='+i}));return d}
replies['cert-bund.json']=multi();await reload(c);a.match(text(c),/BürgerCERT/);a.match(text(c),/BSI BITS/);a.match(text(c),/keine vollständige BSI/);const good=body.children[0];
for(const corrupt of [d=>d.feeds=null,d=>d.feeds.pop(),d=>d.feeds[0].url='https://example.org/rss',d=>d.feeds[1].id='wid',d=>d.feeds[1].items=31,d=>d.feeds[2].retrievedAt='2099-01-01T00:00:00Z',d=>d.items[0].feedId='unknown',d=>d.feeds[0].sourceTime='2026-12-04T13:00:00']){const d=multi();corrupt(d);replies['cert-bund.json']=d;await reload(c);a.equal(body.children[0],good,'bad subfeed keeps whole last good card');a.match(text(c),/bleibt erhalten/)}
const described=multi();described.items[0].summary='Amtliche Beschreibung mit <b>Text</b>.';replies['cert-bund.json']=described;await reload(c);a.match(text(c),/Amtliche Beschreibung mit <b>Text<\/b>\./);
const describedBody=body.children[0];
for(const summary of [null,42,'x'.repeat(2001)]){const d=multi();d.items[0].summary=summary;replies['cert-bund.json']=d;await reload(c);a.equal(body.children[0],describedBody,'invalid description retains the last valid whole snapshot')}
console.log('PASS actual CERT/Maxau panel: timezone/future/schema/link rejection; atomic last-good retention; advancing age and persistent offline/errors; recovery and request races; both views and offline allowlist. Simulated network/DOM, no device E2E.');
})().catch(e=>{console.error(e);process.exit(1)});

