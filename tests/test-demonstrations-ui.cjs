const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('demonstrations-ui.js','utf8');
for(const file of ['index.html','lage.html']){const html=fs.readFileSync(file,'utf8');assert.equal((html.match(/<script src="\.\/demonstrations-ui.js"><\/script>/g)||[]).length,1);assert.ok(!html.includes("h.textContent='Demonstrationen Deutschland'"));}
function node(tag){return{tag,children:[],textContent:'',value:'',append(...x){this.children.push(...x)},after(x){this.afterNode=x},replaceChildren(...x){this.children=x},setAttribute(){}};}
const tick=()=>new Promise(r=>setImmediate(r));
async function setup(first){
 const anchor=node('section');let response=first,timer,ageTimer,at=Date.now(),clears=0,markers=0,attached=true;
 class Clock extends Date{constructor(...v){super(...(v.length?v:[at]))}static now(){return at}}
 const layer={addTo(){attached=true;return this},remove(){attached=false},clearLayers(){clears++;markers=0}};
 const ctx={document:{hidden:false,createElement:node,createTextNode:text=>({textContent:text}),getElementById:()=>anchor},map:{},L:{layerGroup:()=>layer,circleMarker(){return{bindPopup(){return this},addTo(){markers++}}}},Date:Clock,Set,setInterval:(fn,ms)=>{if(ms===300000)timer=fn;else ageTimer=fn},fetch:async()=>{if(response instanceof Error)throw response;return{ok:true,json:async()=>response}}};
 vm.runInNewContext(code,ctx);await tick();return{panel:anchor.children[0],get clears(){return clears},get attached(){return attached},get markers(){return markers},async advance(ms){at+=ms;ageTimer();await tick()},async refresh(value){response=value;timer();await tick()}};
}
(async()=>{
 const events=Array.from({length:121},(_,i)=>({id:'berlin-'+i,title:i===120?'Langfristig <script>':'Termin '+i,city:'Berlin',state:'Berlin',date:i===120?'17.08.2034':'12.12.2026',start:i===120?'2034-08-17T10:00:00+02:00':'2026-12-12T15:00:00+01:00',location:i===120?'':'Originalplatz',routeText:'',sourceTime:null,endsAt:null,url:'https://www.berlin.de/polizei/service/versammlungsbehoerde/versammlungen-aufzuege/',lat:null,lon:null}));
 const fresh={updated_at:new Date().toISOString(),coverage:'Nur Berlin, keine bundesweite Vollständigkeit',events};
 const ui=await setup(fresh),status=ui.panel.children[1],search=ui.panel.children[2],toggle=ui.panel.children[3].children[0],list=ui.panel.children[4],more=ui.panel.children[5];
 assert.equal(list.children.length,50);assert.equal(more.hidden,false);more.onclick();assert.equal(list.children.length,100);more.onclick();assert.equal(list.children.length,121);assert.equal(more.hidden,true);
 search.value='2034';search.oninput();assert.equal(list.children.length,1);assert.equal(list.children[0].children[0].textContent,'Langfristig <script>');assert.match(list.children[0].children[1].textContent,/Bundesland Berlin/);assert.match(list.children[0].children[1].textContent,/Ort nicht angegeben/);assert.match(list.children[0].children[1].textContent,/nicht mitgeliefert/);assert.equal(ui.markers,0);
 const retained=list.children[0],clears=ui.clears;await ui.refresh(new Error('offline'));assert.equal(list.children[0],retained);assert.equal(ui.clears,clears);assert.match(status.textContent,/Letzter geprüfter Stand/);
 search.oninput();assert.match(status.textContent,/Archiv/);assert.match(status.textContent,/keine aktuelle Bestätigung/);
 await ui.refresh({...fresh,updated_at:'2020-01-01T00:00:00Z'});assert.match(status.textContent,/fehlgeschlagen/);
 await ui.refresh({...fresh,events:[{...events[0],url:'javascript:bad()'}]});assert.match(status.textContent,/fehlgeschlagen/);
 await ui.refresh({...fresh,events:[events[0],events[0]]});assert.match(status.textContent,/fehlgeschlagen/);
 toggle.checked=false;toggle.onchange();assert.equal(ui.attached,false);toggle.checked=true;toggle.onchange();assert.equal(ui.attached,true);
 await ui.refresh({...fresh,events:[]});assert.equal(list.children.length,0);assert.equal(more.hidden,true);assert.match(status.textContent,/0 passende/);assert.ok(!status.textContent.includes('Archiv'));
 const missing=await setup(new Error('unavailable'));assert.match(missing.panel.children[1].textContent,/bedeutet nicht/);
 const calEvent={id:'calendar-'+'a'.repeat(24),title:'Für ein AfD-Verbotsverfahren!',city:'Karlsruhe',state:'Baden-Württemberg',date:'28.12.2026',start:'2026-12-28T10:55:00+00:00',endsAt:'2026-12-28T11:30:00+00:00',location:'Bundesverfassungsgericht, Schlossbezirk 3',routeText:'',url:'https://keepkarlsruheboring.org/event/fur-ein-afd-verbotsverfahren-5',sourceType:'public-calendar',providerStatus:'CONFIRMED',endConflict:true,sourceTime:null,lat:null,lon:null,responseGeneratedAt:fresh.updated_at};
 const calendar={ok:true,source:'https://keepkarlsruheboring.org/api/event/detail/fur-ein-afd-verbotsverfahren-5.ics',checkedAt:fresh.updated_at,retrievedAt:fresh.updated_at,sourceTime:null,events:[calEvent],scope:'Einzelkalender, keine Vollständigkeit'};
 const regional=await setup({...fresh,calendar}),rs=regional.panel.children[6],find=regional.panel.children[2],rl=regional.panel.children[4];find.value='Karlsruhe';find.oninput();assert.equal(rl.children.length,1);assert.match(rs.textContent,/Geprüfter Einzelkalender/);assert.match(rl.children[0].children[1].textContent,/11:55:00/);assert.match(rl.children[0].children[1].textContent,/widersprechen/);assert.match(rl.children[0].children[1].textContent,/Keine amtliche/);assert.equal(rl.children[0].children[2].href,calEvent.url);assert.equal(regional.markers,0);
 const newer={...fresh,updated_at:new Date(Date.parse(fresh.updated_at)+1000).toISOString()};
 await regional.refresh({...newer,calendar:{...calendar,ok:false}});assert.match(rs.textContent,/ARCHIV/);assert.equal(rl.children.length,1);
 await regional.refresh({...newer,calendar:{...calendar,ok:false,events:[],retrievedAt:null}});assert.equal(rl.children.length,1,'failed empty supplement keeps local last-good event');assert.match(rs.textContent,/ARCHIV/);
 await regional.refresh({...newer,calendar:{...calendar,events:[{...calEvent,url:'javascript:invalid'}]}});assert.equal(rl.children[0].children[2].href,calEvent.url);assert.match(rs.textContent,/ARCHIV/);
 await regional.refresh({...newer,calendar});assert.match(rs.textContent,/Geprüfter Einzelkalender/);
 const brokenBerlin={ok:false,checkedAt:fresh.updated_at,error:'Berlin unavailable'};
 await regional.refresh({...fresh,berlinStatus:brokenBerlin,calendar});assert.match(regional.panel.children[1].textContent,/Archiv|fehlgeschlagen/);assert.match(rs.textContent,/Geprüfter Einzelkalender/);assert.equal(rl.children.length,1);
 const initialRegional=await setup({events:[],updated_at:null,retrievedAt:null,berlinStatus:brokenBerlin,calendar});assert.equal(initialRegional.panel.children[4].children.length,1);assert.match(initialRegional.panel.children[1].textContent,/Kein bestätigter Berliner/);assert.match(initialRegional.panel.children[6].textContent,/Geprüfter Einzelkalender/);
 const archivedBerlin=await setup({...fresh,source:'https://www.berlin.de/polizei/service/versammlungsbehoerde/versammlungen-aufzuege/index.php/index/all.json?q=',updated_at:'2020-01-01T00:00:00Z',berlinStatus:brokenBerlin,calendar});assert.equal(archivedBerlin.panel.children[4].children.length,50);assert.match(archivedBerlin.panel.children[1].textContent,/2020/);assert.match(archivedBerlin.panel.children[1].textContent,/Archiv/);assert.match(archivedBerlin.panel.children[6].textContent,/Geprüfter Einzelkalender/);
 await initialRegional.refresh(new Error('offline'));assert.equal(initialRegional.panel.children[4].children.length,1,'calendar-only initial archive survives a later whole-file failure');assert.match(initialRegional.panel.children[6].textContent,/ARCHIV/);
 await initialRegional.refresh({...fresh,calendar});assert.equal(initialRegional.panel.children[4].children.length,50);assert.ok(!initialRegional.panel.children[1].textContent.includes('Archiv'),'successful primary recovery clears only the primary error');
 await regional.refresh(new Error('offline'));assert.match(rs.textContent,/ARCHIV/);await regional.refresh({...fresh,calendar});assert.match(rs.textContent,/Geprüfter Einzelkalender/);
 await regional.advance(61*60000);assert.match(rs.textContent,/ARCHIV/);assert.equal(rl.children.length,1);assert.equal(calEvent.responseGeneratedAt,fresh.updated_at);
 console.log('PASS independent sources: Berlin error/initial outage/stale archive preserves fresh Karlsruhe; HTTP failure archives both; independent recovery retains original clocks');
 console.log('PASS regional assembly UI: Berlin preserved; independent public-calendar identity, Berlin local time, duration conflict, no invented points/official confirmation, source failure/empty/malformed retention, recovery and minute archive age');
 console.log('PASS assembly UI: both views, bounded pagination, long-term search, original clocks, text/link safety, duplicate/stale rejection, persistent offline archive, empty recovery and layer toggle; no invented points');
})().catch(e=>{console.error(e);process.exitCode=1});

