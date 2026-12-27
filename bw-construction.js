/* Independent official BW subset; never renew the six-source archive clock. */
(()=>{
 const map=window.securityMap;if(!map)return;
 const el=(t,s)=>{const n=document.createElement(t);if(s!==undefined)n.textContent=s;return n};
 const panel=el('section');panel.id='bw-construction';panel.className='tile';const status=el('p','BW-Teilbestand wird geladen …');status.setAttribute('role','status');
 const toggle=el('input');toggle.type='checkbox';const label=el('label',' Amtliche BW-Geometrien anzeigen');label.prepend(toggle);
 const search=el('input');search.type='search';search.setAttribute('aria-label','Aktuelle BW-Baustellen durchsuchen');const list=el('div');
 panel.append(el('h2','Straßenbaustellen · BW-Teilbestand'),el('p','Separater amtlicher BW-Abruf. Der ältere deutschlandweite Sechs-Quellen-Bestand bleibt getrennt. Gültigkeitszeiten sind keine Quellen-Erstellungszeit. Keine GPS-Daten oder vollständige Baustellenabdeckung.'),status,label,search,list);
 document.getElementById('map').after(panel);const layer=L.layerGroup().addTo(map);let data=null,failed=false,busy=false;
 function validate(d){
  if(d?.schemaVersion!==1||d.sourceId!=='bw-roads'||d.sourceTime!==null||d.gps!==false||!Number.isFinite(Date.parse(d.retrievedAt))||Date.parse(d.retrievedAt)>Date.now()+60000||d.data?.type!=='FeatureCollection'||!Array.isArray(d.data.features)||!d.data.features.length||d.data.features.length>20000||d.featureCount!==d.data.features.length)return false;
  const ids=new Set(),depths={Point:0,MultiPoint:1,LineString:1,MultiLineString:2,Polygon:2,MultiPolygon:3};
  function coords(c,n){return Array.isArray(c)&&c.length>0&&(n?c.every(x=>coords(x,n-1)):c.length>=2&&c.every(x=>typeof x==='number'&&Number.isFinite(x))&&Math.abs(c[0])<=180&&Math.abs(c[1])<=90)}
  return d.data.features.every(f=>{const p=f?.properties,g=f?.geometry;if(f?.type!=='Feature'||!p||typeof p.id!=='string'||!p.id||ids.has(p.id)||!['description','street','direction','reference','type'].every(k=>typeof p[k]==='string')||!g||!Object.hasOwn(depths,g.type)||!coords(g.coordinates,depths[g.type]))return false;ids.add(p.id);return ['starttime','endtime'].every(k=>typeof p[k]==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(p[k])&&Number.isFinite(Date.parse(p[k])))&&Date.parse(p.endtime)>=Date.parse(p.starttime)});
 }
 function render(){layer.clearLayers();list.replaceChildren();if(!data){status.textContent='BW-Teilbestand nicht verfügbar; keine Entwarnung.';return}
  const age=Math.max(0,Math.floor((Date.now()-Date.parse(data.retrievedAt))/60000));const archive=failed||navigator.onLine===false||age>=60;
  const q=search.value.toLocaleLowerCase('de');const rows=data.data.features.filter(f=>Date.parse(f.properties.endtime)>=Date.now()&&(!q||(f.properties.street+' '+f.properties.description).toLocaleLowerCase('de').includes(q)));
  status.textContent=(archive?'Archivstand · ':'Geprüfter BW-Abruf · ')+new Date(data.retrievedAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+' · Abrufalter '+age+' Min. · '+rows.length+' passende laufende/angekündigte Abschnitte · Quellen-Erstellungszeit nicht geliefert.'+(failed?' Aktualisierung fehlgeschlagen; letzter geprüfter Stand bleibt erhalten.':'');
  for(const f of rows.slice(0,20)){const p=f.properties,d=el('details');d.append(el('summary',p.street+' · '+p.description),el('p','Original-Gültigkeit: '+p.starttime+' – '+p.endtime),el('p','Richtung: '+p.direction+' · MobiData BW · Datenlizenz Deutschland – Namensnennung 2.0'));list.append(d)}
  list.append(el('p','Textauswahl maximal 20 Abschnitte; Suche schränkt ein. Abgelaufene Planfenster sind kein Wiederaufnahmebeleg.'));
  if(toggle.checked)for(const f of rows.slice(0,300))L.geoJSON(f.geometry,{style:{color:'#008e8e',weight:4}}).bindPopup(el('p',f.properties.street+' · '+f.properties.description+' · amtliche Quellgeometrie, kein Fahrzeug')).addTo(layer);
 }
 async function refresh(){if(busy)return;busy=true;const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);try{const r=await fetch('./traffic/construction/bw-current.json.gz',{cache:'no-store',credentials:'omit',signal:c.signal});if(!r.ok||!window.DecompressionStream)throw Error('BW-Abruf');const d=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();if(!validate(d)||data&&Date.parse(d.retrievedAt)<Date.parse(data.retrievedAt))throw Error('BW-Inhalt');data=d;failed=r.headers?.get('X-SOC-Archive')==='1'}catch{failed=true}finally{clearTimeout(timer);busy=false;render()}}
 toggle.onchange=render;search.oninput=render;refresh();setInterval(()=>{if(!document.hidden)refresh()},300000);addEventListener('offline',()=>{failed=true;render()});addEventListener('online',refresh);
})();

