const fs=require('fs'),z=require('node:zlib'),a=require('node:assert/strict'),M=require('../route-archive-model.js');
const d=M.validate(JSON.parse(z.gunzipSync(fs.readFileSync('traffic/route-archive.json.gz'))));
a.equal(d.lines.length,35);a.equal(d.phases.length,4);a.equal(d.validity.until,'2026-10-31T01:00:00+01:00');
for(const l of d.lines)for(const p of d.phases){const s=M.selection(d,l.id,p.id),f=M.features(s,true);a.deepEqual(f.routes.map(x=>x.geometry.coordinates),s.variants.flatMap(v=>v.geometry));a.deepEqual(f.detours.map(x=>x.geometry.coordinates),s.variants.flatMap(v=>v.detourGeometry));a.ok(f.stops.every(x=>x.geometry.type==='Point'&&x.properties.archive));}
const s=M.selection(d,'S4','c');a.equal(s.state.geometryIncomplete,true);a.ok(M.features(s).routes.length>1);a.equal(M.features(s).stops.length,0);
const first=s.variants[0];a.equal(M.selection(d,'S4','c',first.id).variants.length,1);a.throws(()=>M.selection(d,'S4','c','unknown'));a.throws(()=>M.selection(d,'GPS','c'));
const broken=structuredClone(d);broken.lines[0].phases.pre.variants[0].geometry[0][0]=[8,999];a.throws(()=>M.validate(broken));
console.log('PASS route archive: all35lines/all4phases, exact separate geometry parts, inherited phases, missing S4 pieces preserved, direction filter, omitted/served points, invalid data rejection');
