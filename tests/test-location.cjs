const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const elements=Object.fromEntries(['deviceLocationStatus','clearDevice','locateDevice'].map(x=>[x,{}]));
const callbacks=[];let markers=0,removed=0,views=0;
const sandbox={isSecureContext:true,document:{getElementById:id=>elements[id]},navigator:{geolocation:{getCurrentPosition:(ok,err,opts)=>{assert.equal(opts.maximumAge,0);assert.equal(opts.timeout,15000);callbacks.push({ok,err})}}},map:{setView(){views++}},L:{marker(){markers++;return{bindPopup(){return this}}},circle:()=>({}),layerGroup:()=>({addTo(){return this},remove(){removed++}})}};
vm.runInNewContext(fs.readFileSync('device-location.js','utf8'),sandbox);
assert.equal(callbacks.length,0); // No permission request without user click.
elements.locateDevice.onclick();elements.clearDevice.onclick();callbacks[0].ok({coords:{latitude:49,longitude:8,accuracy:10}});assert.equal(markers,0);
elements.locateDevice.onclick();elements.locateDevice.onclick();callbacks[1].ok({coords:{latitude:49,longitude:8,accuracy:10}});assert.equal(markers,0);
callbacks[2].ok({coords:{latitude:49,longitude:8,accuracy:10}});assert.equal(markers,1);assert.equal(views,1);
elements.clearDevice.onclick();assert.equal(removed,1);
elements.locateDevice.onclick();callbacks[3].ok({coords:{latitude:999,longitude:8,accuracy:-1}});assert.equal(markers,1);assert.match(elements.deviceLocationStatus.textContent,/Ungültige/);
elements.locateDevice.onclick();callbacks[4].err();assert.match(elements.deviceLocationStatus.textContent,/verweigert/);
sandbox.isSecureContext=false;elements.locateDevice.onclick();assert.equal(callbacks.length,5);
console.log('PASS GPS: click-only, cancellation, race handling, validation, errors, secure context; synthetic device callbacks, no hardware claim');
