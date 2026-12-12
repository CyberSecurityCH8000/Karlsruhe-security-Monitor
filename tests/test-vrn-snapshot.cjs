'use strict';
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
