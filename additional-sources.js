(()=>{'use strict';
const main=document.querySelector('main');if(!main)return;
const defs=[
 {id:'cert-bund',file:'cert-bund.json',title:'BSI / CERT-Bund · Sicherheitsmeldungen',url:'https://wid.cert-bund.de/portal/wid',kind:'cert'},
 {id:'pegel-maxau',file:'pegel-maxau.json',title:'Rheinpegel Karlsruhe-Maxau',url:'https://pegelonline.wsv.de/',kind:'water'}
];
function node(tag,text){const e=document.createElement(tag);if(text)e.textContent=text;return e}
function time(t){return Number.isFinite(Date.parse(t))?new Date(t).toLocaleString('de-DE'):'unbekannt'}
function link(url,label){const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function official(url){try{const u=new URL(url);return u.protocol==='https:'&&['wid.cert-bund.de','www.bsi.bund.de','bsi.bund.de'].includes(u.hostname)&&!u.username&&!u.password&&!u.port}catch{return false}}
async function json(path){const r=await fetch('./'+path+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
for(const d of defs){
 const section=node('section');section.className='tile';section.id=d.id;
 const status=node('p','Noch kein geprüfter Datenstand.');status.setAttribute('role','status');
 const body=node('div');const reload=node('button','Aktualisieren');reload.type='button';
 section.append(node('h2',d.title),status,body,reload,node('p'),link(d.url,'Amtliche Originalquelle'));
 if(d.kind==='water'){section.append(node('p','Messwerte sind ungeprüfte Rohdaten der WSV. Keine automatische Hochwasserwarnung oder Entwarnung.'),link('https://www.hvz.baden-wuerttemberg.de/','Amtliche Hochwasser-Vorhersagezentrale BW'))}
 main.append(section);let seq=0,last=-Infinity,lastData=null,lastStatus=null;
 function displayStatus(s){const age=Date.now()-Date.parse(lastData?.sourceTime);
  const old=!Number.isFinite(age)||age>(d.kind==='water'?7200000:86400000);
  status.textContent=(s?.ok===true?'Letzter Abruf erfolgreich':s?.ok===false?'Quellenabruf fehlgeschlagen: '+(s.error||'unbekannt'):'Quellenstatus nicht verfügbar')+' · Datenzeit '+time(lastData?.sourceTime)+' · gespeicherter Abruf '+time(lastData?.retrievedAt)+(old?' · Datenalter beachten':'')+(!navigator.onLine?' · OFFLINE':'')+' · keine Entwarnung';
 }
 async function refresh(){const id=++seq;const results=await Promise.allSettled([json(d.file),json('source-status.json')]);if(id!==seq)return;
  lastStatus=results[1].status==='fulfilled'?results[1].value?.sources?.[d.id]:null;
  try{
   if(results[0].status!=='fulfilled')throw Error('Kein Snapshot');
   const data=results[0].value;const stamp=Date.parse(data.retrievedAt);
   if(!Number.isFinite(stamp)||stamp<last||stamp>Date.now()+300000||!Number.isFinite(Date.parse(data.sourceTime)))throw Error('Ungültiger Stand');
   const fragment=node('div');
   if(d.kind==='water'){
    if(data.station!=='MAXAU'||data.unit!=='cm'||typeof data.value!=='number'||!Number.isFinite(data.value)||data.value<0||data.value>2000)throw Error('Ungültiger Pegel');
    fragment.append(node('p',data.value.toLocaleString('de-DE')+' cm · Rhein, Maxau'));
   }else{
    if(!Array.isArray(data.items)||!data.items.length||data.items.length>100)throw Error('Ungültiger Feed');
    for(const i of data.items){if(typeof i.title!=='string'||!official(i.url)||!Number.isFinite(Date.parse(i.published)))throw Error('Ungültiger Hinweis');const p=node('p');p.append(link(i.url,i.title),node('small',' · '+time(i.published)));fragment.append(p)}
   }
   body.replaceChildren(fragment);last=stamp;lastData=data;displayStatus(lastStatus);
  }catch{displayStatus(lastStatus);status.textContent+=' · Aktualisierung nicht verfügbar; letzter gültiger Stand bleibt erhalten.'}
 }
 reload.onclick=refresh;refresh();setInterval(()=>{if(!document.hidden)refresh()},300000);
}
})();