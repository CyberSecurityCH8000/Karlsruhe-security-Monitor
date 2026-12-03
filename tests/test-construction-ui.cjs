const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict'),z=require('node:zlib');
const code=fs.readFileSync('construction-layer.js','utf8'),M=require('../construction-model.js');
function node(tag,text){return{tag,children:[],textContent:text||'',value:'',checked:false,append(...x){this.children.push(...x)},after(x){this.afterNode=x},replaceChildren(...x){this.children=x},setAttribute(){}}}
async function until(done){const end=Date.now()+3000;while(!done()){if(Date.now()>end)throw Error('Expected asynchronous UI state not reached');await new Promise(r=>setTimeout(r,5));}}
const line={type:'LineString',coordinates:[[8,49],[8.01,49]]};
const project={id:'p',title:'Original A',impact:'Original text',sources:['https://example.test/'],provider:'Official',license:'attribution',checkedAt:'A',timeNote:'',bbox:[8,49,8.01,49]};
function snapshot(stamp,title){return{checkedAt:stamp,projects:[{...project,title}],sources:[{id:'one',name:'Official',license:'attribution',coverage:'partial'}],geometryFiles:{one:'one.json.gz'},coverage:'partial'}}
(async()=>{
 const anchor=node('map');let timer,paths=0,current='A',fail=false,hold,gate,metadataReady;
 const layer={addTo(){return this},clearLayers(){paths=0}};
 const registry={municipalities:[{name:'Town',ags:'1',lat:55,lon:15}],license:'public',coordinateNote:'View only'};
 const ctx={window:{ConstructionModel:M,DecompressionStream,securityMap:{getBounds:()=>({intersects:()=>true}),on(){},fitBounds(){}}},L:{layerGroup:()=>layer,geoJSON(){return{bindPopup(){return this},addTo(){paths++}}}},URL,Date,Response,DecompressionStream,document:{hidden:false,createElement:node,createTextNode:text=>({textContent:text}),getElementById:()=>anchor},setInterval:fn=>{timer=fn},fetch:async url=>{
  if(url.endsWith('status.json'))return{ok:true,json:async()=>({checkedAt:current})};
  if(hold)await gate;
  let d=url.endsWith('index.json.gz')?snapshot(current,'Original '+current):url.endsWith('cities.json.gz')?registry:{checkedAt:fail?'mismatch':current,geometries:{p:line}};
  return new Response(z.gzipSync(JSON.stringify(d)));
 }};
 // Hold the first metadata response: controls cannot trigger a half-loaded state.
 hold=true;gate=new Promise(r=>metadataReady=r);vm.runInNewContext(code,ctx);
 const panel=anchor.afterNode,status=panel.children[1],toggle=panel.children[2].children[0],city=panel.children[3],source=panel.children[6],list=panel.children[10],sources=panel.children[12];
 a.equal(toggle.disabled,true);a.equal(city.disabled,true);hold=false;metadataReady();await until(()=>toggle.disabled===false);
 a.equal(toggle.disabled,false);a.match(status.textContent,/Quellenprüfung A/);a.equal(list.children[0].children[0].textContent,'Original A');
 toggle.checked=true;await toggle.onchange();a.equal(paths,1);
 const sourceCount=sources.children.length;
 // Metadata B arrives, but one geometry has an old timestamp. All of A must survive.
 current='B';fail=true;timer();await until(()=>status.textContent.includes('letzter geprüfter Stand bleibt erhalten')&&toggle.disabled===false);
 a.equal(paths,1);a.equal(list.children[0].children[0].textContent,'Original A');a.match(status.textContent,/Quellenprüfung A/);a.match(status.textContent,/letzter geprüfter Stand bleibt erhalten/);a.equal(toggle.checked,true);a.equal(toggle.disabled,false);a.equal(sources.children.length,sourceCount);
 // A valid B replaces A atomically; source attribution must not accumulate.
 fail=false;timer();await until(()=>status.textContent.includes('Quellenprüfung B')&&toggle.disabled===false);a.equal(paths,1);a.equal(list.children[0].children[0].textContent,'Original B');a.match(status.textContent,/Quellenprüfung B/);a.equal(sources.children.length,sourceCount);
 // Clearing a city while its asynchronous geometry choice waits must win.
 toggle.checked=false;toggle.onchange();current='C';timer();await until(()=>status.textContent.includes('Quellenprüfung C')&&toggle.disabled===false);
 hold=true;gate=new Promise(r=>metadataReady=r);city.value='Town (1)';const pendingCity=city.onchange();city.value='';await city.onchange();hold=false;metadataReady();await pendingCity;a.match(status.textContent,/1 passende/);a.doesNotMatch(status.textContent,/Town/);
 console.log('PASS construction UI: initial load gate, atomic geometry-failure retention, successful replacement, bounded attribution, and stale city choice cancellation');
})().catch(e=>{console.error(e);process.exitCode=1});
