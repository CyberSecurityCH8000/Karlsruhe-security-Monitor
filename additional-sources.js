(()=>{'use strict';
const main=document.querySelector('main');if(!main)return;
const defs=[
 {id:'cert-bund',file:'cert-bund.json',title:'BSI / CERT-Bund · Sicherheitsmeldungen',url:'https://wid.cert-bund.de/portal/wid',kind:'cert'},
 {id:'pegel-maxau',file:'pegel-maxau.json',title:'Rheinpegel Karlsruhe-Maxau',url:'https://pegelonline.wsv.de/',kind:'water'}
];
function node(tag,text){const e=document.createElement(tag);if(text)e.textContent=text;return e}
function instant(t){return typeof t==='string'&&/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(t)&&Number.isFinite(Date.parse(t))?Date.parse(t):NaN}
function time(t){return Number.isFinite(Date.parse(t))?new Date(t).toLocaleString('de-DE'):'unbekannt'}
function link(url,label){const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function official(url){try{const u=new URL(url);return u.protocol==='https:'&&['wid.cert-bund.de','www.bsi.bund.de','bsi.bund.de'].includes(u.hostname)&&!u.username&&!u.password&&!u.port}catch{return false}}
const certFeeds={wid:{name:'CERT-Bund WID',url:'https://wid.cert-bund.de/content/public/securityAdvisory/rss'},'buerger-cert':{name:'BürgerCERT',url:'https://wid.cert-bund.de/content/public/buergercert/rss'},'bsi-bits':{name:'BSI BITS',url:'https://www.bsi.bund.de/SiteGlobals/Functions/RSSFeed/RSSNewsfeed/RSSNewsfeed_CSW.xml'}};
async function json(path){const r=await fetch('./'+path+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
for(const d of defs){
 const section=node('section');section.className='tile';section.id=d.id;
 const status=node('p','Noch kein geprüfter Datenstand.');status.setAttribute('role','status');
 const body=node('div');const reload=node('button','Aktualisieren');reload.type='button';
 section.append(node('h2',d.title),status,body,reload,node('p'),link(d.url,'Amtliche Originalquelle'));
 if(d.kind==='water'){section.append(node('p','Messwerte sind ungeprüfte Rohdaten der WSV. Keine automatische Hochwasserwarnung oder Entwarnung.'),link('https://www.hvz.baden-wuerttemberg.de/','Amtliche Hochwasser-Vorhersagezentrale BW'))}
 main.append(section);let seq=0,last=-Infinity,lastData=null,lastStatus=null,problem='';
 function displayStatus(s){const age=Date.now()-instant(lastData?.sourceTime),retrievalAge=Date.now()-instant(lastData?.retrievedAt);
  const elapsed=Number.isFinite(age)?Math.max(0,Math.floor(age/60000))+' Min':'unbekannt';
  const old=!Number.isFinite(age)||age>(d.kind==='water'?7200000:86400000);
  status.textContent=(s?.ok===true?'Letzter Abruf erfolgreich':s?.ok===false?'Quellenabruf fehlgeschlagen: '+(s.error||'unbekannt'):'Quellenstatus nicht verfügbar')+' · Datenzeit '+time(lastData?.sourceTime)+' · gespeicherter Abruf '+time(lastData?.retrievedAt)+' · Datenalter '+elapsed+(old?' · Datenalter beachten':'')+(Number.isFinite(retrievalAge)&&retrievalAge>3600000?' · Abruf älter als eine Stunde':'')+(!navigator.onLine?' · OFFLINE':'')+' · keine Entwarnung'+problem;
 }
 async function refresh(){const id=++seq;const results=await Promise.allSettled([json(d.file),json('source-status.json')]);if(id!==seq)return;
  lastStatus=null;
  if(results[1].status==='fulfilled'){const row=results[1].value?.sources?.[d.id];if(row&&typeof row.ok==='boolean'&&Number.isFinite(instant(row.checkedAt))&&instant(row.checkedAt)<=Date.now()+300000)lastStatus=row}
  try{
   if(results[0].status!=='fulfilled')throw Error('Kein Snapshot');
   const data=results[0].value;const stamp=instant(data?.retrievedAt),source=instant(data?.sourceTime);
   if(!Number.isFinite(stamp)||stamp<last||stamp>Date.now()+300000||!Number.isFinite(source)||source>stamp||source>Date.now()+300000)throw Error('Ungültiger Stand');
   const fragment=node('div');
   if(d.kind==='water'){
    if(data.station!=='MAXAU'||data.unit!=='cm'||typeof data.value!=='number'||!Number.isFinite(data.value)||data.value<0||data.value>2000)throw Error('Ungültiger Pegel');
    fragment.append(node('p',data.value.toLocaleString('de-DE')+' cm · Rhein, Maxau'));
   }else{
    const multi=data.feeds!==undefined;
    if(!Array.isArray(data.items)||!data.items.length||data.items.length>(multi?160:100))throw Error('Ungültiger Feed');
    if(multi){
     if(!Array.isArray(data.feeds)||data.feeds.length!==3)throw Error('Ungültiges Quellenregister');
     const ids=new Set();for(const f of data.feeds){const def=f&&Object.hasOwn(certFeeds,f.id)?certFeeds[f.id]:null;if(!def||ids.has(f.id)||f.url!==def.url||!Number.isInteger(f.items)||f.items<1||f.items>(f.id==='wid'?100:30)||!Number.isFinite(instant(f.sourceTime))||instant(f.sourceTime)>source||!Number.isFinite(instant(f.retrievedAt))||instant(f.retrievedAt)>stamp||instant(f.sourceTime)>instant(f.retrievedAt))throw Error('Ungültiger Teilfeed');ids.add(f.id);fragment.append(node('p',def.name+' · letzte Meldungszeit '+time(f.sourceTime)+' · geprüft '+time(f.retrievedAt)+' · '+f.items+' übernommene Einträge'))}
     fragment.append(node('p','Drei amtliche Teilfeeds, keine vollständige BSI-/Herstellerabdeckung. Bei einem Teilabruf-Fehler bleibt der letzte gültige Gesamtstand erhalten.'));
    }else fragment.append(node('p','Historischer WID-Teilstand; keine bestätigte Prüfung aller drei Feeds.'));
    for(const i of data.items){
     if(typeof i.title!=='string'||!official(i.url)||!Number.isFinite(instant(i.published))||instant(i.published)>source||(multi&&!Object.hasOwn(certFeeds,i.feedId))||
        (i.summary!==undefined&&(typeof i.summary!=='string'||i.summary.length>2000)))throw Error('Ungültiger Hinweis');
     const p=node('p');p.append(link(i.url,i.title),node('small',' · '+time(i.published)+(multi?' · '+certFeeds[i.feedId].name:'')));fragment.append(p);
     if(i.summary)fragment.append(node('p',i.summary));
    }
   }
   body.replaceChildren(fragment);last=stamp;lastData=data;problem='';displayStatus(lastStatus);
  }catch{problem=' · Aktualisierung nicht verfügbar; letzter gültiger Stand bleibt erhalten.';displayStatus(lastStatus)}
 }
 addEventListener('online',()=>displayStatus(lastStatus));addEventListener('offline',()=>displayStatus(lastStatus));
 setInterval(()=>displayStatus(lastStatus),60000);
 reload.onclick=refresh;refresh();setInterval(()=>{if(!document.hidden)refresh()},300000);
}
})();

