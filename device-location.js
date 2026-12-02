/* One-shot device location: no persistence, upload, watchPosition or background polling. */
(()=>{
 let layer=null,request=0;
 const status=document.getElementById('deviceLocationStatus');
 const clear=document.getElementById('clearDevice');
 const locate=document.getElementById('locateDevice');
 function remove(){if(layer){layer.remove();layer=null}}
 clear.onclick=()=>{request++;remove();status.textContent='Position entfernt.'};
 locate.onclick=()=>{
  const token=++request;
  if(!navigator.geolocation||!globalThis.isSecureContext){status.textContent='GPS ist hier nicht verfügbar (sichere Verbindung und Browserunterstützung erforderlich).';return}
  status.textContent='Standort wird ermittelt …';
  navigator.geolocation.getCurrentPosition(p=>{
   if(token!==request)return;
   const {latitude:lat,longitude:lon,accuracy}=p.coords||{};
   if(!Number.isFinite(lat)||!Number.isFinite(lon)||!Number.isFinite(accuracy)||lat< -90||lat>90||lon< -180||lon>180||accuracy<0){status.textContent='Ungültige Standortdaten; keine Position eingezeichnet.';return}
   remove();const point=[lat,lon];
   layer=L.layerGroup([L.marker(point).bindPopup('Eigener Standort'),L.circle(point,{radius:accuracy})]).addTo(map);
   map.setView(point,16);
   status.textContent='Geschätzte Genauigkeit: '+Math.round(accuracy)+' m. Erfasst: '+(Number.isFinite(p.timestamp)?new Date(p.timestamp).toLocaleString('de-DE'):'Zeit nicht mitgeliefert')+'. Keine Speicherung durch diese Funktion.';
  },()=>{if(token===request)status.textContent='Standort nicht verfügbar oder Berechtigung verweigert.'},{enableHighAccuracy:true,timeout:15000,maximumAge:0});
 };
})();
