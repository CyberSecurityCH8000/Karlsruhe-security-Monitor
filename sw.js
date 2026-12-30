/* Only public, same-origin app assets are archived. No GPS, subscriptions or API bodies. */
const CACHE='ka-monitor-v39-buffered-public-json';
const SHELL=['./munich-construction.js','./bb-construction.js','./bw-construction.js','./demonstrations-ui.js','./stuttgart-verkehr.js','./mannheim-netz.js','./mannheim-verkehr.js','./kvv-departures.js','./utility-publications.js','./additional-sources.js','./lage.html','./index.html','./manifest.webmanifest','./icon.svg','./soc-icon-192.png','./soc-icon-512.png','./startbild-gold.webp','./monitor-status.js','./device-location.js','./nina-national.js','./kvv-panel.js','./traffic-alerts.js','./traffic-platform.css','./construction-model.js','./construction-layer.js','./route-archive-model.js','./route-archive.js','./vendor/leaflet.js','./vendor/leaflet.css','./vendor/images/marker-icon.png','./vendor/images/marker-icon-2x.png','./vendor/images/marker-shadow.png','./vendor/images/layers.png','./vendor/images/layers-2x.png'];
const PUBLIC_JSON=['traffic/construction/munich-current.json.gz','traffic/construction/bb-current.json.gz','traffic/construction/bw-current.json.gz','traffic/vrn-ems.json','traffic/vrn-netz/lines.json.gz','traffic/vrn-netz/stops.json.gz','traffic/rnv-notices.json','stuttgart-netz.json.gz','stuttgart-netz.json','kvv-departures.json','utility-publications.json','cert-bund.json','pegel-maxau.json','traffic/route-archive.json.gz','traffic/construction/status.json','traffic/construction/index.json.gz','traffic/construction/cities.json.gz','traffic/construction/adb-short.json.gz','traffic/construction/adb-long.json.gz','traffic/construction/bw-roads.json.gz','traffic/construction/nrw-roads.json.gz','traffic/construction/bb-roads.json.gz','traffic/construction/munich-roads.json.gz','traffic/national-alerts.json.gz','kvv-notices.json','kvv-source-status.json','nina-national.json','warnings.json','germany.json','global-disasters.json','travel-updates.json','public-reports.json','cyber-warnings.json','source-status.json','demonstrations.json'];
 function validBW(d){
  if(d?.schemaVersion!==1||d.sourceId!=='bw-roads'||d.sourceTime!==null||d.gps!==false||!Number.isFinite(Date.parse(d.retrievedAt))||Date.parse(d.retrievedAt)>Date.now()+60000||d.data?.type!=='FeatureCollection'||!Array.isArray(d.data.features)||!d.data.features.length||d.data.features.length>20000||d.featureCount!==d.data.features.length)return false;
  const ids=new Set(),depths={Point:0,MultiPoint:1,LineString:1,MultiLineString:2,Polygon:2,MultiPolygon:3};
  function coords(c,n){return Array.isArray(c)&&c.length>0&&(n?c.every(x=>coords(x,n-1)):c.length>=2&&c.every(x=>typeof x==='number'&&Number.isFinite(x))&&Math.abs(c[0])<=180&&Math.abs(c[1])<=90)}
  return d.data.features.every(f=>{const p=f?.properties,g=f?.geometry;if(f?.type!=='Feature'||!p||typeof p.id!=='string'||!p.id||ids.has(p.id)||!['description','street','direction','reference','type'].every(k=>typeof p[k]==='string')||!g||!Object.hasOwn(depths,g.type)||!coords(g.coordinates,depths[g.type]))return false;ids.add(p.id);return ['starttime','endtime'].every(k=>typeof p[k]==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(p[k])&&Number.isFinite(Date.parse(p[k])))&&Date.parse(p.endtime)>=Date.parse(p.starttime)});
 }
 function validTravel(d){
  const at=Date.parse(d?.updated_at);
  if(!Number.isFinite(at)||at>Date.now()+300000||!Array.isArray(d?.updates)||!d.updates.length||d.updates.length>1000)return false;
  if(!d.updates.every(x=>x&&typeof x.title==='string'&&x.title.trim()&&typeof x.url==='string'&&x.url.startsWith('https://www.auswaertiges-amt.de/')))return false;
  if(d.type!=='complete_official_country_details')return true;
  const source=Date.parse(d.sourceTime),ids=new Set();
  return Number.isInteger(d.countryCount)&&d.countryCount===d.updates.length&&Number.isFinite(source)&&source<=at+300000&&d.updates.every(x=>{
   if(typeof x.id!=='string'||!/^\d+$/.test(x.id)||ids.has(x.id)||typeof x.countryCode!=='string'||!x.countryCode||!['content','disclaimer','lastChanges'].every(k=>typeof x[k]==='string')||!x.content.trim()||!x.disclaimer.trim()||!['warning','partialWarning','situationWarning','situationPartWarning'].every(k=>typeof x[k]==='boolean'))return false;
   ids.add(x.id);return true;
  });
 }
 function validateBB(d){
  const at=Date.parse(d?.retrievedAt),raw=d?.data,crs='http://www.opengis.net/def/crs/OGC/1.3/CRS84';
  if(d?.schemaVersion!==1||d.sourceId!=='bb-roads'||d.sourceTime!==null||d.gps!==false||!Number.isFinite(at)||at>Date.now()+60000||raw?.type!=='FeatureCollection'||raw.crs!==crs||!Array.isArray(raw.features)||!raw.features.length||raw.features.length>20000||d.featureCount!==raw.features.length||raw.numberMatched!==raw.features.length||raw.numberReturned!==raw.features.length||!Array.isArray(raw.links)||raw.links.some(x=>!x||x.rel==='next')||!Number.isFinite(Date.parse(raw.timeStamp))||Date.parse(raw.timeStamp)>at+60000||d.responseTime!==raw.timeStamp)return false;
  const ids=new Set(),depths={Point:0,MultiPoint:1,LineString:1,MultiLineString:2,Polygon:2,MultiPolygon:3};
  function coords(c,n){return Array.isArray(c)&&c.length>0&&(n?c.every(x=>coords(x,n-1)):c.length>=2&&c.every(x=>typeof x==='number'&&Number.isFinite(x))&&Math.abs(c[0])<=180&&Math.abs(c[1])<=90)}
  const day=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
  return raw.features.every(f=>{const p=f?.properties,g=f?.geometry;if(f?.type!=='Feature'||f.srsName!==crs||!p||typeof p.ID!=='string'||!p.ID||ids.has(p.ID)||!['Art','Ortsangabe','Straßenummner','Verkehrsinformation','Status_Fahrstreifen'].every(k=>typeof p[k]==='string')||!['Baustellen_Beginn','Baustellen_Ende','Zeitstempel'].every(k=>day(p[k]))||p.Baustellen_Ende<p.Baustellen_Beginn||!g||!Object.hasOwn(depths,g.type)||!coords(g.coordinates,depths[g.type]))return false;ids.add(p.ID);return true});
 }
 function validateMunich(d){
  const at=Date.parse(d?.retrievedAt),source='https://geoportal.muenchen.de/geoserver/mor_wfs/ows?service=WFS&version=1.1.0&request=GetFeature&typeName=mor_wfs:baustellen_opendata&outputFormat=application/json&srsName=EPSG:4326';
  if(d?.schemaVersion!==1||d.source!==source||d.sourceTime!==null||d.license!=='DL-DE BY 2.0'||!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(d.retrievedAt)||!Number.isFinite(at)||at>Date.now()+60000||!Array.isArray(d.records)||!d.records.length||d.records.length>20000||d.count!==d.records.length||!['rawSha256','contentSha256'].every(k=>typeof d[k]==='string'&&/^[a-f0-9]{64}$/.test(d[k])))return false;
  const ids=new Set();
  function day(value,start){
   if(start&&value==='Beginn vor mehr als einem Jahr')return true;
   if(typeof value!=='string')return false;
   const m=/^(\d\d)\.(\d\d)\.(\d{4})(?: (\d\d):(\d\d))?$/.exec(value);if(!m)return false;
   const y=+m[3],mo=+m[2],da=+m[1],date=new Date(Date.UTC(y,mo-1,da));
   return date.getUTCFullYear()===y&&date.getUTCMonth()===mo-1&&date.getUTCDate()===da&&(!m[4]||+m[4]<24&&+m[5]<60);
  }
  function geometry(g){
   if(!g||!['Polygon','MultiPolygon'].includes(g.type))return false;
   const polygons=g.type==='Polygon'?[g.coordinates]:g.coordinates;
   return Array.isArray(polygons)&&polygons.length>0&&polygons.every(p=>Array.isArray(p)&&p.length>0&&p.every(r=>Array.isArray(r)&&r.length>=4&&r.every(c=>Array.isArray(c)&&c.length===2&&c.every(x=>typeof x==='number'&&Number.isFinite(x))&&c[0]>=11&&c[0]<=12.2&&c[1]>=47.7&&c[1]<=48.6)&&r[0][0]===r.at(-1)[0]&&r[0][1]===r.at(-1)[1]));
  }
  return d.records.every(r=>{
   const p=r?.properties;if(!p||typeof r.sourceResponseId!=='string'||!r.sourceResponseId||ids.has(r.sourceResponseId)||typeof r.contentId!=='string'||!/^[a-f0-9]{64}$/.test(r.contentId)||!geometry(r.geometry))return false;
   ids.add(r.sourceResponseId);
   return ['strasse_hausnr','art','beschreibung','beeintraechtigung','betroffene_bereiche','weitere_info','kontakt_oeffentlich','fachliche_id'].every(k=>p[k]===null||typeof p[k]==='string')&&day(p.beginn_datum_kombiniert,true)&&day(p.ende_datum_kombiniert,false);
  });
 }

self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(async cache=>{
 // Preserve public snapshot clocks during a shell-cache upgrade; never copy private routes.
 for(const name of (await caches.keys()).reverse()){
  if(!name.startsWith('ka-monitor-')||name===CACHE)continue;
  const previous=await caches.open(name);
  for(const path of PUBLIC_JSON){const key=new URL(path,self.registration.scope).href;if(await cache.match(key))continue;const saved=await previous.match(key);if(saved?.ok){try{await cache.put(key,saved)}catch{ /* Keep the previous cache for read-through if storage is full. */ }}}
 }
 await Promise.all(SHELL.map(async path=>{try{const r=await fetch(path,{cache:'reload'});if(r.ok)await cache.put(path,r)}catch{}}))}).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const current=await caches.open(CACHE);
 for(const name of await caches.keys()){
  if(!name.startsWith('ka-monitor-')||name===CACHE)continue;
  const previous=await caches.open(name);let complete=true;
  for(const path of [...PUBLIC_JSON,...SHELL]){
   const key=new URL(path,self.registration.scope).href;
   if(await previous.match(key)&&!await current.match(key)){complete=false;break}
  }
  // An incomplete migration must not destroy the only confirmed offline copy.
  if(complete)await caches.delete(name);
 }
 await self.clients.claim();
})()));
async function matchArchive(cache,key){
 const saved=await cache.match(key);if(saved)return saved;
 let names;try{names=await caches.keys()}catch{return}
 for(const name of names.reverse()){
  if(!name.startsWith('ka-monitor-')||name===CACHE)continue;
  const previous=await caches.open(name),older=await previous.match(key);
  if(older)return older;
 }
}
function validVrnSnapshot(d,kind){
 const ids={lines:'fc43e7c42c5a484d996a55516fc3692f',stops:'cc9263a2f51c400cb84679b148058bec'},at=Date.parse(d?.retrievedAt),source=Date.parse(d?.sourceTime);
 if(!ids[kind]||d?.schemaVersion!==1||d.kind!==kind||d.source!=='https://geoportal.vrn.de/services/sharing/rest/content/items/'+ids[kind]+'/data'||d.license!=='DL-DE BY 2.0'||!Number.isFinite(at)||at<0||at>Date.now()+60000||!Number.isFinite(source)||source<0||source>at+60000||d.data?.type!=='FeatureCollection'||!Array.isArray(d.data.features)||!d.data.features.length||d.data.features.length>25000)return false;
 const coord=p=>Array.isArray(p)&&p.length===2&&p.every(n=>typeof n==='number'&&Number.isFinite(n))&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
 const inside=p=>p[0]>=8.25&&p[0]<=8.90&&p[1]>=48.95&&p[1]<=49.70;
 return d.data.features.every(f=>{const g=f?.geometry;if(f?.type!=='Feature'||typeof f.properties?.name!=='string'||!f.properties.name.trim())return false;
  if(kind==='stops')return g?.type==='Point'&&coord(g.coordinates)&&inside(g.coordinates);
  return g?.type==='MultiLineString'&&Array.isArray(g.coordinates)&&g.coordinates.length>0&&g.coordinates.every(part=>Array.isArray(part)&&part.length>=2&&part.every(coord)&&part.some(inside));
 });
}
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url),base=new URL('./',self.registration.scope);
 if(req.method!=='GET'||u.origin!==base.origin)return;
 const relative=u.pathname.startsWith(base.pathname)?u.pathname.slice(base.pathname.length):null;
 const isJson=PUBLIC_JSON.includes(relative),isShell=SHELL.includes('./'+relative)||relative==='';
 if(!isJson&&!isShell)return;
 // The scope root serves index.html; keep it separate from the situation view.
 const key=new URL(relative===''?'./index.html':'./'+relative,base).href;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{
   let response=await fetch(new Request(req,{cache:'no-store'}));
   if(!response.ok)throw Error('Snapshot HTTP '+response.status);
   // Finish reading public data while errors can still select the validated archive.
   // Return owned bytes, rather than a network stream teed during validation/caching.
   if(isJson){
    const bytes=await response.arrayBuffer(),headers=new Headers(response.headers);
    // Fetch exposes decoded bytes; upstream transfer encodings/length no longer apply.
    headers.delete('Content-Encoding');headers.delete('Content-Length');
    response=new Response(bytes,{status:response.status,statusText:response.statusText,headers});
   }
   if(response.ok){
    // Never replace a successful archive with a malformed JSON/error page.
    if(isJson){const body=relative.endsWith('.gz')?new Response(response.clone().body.pipeThrough(new DecompressionStream('gzip'))):response.clone();const d=await body.json();if(!d||typeof d!=='object'||d.error)throw Error('Invalid snapshot');if(relative==='traffic/construction/munich-current.json.gz'){
     if(!validateMunich(d))throw Error('Invalid Munich snapshot');
     const prior=await matchArchive(cache,key);
     if(prior){const old=await new Response(prior.body.pipeThrough(new DecompressionStream('gzip'))).json();if(validateMunich(old)&&Date.parse(d.retrievedAt)<Date.parse(old.retrievedAt))throw Error('Older Munich snapshot')}
    }if(relative==='traffic/construction/bb-current.json.gz'){
     if(!validateBB(d))throw Error('Invalid BB snapshot');
     const prior=await matchArchive(cache,key);
     if(prior){const old=await new Response(prior.body.pipeThrough(new DecompressionStream('gzip'))).json();if(validateBB(old)&&Date.parse(d.retrievedAt)<Date.parse(old.retrievedAt))throw Error('Older BB snapshot')}
    }if(relative==='travel-updates.json'){
     if(!validTravel(d))throw Error('Invalid AA snapshot');
     const prior=await matchArchive(cache,key);
     if(prior){const old=await prior.json();if(validTravel(old)&&Date.parse(d.updated_at)<Date.parse(old.updated_at))throw Error('Older AA snapshot')}
    }if(relative==='traffic/construction/bw-current.json.gz'){
     if(!validBW(d))throw Error('Invalid BW snapshot');
     const prior=await matchArchive(cache,key);
     if(prior){const old=await new Response(prior.body.pipeThrough(new DecompressionStream('gzip'))).json();if(validBW(old)&&Date.parse(d.retrievedAt)<Date.parse(old.retrievedAt))throw Error('Older BW snapshot')}
    }if(relative.startsWith('traffic/vrn-netz/')){
     const kind=relative.includes('/lines.')?'lines':'stops';if(!validVrnSnapshot(d,kind))throw Error('Invalid VRN snapshot');
     const prior=await matchArchive(cache,key);
     if(prior){const old=await new Response(prior.body.pipeThrough(new DecompressionStream('gzip'))).json();if(validVrnSnapshot(old,kind)&&(Date.parse(d.retrievedAt)<Date.parse(old.retrievedAt)||Date.parse(d.sourceTime)<Date.parse(old.sourceTime)))throw Error('Older VRN snapshot')}
    }}
    try{await cache.put(key,response.clone())}catch(error){
     if(!isJson)throw error;
     // A storage failure must not discard a completely read, validated network result.
     // The previous archive is retained; callers can distinguish reduced offline cover.
     const headers=new Headers(response.headers);headers.set('X-SOC-Cache-Error','write-failed');
     return new Response(await response.arrayBuffer(),{status:response.status,statusText:response.statusText,headers});
    }
   }
   return response;
  }catch{
   const archived=await matchArchive(cache,key);
   if(archived){
    if(relative.startsWith('traffic/vrn-netz/')||relative==='traffic/construction/munich-current.json.gz'||relative==='travel-updates.json'||relative==='traffic/construction/bb-current.json.gz'||relative==='traffic/construction/bw-current.json.gz'){
     try{const aa=relative==='travel-updates.json',validate=relative.startsWith('traffic/vrn-netz/')?d=>validVrnSnapshot(d,relative.includes('/lines.')?'lines':'stops'):aa?validTravel:relative==='traffic/construction/munich-current.json.gz'?validateMunich:relative==='traffic/construction/bw-current.json.gz'?validBW:validateBB,body=aa?archived.clone():new Response(archived.clone().body.pipeThrough(new DecompressionStream('gzip')));if(validate(await body.json())){const bytes=await archived.arrayBuffer(),headers=new Headers(archived.headers);headers.set('X-SOC-Archive','1');headers.delete('Content-Encoding');headers.delete('Content-Length');return new Response(bytes,{status:archived.status,statusText:archived.statusText,headers})}}catch{}
    }else return archived;
   }
   return isJson?new Response(JSON.stringify({error:'offline',updated_at:null}),{status:503,headers:{'Content-Type':'application/json'}}):new Response('<!doctype html><html lang="de"><meta charset="utf-8"><h1>Offlinearchiv fehlt</h1><p>Diese Ansicht wurde noch nicht online geladen. Keine Entwarnung.</p></html>',{status:503,headers:{'Content-Type':'text/html;charset=utf-8'}});
  }
 })());
});
self.addEventListener('push',event=>{
 let data={};try{data=event.data?.json()||{}}catch{}
 if(data.kind==='kvv'){
  const record=typeof data.recordKey==='string'?data.recordKey:'';
  const fingerprint=typeof data.fingerprint==='string'?data.fingerprint:'';
  const stamp=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(v)?Date.parse(v):NaN;
  const issued=stamp(data.issuedAt),retrieved=stamp(data.sourceRetrievedAt);
  const now=Date.now();let official=false;
  try{const u=new URL(data.sourceUrl);official=u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['www.kvv.de','www.vbk.info','www.avg.info'].includes(u.hostname)&&u.pathname==='/fahrplan/verkehrsmeldungen.html'}catch{}
  const valid=/^(kvv|avg):\d{1,12}(?:_KVV_ICSKVV)?$/.test(record)&&/^[a-f0-9]{64}$/.test(fingerprint)&&official&&
   typeof data.title==='string'&&data.title.trim()&&data.title.length<=1000&&
   typeof data.body==='string'&&data.body.trim()&&data.body.length<=10000&&
   Number.isFinite(issued)&&Number.isFinite(retrieved)&&retrieved<=issued&&issued<=now+60000&&
   now-issued<=3600000&&now-retrieved<=3600000;
  event.waitUntil(self.registration.showNotification(valid?'KVV – '+data.title.trim().slice(0,90):'KVV – Datenhinweis',{
   body:valid?data.body.trim().slice(0,220):'Meldungsdaten ungültig oder zu alt. Aktuelle Originalmeldungen in der App prüfen; keine bestätigte neue Störung.',
   tag:valid?'kvv-'+record+'-'+fingerprint.slice(0,20):'kvv-invalid',icon:'./soc-icon-192.png',
   data:{url:'./#kvv-ticker'}
  }));return;
 }
 if(data.kind==='gdacs'){
  const key=String(data.eventKey||''),level=key.endsWith(':red')?'Rot':key.endsWith(':orange')?'Orange':null;
  const sourceTime=Date.parse(data.sourceTime);
  const valid=/^gdacs:[A-Za-z0-9_-]{1,80}:[A-Za-z0-9_-]{1,40}:(red|orange)$/.test(key)&&level&&typeof data.body==='string'&&data.body.trim()&&Number.isFinite(sourceTime)&&sourceTime<=Date.now()&&Date.now()-sourceTime<=86400000;
  event.waitUntil(self.registration.showNotification(valid?'GDACS – '+level:'GDACS – Datenhinweis',{body:valid?data.body.slice(0,200):'Meldung nicht verifizierbar. Originalquelle prüfen; keine bestätigte aktuelle Warnung.',tag:valid?key:'gdacs-invalid',icon:'./soc-icon-192.png',data:{url:'./lage.html#gdacsStatus'}}));return;
 }
 if(data.kind==='julia-news'&&/^2026-12-(05|15|20)$/.test(data.edition)){
  event.waitUntil(self.registration.showNotification('Karlsruhe Security News',{body:'Julias neue Nachrichtenausgabe ist jetzt online.',tag:'julia-news-'+data.edition,icon:'./soc-icon-192.png',data:{url:'./lage.html#security-news-video'}}));return;
 }
 event.waitUntil(self.registration.showNotification(String(data.title||'Sicherheitsmonitor').slice(0,100),{body:String(data.body||'Neue amtliche Warnung').slice(0,250),icon:'./soc-icon-192.png',tag:'official-dwd-'+String(data.body||'warning').slice(0,80),data:{url:'./lage.html'}}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();let target=new URL('./lage.html',self.registration.scope);
 try{const u=new URL(event.notification.data?.url||'./lage.html',self.registration.scope);if(u.origin===target.origin&&u.pathname.startsWith(new URL(self.registration.scope).pathname))target=u}catch{}
 event.waitUntil(self.clients.openWindow(target.href));
});
