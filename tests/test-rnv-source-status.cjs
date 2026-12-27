const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict');
const code=fs.readFileSync('mannheim-verkehr.js','utf8');
function node(tag,text){return{tag,textContent:text||'',children:[],dataset:{},append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},querySelectorAll(){return[]}}}
const data=JSON.parse(fs.readFileSync('traffic/rnv-notices.json'));
const ctx={Date,Number,Set,URL,navigator:{onLine:true},noticeData:data,noticeFailed:false,noticeList:node('div'),noticeToggle:{checked:true},noticeStatus:node('p'),el:node,link:(text,url)=>({...node('a',text),href:url})};
vm.createContext(ctx);vm.runInContext(code.slice(code.indexOf('function noticeDay('),code.indexOf('async function refreshNotices(')),ctx);
a.equal(ctx.validNotices(data),true);ctx.renderNotices();a.match(ctx.noticeStatus.textContent,/Archivstand/);a.match(ctx.noticeStatus.textContent,/Historischer Originalabruf gestört/);a.doesNotMatch(ctx.noticeStatus.textContent,/aktuelle Originalquellen gestört/);
const failed=data.items.find(x=>x.sourceStatus==='error');a.equal(failed.checkedAt,'2026-12-20T01:02:50.733614+00:00');
const card=ctx.noticeList.children.find(x=>x.dataset.id===failed.id);a.ok(card.children.some(x=>x.textContent.includes('HTTP 404')));a.ok(card.children.some(x=>x.textContent.includes('20.12.2026')));a.match(card.children[0].textContent,/Vergangenes Planfenster/);
const hd=data.items.find(x=>x.id==='rnv-feiertage-2026-hd');a.ok(hd.details.some(x=>x.includes('00:30')));a.equal(hd.publicationTime,null);a.equal(hd.gps,false);a.equal(hd.geometry,null);
const bad=structuredClone(data);bad.items[0].sourceStatus='green';a.equal(ctx.validNotices(bad),false);bad.items[0].sourceStatus='ok';bad.items[0].sourceCheckedAt='not-a-date';a.equal(ctx.validNotices(bad),false);
const recovered=structuredClone(data);recovered.partial=false;recovered.items=recovered.items.filter(x=>x.sourceStatus==='ok');ctx.noticeData=recovered;ctx.renderNotices();a.match(ctx.noticeStatus.textContent,/Geprüfter Hinweisstand/);a.doesNotMatch(ctx.noticeStatus.textContent,/Originalquellen gestört/);
const currentFailure=structuredClone(data);currentFailure.items[0].sourceStatus='error';currentFailure.items[0].sourceCheckedAt=new Date().toISOString();currentFailure.items[0].sourceError='HTTP 503';ctx.noticeData=currentFailure;ctx.renderNotices();a.match(ctx.noticeStatus.textContent,/aktuelle Originalquellen gestört/);a.doesNotMatch(ctx.noticeStatus.textContent,/nur Hinweise mit vergangenem Planfenster betroffen/);a.match(ctx.noticeStatus.textContent,/Archivstand/);
ctx.navigator.onLine=false;ctx.renderNotices();a.match(ctx.noticeStatus.textContent,/Archivstand/);
console.log('PASS rnv: partial source failure remains archive, failed original and previous success times visible, expired plan not reopening proof, recovered/offline status, invalid metadata rejected, M4 correction with unknown publication time retained');
