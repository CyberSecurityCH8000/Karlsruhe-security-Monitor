const fs=require('fs'),vm=require('vm');let n=0;
for(const f of ['index.html','lage.html'])for(const m of fs.readFileSync(f,'utf8').matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)){new vm.Script(m[1],{filename:f});n++}
for(const f of ['munich-construction.js','bb-construction.js','mannheim-netz.js','mannheim-verkehr.js','kvv-departures.js','utility-publications.js','additional-sources.js','sw.js','monitor-status.js','device-location.js','nina-national.js','demonstrations-ui.js','kvv-panel.js','traffic-alerts.js','construction-model.js','construction-layer.js'])new vm.Script(fs.readFileSync(f,'utf8'),{filename:f});
console.log(`PASS ${n} inline scripts + service worker/status syntax`);


/* GDACS regression: execute the real rendering block against an isolated DOM/map/fetch. */
(async()=>{
 const html=fs.readFileSync('lage.html','utf8');
 const start=html.indexOf('let gdacsLayer=L.layerGroup().addTo(map);');
 const end=html.indexOf('\nasync function loadWorld()',start);
 if(start<0||end<0)throw Error('GDACS block missing');
 const block=html.slice(start,end);
 const setup=`
 const elements={};function el(){return {children:[],textContent:'',append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},before(){}}}
 const document={createElement:el,createTextNode:textContent=>({textContent}),querySelector:key=>elements[key]??(elements[key]=el())};
 const map={};const L={layerGroup:()=>({markers:[],addTo(){return this},clearLayers(){this.markers=[]}}),circleMarker:(p,opts)=>({opts,addTo(layer){layer.markers.push(this);return this},bindPopup(p){this.popup=p}})};
 let selectedCountry=null;function renderSelectedCountry(){}
 let payload,fail=true;const fetch=async()=>{if(fail)throw Error('offline');return {ok:true,json:async()=>payload}};
 `;
 const cases=`
 const assert=(condition,msg)=>{if(!condition)throw Error(msg)};
 const event={title:'Test',lat:49,lon:8,level:'Red',sourceIsCurrent:'true',startsAt:new Date(Date.now()-10000).toISOString(),endsAt:new Date(Date.now()+3600000).toISOString()};
 await loadGdacs();assert(elements['#gdacsStatus'].textContent.includes('kein geprüfter Datenbestand'),'initial failure visible');
 fail=false;payload={events:[event,{...event,title:'Expired',endsAt:new Date(Date.now()-10000).toISOString()}],updated_at:new Date(Date.now()-7200000).toISOString()};
 await loadGdacs();assert(elements['#gdacsWarnings'].children.length===1,'stale preserved');assert(elements['#gdacsStatus'].textContent.includes('VERALTETER DATENSTAND'),'stale label');assert(gdacsLayer.markers[0].opts.color==='#8795a5','stale marker');
 gdacsArchive.checked=true;gdacsArchive.onchange();assert(elements['#gdacsWarnings'].children.length===2,'archive filter');
 fail=true;await loadGdacs();assert(elements['#gdacsWarnings'].children.length===2,'failed refresh preserves');
 fail=false;gdacsArchive.checked=false;payload={events:[event],updated_at:new Date().toISOString()};await loadGdacs();assert(!elements['#gdacsStatus'].textContent.includes('VERALTETER DATENSTAND'),'fresh restored');assert(gdacsLayer.markers[0].opts.color==='#d72c36','fresh marker');
 payload={events:Array.from({length:137},(_,i)=>({...event,title:'Event '+i})),updated_at:new Date(Date.now()+1000).toISOString()};await loadGdacs();assert(elements['#gdacsWarnings'].children.length===137,'no hidden 100-event cap');
 payload={events:[],updated_at:new Date(Date.now()-7200000).toISOString()};await loadGdacs();assert(elements['#gdacsWarnings'].children.length===137,'older response cannot overwrite newer snapshot');
 payload={events:[{...event,title:'Source inactive',sourceIsCurrent:'false'},{...event,title:'Missing status',sourceIsCurrent:null},{...event,title:'Green alert',level:'Green'}],updated_at:new Date(Date.now()+2000).toISOString()};
 await loadGdacs();assert(elements['#gdacsWarnings'].children.length===2,'inactive source excluded from default view');assert(gdacsLayer.markers[0].opts.color==='#8795a5','unknown status grey');assert(gdacsLayer.markers[1].opts.color==='#32976a','green level is green');
 gdacsArchive.checked=true;gdacsArchive.onchange();assert(elements['#gdacsWarnings'].children.length===3,'inactive source stays in archive');assert(gdacsLayer.markers[0].opts.color==='#8795a5','inactive marker grey');

 `;
 const isolated=block.replace('loadGdacs();setInterval(()=>{if(!document.hidden)loadGdacs()},300000);','');
 if(isolated===block)throw Error('GDACS automatic scheduler changed; review test');
 await new vm.Script('(async()=>{'+setup+isolated+cases+'})()', {filename:'gdacs-regression'}).runInNewContext({});
 console.log('PASS 15 GDACS rendering and snapshot assertions');
})().catch(err=>{console.error(err);process.exitCode=1});

// Run the deterministic GDACS selection tests in the existing CI syntax-check step.
require('node:child_process').execFileSync(process.execPath,['tests/test-gdacs-push.mjs'],{stdio:'inherit'});

// Synthetic VRN geodata regression: source CRS, independent geometry parts, regional filter.
const vrn=require('../mannheim-netz.js'),assert=require('node:assert/strict');
const stops={type:'FeatureCollection',crs:{properties:{name:'urn:ogc:def:crs:EPSG::3857'}},features:[{type:'Feature',properties:{stopname:'Mannheim, Hauptbahnhof',globalid:'de:08222:2417'},geometry:{type:'Point',coordinates:[942869,6356660]}},{type:'Feature',properties:{stopname:'Außerhalb'},geometry:{type:'Point',coordinates:[0,0]}}]};
const points=vrn.normalize(stops,'stops');assert.equal(points.features.length,1);assert.ok(Math.abs(points.features[0].geometry.coordinates[0]-8.47)<.02);assert.ok(Math.abs(points.features[0].geometry.coordinates[1]-49.48)<.02);
const lines={type:'FeatureCollection',features:[{type:'Feature',properties:{linie:'Test'},geometry:{type:'MultiLineString',coordinates:[[[8.4,49.4],[8.5,49.5]],[[8.55,49.55],[8.6,49.6]]]}}]};assert.equal(vrn.normalize(lines,'lines').features[0].geometry.coordinates.length,2);assert.throws(()=>vrn.normalize({...stops,crs:{properties:{name:'unknown'}}},'stops'));assert.throws(()=>vrn.normalize({type:'FeatureCollection',features:[]},'lines'));console.log('PASS VRN map fixture tests');



// Independent BB UI regression is part of both existing CI entry points.
require('node:child_process').execFileSync(process.execPath,['tests/test-bb-construction-ui.cjs'],{stdio:'inherit'});

// BW archive provenance must stay explicit even while the browser is online.
require('node:child_process').execFileSync(process.execPath,['tests/test-bw-construction-ui.cjs'],{stdio:'inherit'});

// Independent Munich geometry and offline provenance regression.
require('node:child_process').execFileSync(process.execPath,['tests/test-munich-construction.cjs'],{stdio:'inherit'});

require('node:child_process').execFileSync(process.execPath,['tests/test-vrn-netz-ui.cjs'],{stdio:'inherit'});

// CISA supplies dateAdded as a calendar day, without a publication clock.
require('node:child_process').execFileSync(process.execPath,['tests/test-cisa-dates.cjs'],{stdio:'inherit'});
