/* Daily, bounded public geometry cache. Never uses the minute pg_net path. */
'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const M=require('../mannheim-netz.js');
async function read(url,limit){
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(120000)});
 if(!r.ok||new URL(r.url).origin!=='https://geoportal.vrn.de')throw Error('VRN source HTTP '+r.status);
 if(Number(r.headers.get('content-length'))>limit)throw Error('VRN source exceeds bounded size');
 const parts=[];let n=0;
 for await(const part of r.body){n+=part.length;if(n>limit)throw Error('VRN source exceeds bounded size');parts.push(part)}
 return Buffer.concat(parts);
}
// Hourly checks need headroom before the UI's 24h archive boundary.
const REFRESH_AFTER_MS=23*60*60*1000;
async function refresh(root=path.join(__dirname,'..'),rawDir=null,now=Date.now()){
 const output=path.join(root,'traffic/vrn-netz');let fresh=true;
 for(const kind of ['lines','stops']){try{const d=JSON.parse(zlib.gunzipSync(await fs.readFile(path.join(output,kind+'.json.gz'))));M.snapshot(d,kind,now);if(now-Date.parse(d.retrievedAt)>=REFRESH_AFTER_MS)fresh=false}catch{fresh=false}}
 if(fresh&&!rawDir){console.log('Verified VRN snapshots are less than 23h old; no source request or large download');return}
 const stage=[];
 for(const kind of ['lines','stops']){
  const f=M.feeds[kind],meta=JSON.parse(await read(f.url.replace(/\/data$/,'?f=json'),1000000));
  if(!Number.isFinite(meta.modified)||!Number.isFinite(meta.size)||meta.size<=0||meta.size>f.maxRawBytes)throw Error('VRN metadata/size not confirmed');
  let raw,retrievedAt;
  if(rawDir){const name=kind==='lines'?'soc06-vrn-lines.raw.json':'soc06-vrn-stops.json',file=path.join(rawDir,name);raw=await fs.readFile(file);retrievedAt=(await fs.stat(file)).mtime.toISOString()}
  else{raw=await read(f.url,f.maxRawBytes);retrievedAt=new Date().toISOString()}
  if(raw.length!==meta.size)throw Error('VRN body differs from official size metadata');
  const data=M.normalize(JSON.parse(raw),kind),snapshot={schemaVersion:1,kind,source:f.url,sourcePage:f.source,sourceTime:new Date(meta.modified).toISOString(),retrievedAt,license:'DL-DE BY 2.0',attribution:'Verkehrsverbund Rhein-Neckar GmbH',sourceSha256:crypto.createHash('sha256').update(raw).digest('hex'),data};
  M.snapshot(snapshot,kind);stage.push([kind,zlib.gzipSync(JSON.stringify(snapshot),{level:9,mtime:0})]);
  console.log(kind+': '+data.features.length+' verified regional features; '+raw.length+' source bytes');
 }
 // Both sources must validate before either published file is replaced.
 await fs.mkdir(output,{recursive:true});for(const[k,b]of stage)await fs.writeFile(path.join(output,k+'.json.gz.tmp'),b);
 for(const[k]of stage)await fs.rename(path.join(output,k+'.json.gz.tmp'),path.join(output,k+'.json.gz'));
}
module.exports={refresh,REFRESH_AFTER_MS};
if(require.main===module)refresh(path.join(__dirname,'..'),process.argv[2]||null).catch(e=>{console.error(e.message);process.exitCode=1});

