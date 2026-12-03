const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict'),z=require('node:zlib'),M=require('../route-archive-model.js');
const code=fs.readFileSync('route-archive.js','utf8'),original=JSON.parse(z.gunzipSync(fs.readFileSync('traffic/route-archive.json.gz')));
function node(tag,text){return{tag,children:[],textContent:text||'',value:'',checked:false,attrs:{},dataset:{},append(...x){this.children.push(...x)},after(x){this.afterNode=x},replaceChildren(...x){this.children=x},setAttribute(k,v){this.attrs[k]=v}}}
const tick=()=>new Promise(r=>setImmediate(r));async function settle(){for(let i=0;i<30;i++)await tick()}
function text(n){return n.textContent+' '+n.children.map(text).join(' ')}
(async()=>{
 const anchor=node('map');let response=original,drawn=[],bounds=0;
 const layer={addTo(){return this},clearLayers(){drawn=[]}};
 const ctx={window:{RouteArchiveModel:M,DecompressionStream,securityMap:{fitBounds(){bounds++}}},L:{layerGroup:()=>layer,geoJSON(f){return{bindPopup(){return this},addTo(){drawn.push(f)},getBounds(){return{isValid:()=>true}}}},circleMarker(co){return{bindPopup(){return this},addTo(){drawn.push({point:co})}}}},URL,Date,JSON,Response,DecompressionStream,document:{getElementById:()=>anchor,createElement:node},fetch:async()=>{if(response instanceof Error)throw response;return new Response(z.gzipSync(JSON.stringify(response)))}};
 vm.runInNewContext(code,ctx);const box=anchor.afterNode.children[0],status=box.children[2],toggle=box.children[3].children[0],phase=box.children[4].children[0],line=box.children[5].children[0],variant=box.children[6].children[0],stops=box.children[7].children[0],fit=box.children[8],reload=box.children[9],content=box.children[10];
 a.equal(toggle.disabled,true);await reload.onclick();a.equal(toggle.disabled,false);a.equal(toggle.checked,false);a.equal(drawn.length,0);a.equal(phase.value,'c');a.equal(line.value,'31');a.match(text(box),/ARCHIV/);
 line.value='S4';line.onchange();toggle.checked=true;toggle.onchange();const f=M.features(M.selection(original,'S4','c'));a.equal(drawn.length,f.routes.length+f.detours.length);a.match(text(content),/fehlende Anschluss- oder Wendestücke/);a.doesNotMatch(text(content),/Gleisweg über Tivoli und Kronenplatz verwenden/);
 variant.value=original.lines.find(l=>l.id==='S4').phases.c.variants[0].id;variant.onchange();a.ok(drawn.length>0);toggle.checked=false;toggle.onchange();fit.onclick();a.equal(bounds,1);a.equal(toggle.checked,true);
 line.value='31';line.onchange();stops.checked=true;stops.onchange();a.ok(drawn.some(x=>x.point));const before=JSON.stringify(drawn),oldText=text(content);
 response=structuredClone(original);response.lines[0].phases.pre.variants[0].geometry[0][0]=[8,999];await reload.onclick();a.equal(JSON.stringify(drawn),before);a.equal(text(content),oldText);a.match(status.textContent,/letzter geprüfter Stand bleibt erhalten/);
 response=new Error('offline');await reload.onclick();a.equal(JSON.stringify(drawn),before);a.match(status.textContent,/letzter geprüfter Stand/);
 toggle.checked=false;toggle.onchange();a.equal(drawn.length,0);a.match(status.textContent,/Archivabruf fehlgeschlagen/);
 response=original;await reload.onclick();a.equal(line.value,'31');a.equal(phase.value,'c');a.doesNotMatch(status.textContent,/fehlgeschlagen/);
 line.value='14X';line.onchange();phase.value='b';phase.onchange();a.match(text(content),/Herbstferien/);
 a.equal(fs.readFileSync('index.html','utf8').includes('route-archive.js'),true);a.equal(fs.readFileSync('lage.html','utf8').includes('route-archive.js'),true);
 console.log('PASS actual route archive UI: initial disabled/default off, phase/line/direction filters, exact route/stop map adapter, fit, incomplete geometry warning, malformed/offline retention, recovery, school restriction and both views');
})().catch(e=>{console.error(e);process.exitCode=1});
