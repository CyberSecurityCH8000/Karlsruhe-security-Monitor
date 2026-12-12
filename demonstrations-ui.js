/* Announced assemblies are not danger classifications or vehicle positions. */
(()=>{
 const anchor=document.getElementById('demonstrationen'),panel=document.createElement('section');
 panel.className='tile';panel.id='demonstrations-live';
 const heading=document.createElement('h2');heading.textContent='Amtliche Versammlungstermine · Berlin (Teilabdeckung)';
 const status=document.createElement('p');status.setAttribute('role','status');
 const search=document.createElement('input');search.type='search';search.setAttribute('aria-label','Veröffentlichte Versammlungstermine durchsuchen');search.placeholder='Thema, Datum oder Ort suchen';
 const toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=true;
 const label=document.createElement('label');label.append(toggle,document.createTextNode(' Belegte Versammlungsorte auf Karte zeigen'));
 const list=document.createElement('div'),more=document.createElement('button');more.type='button';more.textContent='Weitere 50 Termine';more.hidden=true;
 panel.append(heading,status,search,label,list,more);
 if(anchor)anchor.append(panel);else document.getElementById('map').after(panel);
 const layer=L.layerGroup().addTo(map);toggle.onchange=()=>toggle.checked?layer.addTo(map):layer.remove();
 const date=s=>{const t=Date.parse(s);return Number.isFinite(t)?new Date(t).toLocaleString('de-DE'):'nicht angegeben'};
 const fresh=s=>typeof s==='string'&&/(?:Z|[+-]\d\d:\d\d)$/.test(s)&&Number.isFinite(Date.parse(s))&&Date.now()-Date.parse(s)>=-300000&&Date.now()-Date.parse(s)<=3600000;
 const safeUrl=s=>typeof s==='string'&&s.startsWith('https://www.berlin.de/polizei/');
 let lastGood=null,shown=50,serial=0,lastError=false;
 function render(){
  if(!lastGood)return;
  const q=search.value.toLocaleLowerCase('de');
  const matches=lastGood.events.filter(e=>[e.title,e.city,e.state,e.date,e.start,e.location,e.routeText].join(' ').toLocaleLowerCase('de').includes(q));
  list.replaceChildren();layer.clearLayers();
  for(const e of matches.slice(0,shown)){
   const article=document.createElement('article'),title=document.createElement('b'),p=document.createElement('p'),a=document.createElement('a');
   title.textContent=e.title;
   p.textContent=[e.city,e.state?'Bundesland '+e.state:'Bundesland nicht angegeben',e.start,'Ende: '+(e.endsAt||'nicht angegeben'),e.location||'Ort nicht angegeben',e.routeText?'Veröffentlichte Aufzugsstrecke: '+e.routeText:'Keine Aufzugsstrecke angegeben','Veröffentlichungszeit: '+(e.sourceTime||'nicht mitgeliefert')].join(' · ');
   a.textContent='Amtliche Terminquelle';a.href=e.url;a.target='_blank';a.rel='noopener noreferrer';
   article.append(title,p,a);list.append(article);
  }
  for(const e of matches)if(Number.isFinite(e.lat)&&Number.isFinite(e.lon)&&e.lat>=47&&e.lat<=56&&e.lon>=5&&e.lon<=16)L.circleMarker([e.lat,e.lon],{color:'#3478d5',radius:6}).bindPopup(document.createTextNode(e.title+' · Veröffentlichter Versammlungsort, keine Gefahrenbewertung.')).addTo(layer);
  more.hidden=shown>=matches.length;
  status.textContent=(lastError||!fresh(lastGood.updated_at)?'Archiv · Aktualisierung fehlgeschlagen oder veraltet; keine aktuelle Bestätigung. ':'')+matches.length+' passende von '+lastGood.events.length+' veröffentlichten Terminen · '+Math.min(shown,matches.length)+' angezeigt · Abruf '+date(lastGood.updated_at)+' · '+String(lastGood.coverage||'Abdeckung nicht angegeben')+' · Keine Bestätigung der Durchführung oder Gefahrenbewertung. Ohne amtliche Koordinaten keine Kartenpunkte. Einzelne Veröffentlichungszeiten nicht mitgeliefert.';
 }
 search.oninput=()=>{shown=50;render()};more.onclick=()=>{shown+=50;render()};
 async function refresh(){const request=++serial;try{
  const r=await fetch('./demonstrations.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();
  if(!fresh(d.updated_at)||!Array.isArray(d.events)||d.events.length>5000||!d.events.every(e=>e&&typeof e.id==='string'&&typeof e.title==='string'&&typeof e.city==='string'&&typeof e.start==='string'&&typeof e.location==='string'&&safeUrl(e.url))||new Set(d.events.map(e=>e.id)).size!==d.events.length)throw Error('Ungültiger oder veralteter Terminbestand');
  if(request!==serial)return;lastGood=d;lastError=false;render();
 }catch{
  if(request!==serial)return;
  lastError=true;
  if(lastGood)status.textContent='Terminabruf fehlgeschlagen oder veraltet. Letzter geprüfter Stand vom '+date(lastGood.updated_at)+' bleibt sichtbar; keine aktuelle Bestätigung und keine Aussage, dass keine Veranstaltungen stattfinden.';
  else{list.replaceChildren();layer.clearLayers();more.hidden=true;status.textContent='Keine aktuellen Versammlungsdaten verfügbar. Dies bedeutet nicht, dass keine Veranstaltungen stattfinden.'}
 }}
 refresh();setInterval(()=>{if(!document.hidden)refresh()},300000);
})();
