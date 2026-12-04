import { handleKvvSubscription } from "./kvv-subscriptions.mjs";
import { checkKvvReadiness } from "./kvv-events.mjs";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import webpush from "npm:web-push@3.6.7";
const cors={"Access-Control-Allow-Origin":"https://cybersecuritych8000.github.io","Access-Control-Allow-Headers":"content-type","Access-Control-Allow-Methods":"GET,POST,OPTIONS"};
const PUB="BN2cBOlM5zx1JHx0oKqbujb7D8fG47khMRpePRMwBjG3b17bdOdYMR_jxcpwFsJsf5Av_XbfVXLvDISUOz9D48A";
const PRIV=Deno.env.get("VAPID_PRIVATE_KEY")!;
webpush.setVapidDetails("mailto:security-monitor@example.invalid",PUB,PRIV);
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const respond=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"content-type":"application/json","cache-control":"no-store"}});

const newsRoot="https://cybersecuritych8000.github.io/Karlsruhe-security-Monitor/";
const newsDates=new Set(["2026-12-05","2026-12-15","2026-12-20"]);
const pushHosts=new Set(["fcm.googleapis.com","updates.push.services.mozilla.com","web.push.apple.com","wns2-ams1p.notify.windows.com","push.services.mozilla.com"]);
const newsTable="julia_news_push_subscriptions";
function parseNewsSub(sub:any){
 if(typeof sub?.endpoint!=="string"||sub.endpoint.length>1800||
   !/^[A-Za-z0-9_-]{87}$/.test(sub.keys?.p256dh??"")||
   !/^[A-Za-z0-9_-]{22}$/.test(sub.keys?.auth??""))return null;
 try {
  const url=new URL(sub.endpoint);
  if(url.protocol!=="https:"||url.username||url.password||url.port||
   !pushHosts.has(url.hostname))return null;
  return {endpoint:sub.endpoint,p256dh:sub.keys.p256dh,auth_secret:sub.keys.auth};
 } catch { return null; }
}
async function dispatchJuliaNews(){
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 if(!newsDates.has(today))return;
 const options={signal:AbortSignal.timeout(5000),cache:"no-store" as RequestCache};
 const release=await fetch(newsRoot+"julia-news.json",options);
 if(!release.ok)return;
 const {edition,publishedAt}=await release.json();
 const published=Date.parse(publishedAt);
 if(edition!==today||!Number.isFinite(published)||published>Date.now()||Date.now()-published>86400000)return;
 const file="medien/julia-ausgabe-"+edition+".mp4";
 const [page,media]=await Promise.all([fetch(newsRoot+"lage.html",options),fetch(newsRoot+file,{...options,method:"HEAD"})]);
 if(!page.ok||!media.ok||!media.headers.get("content-type")?.includes("video/mp4")||
   !(await page.text()).includes('src="./'+file+'"'))return;
 const {data,error}=await db.from(newsTable).select("endpoint,p256dh,auth_secret")
  .or("last_sent.is.null,last_sent.lt."+edition).limit(100);
 if(error)throw new Error("Julia subscriptions unavailable");
 const payload=JSON.stringify({kind:"julia-news",edition,title:"Karlsruhe Security News",body:"Julias neue Nachrichtenausgabe ist jetzt online."});
 for(const sub of data||[]){
  if(!parseNewsSub({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth_secret}}))continue;
  try {
   await webpush.sendNotification({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth_secret}},payload,{TTL:3600,timeout:5000,topic:edition});
   await db.from(newsTable).update({last_sent:edition}).eq("endpoint",sub.endpoint);
  } catch(e) {
   if([404,410].includes(Number((e as any).statusCode)))await db.from(newsTable).delete().eq("endpoint",sub.endpoint);
  }
 }
}

Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 const url=new URL(req.url);
 if(req.method==="GET")return respond({ready:true,vapidPublicKey:PUB,kvvReady:false,kvvDryRun:true,kvvStoragePreparation:true});
 if(req.method!=="POST")return respond({error:"Method not allowed"},405);
 const origin=req.headers.get("origin");
 if(origin&&origin!=="https://cybersecuritych8000.github.io")return respond({error:"Origin not allowed"},403);
 const body=await req.json().catch(()=>null);
 if(!body||typeof body!=="object")return respond({error:"Invalid JSON"},400);
 if(body.action==="subscribe-kvv"||body.action==="unsubscribe-kvv"){
  const checked=await handleKvvSubscription(body,{db,parseSub:parseNewsSub});
  return respond(checked.body,checked.status);
 }
 if(body.action==="subscribe-news"||body.action==="unsubscribe-news"){
  const sub=parseNewsSub(body.subscription);
  if(!sub)return respond({error:"Invalid subscription"},400);
  const existing=await db.from(newsTable).select("auth_secret").eq("endpoint",sub.endpoint).maybeSingle();
  if(existing.error)return respond({error:"Subscription unavailable"},503);
  if(existing.data&&existing.data.auth_secret!==sub.auth_secret)return respond({error:"Invalid subscription"},403);
  if(body.action==="unsubscribe-news"){
   const {error}=await db.from(newsTable).delete().eq("endpoint",sub.endpoint).eq("auth_secret",sub.auth_secret);
   return respond(error?{error:"Could not unsubscribe"}:{subscribed:false},error?503:200);
  }
  if(existing.data)return respond({subscribed:true});
  const {error}=await db.from(newsTable).insert(sub);
  return respond(error?{error:"Could not subscribe"}:{subscribed:true},error?503:200);
 }
 if(body.action==="subscribe"||body.action==="unsubscribe"){
  const sub=parseNewsSub(body.subscription);
  if(!sub)return respond({error:"Invalid subscription"},400);
  const existing=await db.from("push_subscriptions").select("auth_secret,p256dh").eq("endpoint",sub.endpoint).maybeSingle();
  if(existing.error)return respond({error:"Subscription unavailable"},503);
  if(existing.data&&(existing.data.auth_secret!==sub.auth_secret||existing.data.p256dh!==sub.p256dh))return respond({error:"Invalid subscription"},403);
  if(body.action==="unsubscribe"){
   const {error}=await db.from("push_subscriptions").delete().eq("endpoint",sub.endpoint).eq("auth_secret",sub.auth_secret);
   return respond(error?{error:"Unsubscribe failed"}:{unsubscribed:true},error?503:200);
  }
  const region=typeof body.region==="string"?body.region:"de";
  if(!/^(de|bw|by|be|bb|hb|hh|he|mv|ni|nw|rp|sl|sn|st|sh|th)$/.test(region))return respond({error:"Invalid region"},400);
  const {error}=await db.from("push_subscriptions").upsert({...sub,region,updated_at:new Date().toISOString()},{onConflict:"endpoint"});
  return respond(error?{error:"Subscription failed"}:{subscribed:true},error?503:200);
 }
 if(body.action==="dispatch"||body.action==="test"||body.action==="check-kvv"){
  if(req.headers.get("x-dispatch-secret")!==Deno.env.get("DISPATCH_SECRET"))return respond({error:"Unauthorized"},401);
  if(body.action==="check-kvv"){
   try{return respond(await checkKvvReadiness())}
   catch{return respond({error:"KVV source check unavailable; no state changed",mode:"dry-run",sent:0,storageWrites:0},503)}
  }
  if(body.action==="test"){
   const {data:subs,error}=await db.from("push_subscriptions").select("id,endpoint,p256dh,auth_secret").limit(5);
   if(error)return respond({error:"DB unavailable"},503);
   let sent=0,failed=0;
   for(const s of subs||[]){try{await webpush.sendNotification({endpoint:s.endpoint,keys:{p256dh:s.p256dh,auth:s.auth_secret}},JSON.stringify({title:"Sicherheitsmonitor – Server-Push-Test",body:"Dies ist eine Testnachricht vom Supabase-Server. Keine echte Gefahrenmeldung.",url:"./lage.html"}),{TTL:120});sent++}catch(e){failed++}}
   return respond({registered:subs?.length||0,sent,failed});
  }
  EdgeRuntime.waitUntil(dispatchJuliaNews().catch(()=>console.error("Julia news push failed")));
  // No user supplied warning content: only a fixed, authoritative DWD feed is accepted.
  const feed=await fetch("https://www.dwd.de/DWD/warnungen/warnapp/json/warnings.json",{headers:{"user-agent":"DeutschlandSicherheitsmonitor/1.0"}});
  if(!feed.ok)return respond({error:"DWD unavailable"},503);
  let raw=await feed.text();raw=raw.trim().replace(/^warnWetter\.loadWarnings\(/,"").replace(/\);?$/,"");
  const parsed=JSON.parse(raw);
  if(!parsed||typeof parsed.warnings!=="object")return respond({error:"Invalid DWD feed"},503);
  const now=Date.now(), warnings=Object.values(parsed.warnings).flat().filter((w:any)=>w&&typeof w==="object"&&Number(w.end)>now&&Number(w.start)<now+3600000&&Number(w.level)>=3).slice(0,200);
  const {data:subs,error}=await db.from("push_subscriptions").select("id,endpoint,p256dh,auth_secret,region").limit(1000);
  if(error)return respond({error:"DB unavailable"},503);
  let sent=0,failed=0;
  for(const w of warnings){
   const eventKey=["dwd",w.id||w.regionName||"",w.start,w.end,w.level].join(":").slice(0,500);
   for(const s of subs||[]){
    if(!parseNewsSub({endpoint:s.endpoint,keys:{p256dh:s.p256dh,auth:s.auth_secret}}))continue;
    // DWD regions are districts; nationwide subscriptions receive all warnings.
    if(s.region!=="de")continue;
    const {data:existing}=await db.from("push_delivery_log").select("id").eq("event_key",eventKey).eq("subscription_id",s.id).limit(1);
    if(existing?.length)continue;
    const payload=JSON.stringify({title:"Amtliche DWD-Unwetterwarnung",body:String(w.headline||"Neue Wetterwarnung").slice(0,180),url:"./lage.html"});
    try{
     await webpush.sendNotification({endpoint:s.endpoint,keys:{p256dh:s.p256dh,auth:s.auth_secret}},payload,{TTL:3600});
     await db.from("push_delivery_log").insert({event_key:eventKey,subscription_id:s.id,status:"sent"});
     sent++;
    }catch(e){failed++;if([404,410].includes(Number((e as any).statusCode)))await db.from("push_subscriptions").delete().eq("id",s.id)}
   }
  }
  return respond({checked:warnings.length,subscribers:subs?.length||0,sent,failed});
 }
 return respond({error:"Unknown action"},400);
});
