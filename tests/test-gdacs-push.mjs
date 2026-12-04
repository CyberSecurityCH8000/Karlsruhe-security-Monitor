import {selectGdacsEvents} from '../push/gdacs-selection.mjs';

const assert=(x,m)=>{if(!x)throw Error(m)};
const now=Date.parse('2026-12-04T05:30:00Z'), subscribed=now-7200000;
const t=n=>new Date(n).toISOString();
const event={id:'FL123',episodeId:'1',level:'Orange',sourceIsCurrent:'true',sourceTime:t(now-1000),startsAt:t(now-3600000),endsAt:t(now+3600000),title:'Test flood'};
const source={updated_at:t(now-5000),events:[event]};
const status={ok:true,lastSuccessfulAt:source.updated_at};
const select=(e=event,s=status,stamp=source.updated_at,sub=subscribed)=>selectGdacsEvents({updated_at:stamp,events:[e]},s,now,sub);
assert(select().length===1,'new orange event');
assert(select({...event,level:'Red'})[0].key.endsWith(':red'),'red escalation distinct');
assert(select({...event,level:'Green'}).length===0,'green excluded');
assert(select({...event,endsAt:t(now-1)}).length===0,'expired excluded');
assert(select({...event,startsAt:t(now+1)}).length===0,'future not current');
assert(select({...event,sourceTime:t(subscribed-1)}).length===0,'no historical broadcast');
assert(select({...event,sourceTime:t(now+1)}).length===0,'future source timestamp rejected');
assert(select({...event,sourceIsCurrent:'false'}).length===0,'source no longer current');
assert(select(event,{ok:false,lastSuccessfulAt:source.updated_at}).length===0,'failed source');
assert(select(event,{ok:true,lastSuccessfulAt:t(now-7200000)},t(now-7200000)).length===0,'stale source');
assert(select(event,{ok:true,lastSuccessfulAt:t(now-10)}).length===0,'mixed snapshots');
assert(select({...event,id:'invalid:key'}).length===0,'unsafe event ID');
assert(selectGdacsEvents({...source,events:[event,event]},status,now,subscribed).length===1,'dedup');

console.log('PASS 13 GDACS push selection checks');
