const a=require('node:assert/strict'),m=require('../construction-model.js');
const city={lon:8,lat:49,ags:'1'},line={type:'LineString',coordinates:[[7,49],[9,49]]};
a.equal(m.near(line,city,1),true); // Segment crosses the search circle; neither endpoint is nearby.
a.equal(m.near({type:'Point',coordinates:[10,49]},city,1),false);
a.equal(m.cityMatch({municipalityAGS:'1'},null,city,1),true);
a.equal(m.cityMatch({},null,city,1),false); // No invented municipality-center geometry.
const t=Date.parse('2026-12-03T14:00:00Z');a.equal(m.active({toTimestamp:'2026-12-03T13:00:00Z'},t,true),false);a.equal(m.active({from:'2026-12-04'},t,false),false);a.equal(m.active({from:'2026-12-04'},t,true),true);a.equal(m.active({to:'2026-12-02'},t,true),false);a.equal(m.active({},t,true),true);
a.deepEqual(m.points({type:'GeometryCollection',geometries:[line]}),line.coordinates);
console.log('PASS construction: source segment/radius intersection, exact AGS, unknown location exclusion, timestamp/day expiry and planned filter');

a.throws(()=>m.mergeGeometryFiles([{checkedAt:'old',geometries:{x:line}}],'new'));a.deepEqual(m.mergeGeometryFiles([{checkedAt:'same',geometries:{x:line}}],'same').x,line);
