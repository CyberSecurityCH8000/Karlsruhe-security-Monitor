const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=[...fs.readFileSync('lage.html','utf8').matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes("panel.id='soc-cisa-panel'"));
assert.ok(script,'actual CISA panel exists');
async function render(zone){
 const previousZone=process.env.TZ;process.env.TZ=zone;
 try{
  const elements=[];const createElement=tag=>{const el={tag,children:[],textContent:'',append(...children){this.children.push(...children)},replaceChildren(...children){this.children=children},setAttribute(){},after(){}};elements.push(el);return el};
  const source='2026-12-29T17:48:43.0698Z',retrieved='2026-12-29T18:55:56.924595Z';
  const values=['2026-12-29','2024-02-29','2026-02-29','2026-13-01','2026-12-29T01:00:00Z',null];
  const payload={dateReleased:source,updated_at:retrieved,vulnerabilities:values.map((dateAdded,i)=>({cveID:'TEST-'+i,dateAdded}))};
  const original=JSON.stringify(payload);
  vm.runInNewContext(script,{document:{createElement,createTextNode:textContent=>({textContent}),getElementById:()=>({after(){}})},fetch:async()=>({ok:true,json:async()=>payload}),current:()=>true,date:value=>'REAL-CLOCK '+value,Date,setInterval:()=>{}});
  await new Promise(resolve=>setImmediate(resolve));
  const panel=elements.find(e=>e.id==='soc-cisa-panel'),list=panel.children.find(e=>e.tag==='ul');
  assert.equal(list.children.length,6);
  const rows=Object.fromEntries(list.children.map(li=>[li.children[0].textContent,li.children[2].textContent]));
  assert.equal(rows['TEST-0'],'Aufgenommen: 29.12.2026 (Uhrzeit nicht mitgeliefert)');
  assert.equal(rows['TEST-1'],'Aufgenommen: 29.02.2024 (Uhrzeit nicht mitgeliefert)');
  for(const key of ['TEST-2','TEST-3','TEST-4','TEST-5'])assert.equal(rows[key],'Aufgenommen: unbekannt (Uhrzeit nicht mitgeliefert)');
  assert.ok(panel.children.find(e=>e.tag==='p').textContent.includes('REAL-CLOCK '+source),'actual catalog release retains clock');
  assert.ok(panel.children.find(e=>e.tag==='p').textContent.includes(new Date(retrieved).toLocaleString('de-DE')),'actual retrieval retains clock');
  assert.equal(JSON.stringify(payload),original,'source payload unchanged');
 }finally{if(previousZone===undefined)delete process.env.TZ;else process.env.TZ=previousZone}
}
(async()=>{for(const zone of ['Europe/Berlin','America/Los_Angeles','Pacific/Kiritimati'])await render(zone);console.log('PASS CISA actual panel: date-only metadata, invalid/missing dates, leap day, three timezones, real source/retrieval clocks and unchanged payload')})().catch(err=>{console.error(err);process.exitCode=1});
