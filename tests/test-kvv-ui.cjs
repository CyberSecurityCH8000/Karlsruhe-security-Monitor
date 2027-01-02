const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict');
const code=fs.readFileSync('kvv-panel.js','utf8');
function node(tag){return{tag,children:[],textContent:'',value:'all',append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x}}}
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 const ids=Object.fromEntries(['kvvStatus','kvvItems','kvvFilter','kvvReload','kvvView','kvvSearch'].map(x=>[x,node(x)]));
 ids.kvvSearch.value='';ids.kvvView.value='current';
 const stamp=new Date().toISOString(),item={title:'Schwaigern - Heilbronn Hbf: S4 - Einschränkungen in einer Nacht',text:'<script>Original als Text</script>',lines:['2','5','17','NL2'],category:'Baustelle',validityText:'Nacht 11.01./12.01.2027 (21:50 Uhr bis 04:50 Uhr)',validityStart:'2027-01-11T21:50:00+01:00',validityEnd:'2027-01-12T04:50:00+01:00',listWindowText:'Von 16.11.2026 07:27 Uhr bis 10.12.2026 03:59 Uhr',retrievedAt:stamp,url:'https://www.kvv.de/fahrplan/verkehrsmeldungen.html?detailID=test',links:[],local:false};
 const duplicate={...item,title:'Schwaigern (Württ) – Heilbronn Hbf.: S4 – Einschränkungen in einer Nacht im Januar',url:'https://www.avg.info/fahrplan/verkehrsmeldungen.html?detailID=test2'};
 let response={retrievedAt:stamp,items:[item,duplicate,{...item,title:'Linie 31 Waldstadt Zentrum',lines:['31'],local:true,validityStart:null,validityEnd:null}]},timer,checkState={ok:true};
 vm.runInNewContext(code,{URL,Date,document:{hidden:false,getElementById:id=>ids[id],createElement:node,createTextNode:text=>({textContent:text})},setInterval:fn=>timer=fn,fetch:async url=>{if(url.includes('source-status'))return{ok:true,json:async()=>checkState};if(response instanceof Error)throw response;return{ok:true,json:async()=>response}}});
 await tick();const list=ids.kvvItems,status=ids.kvvStatus;
 a.equal(list.children.length,2);a.equal(list.children[0].children[0].textContent,'Linie 31 Waldstadt Zentrum');a.match(list.children[1].children[1].textContent,/Baustelle · Linien: 2, 5, 17, NL2/);a.match(list.children[1].children[1].textContent,/auch beim anderen Betreiber/);a.match(list.children[1].children[1].textContent,/Zeitraum laut Betreiber beginnt/);a.match(list.children[1].children[1].textContent,/Listenfenster \(kein bestätigter Betriebsbeginn\/-schluss\)/);a.equal(list.children[1].children[2].textContent,item.text);
 ids.kvvFilter.value='local';ids.kvvFilter.onchange();a.equal(list.children.length,1);a.equal(list.children[0].children[0].textContent,'Linie 31 Waldstadt Zentrum');
 // Archive and source warnings survive changing filters; the archive uses original text/age.
 response={retrievedAt:stamp,items:[item],archive:[{...item,title:'Historischer Waldstadt-Hinweis',local:true,archivedAt:stamp,archiveReason:'Nicht mehr im Index; keine Entwarnung'}]};checkState={ok:false,error:'Einzelabruf fehlgeschlagen',lastSuccessfulAt:stamp};await ids.kvvReload.onclick();
 ids.kvvView.value='archive';ids.kvvView.onchange();a.equal(list.children.length,1);a.match(list.children[0].children[3].textContent,/keine Entwarnung/);a.match(status.textContent,/Einzelabruf fehlgeschlagen/);
 ids.kvvSearch.value='nichtvorhanden';ids.kvvSearch.oninput();a.equal(list.children.length,0);a.match(status.textContent,/Einzelabruf fehlgeschlagen/);
 ids.kvvSearch.value='Waldstadt';ids.kvvSearch.oninput();a.equal(list.children.length,1);
 ids.kvvView.value='current';ids.kvvFilter.value='all';ids.kvvSearch.value='';ids.kvvView.onchange();checkState={ok:true};
 // Malformed replacement must never become the in-memory last-good snapshot.
 response={retrievedAt:stamp,items:[{...item,lines:null}]};await ids.kvvReload.onclick();a.equal(list.children.length,1);a.match(status.textContent,/Aktualisierung fehlgeschlagen/);
 response=new Error('offline');await ids.kvvReload.onclick();a.equal(list.children.length,1);a.match(list.children[0].children[1].textContent,/Detailabruf/);
 response={retrievedAt:stamp,items:[]};await ids.kvvReload.onclick();a.equal(list.children.length,0);a.match(list.textContent,/keine Entwarnung/);
 console.log('PASS KVV UI: explicit line groups, list window separate from operating period, local filter, text-only rendering, malformed/network retention and genuine empty replacement');
})().catch(e=>{console.error(e);process.exitCode=1});
