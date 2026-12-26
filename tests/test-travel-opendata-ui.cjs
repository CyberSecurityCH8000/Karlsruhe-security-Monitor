const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict');
(async()=>{
const source=fs.readFileSync('lage.html','utf8'),start=source.indexOf('let travelSnapshot=null'),end=source.indexOf("document.querySelector('#travelSearch').addEventListener",start);
a.ok(start>0&&end>start);const code=source.slice(start,end);
const state={textContent:''},valid={type:'complete_official_country_details',countryCount:1,updates:[{title:'Amtlicher Test',url:'https://www.auswaertiges-amt.de/opendata/travelwarning/1',content:'Original',disclaimer:'Hinweis'}],updated_at:new Date().toISOString(),sourceTime:'2026-12-24T11:46:06+00:00'};
let data=valid,fail=false,resolveFirst;const box={document:{querySelector:()=>state},Date,fetch:async()=>{if(fail)throw Error('offline');return {ok:true,json:async()=>data}},renderTravel:()=>{},selectedCountry:null,travelUpdates:[]};vm.createContext(box);vm.runInContext(code,box);
await box.loadTravel();a.match(state.textContent,/Amtliche OpenData-Länderhinweise/);a.doesNotMatch(state.textContent,/ARCHIVSTAND/);a.equal(box.travelUpdates.length,1);
const stamp=valid.updated_at;
for(const bad of [{...valid,countryCount:2},{...valid,updates:[]},{...valid,updated_at:'invalid'},{...valid,updated_at:new Date(Date.now()+3600000).toISOString()},{...valid,sourceTime:null},{...valid,updates:[{...valid.updates[0],content:''}]},{...valid,updates:[{...valid.updates[0],url:'https://invalid.example/'}]}]){
 data=bad;await box.loadTravel();a.match(state.textContent,/ARCHIVSTAND/);a.equal(box.travelUpdates.length,1);a.equal(vm.runInContext('travelSnapshot.updated_at',box),stamp);
}
data=valid;await box.loadTravel();a.doesNotMatch(state.textContent,/ARCHIVSTAND/);
box.fetch=async()=>({ok:true,headers:new Headers({'X-SOC-Archive':'1'}),json:async()=>valid});await box.loadTravel();a.match(state.textContent,/ARCHIVSTAND/);a.equal(box.travelUpdates.length,1);
box.fetch=async()=>{if(fail)throw Error('offline');return {ok:true,json:async()=>data}};await box.loadTravel();a.doesNotMatch(state.textContent,/ARCHIVSTAND/);

fail=true;await box.loadTravel();a.match(state.textContent,/erneuter Abruf fehlgeschlagen/);a.equal(box.travelUpdates.length,1);
fail=false;data={...valid,updated_at:new Date(Date.now()-16*60000).toISOString()};await box.loadTravel();a.match(state.textContent,/älterer Snapshot/);a.equal(vm.runInContext('travelSnapshot.updated_at',box),stamp);
// An initial stale but valid public snapshot remains inspectable with its genuine age.
vm.runInContext('travelSnapshot=null;travelUpdates=[]',box);await box.loadTravel();a.match(state.textContent,/ARCHIVSTAND/);a.match(state.textContent,/16 Min/);a.equal(box.travelUpdates.length,1);
data=valid;await box.loadTravel();a.doesNotMatch(state.textContent,/ARCHIVSTAND/);
// A late failing request must not mark the newer successful snapshot as failed.
box.fetch=()=>new Promise(r=>{resolveFirst=r});const old=box.loadTravel();box.fetch=async()=>({ok:true,json:async()=>valid});await box.loadTravel();resolveFirst({ok:false,status:503});await old;a.doesNotMatch(state.textContent,/ARCHIVSTAND/);
vm.runInContext('travelSnapshot=null;travelUpdates=[]',box);box.fetch=async()=>{throw Error('offline')};await box.loadTravel();a.match(state.textContent,/kein geprüfter Archivstand/);a.equal(box.travelUpdates.length,0);
a.match(source,/text\.textContent=doc\.body\.textContent/);a.doesNotMatch(source,/text\.innerHTML=x\.content/);a.match(source,/b.textContent=\(travelIsArchived\(\)\?'ARCHIVSTAND/);a.match(source,/riskText.textContent=travelIsArchived\(\)/);
// Real USGS renderer: nonempty content must reach the success status (no foreign AA x reference).
const worldStart=source.indexOf('async function loadWorld(){'),worldEnd=source.indexOf("document.querySelector('#worldRefresh')",worldStart),worldCode=source.slice(worldStart,worldEnd);
const els={};const el=()=>({children:[],textContent:'',append(...v){this.children.push(...v)},replaceChildren(){this.children=[]}});
const worldBox={Date,selectedCountry:null,worldLayer:{clearLayers(){}},map:{},L:{circleMarker:()=>({addTo(){return this},bindPopup(){}})},document:{querySelector:k=>els[k]??(els[k]=el()),createElement:el,createTextNode:textContent=>({textContent})},fetch:async()=>({ok:true,json:async()=>({metadata:{generated:Date.now()},features:[{geometry:{coordinates:[8,49]},properties:{title:'Test',time:Date.now(),url:'https://earthquake.usgs.gov/test'}}]})})};
vm.createContext(worldBox);vm.runInContext(worldCode,worldBox);await worldBox.loadWorld();a.match(els['#worldStatus'].textContent,/USGS weltweit/);a.equal(els['#worldWarnings'].children.length,1);
console.log('PASS AA UI: fresh, aged archive, seven invalid payloads, recovery, offline retention, older response, request race, empty start, safe text, country archive; real USGS renderer');
})().catch(e=>{console.error(e);process.exit(1)});
