/* Separate official Munich subset; never renew the six-source archive clock. */
(()=>{
 const map=window.securityMap;if(!map)return;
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
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
 const panel=el('section');panel.id='munich-construction';panel.className='tile';
 const status=el('p','Münchner Teilbestand wird geladen …');status.setAttribute('role','status');
 const toggle=el('input');toggle.type='checkbox';const label=el('label',' Amtliche Münchner Flächen anzeigen');label.prepend(toggle);
 const search=el('input');search.type='search';search.setAttribute('aria-label','Münchner Baustellen durchsuchen');search.placeholder='Straße, Einschränkung oder Art';
 const past=el('input');past.type='checkbox';const pastLabel=el('label',' Abgelaufene Planfenster einbeziehen');pastLabel.prepend(past);
 const focus=el('button','München auf der Karte zeigen');focus.type='button';focus.onclick=()=>map.setView([48.137,11.575],12);
 const list=el('div'),provenance=el('p','Landeshauptstadt München – opendata.muenchen.de · DL-DE BY 2.0. Originalgeometrien und Originalangaben; Auswahl und Darstellung durch diese App. ');
 for(const [text,url] of [['Datensatz','https://opendata.muenchen.de/dataset/baustellen_4_weeks_opendata'],['Lizenz','https://www.govdata.de/dl-de/by-2-0']]){const a=el('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';provenance.append(a,document.createTextNode(' · '))}
 panel.append(el('h2','Straßenbaustellen · München-Teilbestand'),el('p','Unabhängiger amtlicher Abruf für die kommenden vier Wochen: Baustellen vor allem in der Innenstadt und auf Hauptstraßen, sonst teilweise; temporäre Haltverbote stadtweit. Das Sechs-Quellen-Archiv bleibt getrennt und veraltet. Keine GPS-Daten oder vollständige Baustellenabdeckung.'),status,label,search,pastLabel,focus,list,provenance);
 document.getElementById('map').after(panel);
 const layer=L.layerGroup().addTo(map);let data=null,failed=false,busy=false,shownCount=0,viewKey='';
 function planKey(value,end){const [day,time]=value.split(' ');return day.split('.').reverse().join('')+(time?time.replace(':',''):end?'2359':'0000')}
 function currentView(){
  const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()),part=k=>parts.find(p=>p.type===k).value,now=['year','month','day','hour','minute'].map(part).join('');
  const q=search.value.toLocaleLowerCase('de'),rows=data?data.records.filter(r=>(past.checked||planKey(r.properties.ende_datum_kombiniert,true)>=now)&&(!q||Object.values(r.properties).filter(v=>typeof v==='string').join(' ').toLocaleLowerCase('de').includes(q))):[];
  return {rows,now,key:rows.map(r=>r.contentId+':'+(planKey(r.properties.ende_datum_kombiniert,true)<now?'past':'plan')).join('|')};
 }
 function updateStatus(){
  if(!data){status.textContent='Münchner Teilbestand nicht verfügbar; keine Entwarnung.';return}
  const age=Math.max(0,Math.floor((Date.now()-Date.parse(data.retrievedAt))/60000)),archive=failed||navigator.onLine===false||age>=60;
  status.textContent=(archive?'Archivstand · ':'Geprüfter Münchner Abruf · ')+new Date(data.retrievedAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+' · Abrufalter '+age+' Min. · '+data.count+' amtliche Datensätze · '+shownCount+' passende Planfenster · Quellen-Erstellungszeit nicht bestätigt.'+(failed?' Aktualisierung fehlgeschlagen; letzter geprüfter Stand bleibt erhalten.':'');
 }
 function clockTick(){const view=currentView();if(view.key!==viewKey)render(view);else updateStatus()}
 function render(view=currentView()){
  const opened=new Set([...list.querySelectorAll('details[open]')].map(n=>n.dataset.recordKey));
  layer.clearLayers();list.replaceChildren();if(!data){updateStatus();return}
  const {rows,now}=view;viewKey=view.key;shownCount=rows.length;updateStatus();const occurrences=new Map();
  for(const r of rows.slice(0,20)){
   const p=r.properties,detail=el('details'),ended=planKey(p.ende_datum_kombiniert,true)<now;
   const occurrence=occurrences.get(r.contentId)||0;occurrences.set(r.contentId,occurrence+1);detail.dataset.recordKey=r.contentId+':'+occurrence;detail.open=opened.has(detail.dataset.recordKey);
   detail.append(el('summary',(ended?'Vergangenes Planfenster · ':'')+(p.strasse_hausnr||'Straße nicht angegeben')+' · '+p.art),el('p','Original-Planfenster: '+p.beginn_datum_kombiniert+' – '+p.ende_datum_kombiniert+' · lokale Angaben ohne ergänzte Uhrzeit oder Zeitzone.'));
   for(const [key,title] of [['beschreibung','Beschreibung'],['beeintraechtigung','Beeinträchtigung'],['betroffene_bereiche','Betroffene Bereiche'],['weitere_info','Weitere Originalangaben'],['kontakt_oeffentlich','Öffentlicher Kontakt']])if(p[key])detail.append(el('p',title+': '+p[key]));
   list.append(detail);
  }
  list.append(el('p','Textauswahl maximal 20 Datensätze; Kartenebene maximal 300 passende Flächen. Suche schränkt ein. Abgelaufene Planfenster bestätigen keine Wiederaufnahme. Inhaltskennungen sind keine dauerhaften Projekt-IDs.'));
  if(toggle.checked)for(const r of rows.slice(0,300))L.geoJSON(r.geometry,{style:{color:'#bb7218',weight:3,fillOpacity:0.15}}).bindPopup(el('p',(r.properties.strasse_hausnr||'Straße nicht angegeben')+' · '+r.properties.art+' · Landeshauptstadt München · amtliche Quellfläche, kein Fahrzeug')).addTo(layer);
 }
 async function refresh(){
  if(busy)return;busy=true;const c=new AbortController(),timer=setTimeout(()=>c.abort(),20000);
  try{
   const r=await fetch('./traffic/construction/munich-current.json.gz',{cache:'no-store',credentials:'omit',signal:c.signal});
   if(!r.ok||!window.DecompressionStream)throw Error('Münchner Abruf');
   const d=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
   if(!validateMunich(d)||data&&Date.parse(d.retrievedAt)<Date.parse(data.retrievedAt))throw Error('Münchner Inhalt');
   const changed=!data||data.contentSha256!==d.contentSha256;data=d;failed=r.headers?.get('X-SOC-Archive')==='1';if(changed)render();else clockTick();
  }catch{failed=true;clockTick()}finally{clearTimeout(timer);busy=false}
 }
 toggle.onchange=()=>render();past.onchange=()=>render();search.oninput=()=>render();refresh();
 setInterval(()=>{if(!document.hidden)refresh()},300000);
 setInterval(clockTick,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)clockTick()});
 addEventListener('offline',()=>{failed=true;clockTick()});addEventListener('online',refresh);
})();
