const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict');
const code=fs.readFileSync('kvv-panel.js','utf8');
function node(tag){return{tag,children:[],textContent:'',value:'all',append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x}}}
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 const ids=Object.fromEntries(['kvvStatus','kvvItems','kvvFilter','kvvReload'].map(x=>[x,node(x)]));
 const stamp=new Date().toISOString(),item={title:'Linien 2, 5, 17, NL2',text:'<script>Original als Text</script>',lines:['2','5','17','NL2'],validityText:'Nacht 09./10.12., 22–04 Uhr',listWindowText:'Von 16.11.2026 07:27 Uhr bis 10.12.2026 03:59 Uhr',retrievedAt:stamp,url:'https://www.kvv.de/fahrplan/verkehrsmeldungen.html?detailID=test',links:[],local:false};
 let response={retrievedAt:stamp,items:[item,{...item,title:'Linie 31 Waldstadt Zentrum',lines:['31'],local:true}]},timer;
 vm.runInNewContext(code,{URL,Date,document:{hidden:false,getElementById:id=>ids[id],createElement:node,createTextNode:text=>({textContent:text})},setInterval:fn=>timer=fn,fetch:async url=>{if(url.includes('source-status'))return{ok:true,json:async()=>({ok:true})};if(response instanceof Error)throw response;return{ok:true,json:async()=>response}}});
 await tick();const list=ids.kvvItems,status=ids.kvvStatus;
 a.equal(list.children.length,2);a.match(list.children[0].children[1].textContent,/Linien: 2, 5, 17, NL2/);a.match(list.children[0].children[1].textContent,/Listenfenster \(kein bestätigter Betriebsbeginn\/-schluss\)/);a.equal(list.children[0].children[2].textContent,item.text);
 ids.kvvFilter.value='local';ids.kvvFilter.onchange();a.equal(list.children.length,1);a.equal(list.children[0].children[0].textContent,'Linie 31 Waldstadt Zentrum');
 // Malformed replacement must never become the in-memory last-good snapshot.
 response={retrievedAt:stamp,items:[{...item,lines:null}]};await ids.kvvReload.onclick();a.equal(list.children.length,1);a.match(status.textContent,/Aktualisierung fehlgeschlagen/);
 response=new Error('offline');await ids.kvvReload.onclick();a.equal(list.children.length,1);a.match(list.children[0].children[1].textContent,/Detailabruf/);
 response={retrievedAt:stamp,items:[]};await ids.kvvReload.onclick();a.equal(list.children.length,0);a.match(list.textContent,/keine Entwarnung/);
 console.log('PASS KVV UI: explicit line groups, list window separate from operating period, local filter, text-only rendering, malformed/network retention and genuine empty replacement');
})().catch(e=>{console.error(e);process.exitCode=1});
