const dates=new Set(['2026-12-15','2026-12-20']);
export function isEligibleJuliaRelease(release,today,now=Date.now()){
 const {edition,publishedAt}=release||{};const published=Date.parse(publishedAt);
 return typeof today==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(today)&&dates.has(edition)&&edition<=today&&Number.isFinite(published)&&Number.isFinite(now)&&published<=now&&now-published<=86400000;
}
