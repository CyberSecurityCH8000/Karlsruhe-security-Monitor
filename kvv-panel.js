/* Full published operator text and bounded historical versions; no inferred realtime. */
(()=>{
 const status=document.getElementById('kvvStatus'),list=document.getElementById('kvvItems'),filter=document.getElementById('kvvFilter'),view=document.getElementById('kvvView'),search=document.getElementById('kvvSearch');let data,note='',revision=0,lastRefresh=0;
 const time=v=>v?new Date(v).toLocaleString('de-DE',{timeZone:'Europe/Berlin'}):'nicht angegeben';
 const link=(text,url)=>{try{const u=new URL(url);if(u.protocol!=='https:'||!['www.kvv.de','www.avg.info','www.vbk.info','projekte.kvv-efa.de'].includes(u.hostname))return null;const a=document.createElement('a');a.textContent=text;a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';return a}catch{return null}};
 // Category filter is built here so both published views gain it without
 // duplicating markup; grouping is by operator-title keywords only.
 const catFilter=document.createElement('select');catFilter.setAttribute&&catFilter.setAttribute('aria-label','Kategorie der Meldung');
 for(const value of ['all','Baustelle','Störung','Fahrplanänderung','Veranstaltung','Sonstige Meldung']){const option=document.createElement('option');option.value=value;option.textContent=value==='all'?'Alle Kategorien':value;catFilter.append(option)}
 catFilter.value='all';catFilter.onchange=()=>render();
 if(filter.parentNode&&filter.parentNode.insertBefore)filter.parentNode.insertBefore(catFilter,filter.nextSibling);
 const tokens=title=>new Set(String(title).toLocaleLowerCase('de').split(/[^a-zäöüß0-9]+/).filter(x=>x.length>2));
 function groupDuplicates(rows){
  // The same night works are published by KVV and AVG with near-identical
  // titles. Group only on identical lines, identical dated Zeitraum and
  // strong title overlap; both originals stay linked, nothing is dropped.
  const groups=[];
  for(const x of rows){
   const core=lines=>lines.filter(line=>!line.startsWith('SEV'));
   const match=x.validityStart?groups.find(g=>g.validityStart===x.validityStart&&g.validityText===x.validityText&&core(g.lines).join(',')===core(x.lines).join(',')&&core(x.lines).length&&(()=>{const a=tokens(g.title),b=tokens(x.title);const shared=[...a].filter(t=>b.has(t)).length;return shared>=Math.ceil(Math.min(a.size,b.size)/2)})()):null;
   if(match&&match.url!==x.url){match.alsoUrls=[...(match.alsoUrls||[]),x.url]}
   else groups.push({...x});
  }
  return groups;
 }
 function windowNote(x){
  if(!x.validityStart||!x.validityEnd)return'';
  const now=Date.now(),start=Date.parse(x.validityStart),end=Date.parse(x.validityEnd);
  if(now>=start&&now<=end)return' · Zeitraum laut Betreiber läuft gerade (bis '+time(x.validityEnd)+')';
  if(now<start)return' · Zeitraum laut Betreiber beginnt '+time(x.validityStart);
  return' · Zeitraum laut Betreiber beendet '+time(x.validityEnd)+'; Meldung noch gelistet, keine Entwarnung daraus';
 }
 function render(){if(!data){status.textContent=note||'Noch kein geprüfter Originalstand geladen.';return}list.replaceChildren();const age=Math.max(0,Math.floor((Date.now()-Date.parse(data.retrievedAt))/60000)),archive=view.value==='archive',q=search.value.trim().toLocaleLowerCase('de');
 let rows=(archive?(data.archive||[]):data.items).filter(x=>(filter.value==='all'||x.local)&&(catFilter.value==='all'||x.category===catFilter.value)&&(!q||(x.title+' '+x.text+' '+x.lines.join(' ')).toLocaleLowerCase('de').includes(q)));
 if(!archive){rows=groupDuplicates(rows).sort((a,b)=>(b.local-a.local)||((a.validityStart?Date.parse(a.validityStart):Infinity)-(b.validityStart?Date.parse(b.validityStart):Infinity))||a.title.localeCompare(b.title,'de'))}
 status.textContent='Originalmeldungen · Gesamtabruf '+time(data.retrievedAt)+' · Alter '+age+' Minuten'+(age>=20?' · ÄLTER ALS DER ÜBLICHE 15-MINUTEN-TAKT, Betreiberoriginal prüfen':'')+'. '+rows.length+' passende '+(archive?'Archivstände. Maximal '+(data.archiveLimit||500)+' historische Versionen; Archivierung bestätigt keine Betriebsfreigabe.':'aktuell gelistete Originale (Waldstadt zuerst, gleiche Meldung von KVV und AVG zusammengefasst); ein Listenfenster ist keine Betriebsfreigabe.')+' Keine vollständigen Echtzeitverspätungen oder GPS-Daten.'+(note?' '+note:'');
 for(const x of rows){const d=document.createElement('details'),h=document.createElement('summary'),p=document.createElement('p'),meta=document.createElement('p');h.textContent=(archive?'Archiv · ':'')+x.title;meta.textContent=(x.category?x.category+' · ':'')+(x.lines.length?'Linien: '+x.lines.join(', ')+' · ':'')+'Betriebszeitraum: '+x.validityText+windowNote(x)+(x.listWindowText?' · Listenfenster (kein bestätigter Betriebsbeginn/-schluss): '+x.listWindowText:'')+' · Veröffentlichung '+time(x.publicationAt)+' · Detailabruf '+time(x.retrievedAt)+(x.retained?' · letzter geprüfter Stand, Detailabruf fehlgeschlagen':'')+(x.alsoUrls?' · Gleiche Meldung auch beim anderen Betreiber veröffentlicht':'');p.textContent=x.text;d.append(h,meta,p);if(archive){const history=document.createElement('p');history.textContent='Archiviert: '+time(x.archivedAt)+' · '+String(x.archiveReason||'Historischer Stand; kein Nachweis einer Wiederaufnahme.');d.append(history)}for(const entry of [{label:'Betreiberoriginal',url:x.url},...(x.alsoUrls||[]).map(url=>({label:'Gleiches Original beim anderen Betreiber',url})),...x.links]){const a=link(entry.label,entry.url);if(a)d.append(a,document.createTextNode(' · '))}list.append(d)}if(!rows.length)list.textContent=archive?'Keine passenden gespeicherten Archivstände. Frühere verlorene Stände werden nicht rekonstruiert.':'Keine passenden Originalmeldungen in diesem Prüfstand; keine Entwarnung.';}
 function validSnapshot(next){const strings=a=>Array.isArray(a)&&a.every(x=>typeof x==='string'),stamp=v=>v===null||v===undefined||Number.isFinite(Date.parse(v)),row=x=>x&&typeof x.title==='string'&&typeof x.text==='string'&&strings(x.lines)&&typeof x.validityText==='string'&&stamp(x.validityStart)&&stamp(x.validityEnd)&&(x.category===undefined||typeof x.category==='string')&&Number.isFinite(Date.parse(x.retrievedAt))&&Array.isArray(x.links)&&x.links.every(a=>a&&typeof a.label==='string'&&typeof a.url==='string')&&typeof x.url==='string';return next&&Array.isArray(next.items)&&Number.isFinite(Date.parse(next.retrievedAt))&&next.items.every(row)&&(next.archive===undefined||(Array.isArray(next.archive)&&next.archive.every(row)))}
 async function refresh(){lastRefresh=Date.now();const id=++revision;try{const r=await fetch('./kvv-notices.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const next=await r.json();if(id!==revision)return;if(!validSnapshot(next))throw Error('Ungültiger Prüfstand');data=next;note='';render();try{const check=await fetch('./kvv-source-status.json?t='+Date.now(),{cache:'no-store'});if(!check.ok)throw Error('Prüfstatus');const state=await check.json();if(id!==revision)return;if(!state.ok)note='Letzte Quellenprüfung eingeschränkt: '+String(state.error||'unbekannter Fehler')+'. Letzter vollständig erfolgreicher Abruf '+time(state.lastSuccessfulAt)+'. Geprüfte Einzelstände bleiben erhalten.';render()}catch{if(id===revision){note='Prüfstatus nicht abrufbar.';render()}}}catch{if(id===revision){note='Aktualisierung fehlgeschlagen; vorhandener Stand bleibt erhalten. Betreiberoriginal prüfen.';render()}}}
 // Freshness: the server publishes every 15 minutes. Poll only the tiny
 // status file each minute and download the full notices as soon as a newer
 // stand exists, instead of waiting for the five-minute full refresh.
 async function pollStatus(){if(document.hidden||!data)return;try{const check=await fetch('./kvv-source-status.json?t='+Date.now(),{cache:'no-store'});if(!check.ok)return;const state=await check.json();if(Date.parse(state.checkedAt)>Date.parse(data.retrievedAt)+30000)refresh();else render()}catch{}}
 // Mobile browsers suspend timers; refresh immediately on return so the
 // reopened app never shows a silently aged stand.
 function resume(){if(!document.hidden&&Date.now()-lastRefresh>=5000)refresh()}
 filter.onchange=render;view.onchange=render;search.oninput=render;document.getElementById('kvvReload').onclick=refresh;
 if(document.addEventListener)document.addEventListener('visibilitychange',resume);
 if(typeof addEventListener==='function'){addEventListener('pageshow',resume);addEventListener('online',resume)}
 refresh();setInterval(pollStatus,60000);setInterval(()=>{if(!document.hidden)refresh()},300000);
})();
