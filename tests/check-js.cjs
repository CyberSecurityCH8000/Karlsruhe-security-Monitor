const fs=require('fs'),vm=require('vm');let n=0;
for(const f of ['index.html','lage.html'])for(const m of fs.readFileSync(f,'utf8').matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)){new vm.Script(m[1],{filename:f});n++}
for(const f of ['sw.js','monitor-status.js','device-location.js','nina-national.js','kvv-panel.js','traffic-alerts.js','construction-model.js','construction-layer.js'])new vm.Script(fs.readFileSync(f,'utf8'),{filename:f});
console.log(`PASS ${n} inline scripts + service worker/status syntax`);
