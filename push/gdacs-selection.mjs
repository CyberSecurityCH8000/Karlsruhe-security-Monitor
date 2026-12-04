/* GDACS push selection. No credentials; shared by tests and the Edge Function. */
export function selectGdacsEvents(snapshot, status, now, subscribedAt) {
  const validTime = value => typeof value === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(value) ? Date.parse(value) : NaN;
  const fetched=validTime(snapshot?.updated_at), checked=validTime(status?.lastSuccessfulAt);
  if(status?.ok!==true||!Array.isArray(snapshot?.events)||!Number.isFinite(now)||!Number.isFinite(subscribedAt)||
     !Number.isFinite(fetched)||fetched!==checked||now-fetched>3600000||fetched>now+300000) return [];
  const result=new Map();
  for(const e of snapshot.events){
    if(!e||typeof e!=='object')continue;
    const level=String(e.level||'').toLowerCase();
    const changed=validTime(e.sourceTime), starts=validTime(e.startsAt), ends=validTime(e.endsAt);
    if(!['red','orange'].includes(level)||String(e.sourceIsCurrent)!=='true'||!Number.isFinite(changed)||
       changed<=subscribedAt||changed>now||now-changed>86400000||!Number.isFinite(starts)||!Number.isFinite(ends)||starts>now||ends<=now||
       typeof e.id!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(e.id)||typeof e.title!=='string'||!e.title.trim())continue;
    // One notification per incident, source episode and severity. Repeated polls are not new events.
    const episode=String(e.episodeId??'0');
    if(!/^[A-Za-z0-9_-]{1,40}$/.test(episode))continue;
    const key='gdacs:'+e.id+':'+episode+':'+level;
    result.set(key,{key,title:'GDACS – '+(level==='red'?'Rot':'Orange'),body:e.title.trim().slice(0,200),sourceTime:e.sourceTime});
  }
  return [...result.values()].sort((a,b)=>Date.parse(b.sourceTime)-Date.parse(a.sourceTime)||a.key.localeCompare(b.key));
}
