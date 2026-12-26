/* Independent licensed BB subset; original date-only validity remains date-only. */
(()=>{
 const map=window.securityMap;if(!map)return;
 const el=(t,s)=>{const n=document.createElement(t);if(s!==undefined)n.textContent=s;return n};
 const panel=el('section');panel.id='bb-construction';panel.className='tile';const status=el('p','Brandenburg-Teilbestand wird geladen …');status.setAttribute('role','status');
 const toggle=el('input');toggle.type='checkbox';const label=el('label',' Amtliche Brandenburg-Geometrien anzeigen');label.prepend(toggle);
 const search=el('input');search.type='search';search.setAttribute('aria-label','Aktuelle Brandenburg-Baustellen durchsuchen');const list=el('div');
 const provenance=el('p','Landesbetrieb Straßenwesen Brandenburg / LGB · Datenlizenz Deutschland – Namensnennung 2.0. Originalfelder und Geometrien unverändert übernommen; Auswahl und Darstellung durch diese App. ');
 for(const [text,url] of [['Datensatz','https://ogc-api.geobasis-bb.de/datasets/baustelleninfo'],['Lizenz','https://www.govdata.de/dl-de/by-2-0']]){const a=el('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';provenance.append(a,document.createTextNode(' · '))}
 panel.append(el('h2','Straßenbaustellen · Brandenburg-Teilbestand'),el('p','Unabhängiger amtlicher Teilabruf für Bundes-, Landes- und Kreisstraßen. Das ältere Sechs-Quellen-Archiv bleibt getrennt und veraltet. Keine vollständige Kommunalabdeckung oder GPS-Daten.'),status,label,search,list,provenance);
 document.getElementById('map').after(panel);const layer=L.layerGroup().addTo(map);let data=null,failed=false,busy=false;
 function validateBB(d){
  const at=Date.parse(d?.retrievedAt),raw=d?.data,crs='http://www.opengis.net/def/crs/OGC/1.3/CRS84';
  if(d?.schemaVersion!==1||d.sourceId!=='bb-roads'||d.sourceTime!==null||d.gps!==false||!Number.isFinite(at)||at>Date.now()+60000||raw?.type!=='FeatureCollection'||raw.crs!==crs||!Array.isArray(raw.features)||!raw.features.length||raw.features.length>20000||d.featureCount!==raw.features.length||raw.numberMatched!==raw.features.length||raw.numberReturned!==raw.features.length||!Array.isArray(raw.links)||raw.links.some(x=>!x||x.rel==='next')||!Number.isFinite(Date.parse(raw.timeStamp))||Date.parse(raw.timeStamp)>at+60000||d.responseTime!==raw.timeStamp)return false;
  const ids=new Set(),depths={Point:0,MultiPoint:1,LineString:1,MultiLineString:2,Polygon:2,MultiPolygon:3};
  function coords(c,n){return Array.isArray(c)&&c.length>0&&(n?c.every(x=>coords(x,n-1)):c.length>=2&&c.every(x=>typeof x==='number'&&Number.isFinite(x))&&Math.abs(c[0])<=180&&Math.abs(c[1])<=90)}
  const day=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
  return raw.features.every(f=>{const p=f?.properties,g=f?.geometry;if(f?.type!=='Feature'||f.srsName!==crs||!p||typeof p.ID!=='string'||!p.ID||ids.has(p.ID)||!['Art','Ortsangabe','Straßenummner','Verkehrsinformation','Status_Fahrstreifen'].every(k=>typeof p[k]==='string')||!['Baustellen_Beginn','Baustellen_Ende','Zeitstempel'].every(k=>day(p[k]))||p.Baustellen_Ende<p.Baustellen_Beginn||!g||!Object.hasOwn(depths,g.type)||!coords(g.coordinates,depths[g.type]))return false;ids.add(p.ID);return true});
 }

 function render(){layer.clearLayers();list.replaceChildren();if(!data){status.textContent='Brandenburg-Teilbestand nicht verfügbar; keine Entwarnung.';return}
  const age=Math.max(0,Math.floor((Date.now()-Date.parse(data.retrievedAt))/60000));const archive=failed||navigator.onLine===false||age>=60;
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date()),q=search.value.toLocaleLowerCase('de');
  const rows=data.data.features.filter(f=>f.properties.Baustellen_Ende>=today&&(!q||(f.properties.Straßenummner+' '+f.properties.Ortsangabe+' '+f.properties.Verkehrsinformation).toLocaleLowerCase('de').includes(q)));
  status.textContent=(archive?'Archivstand · ':'Geprüfter Brandenburg-Abruf · ')+new Date(data.retrievedAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+' · Abrufalter '+age+' Min. · '+rows.length+' passende laufende/angekündigte Abschnitte · Antwortzeit '+data.responseTime+' ist keine einheitliche Quellen-Erstellungszeit.'+(failed?' Aktualisierung fehlgeschlagen; letzter geprüfter Stand bleibt erhalten.':'');
  for(const f of rows.slice(0,20)){const p=f.properties,d=el('details');d.append(el('summary',p.Straßenummner+' · '+p.Ortsangabe),el('p',p.Verkehrsinformation),el('p','Original-Planfenster (ohne Uhrzeit): '+p.Baustellen_Beginn+' – '+p.Baustellen_Ende),el('p','Original-Zeitstempel: '+p.Zeitstempel+' · '+p.Status_Fahrstreifen));list.append(d)}
  list.append(el('p','Textauswahl maximal 20 Abschnitte; Suche schränkt ein. Abgelaufene Planfenster sind kein Wiederaufnahmebeleg.'));
  if(toggle.checked)for(const f of rows.slice(0,300))L.geoJSON(f.geometry,{style:{color:'#8962cb',weight:4}}).bindPopup(el('p',f.properties.Straßenummner+' · '+f.properties.Ortsangabe+' · Landesbetrieb Straßenwesen Brandenburg / LGB · amtliche Quellgeometrie, kein Fahrzeug')).addTo(layer);
 }
 async function refresh(){if(busy)return;busy=true;const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);try{const r=await fetch('./traffic/construction/bb-current.json.gz',{cache:'no-store',credentials:'omit',signal:c.signal});if(!r.ok||!window.DecompressionStream)throw Error('BB-Abruf');const d=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();if(!validateBB(d)||data&&Date.parse(d.retrievedAt)<Date.parse(data.retrievedAt))throw Error('BB-Inhalt');data=d;failed=r.headers?.get('X-SOC-Archive')==='1'}catch{failed=true}finally{clearTimeout(timer);busy=false;render()}}
 toggle.onchange=render;search.oninput=render;refresh();setInterval(()=>{if(!document.hidden)refresh()},300000);addEventListener('offline',()=>{failed=true;render()});addEventListener('online',refresh);
})();
