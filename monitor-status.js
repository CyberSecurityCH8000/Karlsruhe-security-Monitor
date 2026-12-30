(()=>{
 const panel=document.createElement('section');panel.className='tile';const h=document.createElement('h2');h.textContent='Quellenprüfung und Offlinearchiv';
 const network=document.createElement('p');network.setAttribute('role','status');const list=document.createElement('div');const problem=document.createElement('p');problem.setAttribute('role','status');problem.style.color='#ffc177';panel.append(h,network,problem,list);document.querySelector('main').prepend(panel);
 function state(){network.textContent=navigator.onLine?'Online. Gespeicherte Meldungen tragen ihren Abrufzeitpunkt; Abrufzeit ist nicht Ereigniszeit.':'OFFLINEARCHIV · keine aktuellen Warnungen. Letzter gespeicherter Stand, keine Entwarnung. Externe Kartenkacheln sind offline möglicherweise nicht verfügbar.';network.style.color=navigator.onLine?'':'#ffc177'}
 state();
 const names={'kvv-departures':'KVV · Waldstadt-Zentrum-Prognosen (Teilansicht)','utility-publications':'Netzservice Karlsruhe · Veröffentlichungsarchiv','cert-bund':'BSI / CERT-Bund · WID, BürgerCERT, BITS','pegel-maxau':'WSV · Rheinpegel Maxau','nina-national':'NINA · fünf bundesweite Indexkanäle einschließlich LHP',demonstrations:'Versammlungstermine · Berlin (Teilabdeckung)',nina:'NINA · Karlsruhe',dwd:'DWD · Deutschland',gdacs:'GDACS · weltweit',travel:'Auswärtiges Amt · Reise- und Sicherheitshinweise',cyber:'CISA · ausgenutzte Schwachstellen'};
 let currentRows=[],requestSequence=0,lastChecked=-Infinity,liveKvv=null,lastAttempt=-Infinity;
 if(typeof window!=='undefined')window.addEventListener('ka-kvv-live',e=>{liveKvv=e.detail;currentRows.forEach(updateAge)});
 function instant(value){return typeof value==='string'&&/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value)&&Number.isFinite(Date.parse(value))?Date.parse(value):NaN}
 function validate(d){
  if(!d||typeof d!=='object'||Array.isArray(d)||!Number.isFinite(instant(d.checkedAt))||instant(d.checkedAt)>Date.now()+300000||!d.sources||typeof d.sources!=='object'||Array.isArray(d.sources))throw Error('Format');
  const entries=Object.entries(d.sources);if(!entries.length||entries.length>64)throw Error('Sources');
  const sources=entries.map(([id,s])=>{
   if(!id||id.length>128||!s||typeof s!=='object'||Array.isArray(s)||typeof s.ok!=='boolean'||!Number.isFinite(instant(s.checkedAt))||instant(s.checkedAt)>Date.now()+300000)throw Error('Source');
   if(s.lastSuccessfulAt!=null&&(!Number.isFinite(instant(s.lastSuccessfulAt))||instant(s.lastSuccessfulAt)>instant(s.checkedAt)+300000))throw Error('Age');
   if(s.ok&&!s.lastSuccessfulAt)throw Error('Missing success time');
   if(s.error!=null&&(typeof s.error!=='string'||s.error.length>2000))throw Error('Error');
   if(s.sourceTime!=null&&!((typeof s.sourceTime==='number'&&Number.isFinite(s.sourceTime)&&Number.isFinite(new Date(s.sourceTime).getTime()))||(typeof s.sourceTime==='string'&&s.sourceTime.length<=512)))throw Error('Source time');
   return{id,s:{...s}};
  });return{checked:instant(d.checkedAt),sources};
 }
 function updateAge(row){const{id,p}=row;const kvv=id==='kvv-departures';const fromLive=kvv&&liveKvv&&navigator.onLine!==false&&Date.now()-instant(liveKvv.sourceTime)<=180000;const s=fromLive?liveKvv:row.s;const age=Date.now()-instant(s.lastSuccessfulAt);const limit=id==='kvv-departures'?180000:3600000;const sourceAge=id==='kvv-departures'?Date.now()-instant(s.sourceTime):age;const stale=!Number.isFinite(age)||!Number.isFinite(sourceAge)||age>limit||sourceAge>limit;const offline=navigator.onLine===false;p.textContent=(names[id]||id)+(kvv?(fromLive?(s.path==='direct'?' · Browser-Direktabruf KVV':s.path==='server'?' · Serverabruf KVV':' · Aktueller KVV-Abruf (Abrufweg nicht angegeben)'):' · Veröffentlichter Archivstand'):'')+' · '+(s.ok?'zuletzt erfolgreich abgerufen':'Abruf fehlgeschlagen: '+(s.error||'unbekannter Fehler'))+(offline?' · OFFLINEARCHIV – kein aktueller Stand':stale?' · VERALTET – Originalquelle prüfen, keine Entwarnung':'')+' · Prüfung '+new Date(s.checkedAt).toLocaleString('de-DE')+' · letzter erfolgreicher Datenabruf '+(s.lastSuccessfulAt?new Date(s.lastSuccessfulAt).toLocaleString('de-DE'):'nicht vorhanden')+(Number.isFinite(age)?' · Alter '+Math.max(0,Math.round(age/60000))+' Min.':'')+' · Quellenzeit '+(typeof s.sourceTime==='number'?new Date(s.sourceTime).toLocaleString('de-DE'):(s.sourceTime??'nicht mitgeliefert'));p.style.color=(!s.ok||stale||offline||(kvv&&!fromLive))?'#ffc177':''}
 async function refresh(){lastAttempt=Date.now();const sequence=++requestSequence;try{
  const r=await fetch('./source-status.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const d=validate(await r.json());if(sequence!==requestSequence)return;if(d.checked<lastChecked)throw Error('Older status');
  const next=d.sources.map(row=>({...row,p:document.createElement('p')}));next.forEach(updateAge);list.replaceChildren(...next.map(row=>row.p));currentRows=next;lastChecked=d.checked;problem.textContent='';
 }catch{if(sequence!==requestSequence)return;currentRows.forEach(updateAge);problem.textContent=currentRows.length?'Quellenstatus konnte nicht aktualisiert werden. Der letzte geprüfte Stand bleibt erhalten; Datenalter beachten und Originalquellen prüfen. Keine Entwarnung.':'Quellenstatus nicht verfügbar; noch kein geprüfter Stand geladen. Originalquellen prüfen. Keine Entwarnung.'}}

 function resume(){state();currentRows.forEach(updateAge);if(!document.hidden&&navigator.onLine!==false&&Date.now()-lastAttempt>=5000)refresh()}
 refresh();setInterval(()=>{if(!document.hidden&&navigator.onLine!==false)refresh()},60000);setInterval(()=>currentRows.forEach(updateAge),15000);addEventListener('offline',()=>{state();currentRows.forEach(updateAge)});addEventListener('online',resume);
 if(typeof document.addEventListener==='function')document.addEventListener('visibilitychange',resume);
 addEventListener('pageshow',e=>{if(e.persisted)resume()});
 const privacy=document.createElement('p');privacy.textContent='GPS wird nur nach Klick abgerufen und von dieser App nicht gespeichert oder an den Pushdienst gesendet. Beim Zentrieren der Karte können Kartenanbieter den sichtbaren Kartenausschnitt ableiten. Push-Abonnementdaten liegen beim eingerichteten Zustelldienst. Das Offlinearchiv enthält nur öffentliche Meldungen und App-Dateien auf diesem Gerät.';panel.append(privacy);
 const clear=document.createElement('button');clear.type='button';clear.textContent='Offlinearchiv löschen';clear.onclick=async()=>{try{for(const key of await caches.keys())if(key.startsWith('ka-monitor-'))await caches.delete(key);network.textContent='Offlinearchiv gelöscht. Bei weiteren Onlineabrufen wird es neu aufgebaut.'}catch{network.textContent='Offlinearchiv konnte nicht gelöscht werden.'}};panel.append(clear);
})();

