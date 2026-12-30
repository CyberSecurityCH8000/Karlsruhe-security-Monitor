/* VRN published network geometry, not current operations or vehicle locations.
 * Source: Verkehrsverbund Rhein-Neckar GmbH, DL-DE BY 2.0.
 */
(function(root,factory){const model=factory();if(typeof module==='object'&&module.exports)module.exports=model;else root.MannheimNetz=model;})(typeof window!=='undefined'?window:this,()=>{
'use strict';
const feeds={
 lines:{snapshot:'traffic/vrn-netz/lines.json.gz',maxRawBytes:150000000,url:'https://geoportal.vrn.de/services/sharing/rest/content/items/fc43e7c42c5a484d996a55516fc3692f/data',source:'https://opendata.vrn.de/datasets/vrn-liniennetz',title:'VRN Liniennetz'},
 stops:{snapshot:'traffic/vrn-netz/stops.json.gz',maxRawBytes:15000000,url:'https://geoportal.vrn.de/services/sharing/rest/content/items/cc9263a2f51c400cb84679b148058bec/data',source:'https://opendata.vrn.de/datasets/vrn-haltestellen',title:'VRN Haltestellen'}
};
const bounds=[8.25,48.95,8.90,49.70];
const inside=p=>p[0]>=bounds[0]&&p[0]<=bounds[2]&&p[1]>=bounds[1]&&p[1]<=bounds[3];
function coordinate(p,crs){
 if(!Array.isArray(p)||p.length<2||!p.slice(0,2).every(Number.isFinite))throw Error('Ungültige Koordinate');
 let [x,y]=p;
 if(crs===3857){if(Math.abs(x)>20037509||Math.abs(y)>20037509)throw Error('EPSG3857 Bereich');x=x/6378137*180/Math.PI;y=(2*Math.atan(Math.exp(y/6378137))-Math.PI/2)*180/Math.PI;}
 if(Math.abs(x)>180||Math.abs(y)>90)throw Error('WGS84 Bereich');
 return [x,y];
}
function normalize(d,kind){
 if(!feeds[kind]||d?.type!=='FeatureCollection'||!Array.isArray(d.features)||!d.features.length||d.features.length>200000)throw Error('VRN Geodatenformat');
 const crsName=d.crs?.properties?.name||'';const crs=/3857$/.test(crsName)?3857:!crsName||/4326$|CRS84$/i.test(crsName)?4326:0;
 if(!crs)throw Error('Unbekanntes Koordinatensystem');
 const result=[];
 for(const f of d.features){const g=f?.geometry,p=f?.properties;if(!g||!p||f.type!=='Feature')continue;
  if(kind==='stops'&&g.type==='Point'){const c=coordinate(g.coordinates,crs);if(!inside(c))continue;const name=String(p.stopname||p.name||'').trim().slice(0,160);if(!name)continue;result.push({type:'Feature',geometry:{type:'Point',coordinates:c},properties:{name,id:String(p.globalid||p.stopid||p.id||'').slice(0,120)}});}
  if(kind==='lines'&&['LineString','MultiLineString'].includes(g.type)){
   const parts=g.type==='LineString'?[g.coordinates]:g.coordinates;
   if(!Array.isArray(parts))throw Error('Liniengeometrie');
   const geometry=parts.map(part=>{if(!Array.isArray(part)||part.length<2)throw Error('Linienabschnitt');return part.map(c=>coordinate(c,crs))});
   const relevant=geometry.filter(part=>part.some(inside));if(!relevant.length)continue;
   const name=String(p.line_efa||p.linenumber||p.line_number||p.liniennummer||p.liniennr||p.linie||p.line||p.name||'').trim().slice(0,160);
   result.push({type:'Feature',geometry:{type:'MultiLineString',coordinates:relevant},properties:{name:name||'VRN Linienabschnitt (Nummer nicht zugeordnet)'}});
  }
 }
 if(!result.length||result.length>25000)throw Error('Kein plausibler regionaler Datenbestand');
 return {type:'FeatureCollection',features:result};
}
function snapshot(d,kind,now=Date.now()){
 if(!feeds[kind]||d?.schemaVersion!==1||d.kind!==kind||d.source!==feeds[kind].url||d.license!=='DL-DE BY 2.0')throw Error('Netzexport ohne passende Herkunft');
 const at=Date.parse(d.retrievedAt),sourceTime=Date.parse(d.sourceTime);
 if(!Number.isFinite(at)||at<0||at>now+60000||!Number.isFinite(sourceTime)||sourceTime>at+60000)throw Error('Netzexport mit ungültiger Quellenzeit');
 return {data:normalize(d.data,kind),at,sourceTime};
}
return {feeds,bounds,coordinate,normalize,snapshot};
});
if(typeof window!=='undefined'&&typeof document!=='undefined')(()=>{
'use strict';
const M=window.MannheimNetz,panel=document.getElementById('mannheim-verkehr');if(!M||!panel)return;
const make=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
const wrap=make('section');wrap.style.cssText='margin-top:16px;border-top:1px solid #b58d45;padding-top:12px';
wrap.append(make('h3','Verkehrsnetz auf der bestehenden Karte'),make('p','Original-Linienabschnitte und Haltestellen im Raum Mannheim, Ludwigshafen, Heidelberg bis Karlsruhe. Statischer Netzexport, keine Live-Fahrwege, GPS oder bestätigte Umleitungen. Quelle: Verkehrsverbund Rhein-Neckar GmbH · Datenlizenz Deutschland – Namensnennung 2.0.'));
const lic=make('a','Lizenz');lic.href='https://www.govdata.de/dl-de/by-2-0';lic.target='_blank';lic.rel='noopener noreferrer';wrap.append(lic);
const go=make('button','Karte Mannheim öffnen');go.type='button';go.onclick=()=>{const map=window.securityMap;if(map){map.setView([49.4875,8.466],12);document.getElementById('map')?.scrollIntoView({block:'start'});}};wrap.append(go);panel.append(wrap);
const states={};
for(const [kind,f] of Object.entries(M.feeds)){
 const row=make('div');row.style.cssText='margin:10px 0';const input=make('input');input.type='checkbox';const label=make('label',' '+f.title+' anzeigen');label.prepend(input);const status=make('p','Ebene ausgeschaltet.');status.setAttribute('role','status');const a=make('a','Originaldatensatz');a.href=f.source;a.target='_blank';a.rel='noopener noreferrer';row.append(label,status,a);wrap.append(row);
 const state=states[kind]={input,status,layer:null,at:0,attempt:0,failed:false,busy:false,sourceTime:null,error:'',count:0};
 function draw(d){const map=window.securityMap;if(!map||!window.L)throw Error('Karte nicht verfügbar');const next=L.geoJSON(d,{renderer:L.canvas(),style:()=>({color:'#e6ab45',weight:3,opacity:.8}),pointToLayer:(f,ll)=>L.circleMarker(ll,{radius:3,color:'#25a9dc',fillOpacity:.75}),onEachFeature:(f,l)=>{const t=make('span',f.properties.name+' · VRN Netzexport, keine Live-Position');l.bindPopup(t)}});if(state.layer)map.removeLayer(state.layer);state.layer=next;state.count=d.features.length;if(input.checked)next.addTo(map);}
 const key='soc-vrn-netz-v1:'+kind;const cache=()=>{try{
  const d=JSON.parse(localStorage.getItem(key)||'null');
  if(!d||!Number.isFinite(d.at)||d.at<0||d.at>Date.now()+60000)return null;
  const sourceTime=d.sourceTime===undefined?null:d.sourceTime;
  if(sourceTime!==null&&(!Number.isFinite(sourceTime)||sourceTime<0||sourceTime>d.at+60000))return null;
  const data=M.normalize(d.data,kind);if(data.features.length!==d.data.features.length)return null;
  return {at:d.at,sourceTime,data};
 }catch{}return null};
 function show(){if(!input.checked){status.textContent='Ebene ausgeschaltet.';return}const age=state.at?Math.floor((Date.now()-state.at)/3600000):null;status.textContent=state.at?(state.failed||age>=24?'Archivstand · ':'Netzexport · ')+new Date(state.at).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+' (Abrufzeit, nicht Gültigkeitsdatum). '+state.count+(kind==='lines'?' Original-Linienabschnitte. ':' Haltestellenpunkte. ')+(state.sourceTime?'Quellenänderung '+new Date(state.sourceTime).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+'. ':'')+(state.failed?'Nächster Abruf automatisch; keine aktuelle Streckenbestätigung.'+(state.error?' '+state.error:''):'Keine Betriebszustandsaussage.'):(state.busy?'Originaldaten werden geladen …':state.failed?'Netzexport nicht bestätigt · '+state.error+' · letzter geprüfter Stand bleibt erhalten.':'Noch kein bestätigter Netzexport. Originalquelle verfügbar.');}
 async function refresh(){
  if(!input.checked||state.busy||navigator.onLine===false)return;
  if(state.at&&Date.now()-state.at<86400000&&!state.failed)return;
  if(Date.now()-state.attempt<900000)return;
  state.busy=true;state.attempt=Date.now();show();
  const ctl=new AbortController();const timeout=setTimeout(()=>ctl.abort(),30000);
  let stage='Transport';
  try{
   const r=await fetch(f.snapshot,{cache:'no-store',credentials:'omit',redirect:'error',signal:ctl.signal});
   if(!r.ok)throw Error('Serverexport HTTP '+r.status);
   if(new URL(r.url).origin!==location.origin)throw Error('Unerwartete Antwortquelle');
   stage='Antwort lesen';const packed=new Uint8Array(await r.arrayBuffer());
   if(packed.byteLength>15000000)throw Error('Netzexport zu groß');
   stage='Gzip';
   const body=packed[0]===31&&packed[1]===139?await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).text():new TextDecoder().decode(packed);
   if(body.length>50000000)throw Error('Netzexport zu groß');
   stage='JSON';const parsed=JSON.parse(body);
   stage='Validierung';const checked=M.snapshot(parsed,kind);
   if(state.at&&(checked.at<state.at||state.sourceTime!==null&&checked.sourceTime<state.sourceTime))throw Error('Älterer Netzexport; letzter geprüfter Stand bleibt erhalten');
   stage='Kartenaufbau';draw(checked.data);
   const d=checked.data;state.at=checked.at;state.sourceTime=checked.sourceTime;
   state.failed=r.headers?.get('X-SOC-Archive')==='1'||Date.now()-state.at>=86400000;
   state.error=r.headers?.get('X-SOC-Archive')==='1'?'Serverabruf fehlgeschlagen; geprüfter Offlinebestand':'';
   try{const serial=JSON.stringify({at:state.at,sourceTime:state.sourceTime,data:d});if(serial.length<1800000)localStorage.setItem(key,serial)}catch{}
  }catch(e){
   state.failed=true;
   const name=['AbortError','TypeError','SyntaxError','Error'].includes(e?.name)?e.name:'Error';
   state.error=stage+' · '+name+': '+String(e?.message||'Abruf fehlgeschlagen').slice(0,120);
  }finally{clearTimeout(timeout);state.busy=false;show()}
 }
 input.onchange=()=>{try{localStorage.setItem(key+':enabled',String(input.checked))}catch{}if(!input.checked){if(state.layer)window.securityMap?.removeLayer(state.layer);show();return}if(state.layer)state.layer.addTo(window.securityMap);else{const d=cache();if(d){try{draw(d.data);state.at=d.at;state.sourceTime=d.sourceTime;state.failed=true}catch{}}}show();refresh()};
 try{input.checked=localStorage.getItem(key+':enabled')==='true'}catch{}if(input.checked)input.onchange();
 setInterval(()=>{if(!document.hidden){show();refresh()}},900000);addEventListener('online',refresh);addEventListener('offline',()=>{state.failed=true;show()});
}
})();
