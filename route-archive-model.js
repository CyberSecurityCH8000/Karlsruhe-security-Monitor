/* Historical geometry stays in separate original parts; never bridge gaps. */
(function(root,factory){const m=factory();if(typeof module==='object')module.exports=m;else root.RouteArchiveModel=m;})(typeof window!=='undefined'?window:this,()=>{
 const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
 const date=s=>typeof s==='string'&&Number.isFinite(Date.parse(s));
 function validate(d){
  if(!d||d.schemaVersion!==1||d.validity?.kind!=='archived-plan'||!date(d.validity.from)||!date(d.validity.until)||!Array.isArray(d.phases)||!d.phases.length||!Array.isArray(d.lines)||!d.lines.length)throw Error('Ungültiger Archivstand');
  const keys=d.phases.map(p=>p.id);if(new Set(keys).size!==keys.length||keys.some(k=>typeof k!=='string'))throw Error('Ungültige Phasen');
  const strings=a=>Array.isArray(a)&&a.every(s=>typeof s==='string'),stop=s=>s&&typeof s.id==='string'&&typeof s.name==='string'&&point(s.coordinates);
  if(new Set(d.lines.map(l=>l.id)).size!==d.lines.length)throw Error('Doppelte Linie');
  for(const l of d.lines){if(typeof l.id!=='string'||!/^#[0-9a-f]{6}$/i.test(l.color)||!strings(l.sources)||!strings(l.notes))throw Error('Ungültige Linie');for(const k of keys){const p=l.phases?.[k];if(!p||typeof p.state!=='string'||!Array.isArray(p.omitted)||!p.omitted.every(stop)||!Array.isArray(p.variants))throw Error('Ungültige Linienphase');for(const v of p.variants){if(typeof v.id!=='string'||typeof v.label!=='string'||!Array.isArray(v.stops)||!v.stops.every(stop))throw Error('Ungültige Fahrtvariante');for(const field of ['geometry','detourGeometry'])if(!Array.isArray(v[field])||!v[field].every(part=>Array.isArray(part)&&part.length>=2&&part.every(point)))throw Error('Ungültige Originalgeometrie');}}}
  return d;
 }
 function selection(d,lineId,phaseId,variantId='all'){
  const line=d.lines.find(l=>l.id===lineId),phase=d.phases.find(p=>p.id===phaseId);if(!line||!phase)throw Error('Unbekannte Auswahl');const state=line.phases[phaseId];
  const variants=state.variants.filter(v=>variantId==='all'||v.id===variantId);
  if(variantId!=='all'&&!variants.length)throw Error('Unbekannte Fahrtvariante');
  return{line,phase,state,variants};
 }
 function features(s,showStops=false){
  const routes=[],detours=[],stops=[],seen=new Set();
  for(const v of s.variants){const props={line:s.line.id,variant:v.id,label:v.label,color:s.line.color,archive:true};for(const part of v.geometry)routes.push({type:'Feature',geometry:{type:'LineString',coordinates:part},properties:props});for(const part of v.detourGeometry)detours.push({type:'Feature',geometry:{type:'LineString',coordinates:part},properties:props});if(showStops)for(const p of v.stops){if(seen.has(p.id))continue;seen.add(p.id);stops.push({type:'Feature',geometry:{type:'Point',coordinates:p.coordinates},properties:{...props,...p}});}}
  if(showStops)for(const p of s.state.omitted)stops.push({type:'Feature',geometry:{type:'Point',coordinates:p.coordinates},properties:{line:s.line.id,archive:true,...p,status:'omitted'}});
  return{routes,detours,stops};
 }
 return{validate,selection,features};
});
