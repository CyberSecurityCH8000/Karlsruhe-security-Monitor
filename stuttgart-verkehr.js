(()=>{'use strict';
const main=document.querySelector('main');if(!main||document.getElementById('stuttgart-verkehr'))return;
const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
const panel=el('section');panel.id='stuttgart-verkehr';panel.className='tile';panel.style.cssText='margin:14px 0;padding:16px;border:1px solid #b58d45;border-radius:16px;background:#142437;color:#edf5ff';
const h=el('h2','🚊 Stuttgart · VVS-Verkehr');h.style.color='#f5dfac';
const status=el('p','Soll-Netz wird geladen …');status.setAttribute('role','status');
const links=el('div');links.style.cssText='display:flex;flex-wrap:wrap;gap:12px;margin:12px 0';
for(const [t,u] of [['VVS Live-Karte / Abfahrten / Verbindungen','https://efa.vvs.de/index.htm'],['VVS aktuelle Störungen','https://www.vvs.de/verbindungen-und-mobilitaet/aktuelle-meldungen'],['VVS Baustellen und Umleitungen','https://baustellenkarte.vvs.de/'],['S-Bahn Betriebslage','https://www.s-bahn-stuttgart.de/Betriebslage'],['DB Zugverbindungen / Fernverkehr','https://www.bahn.de/'],['VVS Liniennetzpläne','https://www.vvs.de/verbindungen-und-mobilitaet/liniennetze-tarifzonenplan'],['VVS GTFS · CC BY 4.0','https://mobidata-bw.de/de/dataset/soll-fahrplandaten-vvs']]){const a=el('a',t);a.href=u;a.target='_blank';a.rel='noopener noreferrer';a.style.color='#f5dfac';links.append(a)}
const filter=el('select');filter.setAttribute('aria-label','Verkehrsmittel');for(const [v,t] of [['all','Alle Verkehrsmittel'],['tram','Stadtbahn / Straßenbahn'],['bus','Bus / Nachtbus'],['s','S-Bahn'],['rail','Regional- und Fernzug'],['other','Weitere Verkehrsmittel']]){const o=el('option',t);o.value=v;filter.append(o)}
const q=el('input');q.type='search';q.placeholder='Linie oder Haltestelle suchen';q.setAttribute('aria-label','Linie oder Haltestelle suchen');
const reload=el('button','↻ Aktualisieren');reload.type='button';
const go=el('button','Karte Stuttgart öffnen');go.type='button';go.onclick=()=>{if(window.securityMap){window.securityMap.setView([48.7758,9.1829],12);document.getElementById('map')?.scrollIntoView({block:'start'})}};
const show=el('input');show.type='checkbox';const label=el('label',' Soll-Linien auf Karte anzeigen');label.prepend(show);
const result=el('div');result.style.cssText='max-height:420px;overflow:auto';
panel.append(h,el('p','Stuttgart und VVS-Region: Bus, Stadtbahn, S-Bahn, Regionalzüge und weitere im VVS-Sollfahrplan enthaltene Verkehrsmittel. Fernzüge und aktuelle Abfahrten über DB/VVS-Originalauskunft. Liniengeometrien sind Soll-Daten, keine Live-Fahrzeugpositionen. Die offizielle EFA-BW-Abfahrtstafel liefert Prognosen, soweit sie von den Verkehrsunternehmen vorliegen. Eine eigene vollständige Echtzeit-API benötigt Freigabe.'),links,go,label,filter,q,reload,status,result);
(document.getElementById('mannheim-verkehr')||document.getElementById('kvv-ticker')||main.lastElementChild)?.after(panel);if(!panel.isConnected)main.append(panel);
const live=el('section');live.style.cssText='margin-top:16px;border-top:1px solid #b58d45;padding-top:12px';
const liveLink=el('a','Offizielle Live-Abfahrtstafel Stuttgart Hbf öffnen');const liveUrl='https://www.efa-bw.de/rtMonitor/XSLT_DM_REQUEST?itdLPxx_banner=mobidatabw.png&itdLPxx_branding=mobidatabw&locationServerActive=1&stateless=1&sRaLP=1&itdLPxx_generalInfo=false&mode=direct&type_dm=timedNode&stopID_dm=5006115&stopID_dm=5006118&stopID_dm=5006112&name_dm=Stuttgart%20Hauptbahnhof&itdLPxx_genICS=false&itdLPxx_stopICS=false&itdLPxx_depLineICS=false&itdLPxx_depStopICS=false&itdLPxx_hint=false&itdLPxx_MOTIcon=false&itdLPxx_platform=false&itdLPxx_stopname=true&itdLPxx_useRealtime=true';
liveLink.href=liveUrl;liveLink.target='_blank';liveLink.rel='noopener noreferrer';
const loadLive=el('button','Offizielle Abfahrtstafel einblenden');loadLive.type='button';const frame=el('iframe');frame.title='Original-Abfahrtstafel EFA-BW Stuttgart Hauptbahnhof';frame.hidden=true;frame.style.cssText='width:100%;height:420px;border:0;background:#fff';frame.referrerPolicy='no-referrer';
loadLive.onclick=()=>{frame.hidden=!frame.hidden;if(!frame.hidden)frame.src=liveUrl;else frame.removeAttribute('src');loadLive.textContent=frame.hidden?'Offizielle Abfahrtstafel einblenden':'Abfahrtstafel ausblenden'};
setInterval(()=>{if(!document.hidden&&!frame.hidden&&navigator.onLine!==false)frame.src=liveUrl},60000);
live.append(el('h3','Echtzeit-Auskunft · EFA-BW'),el('p','Originalanzeige von MobiData BW / NVBW. Angezeigte Prognosen und Standzeit im Original prüfen; bei nicht verfügbarer Einbettung den Direktlink öffnen. Keine bestätigte flächendeckende Live-Abdeckung.'),liveLink,loadLive,frame);panel.append(live);
let data=null,layer=null,busy=false,failed=false,attempt=0,retryAt=0,failures=0,lastError='';const key='soc-vvs-netz-v1';
function valid(d){return d&&d.source==='VVS'&&Number.isFinite(Date.parse(d.retrieved_at))&&Date.parse(d.retrieved_at)<=Date.now()+60000&&Array.isArray(d.routes)&&d.routes.length>0&&d.routes.length<=10000&&Array.isArray(d.stops)&&d.stops.length>0&&d.stops.length<=50000&&Array.isArray(d.features)&&d.features.length<=30000}
function currentService(d,now=Date.now()){
 const today=new Date(now).toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'}).replaceAll('-','');
 const age=now-Date.parse(d?.retrieved_at);
 return d?.checked_service_date===today&&Number.isInteger(d.active_service_count)&&d.active_service_count>0&&Number.isInteger(d.active_trip_count)&&d.active_trip_count>0&&Number.isFinite(age)&&age>=0&&age<23*3600000;
}
function render(){const s=q.value.trim().toLowerCase(),f=filter.value;result.replaceChildren();if(!data){status.textContent=busy?'Soll-Netz wird geladen …':failed?'Soll-Netzabruf gestört · '+(lastError||(navigator.onLine===false?'Offline; kein Abruf möglich':'Stand nicht prüfbar'))+(retryAt>0?' · nächster automatischer Versuch ab '+new Date(retryAt).toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin'}):' · erneuter Versuch bei Onlineverbindung')+'. Originalauskünfte bleiben verfügbar.':'Noch kein geprüfter Soll-Netzexport verfügbar. Aktuelle Originalauskünfte oben öffnen.';return}
status.textContent=(failed||!currentService(data)?'Archivstand · ':'Soll-Netz · ')+'Abruf '+new Date(data.retrieved_at).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+' · Verkehrstag '+(data.checked_service_date||'nicht bestätigt')+' · '+data.routes.length+' Linien · '+data.stops.length+' Haltestellen. Keine Echtzeitbestätigung.'+(lastError?' Letzter Abruf gestört: '+lastError+'.':'');
const routes=data.routes.filter(r=>(f==='all'||r.kind===f)&&(!s||(r.name+' '+r.long).toLowerCase().includes(s)));result.append(el('p',routes.length+' passende Soll-Linien'));for(const r of routes.slice(0,200))result.append(el('div',r.name+' · '+r.long));if(s){const stops=data.stops.filter(x=>x.name.toLowerCase().includes(s));result.append(el('h3',stops.length+' passende Haltestellen'));for(const p of stops.slice(0,100)){const b=el('button',p.name);b.type='button';b.onclick=()=>{window.securityMap?.setView([p.lat,p.lon],15);document.getElementById('map')?.scrollIntoView({block:'start'})};result.append(b)}}
if(layer){window.securityMap?.removeLayer(layer);layer=null}if(show.checked&&window.securityMap&&window.L){const ids=new Set(routes.map(r=>r.id));layer=L.geoJSON({type:'FeatureCollection',features:data.features.filter(x=>ids.has(x.properties.route_id))},{style:x=>({color:({tram:'#e6ab45',bus:'#4db6ac',s:'#68bd63',rail:'#7cb8fc'})[x.properties.kind]||'#aaa',weight:3,opacity:.75}),onEachFeature:(x,l)=>l.bindPopup(el('span',x.properties.name+' · VVS Soll-Linienverlauf'))}).addTo(window.securityMap)}}
async function fetchSnapshot(signal){
 async function read(path,gzip){
  const r=await fetch(path,{cache:'no-store',signal});if(!r.ok)throw Error('HTTP '+r.status);
  const raw=await (gzip?new Response(r.body.pipeThrough(new DecompressionStream('gzip'))):r).text();
  if(raw.length>30000000)throw Error('size');const d=JSON.parse(raw);if(!valid(d))throw Error('schema');return d;
 }
 if(typeof DecompressionStream==='function'){
  try{return await read('./stuttgart-netz.json.gz',true)}catch(e){if(signal.aborted)throw e}
 }
 return read('./stuttgart-netz.json',false);
}
async function refresh(force=false){if(busy||(!force&&(failed?Date.now()<retryAt:Date.now()-attempt<900000))||navigator.onLine===false)return;busy=true;attempt=Date.now();render();const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),30000);try{const d=await fetchSnapshot(ctl.signal);if(!data||Date.parse(d.retrieved_at)>=Date.parse(data.retrieved_at))data=d;failed=!currentService(data);failures=0;retryAt=Date.now()+900000;lastError='';try{localStorage.setItem(key,JSON.stringify(data))}catch{}}catch(e){failed=true;failures++;retryAt=Date.now()+Math.min(900000,60000*2**Math.min(failures-1,4));lastError=e?.name==='AbortError'?'Zeitlimit 30 Sekunden':/^HTTP \d{3}$/.test(e?.message||'')?e.message:e?.message==='schema'?'Datenformat ungültig':e?.message==='size'?'Datei überschreitet Größenlimit':'Netzwerk oder JSON nicht prüfbar'}finally{clearTimeout(timer);busy=false;render()}}
try{const d=JSON.parse(localStorage.getItem(key)||'null');if(valid(d))data=d}catch{}
filter.onchange=q.oninput=show.onchange=render;reload.onclick=()=>refresh(true);addEventListener('online',()=>refresh(true));addEventListener('offline',()=>{failed=true;render()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});setInterval(()=>{if(!document.hidden)refresh()},60000);render();refresh(true);
})();
