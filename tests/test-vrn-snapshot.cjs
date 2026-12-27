'use strict';
// Render the production notice functions at both sides of published time windows.
{
 const vm=require('node:vm'),fs=require('node:fs');
 const source=fs.readFileSync('mannheim-verkehr.js','utf8');
 let at=Date.parse('2026-12-12T05:59:59Z');
 class Clock extends Date{constructor(...a){super(...(a.length?a:[at]))}static now(){return at}}
 const node=(tag,text='')=>({tag,textContent:text,children:[],dataset:{},append(...a){this.children.push(...a)},replaceChildren(){this.children=[]},querySelectorAll(){return[]}});
 const item={id:'window',title:'Breite Straße',lines:['1'],details:['Originaldetails bleiben erhalten'],period:'bis etwa 7 Uhr; keine bestätigte Wiederaufnahme',validThrough:'2026-12-12',endsAt:'2026-12-12T07:00:00+01:00',checkedAt:'2026-12-12T05:55:00Z',geometry:null,gps:false,sourceUrl:'https://www.rnv-online.de/fahrtinfo/verkehrsmeldungen/kurzfristige-sperrung-der-breiten-strasse/'};
 const data={schemaVersion:1,checkedAt:item.checkedAt,items:[item]};
 const c={Date:Clock,URL,Set,navigator:{onLine:true},noticeData:data,noticeFailed:false,noticeToggle:{checked:true},noticeStatus:node('p'),noticeList:node('div'),el:node,link:(a,b)=>node('a',a+' '+b)};
 vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function noticeDay('),source.indexOf('async function refreshNotices(')),c);
 const assert=require('node:assert/strict');
 assert.equal(c.validNotices(data),true);c.renderNotices();assert.ok(!c.noticeList.children[0].children[0].textContent.startsWith('Vergangenes'));
 at=Date.parse('2026-12-12T06:00:00Z');c.renderNotices();assert.match(c.noticeList.children[0].children[0].textContent,/^Vergangenes Planfenster/);
 assert.equal(c.noticeList.children[0].children[2].textContent,item.details[0]);assert.match(c.noticeList.children[0].children[1].textContent,/etwa 7 Uhr/);
 assert.match(c.noticeList.children[0].children[3].textContent,/bestätigt keine Wiederaufnahme/);assert.equal(item.checkedAt,'2026-12-12T05:55:00Z');
 const legacy={...item};delete legacy.endsAt;assert.equal(c.noticeWindowPast(legacy),false);at=Date.parse('2026-12-12T23:00:00Z');assert.equal(c.noticeWindowPast(legacy),true);
 for(const endsAt of ['2026-12-12T07:00:00','garbage','2026-12-12T25:00:00+01:00','2026-12-13T07:00:00+01:00'])assert.equal(c.validNotices({...data,items:[{...item,endsAt}]}),false,endsAt);
 assert.equal(c.noticeWindowPast({...item,validThrough:'2026-07-12',endsAt:'2026-07-12T07:00:00+02:00'},Date.parse('2026-07-12T05:00:00Z')),true);
 assert.equal(c.validNotices({...data,items:[{...item,validThrough:'2026-02-31',endsAt:'2026-02-31T07:00:00+01:00'}]}),false);
 c.noticeFailed=true;c.renderNotices();assert.match(c.noticeStatus.textContent,/Archivstand/);assert.match(c.noticeStatus.textContent,/12\.12\.2026/);
 const open={...item,validThrough:null,validFrom:'2026-08-01',validityKind:'open-ended',period:'Seit 1. August bis auf Weiteres; Ende nicht veröffentlicht'};delete open.endsAt;
 assert.equal(c.validNotices({...data,items:[open]}),true);
 assert.equal(c.noticeWindowPast(open,Date.parse('2040-01-01T00:00:00Z')),false,'unknown end must not be invented');
 const conflict={...open,validityKind:'end-unconfirmed',period:'Original widersprüchlich: Kopf 28.02., Text Mitte Februar; Ende unbestätigt'};
 assert.equal(c.validNotices({...data,items:[conflict]}),true);
 for(const bad of [{...open,validityKind:undefined},{...open,validFrom:undefined},{...open,validFrom:'2026-02-31'},{...open,validFrom:'2026-99-99'},{...open,endsAt:'2026-12-12T07:00:00+01:00'},{...open,validThrough:'2026-12-12'}])assert.equal(c.validNotices({...data,items:[bad]}),false);
 assert.equal(c.validNotices({...data,items:[{...legacy,validThrough:'2026-02-31'}]}),false);
 const real=JSON.parse(fs.readFileSync('traffic/rnv-notices.json','utf8')),original=JSON.stringify(real);at=Date.parse(real.checkedAt)+1000;
 assert.equal(c.validNotices(real),true,'real production snapshot must pass without changing source clocks');
 c.noticeData=real;c.renderNotices();assert.equal(c.noticeList.children.length,real.items.length);
 assert.equal(c.validNotices({...real,items:[real.items[0],real.items[0]]}),false);
 at+=7*86400000;c.renderNotices();assert.match(c.noticeStatus.textContent,/Archivstand/);assert.equal(JSON.stringify(real),original);
 console.log('PASS rnv planned end time: before/exact boundary, Berlin summer/winter, day-only fallback, invalid/offsetless/mismatched clocks rejected, original details and no-reopening disclaimer retained');
}
const assert=require('node:assert/strict'),M=require('../mannheim-netz.js');
const point={type:'Feature',properties:{stopname:'Geprüfter Halt',globalid:'de:1:2'},geometry:{type:'Point',coordinates:[8.46,49.48]}};
const line={type:'Feature',properties:{line_efa:'5'},geometry:{type:'LineString',coordinates:[[8.46,49.48],[8.47,49.49]]}};
function make(kind,f){return{schemaVersion:1,kind,source:M.feeds[kind].url,license:'DL-DE BY 2.0',retrievedAt:'2026-12-12T05:00:00Z',sourceTime:'2026-12-08T05:00:00Z',data:{type:'FeatureCollection',features:[f]}}}
const now=Date.parse('2026-12-12T06:00:00Z');
let d=M.snapshot(make('lines',line),'lines',now);assert.equal(d.data.features[0].properties.name,'5');assert.equal(JSON.stringify(d.data.features[0].geometry.coordinates),JSON.stringify([line.geometry.coordinates]));
d=M.snapshot(make('stops',point),'stops',now);assert.equal(d.data.features[0].properties.id,'de:1:2');assert.equal(d.data.features[0].properties.name,'Geprüfter Halt');
for(const field of ['source','license','retrievedAt','sourceTime']){const x=make('stops',point);x[field]='unverified';assert.throws(()=>M.snapshot(x,'stops',now),field)}
const future=make('stops',point);future.retrievedAt='2026-12-13T00:00:00Z';assert.throws(()=>M.snapshot(future,'stops',now));
const wrong=make('stops',point);wrong.kind='lines';assert.throws(()=>M.snapshot(wrong,'stops',now));
const old=make('stops',point);old.retrievedAt='2026-12-09T05:00:00Z';assert.ok(now-M.snapshot(old,'stops',now).at>86400000,'old verified source remains available as archive');
const outside=make('stops',{...point,geometry:{type:'Point',coordinates:[0,0]}});assert.throws(()=>M.snapshot(outside,'stops',now));
const crs=make('stops',point);crs.data.crs={properties:{name:'EPSG:12345'}};assert.throws(()=>M.snapshot(crs,'stops',now));
const fs=require('node:fs');const sw=fs.readFileSync(require('node:path').join(__dirname,'../sw.js'),'utf8');for(const kind of ['lines','stops'])assert.ok(sw.includes('traffic/vrn-netz/'+kind+'.json.gz'));
console.log('PASS VRN source/clock/label/geometry/archive/offline-cache checks');
(async()=>{
 const fsp=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),zlib=require('node:zlib'),{refresh}=require('../scripts/update-vrn-netz.cjs');
 const temp=await fsp.mkdtemp(path.join(os.tmpdir(),'vrn-atomic-')),out=path.join(temp,'traffic/vrn-netz');await fsp.mkdir(out,{recursive:true});
 const prior=Buffer.from('prior verified archive');for(const kind of ['lines','stops'])await fsp.writeFile(path.join(out,kind+'.json.gz'),prior);
 const raw=Buffer.from(JSON.stringify({type:'FeatureCollection',features:[line]}));await fsp.writeFile(path.join(temp,'soc06-vrn-lines.raw.json'),raw);
 const saved=global.fetch;global.fetch=async url=>({ok:true,status:200,url,headers:{get:()=>null},body:(async function*(){yield Buffer.from(JSON.stringify({modified:Date.parse('2026-12-08T05:00:00Z'),size:raw.length}))})()});
 try{await assert.rejects(refresh(temp,temp));for(const kind of ['lines','stops'])assert.equal((await fsp.readFile(path.join(out,kind+'.json.gz'))).equals(prior),true)}finally{global.fetch=saved;await fsp.rm(temp,{recursive:true,force:true})}
 console.log('PASS failed second source preserves both prior VRN snapshots');
})().catch(e=>{console.error(e);process.exitCode=1});


// Actual production formatter preserves supplied clocks and qualifies unusually large values.
{
 const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
 const source=fs.readFileSync('mannheim-verkehr.js','utf8');
 const ctx={clock:x=>new Date(x).toISOString().slice(11,16),Math};vm.createContext(ctx);
 vm.runInContext(source.slice(source.indexOf('function forecastText('),source.indexOf('function render(){if(!data)')),ctx);
 const planned=Date.parse('2026-12-12T15:20:00Z');
 const row={planned,expected:planned+270*60000,cancelled:false};
 assert.match(ctx.forecastText(row,true),/[+]270 Min.*Auffälliger Betreiberwert/);
 assert.equal(row.expected,planned+270*60000,'operator value must remain unchanged');
 assert.match(ctx.forecastText(row,false),/^Archiv: .*nicht unabhängig bestätigt/);
 assert.doesNotMatch(ctx.forecastText({...row,expected:planned+120*60000},true),/Auffälliger/);
 assert.match(ctx.forecastText({...row,expected:planned-121*60000},true),/Auffälliger/);
 assert.match(ctx.forecastText({...row,expected:null},true),/^Nur Soll/);
 assert.equal(ctx.forecastText({...row,cancelled:true},true),'Ausfall gemeldet');
 assert.match(ctx.forecastText({...row,expected:planned+5*60000},true),/[+]5 Min/);
 console.log('PASS production VRN unusual-value qualification, boundary, archive, cancellation and unchanged source clocks');
}
