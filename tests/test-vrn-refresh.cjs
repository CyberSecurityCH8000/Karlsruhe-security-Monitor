'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),zlib=require('node:zlib');
const M=require('../mannheim-netz.js'),{refresh,REFRESH_AFTER_MS}=require('../scripts/update-vrn-netz.cjs');
(async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'vrn-refresh-')),out=path.join(root,'traffic/vrn-netz');
 const originalFetch=global.fetch,now=Date.now();await fs.mkdir(out,{recursive:true});
 const feature=kind=>({type:'Feature',properties:kind==='lines'?{line_efa:'5'}:{stopname:'Testhalt',globalid:'de:test:1'},geometry:kind==='lines'?{type:'LineString',coordinates:[[8.46,49.48],[8.47,49.49]]}:{type:'Point',coordinates:[8.46,49.48]}});
 const raw=kind=>Buffer.from(JSON.stringify({type:'FeatureCollection',features:[feature(kind)]}));
 const seed=async(age,broken=false)=>{for(const kind of ['lines','stops'])await fs.writeFile(path.join(out,kind+'.json.gz'),broken&&kind==='stops'?Buffer.from('invalid gzip'):zlib.gzipSync(JSON.stringify({schemaVersion:1,kind,source:M.feeds[kind].url,license:'DL-DE BY 2.0',sourceTime:new Date(now-2*86400000).toISOString(),retrievedAt:new Date(now-age).toISOString(),data:{type:'FeatureCollection',features:[feature(kind)]}})))};
 const bytes=async()=>Promise.all(['lines','stops'].map(k=>fs.readFile(path.join(out,k+'.json.gz'))));
 try{
  assert.equal(REFRESH_AFTER_MS,23*3600000);
  let calls=0;global.fetch=async()=>{calls++;throw Error('offline')};
  await seed(REFRESH_AFTER_MS-1);const fresh=await bytes();await refresh(root,null,now);assert.equal(calls,0);assert.deepEqual(await bytes(),fresh);
  for(const [age,broken] of [[REFRESH_AFTER_MS,false],[24*3600000,false],[1000,true]]){
   await seed(age,broken);const prior=await bytes(),before=calls;
   await assert.rejects(refresh(root,null,now),/offline/);assert.equal(calls,before+1);assert.deepEqual(await bytes(),prior);
  }
  await seed(REFRESH_AFTER_MS);calls=0;const modified=now-600000;
  global.fetch=async url=>{calls++;const kind=url.includes('fc43e7')?'lines':'stops',body=url.endsWith('/data')?raw(kind):Buffer.from(JSON.stringify({modified,size:raw(kind).length}));return {ok:true,status:200,url,headers:{get:()=>null},body:(async function*(){yield body})()}};
  await refresh(root,null,now);assert.equal(calls,4);
  for(const kind of ['lines','stops']){const d=JSON.parse(zlib.gunzipSync(await fs.readFile(path.join(out,kind+'.json.gz'))));M.snapshot(d,kind);assert.equal(d.sourceTime,new Date(modified).toISOString());assert.ok(Date.parse(d.retrievedAt)>=now);assert.equal(d.data.features.length,1)}
  console.log('PASS VRN refresh: no requests before 23h, exact boundary and 24h renew, corrupt cache renews, failed fetch preserves both files, successful pair retains original source time');
 }finally{global.fetch=originalFetch;await fs.rm(root,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
