(()=>{'use strict';
const main=document.querySelector('main');if(!main)return;
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
const instant=t=>typeof t==='string'&&/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(t)&&Number.isFinite(Date.parse(t))?Date.parse(t):NaN;
const official=s=>{try{const u=new URL(s);return u.protocol==='https:'&&u.hostname==='projekte.kvv-efa.de'&&u.pathname==='/sl3-alone/XSLT_DM_REQUEST'&&!u.username&&!u.password&&!u.port&&u.searchParams.get('nameInfo_dm')==='7000408'&&u.searchParams.get('useRealtime')==='1'}catch{return false}};
function validate(d){
 if(!d||d.schemaVersion!==1||d.stopId!=='7000408'||d.stopName!=='Waldstadt Zentrum'||d.gps!==false||!official(d.source)||!Number.isFinite(instant(d.sourceTime))||!Number.isFinite(instant(d.retrievedAt))||instant(d.sourceTime)>Date.now()+60000||instant(d.retrievedAt)>Date.now()+60000||Math.abs(instant(d.retrievedAt)-instant(d.sourceTime))>180000||!Array.isArray(d.items)||!d.items.length||d.items.length>200||typeof d.license!=='string'||d.license.length>2000||typeof d.scope!=='string'||d.scope.length>3000||!Array.isArray(d.gaps)||d.gaps.length>20||!d.gaps.every(x=>typeof x==='string'&&x.length<=3000))throw Error('Ungültiger Abfahrtsstand');
 const ids=new Set();for(const i of d.items){if(!i||typeof i.id!=='string'||!/^[a-f0-9]{64}$/.test(i.id)||ids.has(i.id)||!['line','direction','platform'].every(k=>typeof i[k]==='string'&&i[k].length>0&&i[k].length<=200)||i.positionType!=='none'||!Number.isFinite(instant(i.plannedAt))||instant(i.plannedAt)<instant(d.sourceTime)-1800000||instant(i.plannedAt)>instant(d.sourceTime)+86400000)throw Error('Ungültige Fahrt');ids.add(i.id);
 if(i.status==='prediction'){if(!Number.isFinite(instant(i.expectedAt))||!Number.isInteger(i.delayMinutes)||i.delayMinutes< -10||i.delayMinutes>180||instant(i.expectedAt)-instant(i.plannedAt)!==i.delayMinutes*60000)throw Error('Widersprüchliche Prognose')}
 else if(!['cancelled','scheduled-only'].includes(i.status)||i.expectedAt!==null||i.delayMinutes!==null)throw Error('Unbekannter Fahrtstatus');
 }return d;
}

 // Read the public operator board directly; never insert operator HTML into the app.
 const berlin=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 function localClock(value){
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(value))throw Error('EFA local timestamp');
  const utc=Date.parse(value+'Z'), candidates=[60,120].map(m=>utc-m*60000).filter(t=>Number.isFinite(t)&&berlin.format(t).replace(' ','T')===value);
  if(candidates.length!==1)throw Error('Ambiguous/nonexistent EFA timestamp');
  return new Date(candidates[0]).toISOString();
 }
 function moment(day,clock){if(!/^\d{8}$/.test(day)||!/^\d{2}:\d{2}$/.test(clock))throw Error('EFA departure timestamp');return localClock(day.slice(0,4)+'-'+day.slice(4,6)+'-'+day.slice(6,8)+'T'+clock+':00')}
 const clean=x=>String(x||'').replace(/\s+/g,' ').trim();
 function one(root,selector){const found=root.querySelectorAll(selector);if(found.length!==1)throw Error('EFA field '+selector);return found[0]}
 async function parseBoard(html,source,retrievedAt){
  if(typeof html!=='string'||html.length>2000000)throw Error('EFA size');
  const doc=new DOMParser().parseFromString(html,'text/html'),rows=[...doc.querySelectorAll('.std3_departure-line')];
  if(rows.length<1||rows.length>200)throw Error('EFA rows');
  const times=new Set(rows.map(r=>r.getAttribute('data-server-now')));if(times.size!==1)throw Error('EFA source times');
  const sourceTime=localClock([...times][0]);const age=Date.parse(retrievedAt)-Date.parse(sourceTime);if(age< -60000||age>180000)throw Error('EFA source age');
  const items=[];const ids=new Set();
  for(const row of rows){
   const attr=k=>row.getAttribute('data-'+k)||'';if(attr('stop')!=='7000408')continue;
   const plannedAt=moment(attr('date'),clean(one(row,'.std3_dm-time:not(.std3_realtime-column)').textContent));
   const current=clean(one(row,'.std3_realtime-column').textContent);
   const label=one(row,'.std3_mot-label'),info=one(row,'.std3_dm-mot-info');
   const line=clean([...label.childNodes].filter(n=>n.nodeType===3||!n.classList?.contains('std3_sr-only')).map(n=>n.textContent).join('')).replace(/^(Straßenbahn|Stadtbahn|Anrufsammeltaxi|Bus|Zug)\s*/,'').trim();
   const direction=clean([...info.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' '));
   const platform=clean(one(row,'.std3_secFont').textContent),key=attr('realtime-id');
   if(!key||key.length>200||!line||line.length>40||!direction||direction.length>150||!platform||platform.length>80)throw Error('EFA identity');
   let expectedAt=null,delayMinutes=null,status='scheduled-only';
   if(current.toLocaleLowerCase('de-DE')==='fällt aus'){
    if(!row.querySelector('.std3_cancelled')||attr('rtime')!=='NaNNaN')throw Error('EFA cancellation mismatch');
    status='cancelled';
   }else if(current){
    const encoded=/^(\d{8})(\d{0,2})\.00(\d{0,2})\.00$/.exec(attr('rtime'));
    if(!encoded||Number(encoded[2])!==Number(current.slice(0,2))||Number(encoded[3]||0)!==Number(current.slice(3,5)))throw Error('EFA prediction mismatch');
    expectedAt=moment(encoded[1],current);delayMinutes=(Date.parse(expectedAt)-Date.parse(plannedAt))/60000;status='prediction';
   }
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('7000408|'+key+'|'+plannedAt));
   const id=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');if(ids.has(id))throw Error('EFA duplicate');ids.add(id);
   items.push({id,line,direction,platform,plannedAt,expectedAt,delayMinutes,status,positionType:'none'});
  }
  items.sort((a,b)=>a.plannedAt.localeCompare(b.plannedAt));
  return validate({schemaVersion:1,stopId:'7000408',stopName:'Waldstadt Zentrum',sourceTime,retrievedAt,gps:false,source,items,license:'Originalquelle KVV/EFA; keine pauschale freie Lizenz festgestellt.',scope:'Nur angezeigter Abfahrtshorizont Waldstadt Zentrum; keine vollständige Linie-4- oder Karlsruhe-Abdeckung.',gaps:['Direktabruf nur bei geöffneter Online-App. Nach drei Minuten keine aktuellen Prognosen ableiten.','Prognose ist keine GPS-Position. Fehlende Prognose ist kein Nachweis von Pünktlichkeit.','Verspätungen aus Soll und Prognose berechnet. Ursache und Alternativen gegebenenfalls unbekannt.']});
 }
 async function serverBoard(){
  const url='https://luxiicqyioqgjhdxgfyz.supabase.co/rest/v1/soc_vrn_boards?id=eq.kvv%3A7000408&select=id,result,checked_at,retrieved_at,payload';
  const r=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',headers:{apikey:'sb_publishable_FcX2SnQceAhw6Vo00CeiEQ_fDNyRjJi'},signal:AbortSignal.timeout(10000)});
  if(!r.ok||r.url&&new URL(r.url).origin!=='https://luxiicqyioqgjhdxgfyz.supabase.co')throw Error('KVV cache response');
  const records=await r.json();if(!Array.isArray(records)||records.length!==1)throw Error('KVV cache schema');
  const rec=records[0];if(rec.id!=='kvv:7000408'||rec.result!=='ok'||!Number.isFinite(instant(rec.checked_at))||!Number.isFinite(instant(rec.retrieved_at))||Date.now()-instant(rec.checked_at)>180000||instant(rec.checked_at)>Date.now()+60000)throw Error('KVV cache unavailable');
  const d=validate(rec.payload);if(instant(d.retrievedAt)!==instant(rec.retrieved_at)||Date.now()-instant(d.sourceTime)>180000||Date.now()-instant(d.retrievedAt)>180000)throw Error('KVV cache stale');
  return d;
 }
 const canLive=()=>typeof DOMParser!=='undefined'&&typeof crypto!=='undefined'&&!!crypto.subtle;
 async function liveBoard(){
  const url=link.href;if(!official(url))throw Error('EFA origin');
  const r=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
  if(!r.ok||!official(r.url)||!(r.headers.get('content-type')||'').toLowerCase().includes('text/html'))throw Error('EFA response');
  return parseBoard(await r.text(),url,new Date(Date.now()).toISOString());
 }
 function announceLive(d,path){
  if(typeof window==='undefined'||typeof CustomEvent==='undefined')return;
  window.dispatchEvent(new CustomEvent('ka-kvv-live',{detail:d?{checkedAt:d.retrievedAt,lastSuccessfulAt:d.retrievedAt,sourceTime:d.sourceTime,ok:true,path}:null}));
 }

const panel=make('section');panel.id='kvv-departures';panel.className='tile';const status=make('p','Abfahrtstafel wird geladen …');status.setAttribute('role','status');const filter=make('select');filter.setAttribute('aria-label','Abfahrtsfilter');for(const [v,t] of [['all','Alle angezeigten Fahrten'],['important','Ausfälle und mindestens 5 Minuten Verspätung']]){const o=make('option',t);o.value=v;filter.append(o)}filter.value='all';const body=make('div'),reload=make('button','Abfahrtstafel aktualisieren');reload.type='button';const link=make('a','Aktuelle offizielle KVV-Abfahrtstafel');link.target='_blank';link.rel='noopener noreferrer';link.href="https://projekte.kvv-efa.de/sl3-alone/XSLT_DM_REQUEST?coordOutputFormat=WGS84%5Bdd.ddddd%5D&includeCompleteStopSeq=1&itdLPxx_directRequest=1&language=de&mergeDep=1&mode=direct&nameInfo_dm=7000408&requestID=0&sessionID=0&std3_commonMacro=dm&std3_contractorMacro=&std3_suggestMacro=std3_suggest&type_dm=any&useRealtime=1";
panel.append(make('h2','KVV · Waldstadt Zentrum · Abfahrtsprognosen'),make('p','Die offizielle EFA-Tafel wird unabhängig von der geöffneten App serverseitig jede Minute abgerufen. Die geöffnete App lädt diesen Stand jede Minute; bei Serverfehler versucht sie den direkten Betreiberabruf. Bei Störung bleibt der geprüfte Archivstand verfügbar. Prognose und Soll sind getrennt; keine GPS-Positionen, keine vollständige Linie-4-Abdeckung. KVV-Push bleibt separat und ist hier nicht aktiviert.'),status,filter,body,reload,link);const anchor=document.querySelector('#kvv-ticker');if(anchor)anchor.after(panel);else main.append(panel);
let data=null,error='',sequence=0,live=false,server=false;let lastAttempt=-Infinity;
const time=t=>new Date(t).toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'});
function render(){
 if(!data){status.textContent='Kein geprüfter Abfahrtsstand · Originalquelle direkt öffnen'+(error?' · '+error:'');return}
 const age=Math.max(0,Math.floor((Date.now()-instant(data.sourceTime))/1000)),fresh=(server||live)&&age<=180&&navigator.onLine!==false&&!error;
 status.textContent='Quellenzeit '+new Date(data.sourceTime).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+' · Quellenalter '+age+' Sek · Abruf '+new Date(data.retrievedAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+' · '+(fresh?(server?'Serverabruf vom KVV, höchstens 3 Minuten alt':live?'Direkt vom KVV, höchstens 3 Minuten alt':'Gespeicherte Prognose, höchstens 3 Minuten alt'):'ARCHIVSTAND – keine aktuellen Ausfälle oder Prognosen daraus ableiten')+(navigator.onLine===false?' · OFFLINEARCHIV':'')+(error?' · '+error:'');
 const table=make('table'),head=make('tr');for(const t of ['Linie / Richtung','Soll','Prognose / Status','Bahnsteig'])head.append(make('th',t));table.append(head);let count=0;
 for(const i of data.items){if(fresh&&Math.max(instant(i.expectedAt)||0,instant(i.plannedAt))<Date.now()-60000)continue;if(filter.value==='important'&&i.status!=='cancelled'&&!(i.delayMinutes>=5))continue;count++;const row=make('tr');const wait=fresh&&i.status!=='cancelled'?Math.round(((instant(i.expectedAt)||instant(i.plannedAt))-Date.now())/60000):null;let current=i.status==='cancelled'?'Ausfall gemeldet':i.status==='prediction'?time(i.expectedAt)+' ('+(i.delayMinutes>=0?'+':'')+i.delayMinutes+' Min)':'Keine Prognose; nur Soll';if(wait!==null&&wait>=-1)current+=' · '+(wait<=0?'jetzt':'in '+wait+' Min');if(!fresh)current='Historischer Stand: '+current;for(const t of [i.line+' · '+i.direction,time(i.plannedAt),current,i.platform])row.append(make('td',t));table.append(row)}
 const details=make('details');details.append(make('summary','Abdeckung, Rechte und Lücken'),make('p',data.scope),make('p',data.license));for(const g of data.gaps)details.append(make('p',g));body.replaceChildren(make('p',count+' angezeigte Fahrten · Ursachen und Ersatzverbindungen gegebenenfalls unbekannt.'),table,details);link.href=data.source;
}
async function refresh(){lastAttempt=Date.now();const id=++sequence;if(navigator.onLine!==false){try{const next=await serverBoard();if(id!==sequence)return;if(data&&(instant(next.sourceTime)<instant(data.sourceTime)||instant(next.retrievedAt)<instant(data.retrievedAt)))throw Error('Older server board');data=next;error='';live=false;server=true;announceLive(data,'server');render();return}catch{if(id!==sequence)return}}server=false;let liveFailed=false;if(canLive()&&navigator.onLine!==false){try{const next=await liveBoard();if(id!==sequence)return;if(data&&(instant(next.sourceTime)<instant(data.sourceTime)||instant(next.retrievedAt)<instant(data.retrievedAt)))throw Error('Older live board');data=next;error='';live=true;announceLive(data,'direct');render();return}catch{if(id!==sequence)return;liveFailed=true}}announceLive(null);try{const r=await fetch('./kvv-departures.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const next=validate(await r.json());if(id!==sequence)return;if(data&&(instant(next.sourceTime)<instant(data.sourceTime)||instant(next.retrievedAt)<instant(data.retrievedAt)))throw Error('Älterer Stand');data=next;live=false;error=liveFailed?'Direktabruf fehlgeschlagen; gespeicherter Stand':' ';if(!liveFailed)error='';render()}catch(e){if(id!==sequence)return;error='Abruf/Prüfung fehlgeschlagen; letzter geprüfter Stand bleibt erhalten';live=false;render()}}
// Mobile browsers suspend background timers; refresh immediately on return, not just at the next interval.
function resume(){render();if(!document.hidden&&navigator.onLine!==false&&Date.now()-lastAttempt>=5000)refresh()}
filter.onchange=render;reload.onclick=refresh;addEventListener('offline',render);addEventListener('online',resume);
document.addEventListener('visibilitychange',resume);addEventListener('pageshow',e=>{if(e.persisted)resume()});
setInterval(render,15000);setInterval(()=>{if(!document.hidden)refresh()},60000);refresh();
})();
