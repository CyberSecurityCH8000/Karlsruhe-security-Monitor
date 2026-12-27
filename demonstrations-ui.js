/* Announced assemblies are not danger classifications or vehicle positions. */
(()=>{
 const anchor=document.getElementById('demonstrationen'),panel=document.createElement('section');
 panel.className='tile';panel.id='demonstrations-live';
 const heading=document.createElement('h2');heading.textContent='Versammlungstermine · Berlin und Karlsruher Einzelkalender (Teilabdeckung)';
 const status=document.createElement('p');status.setAttribute('role','status');
 const search=document.createElement('input');search.type='search';search.setAttribute('aria-label','Veröffentlichte Versammlungstermine durchsuchen');search.placeholder='Thema, Datum oder Ort suchen';
 const toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=true;
 const label=document.createElement('label');label.append(toggle,document.createTextNode(' Belegte Versammlungsorte auf Karte zeigen'));
 const list=document.createElement('div'),more=document.createElement('button');more.type='button';more.textContent='Weitere 50 Termine';more.hidden=true;
 const regionalStatus=document.createElement('p');regionalStatus.setAttribute('role','status');panel.append(heading,status,search,label,list,more,regionalStatus);
 if(anchor)anchor.append(panel);else document.getElementById('map').after(panel);
 const layer=L.layerGroup().addTo(map);toggle.onchange=()=>toggle.checked?layer.addTo(map):layer.remove();
 const date=s=>{const t=Date.parse(s);return Number.isFinite(t)?new Date(t).toLocaleString('de-DE',{timeZone:'Europe/Berlin'}):'nicht angegeben'};
 const fresh=s=>typeof s==='string'&&/(?:Z|[+-]\d\d:\d\d)$/.test(s)&&Number.isFinite(Date.parse(s))&&Date.now()-Date.parse(s)>=-300000&&Date.now()-Date.parse(s)<=3600000;
 const safeUrl=s=>typeof s==='string'&&s.startsWith('https://www.berlin.de/polizei/');
 let lastGood=null,lastCalendar=null,calendarFailed=false,shown=50,serial=0,lastError=false,loadFailed=false;
 const calendarSource='https://keepkarlsruheboring.org/api/event/detail/fur-ein-afd-verbotsverfahren-5.ics',calendarPage='https://keepkarlsruheboring.org/event/fur-ein-afd-verbotsverfahren-5';
 const clock=s=>typeof s==='string'&&/(?:Z|[+-]\d\d:\d\d)$/.test(s)&&Number.isFinite(Date.parse(s))&&Date.parse(s)<=Date.now()+300000;
 function validCalendar(d){
  if(!d||typeof d.ok!=='boolean'||d.source!==calendarSource||!clock(d.checkedAt)||d.sourceTime!==null||!Array.isArray(d.events)||d.events.length>1||typeof d.scope!=='string')return false;
  if(!d.events.length)return d.ok===false&&d.retrievedAt===null;
  if(!clock(d.retrievedAt))return false;
  return d.events.every(e=>e&&/^calendar-[a-f0-9]{24}$/.test(e.id)&&e.sourceType==='public-calendar'&&e.url===calendarPage&&e.city==='Karlsruhe'&&e.state==='Baden-Württemberg'&&['title','start','endsAt','location','date'].every(k=>typeof e[k]==='string'&&e[k].length>0&&e[k].length<=1000)&&/(?:Z|[+-]\d\d:\d\d)$/.test(e.start)&&/(?:Z|[+-]\d\d:\d\d)$/.test(e.endsAt)&&Number.isFinite(Date.parse(e.start))&&Number.isFinite(Date.parse(e.endsAt))&&Date.parse(e.endsAt)>Date.parse(e.start)&&Date.parse(e.endsAt)-Date.parse(e.start)<=86400000&&['CONFIRMED','TENTATIVE','CANCELLED'].includes(e.providerStatus)&&typeof e.endConflict==='boolean'&&e.lat===null&&e.lon===null&&e.sourceTime===null&&clock(e.responseGeneratedAt)&&Date.parse(e.responseGeneratedAt)<=Date.parse(d.retrievedAt)+300000);
 }

 function renderRegional(){
  regionalStatus.textContent=lastCalendar?((calendarFailed||loadFailed||!fresh(lastCalendar.retrievedAt)?'ARCHIV / Teilquelle gestört · ':'Geprüfter Einzelkalender · ')+(lastCalendar.retrievedAt?'Abruf '+date(lastCalendar.retrievedAt):'Kein bestätigter Kalenderabruf')+' · '+lastCalendar.scope+' Veröffentlichungszeit nicht bestätigt; Kalender-DTSTAMP ist keine Veröffentlichungszeit. Keine amtliche Bestätigung.'): 'Karlsruher Einzelkalender noch nicht geprüft; keine Vollständigkeit.';
 }
 function render(){
  if(!lastGood&&!lastCalendar)return;
  const q=search.value.toLocaleLowerCase('de');
  const all=(lastCalendar?.events||[]).concat(lastGood?.events||[]);const matches=all.filter(e=>[e.title,e.city,e.state,e.date,e.start,e.location,e.routeText].join(' ').toLocaleLowerCase('de').includes(q));
  list.replaceChildren();layer.clearLayers();
  for(const e of matches.slice(0,shown)){
   const article=document.createElement('article'),title=document.createElement('b'),p=document.createElement('p'),a=document.createElement('a');
   title.textContent=(e.sourceType==='public-calendar'?(e.providerStatus==='CANCELLED'?'Im Kalender abgesagt · ':Date.parse(e.endsAt)<Date.now()?'Vergangenes Kalenderfenster · ':'Kalenderankündigung · '):'')+e.title;
   p.textContent=[e.city,e.state?'Bundesland '+e.state:'Bundesland nicht angegeben',Number.isFinite(Date.parse(e.start))?date(e.start):e.start,'Ende: '+(e.endsAt?date(e.endsAt):'nicht angegeben'),e.location||'Ort nicht angegeben',e.routeText?'Veröffentlichte Aufzugsstrecke: '+e.routeText:'Keine Aufzugsstrecke angegeben','Veröffentlichungszeit: '+(e.sourceTime||'nicht mitgeliefert')].join(' · ');
   if(e.sourceType==='public-calendar')p.textContent+=' · Keine amtliche Bestätigung oder Gefahrenbewertung.'+(e.endConflict?' Kalenderende und Dauerbeschreibung widersprechen sich; Original prüfen.':'');
   a.textContent=e.sourceType==='public-calendar'?'Öffentliche Kalenderquelle':'Amtliche Terminquelle';a.href=e.url;a.target='_blank';a.rel='noopener noreferrer';
   article.append(title,p,a);list.append(article);
  }
  for(const e of matches)if(Number.isFinite(e.lat)&&Number.isFinite(e.lon)&&e.lat>=47&&e.lat<=56&&e.lon>=5&&e.lon<=16)L.circleMarker([e.lat,e.lon],{color:'#3478d5',radius:6}).bindPopup(document.createTextNode(e.title+' · Veröffentlichter Versammlungsort, keine Gefahrenbewertung.')).addTo(layer);
  more.hidden=shown>=matches.length;
  renderRegional();
  status.textContent=(lastError||!fresh(lastGood?.updated_at)?'Archiv · Berliner Aktualisierung fehlgeschlagen oder veraltet; keine aktuelle Bestätigung. ':'')+matches.length+' passende von '+all.length+' veröffentlichten Terminen · '+Math.min(shown,matches.length)+' angezeigt · Berlin-Abruf '+date(lastGood?.updated_at)+' · Berliner Teilbestand: '+String(lastGood?.coverage||'Kein bestätigter Berliner Terminbestand verfügbar; dies bedeutet nicht, dass keine Veranstaltungen stattfinden.')+' · Keine Bestätigung der Durchführung oder Gefahrenbewertung. Ohne amtliche Koordinaten keine Kartenpunkte. Einzelne Veröffentlichungszeiten nicht mitgeliefert.';
 }
 search.oninput=()=>{shown=50;render()};more.onclick=()=>{shown+=50;render()};
 async function refresh(){const request=++serial;try{
  const r=await fetch('./demonstrations.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();
  if(request!==serial)return;loadFailed=false;
  if(d?.calendar!==undefined){if(validCalendar(d.calendar)){if(lastCalendar&&!d.calendar.ok&&!d.calendar.events.length){calendarFailed=true}else if(lastCalendar&&lastCalendar.retrievedAt&&d.calendar.retrievedAt&&Date.parse(d.calendar.retrievedAt)<Date.parse(lastCalendar.retrievedAt)){calendarFailed=true}else{lastCalendar=d.calendar;calendarFailed=!d.calendar.ok}}else calendarFailed=true}
  const shape=clock(d?.updated_at)&&Array.isArray(d.events)&&d.events.length<=5000&&d.events.every(e=>e&&typeof e.id==='string'&&typeof e.title==='string'&&typeof e.city==='string'&&typeof e.start==='string'&&typeof e.location==='string'&&safeUrl(e.url))&&new Set(d.events.map(e=>e.id)).size===d.events.length;
  const primaryState=d?.berlinStatus===undefined||d.berlinStatus?.ok===true&&clock(d.berlinStatus.checkedAt);
  const monotonic=!lastGood||Date.parse(d?.updated_at)>=Date.parse(lastGood.updated_at);
  if(shape&&fresh(d.updated_at)&&primaryState&&monotonic){lastGood=d;lastError=false;render();return}
  if(!lastGood&&shape&&d.berlinStatus?.ok===false&&clock(d.berlinStatus.checkedAt)&&d.source==='https://www.berlin.de/polizei/service/versammlungsbehoerde/versammlungen-aufzuege/index.php/index/all.json?q=')lastGood=d;
  lastError=true;render();
  if(lastGood)status.textContent='Berliner Terminabruf fehlgeschlagen oder veraltet. Letzter geprüfter Stand vom '+date(lastGood.updated_at)+' bleibt als Archiv sichtbar; keine aktuelle Bestätigung. Karlsruher Einzelkalender separat beurteilt.';
  else if(!lastCalendar){list.replaceChildren();layer.clearLayers();more.hidden=true;status.textContent='Keine aktuellen Versammlungsdaten verfügbar. Dies bedeutet nicht, dass keine Veranstaltungen stattfinden.'}
 }catch{
  if(request!==serial)return;
  lastError=true;loadFailed=true;renderRegional();
  if(lastGood)status.textContent='Terminabruf fehlgeschlagen oder veraltet. Letzter geprüfter Stand vom '+date(lastGood.updated_at)+' bleibt sichtbar; keine aktuelle Bestätigung und keine Aussage, dass keine Veranstaltungen stattfinden.';
  else if(lastCalendar)status.textContent='Terminabruf fehlgeschlagen. Letzter geprüfter Einzelkalender bleibt als Archiv sichtbar; kein bestätigter Berliner Bestand und keine Aussage, dass keine Veranstaltungen stattfinden.';
  else{list.replaceChildren();layer.clearLayers();more.hidden=true;status.textContent='Keine aktuellen Versammlungsdaten verfügbar. Dies bedeutet nicht, dass keine Veranstaltungen stattfinden.'}
 }}
 refresh();setInterval(()=>{if(!document.hidden)refresh()},300000);setInterval(render,60000);
})();

