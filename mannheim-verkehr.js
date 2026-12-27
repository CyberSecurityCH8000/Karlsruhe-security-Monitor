(()=>{'use strict';
const main=document.querySelector('main');if(!main||document.getElementById('mannheim-verkehr'))return;
const base='https://trias.vrn.de/vrn/', source='https://opendata.vrn.de/API';
const FIXED=[
{id:'de:08222:2417',name:'Mannheim, Hauptbahnhof',alias:'Mannheim Hauptbahnhof'},
{id:'de:08222:2451',name:'Mannheim, Paradeplatz',alias:'Mannheim Paradeplatz'},
{id:'de:08222:2475',name:'Mannheim, Wasserturm',alias:'Mannheim Wasserturm'},
{id:'de:08222:5547',name:'Mannheim, Käfertal, Bahnhof OEG',alias:'Mannheim Käfertal Bahnhof'},
{id:'de:07314:2080',name:'Ludwigshafen (Rhein), Hauptbahnhof',alias:'Ludwigshafen Hauptbahnhof'},
{id:'de:08221:1160',name:'Heidelberg, Hbf',alias:'Heidelberg Hauptbahnhof'},
{id:'de:08212:90',name:'Karlsruhe, Hauptbahnhof',alias:'Karlsruhe Hauptbahnhof'}
];
const backend='https://luxiicqyioqgjhdxgfyz.supabase.co/rest/v1/soc_vrn_boards',publishable='sb_publishable_FcX2SnQceAhw6Vo00CeiEQ_fDNyRjJi';
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
const link=(text,url)=>{const n=el('a',text);n.href=url;n.target='_blank';n.rel='noopener noreferrer';return n};
const panel=el('section');panel.id='mannheim-verkehr';panel.className='tile';panel.style.cssText='margin:14px 0;padding:16px;border:1px solid #b58d45;border-radius:16px;background:#142437;color:#edf5ff;overflow-wrap:anywhere';
const status=el('p','Verbindung zur VRN-Auskunft wird aufgebaut …');status.setAttribute('role','status');
const heading=el('h2','🚋 Mannheim · Rhein-Neckar-Verkehr');heading.style.color='#f5dfac';
const form=el('form');form.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center';
const input=el('input');input.type='search';input.value='Mannheim Hauptbahnhof';input.placeholder='Haltestelle in Mannheim';input.setAttribute('aria-label','Haltestelle suchen');input.maxLength=100;input.style.maxWidth='100%';
const search=el('button','Haltestelle suchen');search.type='submit';const reload=el('button','↻ Aktualisieren');reload.type='button';
const select=el('select');select.setAttribute('aria-label','Gefundene Haltestellen');select.hidden=false;select.style.maxWidth='100%';
const filter=el('select');filter.setAttribute('aria-label','Abfahrten filtern');for(const [v,t] of [['all','Alle Verkehrsmittel'],['tram','Straßenbahn / Stadtbahn'],['bus','Bus / Ersatzverkehr'],['rail','S-Bahn / Züge'],['important','Ausfälle / Verspätung ab 5 Min.']]){const o=el('option',t);o.value=v;filter.append(o)}
const quick=el('div');quick.style.cssText='display:flex;flex-wrap:wrap;gap:7px;margin:10px 0';for(const name of ['Mannheim Hauptbahnhof','Mannheim Paradeplatz','Mannheim Wasserturm','Mannheim Käfertal Bahnhof','Ludwigshafen Hauptbahnhof','Heidelberg Hauptbahnhof','Karlsruhe Hauptbahnhof']){const b=el('button',name);b.type='button';b.onclick=()=>{input.value=name;find()};quick.append(b)}
const body=el('div');body.style.overflowX='auto';const links=el('div');links.style.cssText='display:flex;flex-wrap:wrap;gap:10px';for(const [t,u] of [['rnv Verkehrsmeldungen','https://www.rnv-online.de/fahrtinfo/verkehrsmeldungen/'],['VRN Störungen / Ersatzverkehr','https://www.vrn.de/verkehrsinformationen/'],['Offizielle Liniennetzpläne','https://www.rnv-online.de/fahrtinfo/liniennetzplaene/plaene-herunterladen/'],['Mannheim Hbf · DB Abfahrten','https://db.info/mannheim-hbf/fahrplan'],['VRN Verbindungsauskunft','https://www.vrn.de/'],['DB Reiseauskunft Karlsruhe–Mannheim','https://www.bahn.de/'],['Datenquelle VRN Open Service',source],['VRN Echtzeitfeed (Bus/Tram)','https://opendata.vrn.de/datasets/vrn-und-rnn-gtfs-realtime-echtzeitfahrplandaten'],['VRN amtliche Störmeldungen (EMS)','https://opendata.vrn.de/datasets/stoermeldungen']]){const a=link(t,u);a.style.color='#f5dfac';links.append(a)}
form.append(input,search,reload);panel.append(heading,el('p','Abfahrtstafel für auswählbare Haltestellen: Bus, Straßenbahn, S-Bahn, Regional- und Fernzug soweit vom VRN geliefert. Sieben Schwerpunkt-Haltestellen werden unabhängig von der App serverseitig alle 1–2 Minuten abgefragt. Die geöffnete App lädt den letzten geprüften Stand jede Minute. Weitere Haltestellen nur bei verfügbarem VRN-Direktabruf. Prognosen nur sofern tatsächlich geliefert; keine garantierte Echtzeitabdeckung oder GPS-Ortung. Datenquelle VRN, DL-DE BY 2.0.'),form,quick,select,filter,status,body,links);
// Published operator facts remain separate from departures and network geometry.
const notices=el('section');notices.id='rnv-notices';notices.append(el('h3','Geprüfte rnv-Verkehrsmeldungen'));
const noticeToggle=el('input');noticeToggle.type='checkbox';noticeToggle.checked=true;
const noticeLabel=el('label',' Bauhinweise anzeigen');noticeLabel.prepend(noticeToggle);
const noticeStatus=el('p','Geprüfte Bauhinweise werden geladen …');noticeStatus.setAttribute('role','status');
const noticeList=el('div');notices.append(noticeLabel,noticeStatus,noticeList);panel.append(notices);
let noticeData=null,noticeFailed=false,noticeBusy=false;
const noticeKey='soc-rnv-notices-v1';
function noticeDay(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const day=Date.parse(value+'T00:00:00Z');return Number.isFinite(day)&&new Date(day).toISOString().slice(0,10)===value;
}
function noticeUnknownEnd(x){
 return x.validThrough===null&&['open-ended','end-unconfirmed'].includes(x.validityKind)&&noticeDay(x.validFrom)&&(x.endsAt===undefined||x.endsAt===null);
}
function noticeEnd(x){
 if(x.validThrough===null)return noticeUnknownEnd(x)?null:NaN;
 if(x.endsAt===undefined||x.endsAt===null)return null;
 if(typeof x.endsAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/.test(x.endsAt))return NaN;
 const end=Date.parse(x.endsAt);
 return Number.isFinite(end)&&x.endsAt.slice(0,10)===x.validThrough&&new Date(end).toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'})===x.validThrough?end:NaN;
}
function noticeWindowPast(x,now=Date.now()){
 if(noticeUnknownEnd(x))return false;
 const end=noticeEnd(x);return end===null?new Date(now).toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'})>x.validThrough:Number.isFinite(end)&&now>=end;
}
function validNotices(d){
 if(d?.schemaVersion!==1||!Number.isFinite(Date.parse(d.checkedAt))||Date.parse(d.checkedAt)>Date.now()+60000||!Array.isArray(d.items)||d.items.length>200)return false;
 const ids=new Set();
 return d.items.every(x=>{let u;try{u=new URL(x.sourceUrl)}catch{return false}
  if(typeof x.id!=='string'||!x.id||ids.has(x.id)||typeof x.title!=='string'||!Array.isArray(x.lines)||!x.lines.every(v=>typeof v==='string')||!Array.isArray(x.details)||!x.details.every(v=>typeof v==='string')||typeof x.period!=='string'||!(noticeDay(x.validThrough)&&!['open-ended','end-unconfirmed'].includes(x.validityKind)||noticeUnknownEnd(x))||Number.isNaN(noticeEnd(x))||!Number.isFinite(Date.parse(x.checkedAt))||Date.parse(x.checkedAt)>Date.now()+60000||x.geometry!==null||x.gps!==false||u.protocol!=='https:'||!['www.rnv-online.de','www.vrn.de'].includes(u.hostname))return false;
  if(x.sourceStatus!==undefined&&!['ok','error'].includes(x.sourceStatus))return false;
  if(x.sourceStatus==='error'&&(typeof x.sourceCheckedAt!=='string'||typeof x.sourceError!=='string'))return false;
  if(x.sourceCheckedAt!==undefined&&(!Number.isFinite(Date.parse(x.sourceCheckedAt))||Date.parse(x.sourceCheckedAt)>Date.now()+60000))return false;
  if(x.sourceError!==undefined&&(typeof x.sourceError!=='string'||x.sourceError.length>1000))return false;
  ids.add(x.id);return true;});
}
function renderNotices(){
 noticeList.hidden=!noticeToggle.checked;
 if(!noticeData){noticeStatus.textContent='Kein geprüfter Hinweisstand verfügbar; rnv-Originalquelle unten prüfen. Keine Entwarnung.';return}
 const age=Math.max(0,Math.floor((Date.now()-Date.parse(noticeData.checkedAt))/60000));
 noticeStatus.textContent=(noticeFailed||noticeData.partial===true||noticeData.items.some(x=>x.sourceStatus==='error')||navigator.onLine===false||age>=60?'Archivstand · ':'Geprüfter Hinweisstand · ')+new Date(noticeData.checkedAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+' · Abrufalter '+age+' Min. Veröffentlichung im Original teils ohne Uhrzeit. Keine vollständige Meldungsabdeckung oder Umleitungsgeometrie.';
 if(noticeData.items.some(x=>x.sourceStatus==='error'&&!noticeWindowPast(x)))noticeStatus.textContent+=' Einzelne aktuelle Originalquellen gestört; letzte bestätigte Inhalte bleiben als Archiv sichtbar.';
 else if(noticeData.items.some(x=>x.sourceStatus==='error'))noticeStatus.textContent+=' Historischer Originalabruf gestört; nur Hinweise mit vergangenem Planfenster betroffen. Letzte bestätigte Inhalte bleiben im Archiv; keine Wiederaufnahme bestätigt.';
 const oldOpened=new Set(Array.from(noticeList.querySelectorAll('details[open]')).map(n=>n.dataset.id));
 noticeList.replaceChildren();
 for(const x of noticeData.items){const d=el('details');d.dataset.id=x.id;d.open=oldOpened.has(x.id);d.append(el('summary',(noticeWindowPast(x)?'Vergangenes Planfenster · ':'')+x.title),el('p','Linien '+x.lines.join(', ')+' · '+x.period));if(x.sourceStatus==='error')d.append(el('p','Originalabruf gestört · '+(x.sourceError||'Quelle nicht bestätigbar')+' · Fehlversuch '+new Date(x.sourceCheckedAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})));for(const t of x.details)d.append(el('p',t));d.append(el('p','Prüfung '+new Date(x.checkedAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+' · Ein abgelaufenes Planfenster bestätigt keine Wiederaufnahme.'),link('rnv-Original mit vollständigen Richtungsdetails',x.sourceUrl));noticeList.append(d)}
}
async function refreshNotices(){
 if(noticeBusy||navigator.onLine===false)return;noticeBusy=true;const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),10000);
 try{const u=new URL('traffic/rnv-notices.json',location.href);const r=await fetch(u,{cache:'no-store',credentials:'omit',redirect:'error',signal:ctl.signal});if(!r.ok||new URL(r.url).origin!==u.origin)throw Error('Meldungsabruf');const raw=await r.text();if(raw.length>2000000)throw Error('Meldungsgröße');const next=JSON.parse(raw);if(!validNotices(next)||noticeData&&Date.parse(next.checkedAt)<Date.parse(noticeData.checkedAt))throw Error('Meldungsstand');noticeData=next;noticeFailed=false;try{localStorage.setItem(noticeKey,JSON.stringify(next))}catch{}}
 catch{noticeFailed=true}finally{clearTimeout(timer);noticeBusy=false;renderNotices()}
}
noticeToggle.onchange=renderNotices;
try{const d=JSON.parse(localStorage.getItem(noticeKey)||'null');if(validNotices(d)){noticeData=d;noticeFailed=true}}catch{}
renderNotices();refreshNotices();setInterval(()=>{if(!document.hidden){renderNotices();refreshNotices()}},300000);
addEventListener('offline',()=>{noticeFailed=true;renderNotices()});addEventListener('online',refreshNotices);
// Official EMS notices are separate from departures and route geometry.
const ems=el('details');ems.id='vrn-ems';const emsHeading=el('summary','VRN EMS · amtliche Störmeldungen');
const emsStatus=el('p','EMS-Meldungen werden geprüft …');emsStatus.setAttribute('role','status');
const emsSearch=el('input');emsSearch.type='search';emsSearch.value='Mannheim';emsSearch.placeholder='Meldungen nach Ort, Linie oder Haltestelle filtern';emsSearch.setAttribute('aria-label','VRN EMS Meldungen filtern');emsSearch.style.maxWidth='100%';
const emsList=el('div');ems.append(emsHeading,emsStatus,emsSearch,emsList,link('VRN Open Data · EMS · DL-DE BY 2.0','https://opendata.vrn.de/datasets/stoermeldungen'));panel.append(ems);
let emsData=null,emsFailed=true,emsBusy=false;const emsKey='soc-vrn-ems-v1';
function validEMS(d){
 if(d?.schemaVersion!==1||!Number.isFinite(Date.parse(d.retrievedAt))||!Number.isFinite(Date.parse(d.sourceTime))||Date.parse(d.retrievedAt)>Date.now()+60000||Date.parse(d.sourceTime)>Date.now()+60000||!Array.isArray(d.items)||!d.items.length||d.items.length>1000)return false;
 const ids=new Set();return d.items.every(x=>{let u;try{u=new URL(x.sourceUrl)}catch{return false}
 if(typeof x.id!=='string'||!x.id||ids.has(x.id)||typeof x.title!=='string'||typeof x.text!=='string'||x.text.length>50000||x.gps!==false||x.geometry!==null||u.protocol!=='https:'||!['www.vrn.de','www.bahn.de'].includes(u.hostname)||!['lines','stops','createdLocal','publicationLocal'].every(k=>Array.isArray(x[k])&&x[k].every(v=>typeof v==='string'))||!Array.isArray(x.validityLocal)||!x.validityLocal.every(a=>Array.isArray(a)&&a.every(v=>typeof v==='string')))return false;if(x.sourceStatus!==undefined&&!['ok','error'].includes(x.sourceStatus))return false;
  if(x.sourceStatus==='error'&&(typeof x.sourceCheckedAt!=='string'||typeof x.sourceError!=='string'))return false;
  if(x.sourceCheckedAt!==undefined&&(!Number.isFinite(Date.parse(x.sourceCheckedAt))||Date.parse(x.sourceCheckedAt)>Date.now()+60000))return false;
  if(x.sourceError!==undefined&&(typeof x.sourceError!=='string'||x.sourceError.length>1000))return false;
  ids.add(x.id);return true;});
}
function renderEMS(){
 if(!emsData){emsStatus.textContent='Kein geprüfter EMS-Stand verfügbar. Keine Entwarnung; Originalquelle prüfen.';return}
 const age=Math.floor(Math.max(Date.now()-Date.parse(emsData.sourceTime),Date.now()-Date.parse(emsData.retrievedAt))/60000);
 const archive=emsFailed||navigator.onLine===false||age>=60;
 emsStatus.textContent=(archive?'Archivstand · ':'Geprüfter Abruf · ')+new Date(emsData.retrievedAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+' · Quellenalter '+age+' Min. · VRN-Quellenuhr '+emsData.sourceTimeLocal+' ohne Offset; Europe/Berlin angenommen. Gültigkeit und Veröffentlichungsfenster sind Originalangaben, keine bestätigte Wiederaufnahme. Keine vollständige Betreiberabdeckung oder GPS.';
 const q=emsSearch.value.trim().toLocaleLowerCase('de');const rows=emsData.items.filter(x=>[x.title,x.text,...x.lines,...x.stops].join(' ').toLocaleLowerCase('de').includes(q));
 emsHeading.textContent='VRN EMS · '+rows.length+' / '+emsData.items.length+' amtliche Meldungen';emsList.replaceChildren();
 for(const x of rows){const row=el('details');row.dataset.id=x.id;row.append(el('summary',x.title),el('p',x.text),el('p','Linien: '+(x.lines.join(', ')||'nicht strukturiert geliefert')+' · Haltestellen: '+(x.stops.join(', ')||'nicht strukturiert geliefert')),el('p','Gültigkeitsfenster (VRN-Ortszeit): '+(x.validityLocal.map(a=>a.join(' bis ')).join('; ')||'nicht geliefert')),el('p','Veröffentlichungsfenster: '+(x.publicationLocal.join(' bis ')||'nicht geliefert')+' · Erstellt: '+(x.createdLocal.join(', ')||'nicht geliefert')+' · Quellstatus valid='+x.valid+', deactivated='+x.deactivated),link(x.sourceUrl==='https://www.bahn.de/p/view/service/aktuell/index.shtml'?'DB-Betreiberübersicht · keine individuelle Meldungsadresse':'Amtliche Originalmeldung',x.sourceUrl));emsList.append(row)}
}
async function refreshEMS(){
 if(emsBusy||navigator.onLine===false)return;emsBusy=true;const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),10000);
 try{const u=new URL('traffic/vrn-ems.json',location.href);const r=await fetch(u,{cache:'no-store',credentials:'omit',redirect:'error',signal:ctl.signal});if(!r.ok||new URL(r.url).origin!==u.origin)throw Error('EMS Abruf');const raw=await r.text();if(raw.length>2000000)throw Error('EMS Größe');const d=JSON.parse(raw);if(!validEMS(d)||emsData&&Date.parse(d.retrievedAt)<Date.parse(emsData.retrievedAt))throw Error('EMS Schema/Alter');emsData=d;emsFailed=false;try{localStorage.setItem(emsKey,raw)}catch{}}
 catch{emsFailed=true}finally{clearTimeout(timer);emsBusy=false;renderEMS()}
}
emsSearch.oninput=renderEMS;try{const d=JSON.parse(localStorage.getItem(emsKey)||'null');if(validEMS(d))emsData=d}catch{}
renderEMS();refreshEMS();setInterval(()=>{if(!document.hidden){renderEMS();refreshEMS()}},300000);addEventListener('offline',()=>{emsFailed=true;renderEMS()});addEventListener('online',refreshEMS);

const anchor=document.getElementById('kvv-departures')||document.getElementById('kvv-ticker');if(anchor)anchor.after(panel);else main.append(panel);
let selected=null, data=null, pending=0, busy=false, failed=false,retryAt=0,failures=0,via='';const key='soc-vrn-board-v1:';
const clean=x=>typeof x==='string'?x.trim().slice(0,250):'';
const when=x=>typeof x==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(x)?Date.parse(x):NaN;
const clock=x=>new Date(x).toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'});
const timestamp=x=>new Date(x).toLocaleString('de-DE',{timeZone:'Europe/Berlin'});
function url(path,params){const u=new URL(path,base);u.search=new URLSearchParams({outputFormat:'RapidJSON',language:'de',...params});return u}
async function request(path,params){const u=url(path,params);const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),10000);try{const r=await fetch(u,{cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:ctl.signal});if(!r.ok||new URL(r.url).origin!==u.origin){if(r.status===429){const seconds=Number(r.headers.get('Retry-After'));retryAt=Date.now()+Math.max(300000,Number.isFinite(seconds)?seconds*1000:0)}throw Error('VRN response');}const raw=await r.text();if(raw.length>4000000)throw Error('VRN size');return JSON.parse(raw)}finally{clearTimeout(timer)}}
function locationRow(x){const id=clean(x?.id),name=clean(x?.name||x?.disassembledName);return id&&id.length<=120&&name&&['stop','station'].includes(x?.type)?{id,name,best:x.isBest===true}:null}
function valid(d,id){return d&&d.id===id&&typeof d.name==='string'&&Number.isFinite(d.at)&&d.at<=Date.now()+60000&&Array.isArray(d.rows)&&d.rows.length<=300&&d.rows.every(r=>typeof r.line==='string'&&typeof r.dest==='string'&&Number.isFinite(r.planned)&&r.planned>=d.at-7200000&&r.planned<=d.at+86400000&&(r.expected===null||Number.isFinite(r.expected))&&typeof r.cancelled==='boolean'&&typeof r.kind==='string'&&typeof r.platform==='string')}
function classify(t){const n=clean(t?.number||t?.name),p=clean(t?.product?.name||t?.product?.class||'').toLowerCase(),c=Number(t?.product?.class);if(/^(ICE|IC|EC|RE|RB|S\s*\d|RJ|TGV|FLX|MEX|IRE)/i.test(n)||[0,1,2].includes(c)||/zug|bahnverkehr|s-bahn|r-bahn|regional|fernverkehr/.test(p))return 'rail';if(c===4||/straßenbahn|tram|stadtbahn/.test(p))return 'tram';if([5,6,7,10].includes(c)||/bus|ersatzverkehr/.test(p))return 'bus';return 'other'}
function normalize(j,s){if(!Array.isArray(j.stopEvents)||j.stopEvents.length>300)throw Error('VRN schema');const at=Date.now();const rows=[];for(const e of j.stopEvents){const t=e.transportation||{},planned=when(e.departureTimePlanned);if(!Number.isFinite(planned)||planned<at-7200000||planned>at+86400000)continue;const line=clean(t.number||t.name||t.disassembledName),dest=clean(t.destination?.name||t.destination?.disassembledName);if(!line||!dest)continue;const est=(e.isRealtimeControlled===true||e.realtimeStatus?.includes?.('MONITORED'))?when(e.departureTimeEstimated):NaN;const cancelled=e.isCancelled===true||e.realtimeStatus?.includes?.('CANCELLED')===true||e.properties?.isCancelled===true||e.properties?.isCancelled==='true'||e.transportation?.properties?.isCancelled===true;rows.push({line,dest,kind:classify(t),planned,expected:Number.isFinite(est)&&!cancelled?est:null,cancelled,platform:clean(e.location?.disassembledName||e.location?.properties?.platformName||'')})}if(j.stopEvents.length&&!rows.length)throw Error('VRN rows');const d={id:s.id,name:s.name,at,rows:rows.sort((a,b)=>a.planned-b.planned)};if(!valid(d,s.id))throw Error('VRN validation');return d}
function store(d){try{localStorage.setItem(key+d.id,JSON.stringify(d));localStorage.setItem(key+'selected',JSON.stringify({id:d.id,name:d.name}));const keys=Object.keys(localStorage).filter(k=>k.startsWith(key)&&k!==key+'selected');if(keys.length>20)for(const k of keys.slice(0,keys.length-20))localStorage.removeItem(k)}catch{}}
function archive(s){try{const d=JSON.parse(localStorage.getItem(key+s.id)||'null');return valid(d,s.id)?d:null}catch{return null}}
function forecastText(r,fresh){const delay=r.expected===null?null:(r.expected-r.planned)/60000;return(fresh?'':'Archiv: ')+(r.cancelled?'Ausfall gemeldet':delay!==null?clock(r.expected)+' ('+(delay>=0?'+':'')+Math.round(delay)+' Min.)'+(Math.abs(delay)>120?' · Auffälliger Betreiberwert; nicht unabhängig bestätigt':''):'Nur Soll / keine Prognose')}
function render(){if(!data){status.textContent=busy?'VRN-Auskunft wird abgerufen …':'Noch kein geprüfter Abfahrtsstand für diese Haltestelle. Originalquellen stehen unten bereit.';body.replaceChildren();return}const age=Math.max(0,Math.floor((Date.now()-data.at)/1000)),fresh=age<=180&&!failed&&navigator.onLine!==false;status.textContent=data.name+' · Abruf '+timestamp(data.at)+' · '+(fresh?(via==='server'?'Serverabruf · ':'Direktabruf · ')+'Abrufalter '+age+' s; nur gelieferte Prognosen, Quellen-Erstellungszeit nicht separat bestätigt.':'Archivstand · keine aktuelle Prognose oder Entwarnung · Abrufalter '+Math.floor(age/60)+' Min.');const table=el('table');table.style.cssText='width:100%;border-collapse:collapse;font-size:.88rem;color:inherit';const head=el('tr');for(const text of ['Linie / Richtung','Soll','Prognose / Status','Gleis / Steig']){const th=el('th',text);th.style.cssText='text-align:left;padding:7px;border-bottom:1px solid #b58d45';head.append(th)}table.append(head);let count=0;for(const r of data.rows){const delay=r.expected===null?null:(r.expected-r.planned)/60000;if(fresh&&Math.max(r.expected||0,r.planned)<Date.now()-60000)continue;if(filter.value==='important'&&!r.cancelled&&!(delay>=5))continue;if(!['all','important'].includes(filter.value)&&filter.value!==r.kind)continue;const tr=el('tr');for(const v of [r.line+' · '+r.dest,clock(r.planned),forecastText(r,fresh),r.platform||'–']){const td=el('td',v);td.style.cssText='padding:7px;border-bottom:1px solid #405268;vertical-align:top';tr.append(td)}table.append(tr);count++}body.replaceChildren(el('p',count+' angezeigte Abfahrten im gelieferten Zeitraum; fehlende Prognose ist kein Nachweis von Pünktlichkeit.'),table)}
async function serverBoard(s){
 const u=new URL(backend);u.searchParams.set('id','eq.'+s.id);u.searchParams.set('select','id,name,checked_at,retrieved_at,http_date,result,payload');
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),10000);
 try{const r=await fetch(u,{headers:{apikey:publishable},cache:'no-store',credentials:'omit',signal:ctl.signal});if(!r.ok||new URL(r.url).origin!==u.origin)throw Error('Server');const text=await r.text();if(text.length>500000)throw Error('Servergröße');const a=JSON.parse(text);if(!Array.isArray(a)||a.length!==1||a[0].id!==s.id)throw Error('Serverformat');const rec=a[0];if(!valid(rec.payload,s.id)||Math.abs(when(rec.retrieved_at)-rec.payload.at)>1000||!Number.isFinite(when(rec.retrieved_at))||!Number.isFinite(when(rec.checked_at)))throw Error('Serverstand');return {data:rec.payload,fresh:rec.result==='ok'&&Date.now()-rec.payload.at<=180000&&Date.now()-when(rec.checked_at)<=180000};}
 finally{clearTimeout(timer)}
}
async function refresh(){if(!selected||busy||navigator.onLine===false||Date.now()<retryAt)return;const seq=++pending,s=selected;busy=true;try{if(FIXED.some(x=>x.id===s.id)){const r=await serverBoard(s);if(seq!==pending)return;if(!data||r.data.at>=data.at){data=r.data;via='server';store(data)}failed=!r.fresh;failures=0;retryAt=0;return;}const j=await request('XML_DM_REQUEST',{commonMacro:'dm',type_dm:'any',name_dm:s.id,useAllStops:'1',lsShowTrainsExplicit:'1',useProxFootSearch:'0',useRealtime:'1',locationServerActive:'1',mode:'direct',limit:'100',coordOutputFormat:'WGS84[dd.ddddd]'});const d=normalize(j,s);if(seq!==pending)return;data=d;via='direct';failed=false;failures=0;retryAt=0;store(d)}catch{if(seq!==pending)return;failed=true;failures++;retryAt=Math.max(retryAt,Date.now()+Math.min(900000,60000*2**Math.min(failures-1,4)));data=data||archive(s)}finally{if(seq===pending){busy=false;render()}}}
function choose(s){pending++;busy=false;selected=s;data=archive(s);via='';failed=!!data;retryAt=0;failures=0;render();refresh()}
function fillStops(rows){select.replaceChildren();for(const s of rows){const o=el('option',s.name);o.value=s.id;select.append(o)}select.hidden=false;select.onchange=()=>{const s=rows.find(x=>x.id===select.value);if(s){input.value=s.name;choose(s)}}}function match(q){const norm=t=>t.toLocaleLowerCase('de-DE').replace(/[,().-]/g,' ').replace(/\s+/g,' ').trim();return FIXED.find(s=>norm(s.name)===norm(q)||norm(s.alias)===norm(q))}async function find(){const q=input.value.trim(),known=match(q);if(known){fillStops(FIXED);select.value=known.id;choose(known);return}if(q.length<3||navigator.onLine===false||Date.now()<retryAt)return;const seq=++pending;busy=true;selected=null;data=null;fillStops(FIXED);render();try{const j=await request('XML_STOPFINDER_REQUEST',{type_sf:'any',name_sf:q,anyObjFilter_sf:'2',locationServerActive:'1',coordOutputFormat:'WGS84[dd.ddddd]'});if(seq!==pending)return;const rows=(Array.isArray(j.locations)?j.locations:[]).map(locationRow).filter(Boolean).sort((a,b)=>Number(b.best)-Number(a.best)).slice(0,50);if(!rows.length)throw Error('No stops');select.replaceChildren();for(const s of rows){const o=el('option',s.name);o.value=s.id;select.append(o)}select.hidden=false;select.onchange=()=>{const s=rows.find(x=>x.id===select.value);if(s)choose(s)};busy=false;choose(rows[0])}catch{if(seq!==pending)return;busy=false;failed=true;failures++;retryAt=Math.max(retryAt,Date.now()+Math.min(900000,60000*2**Math.min(failures-1,4)));fillStops(FIXED);status.textContent='Haltestellensuche momentan nicht verfügbar. Originalauskunft unten öffnen oder erneut suchen.'}}
form.onsubmit=e=>{e.preventDefault();find()};reload.onclick=()=>selected?refresh():find();filter.onchange=render;addEventListener('online',()=>selected?refresh():find());addEventListener('offline',()=>{failed=true;render()});document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();if(selected)refresh();else if(!busy)find()}});setInterval(render,15000);setInterval(()=>{if(!document.hidden&&navigator.onLine!==false){if(selected)refresh();else if(!busy)find()}},60000);
fillStops(FIXED);try{const s=JSON.parse(localStorage.getItem(key+'selected')||'null');if(s&&typeof s.id==='string'&&typeof s.name==='string'){input.value=s.name;select.value=s.id;choose(s)}else{select.value=FIXED[0].id;choose(FIXED[0])}}catch{select.value=FIXED[0].id;choose(FIXED[0])}
})();

