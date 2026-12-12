const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('nina-national.js','utf8');
for(const page of ['index.html','lage.html'])assert.match(fs.readFileSync(page,'utf8'),/<script src="\.\/nina-national\.js"><\/script>/);
const freshTime=new Date().toISOString(),detailTime='2026-12-11T08:27:00+01:00';
function node(tag){return {tag,children:[],textContent:'',append(...x){this.children.push(...x)},after(x){this.afterNode=x},replaceChildren(...x){this.children=x},setAttribute(){}}}
const tick=()=>new Promise(r=>setImmediate(r));
async function setup(first){
 const anchor=node('map');let response=first,timer,clears=0,polygons=0,attached=true;
 const layer={addTo(){attached=true;return this},remove(){attached=false},clearLayers(){clears++;polygons=0}};
 const ctx={document:{hidden:false,createElement:node,createTextNode:text=>({textContent:text}),getElementById:()=>anchor},map:{},L:{layerGroup:()=>layer,geoJSON(){return{bindPopup(){return this},addTo(){polygons++}}}},Date,setInterval:fn=>{timer=fn},fetch:async()=>{if(response instanceof Error)throw response;return{ok:true,json:async()=>response}}};
 vm.runInNewContext(code,ctx);await tick();
 return{panel:anchor.afterNode,layer,get clears(){return clears},get polygons(){return polygons},get attached(){return attached},async refresh(value){response=value;timer();await tick()}};
}
(async()=>{
 const fresh={updated_at:freshTime,scope:'five channels',channels:{lhp:{count:7,retrievedAt:detailTime}},license:'attribution',items:[{title:'<script>unsafe</script>',sourceTime:'original-source',retrievedAt:detailTime,description:'Original text',area:['Region'],geometry:{type:'FeatureCollection',features:[]},url:'https://warnung.bund.de/api31/warnings/test.json'}]};
 const ui=await setup(fresh),status=ui.panel.children[1],toggle=ui.panel.children[2].children[0],list=ui.panel.children[3];
 assert.match(status.textContent,/LHP: 7 Indexeinträge, Abruf/);assert.equal(list.children.length,1);assert.equal(ui.polygons,1);assert.equal(list.children[0].children[0].textContent,'<script>unsafe</script>');
 assert.match(list.children[0].children[1].textContent,/original-source/);assert.ok(list.children[0].children[1].textContent.includes(new Date(detailTime).toLocaleString('de-DE')));
 const original=list.children[0],clearCount=ui.clears;
 await ui.refresh(new Error('offline'));assert.equal(list.children[0],original);assert.equal(ui.clears,clearCount);assert.equal(ui.polygons,1);assert.match(status.textContent,/Letzter geprüfter Stand vom/);assert.match(status.textContent,/keine aktuelle Bestätigung/);
 await ui.refresh({...fresh,updated_at:'stale'});assert.equal(list.children[0],original);assert.equal(ui.clears,clearCount);
 await ui.refresh({updated_at:freshTime,items:null});assert.equal(list.children[0],original);
 toggle.checked=false;toggle.onchange();assert.equal(ui.attached,false);toggle.checked=true;toggle.onchange();assert.equal(ui.attached,true);
 await ui.refresh({...fresh,items:[]});assert.equal(list.children.length,0);assert.equal(ui.polygons,0);assert.match(status.textContent,/0 veröffentlichte Hinweise/);
 const missing=await setup(new Error('offline'));assert.equal(missing.panel.children[3].children.length,0);assert.match(missing.panel.children[1].textContent,/Keine Entwarnung/);
 console.log('PASS NINA UI: transient failure/stale/malformed refresh retains verified content and geometry with explicit age warning; genuine empty snapshot replaces it; toggle and text rendering');
})().catch(e=>{console.error(e);process.exitCode=1});
