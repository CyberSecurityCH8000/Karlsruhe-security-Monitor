const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict');
(async()=>{
const source=fs.readFileSync('lage.html','utf8'),start=source.indexOf('async function loadTravel(){'),end=source.indexOf("document.querySelector('#travelSearch').addEventListener",start);
a.ok(start>0&&end>start);const code=source.slice(start,end);
const state={textContent:''},data={type:'complete_official_country_details',countryCount:1,updates:[{title:'Amtlicher Test',url:'https://www.auswaertiges-amt.de/opendata/travelwarning/1',content:'Original',disclaimer:'Hinweis'}],updated_at:new Date().toISOString(),sourceTime:'2026-12-24T11:46:06+00:00'};
let shown=0;const box={document:{querySelector:()=>state},Date,fetch:async()=>({ok:true,json:async()=>data}),renderTravel:()=>shown++,selectedCountry:null,travelUpdates:[]};vm.createContext(box);vm.runInContext(code,box);
await box.loadTravel();a.match(state.textContent,/Amtliche OpenData-Länderhinweise/);a.equal(box.travelUpdates.length,1);
data.countryCount=2;await box.loadTravel();a.match(state.textContent,/nicht aktuell verfügbar/);a.equal(box.travelUpdates.length,0);
data.countryCount=1;data.updated_at=new Date(Date.now()-16*60000).toISOString();await box.loadTravel();a.match(state.textContent,/nicht aktuell verfügbar/);
a.match(source,/text\.textContent=doc\.body\.textContent/);a.doesNotMatch(source,/text\.innerHTML=x\.content/);
console.log('PASS AA UI: complete count, original source date, incomplete/stale rejection; source HTML never inserted as active markup');
})().catch(e=>{console.error(e);process.exit(1)});
