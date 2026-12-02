const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const {stripTypeScriptTypes}=require('node:module');
(async()=>{
 let handler,removed=false,wrote=false,existing=null;
 const builder=()=>({select(){return this},eq(){return this},delete(){removed=true;return this},upsert(){wrote=true;return this},maybeSingle:async()=>({data:existing,error:null}),then(resolve){return Promise.resolve({error:null}).then(resolve)}});
 let code=fs.readFileSync('supabase/functions/security-push/index.ts','utf8').replace(/^import .*;\n/gm,'');
 code=stripTypeScriptTypes(code);
 const sandbox={Deno:{env:{get:k=>k==='DISPATCH_SECRET'?'fixture-dispatch':'fixture'},serve:h=>handler=h},createClient:()=>({from:()=>builder()}),webpush:{setVapidDetails(){}},URL,Response,Request,Date,Intl,AbortSignal,console};
 vm.runInNewContext(code,sandbox);
 const sub={endpoint:'https://fcm.googleapis.com/fcm/send/fixture',keys:{p256dh:'A'.repeat(87),auth:'B'.repeat(22)}};
 const request=async body=>handler(new Request('https://fixture.test',{method:'POST',headers:{'content-type':'application/json','origin':'https://cybersecuritych8000.github.io'},body:JSON.stringify(body)}));
 assert.equal((await request({action:'subscribe',subscription:{...sub,endpoint:'https://127.0.0.1/internal'}})).status,400);assert.equal(wrote,false);
 assert.equal((await request({action:'unsubscribe',endpoint:sub.endpoint})).status,400);assert.equal(removed,false);
 existing={auth_secret:'owner-secret',p256dh:sub.keys.p256dh};assert.equal((await request({action:'unsubscribe',subscription:sub})).status,403);assert.equal(removed,false);
 existing=null;assert.equal((await request({action:'subscribe',subscription:sub})).status,200);assert.equal(wrote,true);
 existing={auth_secret:sub.keys.auth,p256dh:sub.keys.p256dh};assert.equal((await request({action:'unsubscribe',subscription:sub})).status,200);assert.equal(removed,true);
 assert.equal((await request({action:'dispatch'})).status,401);
 console.log('PASS push host validation, ownership checks, safe subscribe/unsubscribe and dispatch authentication; fixture DB only');
})().catch(e=>{console.error(e);process.exit(1)});
