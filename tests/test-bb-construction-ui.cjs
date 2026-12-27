const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict'),z=require('node:zlib');
function n(tag,text){return{tag,textContent:text||'',value:'',children:[],append(...x){this.children.push(...x)},prepend(x){this.children.unshift(x)},after(x){this.afterNode=x},replaceChildren(...x){this.children=x},setAttribute(){}}}
const fixtureBytes=fs.readFileSync('traffic/construction/bb-current.json.gz');
const original=JSON.parse(z.gunzipSync(fixtureBytes)),originalText=JSON.stringify(original);
const retrieved=Date.parse(original.retrievedAt);
let clock=retrieved+10*60000;
// Freeze only the isolated test clock. Never change the actual source snapshot.
class TestDate extends Date {
 constructor(...args){super(...(args.length?args:[clock]))}
 static now(){return clock}
}
const anchor=n('div'),timers=[],events={};let data=original,bad=false,paths=0,archivedResponse=false;
const ctx={window:{securityMap:{},DecompressionStream},document:{hidden:false,createElement:n,createTextNode:s=>n('text',s),getElementById:()=>anchor},navigator:{onLine:true},L:{layerGroup:()=>({addTo(){return this},clearLayers(){paths=0}}),geoJSON:()=>({bindPopup(){return this},addTo(){paths++}})},Date:TestDate,Set,Object,Number,AbortController,Response,DecompressionStream,setTimeout,clearTimeout,setInterval:f=>timers.push(f),addEventListener:(k,f)=>events[k]=f,fetch:async()=>new Response(z.gzipSync(JSON.stringify(bad?{}:data)),{headers:archivedResponse?{'X-SOC-Archive':'1'}:{}})};
async function tick(){await new Promise(r=>setTimeout(r,40))}
(async()=>{
 vm.runInNewContext(fs.readFileSync('bb-construction.js','utf8'),ctx);await tick();
 const p=anchor.afterNode,s=p.children[2],toggle=p.children[3].children[0],search=p.children[4];
 a.match(s.textContent,/Geprüfter Brandenburg-Abruf/);
 toggle.checked=true;toggle.onchange();a.ok(paths>0&&paths<=300);const before=paths;
 for(const [minutes,archive] of [[59,false],[60,true],[74,true],[1440,true],[10080,true]]){
  clock=retrieved+minutes*60000;toggle.onchange();
  a.equal(s.textContent.startsWith('Archivstand'),archive,'actual snapshot aging at '+minutes+' minutes');
  a.ok(s.textContent.includes('Abrufalter '+minutes+' Min.'));
 }
 clock=retrieved+10*60000;toggle.onchange();a.match(s.textContent,/Geprüfter Brandenburg-Abruf/);
 bad=true;timers[0]();await tick();a.match(s.textContent,/Archivstand/);a.match(s.textContent,/fehlgeschlagen/);a.equal(paths,before);
 search.value='no-such-road';search.oninput();a.equal(paths,0);search.value='';
 ctx.navigator.onLine=false;events.offline();a.match(s.textContent,/Archivstand/);
 bad=false;ctx.navigator.onLine=true;await events.online();a.doesNotMatch(s.textContent,/fehlgeschlagen/);
 data=JSON.parse(originalText);data.data.numberMatched++;await events.online();a.match(s.textContent,/Archivstand/);a.equal(paths,before);
 data=original;await events.online();a.doesNotMatch(s.textContent,/fehlgeschlagen/);
 archivedResponse=true;await events.online();a.match(s.textContent,/Archivstand/);a.equal(paths,before);
 archivedResponse=false;await events.online();a.match(s.textContent,/Geprüfter Brandenburg-Abruf/);
 a.equal(JSON.stringify(original),originalText,'original retrieval and source clocks must remain unchanged');
 a.deepEqual(fs.readFileSync('traffic/construction/bb-current.json.gz'),fixtureBytes,'production fixture must never be retimed');
 console.log('PASS BB UI: fixed test clock; real unchanged snapshot; 59/60/74-minute, day/week archive boundaries; malformed/partial/offline/header retention and recovery');
})().catch(e=>{console.error(e);process.exitCode=1});
