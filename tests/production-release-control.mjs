import assert from 'node:assert/strict';
import {configureProductionRelease,inspectProductionReleaseSettings} from '../v27-secrets.js';
import {checkoutReleaseState} from '../checkout-environment.js';
const store={domain:'fixture.myshopify.com',enabled:true,whop_profile:'fixture'};
const profile={enabled:true,sandbox:false,account_id:'biz_Fixture',product_id:'prod_Fixture',webhook_secret:'fixture'};
const env={CLOUDFLARE_ACCOUNT_ID:'4fb098ca6faefc298da361917385a1be',CLOUDFLARE_MANAGEMENT_TOKEN:'t'.repeat(40),WHOP_ORDER_QUEUE:{send(){throw Error('no queue writes');}}};
const base={store_id:'store_01',enabled:true,confirm:store.domain,merchant_attestation:true,approval_reference:'fixture-only'};
let calls=[],patched;
const fake=async(url,options)=>{
 calls.push(options.method);
 assert.match(url,/\/workers\/scripts\/whop-to-shopify\/settings$/);
 if(options.method==='GET')return Response.json({success:true,result:{bindings:[{name:'ADMIN_TOKEN',type:'secret_text'},{name:'WHOP_ORDER_QUEUE',type:'queue'},...(patched||[]).filter(b=>b.type==='plain_text')]}});
 assert.equal(options.method,'PATCH');
 patched=JSON.parse(await options.body.get('settings').text()).bindings;
 return Response.json({success:true});
};
for(const body of [{...base,merchant_attestation:false},{...base,approval_reference:''},{...base,confirm:'wrong'}]){
 assert.notEqual((await configureProductionRelease(env,{store,profile,body},fake)).status,200);
}
assert.equal(calls.length,0);
const result=await configureProductionRelease(env,{store,profile,body:base},fake);
assert.equal(result.status,200);assert.equal(result.result.formal_payment_authorization,'not_verified');
assert.equal(result.result.payment_attempted,false);
assert.deepEqual(calls,['GET','PATCH','GET']);
assert.equal(result.result.configuration_persistence_verified,true);
assert.deepEqual(patched.filter(b=>b.type==='inherit'),[{name:'ADMIN_TOKEN',type:'inherit'},{name:'WHOP_ORDER_QUEUE',type:'inherit'}]);
const release=Object.fromEntries(patched.filter(b=>b.type==='plain_text').map(b=>[b.name,b.text]));
assert.equal(checkoutReleaseState(profile,store,release).production_checkout_enabled,true);
assert.equal(checkoutReleaseState(profile,store,release).production_authorization_verified,false);
assert.equal(checkoutReleaseState(profile,{...store,domain:'other.myshopify.com'},release).production_checkout_enabled,false);
patched=undefined; // Simulate an out-of-date runtime snapshot.
const stale=await configureProductionRelease({...env,...release},{store,profile,body:{store_id:'store_01',enabled:false,confirm:store.domain}},fake);
assert.equal(stale.status,409);
console.log('PASS merchant release switch: explicit attestation, exact store binding, atomic settings update, no payment/order or platform-verification claim');

const leak='DO_NOT_EXPOSE_SECRET_FIXTURE';
const cases=[
 [async()=>{throw new DOMException(leak,'TimeoutError')},null,'CLOUDFLARE_REQUEST_TIMEOUT'],
 [async()=>{throw Error(leak)},null,'CLOUDFLARE_NETWORK_ERROR'],
 [async()=>new Response('',{status:302,headers:{Location:'https://example.com/'+leak}}),302,'CLOUDFLARE_UNEXPECTED_REDIRECT'],
 [async()=>new Response('<html>'+leak+'</html>',{status:502,headers:{'Content-Type':'text/html'}}),502,'CLOUDFLARE_RESPONSE_NOT_JSON'],
 [async()=>Response.json({success:false,errors:[{code:10000,message:leak}]},{status:401}),401,'CLOUDFLARE_TOKEN_AUTH_FAILED'],
 [async()=>Response.json({success:false,errors:[{code:10001,message:leak}]},{status:403}),403,'CLOUDFLARE_PERMISSION_DENIED'],
 [async()=>new Response(leak,{status:403}),403,'CLOUDFLARE_PERMISSION_DENIED'],
 [async()=>Response.json({success:false,errors:[]},{status:429}),429,'CLOUDFLARE_RATE_LIMIT']
];
for(const [upstream,http,reason] of cases){
 const methods=[];
 const f=async(url,options)=>{methods.push(options.method);return upstream();};
 const result=await inspectProductionReleaseSettings(env,f);
 assert.equal(result.result.cloudflare_http_status,http);
 assert.equal(result.result.reason,reason);
 assert.equal(result.result.cloudflare_stage,'settings_lookup');
 assert.equal(result.result.read_only,true);
 assert.equal(JSON.stringify(result).includes(leak),false);
 const release=await configureProductionRelease(env,{store,profile,body:base},f);
 assert.equal(release.result.reason,reason);
 assert.deepEqual(methods,['GET','GET']);
}
const unpersisted=await configureProductionRelease(env,{store,profile,body:base},async(url,opts)=>
 opts.method==='GET'?Response.json({success:true,result:{bindings:[{name:'ADMIN_TOKEN',type:'secret_text'}]}}):Response.json({success:true}));
assert.equal(unpersisted.status,503);
assert.equal(unpersisted.result.update_outcome_unconfirmed,true);
assert.equal((await inspectProductionReleaseSettings({...env,CLOUDFLARE_ACCOUNT_ID:'b'.repeat(32)},()=>assert.fail('cross-account request'))).status,503);
const diagnostic=await inspectProductionReleaseSettings(env,async(url,options)=>{
 assert.equal(options.method,'GET');
 return Response.json({success:true,result:{bindings:[{name:'ADMIN_TOKEN',type:'secret_text',text:leak}]}});
});
assert.equal(diagnostic.result.ok,true);
assert.equal(diagnostic.result.read_only,true);
assert.equal(JSON.stringify(diagnostic).includes(leak),false);
const updateFail=await configureProductionRelease(env,{store,profile,body:base},async(url,opts)=>{
 if(opts.method==='GET')return fake(url,opts);
 return Response.json({success:false,errors:[{code:10001,message:leak}]},{status:403});
});
assert.equal(updateFail.result.cloudflare_stage,'settings_update');
assert.equal(updateFail.result.cloudflare_http_status,403);
assert.equal(updateFail.result.update_outcome_unconfirmed,true);
assert.equal(JSON.stringify(updateFail).includes(leak),false);
console.log('PASS read-only Cloudflare diagnostics: HTTP/transport/JSON distinction, no secret exposure, no update on lookup failure');

 // Additional shops use isolated bindings; synthetic settings only.
 const live={...release};
 const simulate=async(url,opts)=>{
   if(opts.method==='GET')return Response.json({success:true,result:{bindings:[{name:'ADMIN_TOKEN',type:'secret_text'},...Object.entries(live).map(([name,text])=>({name,type:'plain_text',text}))]}});
   const updates=JSON.parse(await opts.body.get('settings').text()).bindings;
   assert.equal(updates.find(b=>b.name==='WHOP_PRODUCTION_RELEASE').type,'inherit');
   assert.equal(updates.find(b=>b.name==='WHOP_PRODUCTION_ORDER_WRITE_ENABLED').type,'inherit');
   for(const b of updates)if(b.type==='plain_text')live[b.name]=b.text;
   return Response.json({success:true});
 };
 const additional=[2,3,4].map(n=>({...store,domain:'fixture-'+n+'.myshopify.com',whop_profile:'fixture-'+n}));
 for(const target of additional){
   const result=await configureProductionRelease({...env,...live},{store:target,profile,body:{...base,confirm:target.domain}},simulate);
   assert.equal(result.status,200);
 }
 for(const target of [store,...additional])assert.equal(checkoutReleaseState(profile,target,live).production_checkout_enabled,true);
 assert.equal(live.WHOP_PRODUCTION_RELEASE,release.WHOP_PRODUCTION_RELEASE);
 assert.equal(live.WHOP_PRODUCTION_ORDER_WRITE_ENABLED,release.WHOP_PRODUCTION_ORDER_WRITE_ENABLED);
 const target=additional[0];
 assert.equal((await configureProductionRelease({...env,...live},{store:target,profile,body:{...base,confirm:target.domain,enabled:false}},simulate)).status,200);
 assert.equal(checkoutReleaseState(profile,target,live).production_checkout_enabled,false);
 for(const other of [store,...additional.slice(1)])assert.equal(checkoutReleaseState(profile,other,live).production_checkout_enabled,true);
 assert.equal(checkoutReleaseState({...profile,account_id:'biz_other'},additional[1],live).production_checkout_enabled,false);
 assert.equal(checkoutReleaseState(profile,store,{...live,WHOP_PRODUCTION_RELEASES:'broken'}).production_checkout_enabled,true);
 assert.equal(checkoutReleaseState(profile,additional[1],{...live,WHOP_PRODUCTION_RELEASES:'broken'}).production_checkout_enabled,false);
 console.log('PASS independent multi-store release registry preserves original bindings, isolates disable and rejects mismatched identity');

 for(const target of [store,...additional])assert.equal(checkoutReleaseState(profile,target,{...live,WHOP_PRODUCTION_ORDER_WRITE_ENABLED:'false'}).production_checkout_enabled,false);
 console.log('PASS global production stop gate applies to every shop');

 // Distinct merchant/product pairs, not merely multiple names for one account.
 const independentStores=Array.from({length:6},(_,i)=>({domain:'independent-'+i+'.myshopify.com',enabled:true,whop_profile:'whop_independent_'+i}));
 const independentProfiles=independentStores.map((_,i)=>({enabled:true,sandbox:false,account_id:'biz_Independent'+i,product_id:'prod_Independent'+i,webhook_secret:'fixture-'+i}));
 const independentRelease={WHOP_PRODUCTION_ORDER_WRITE_ENABLED:'true',WHOP_PRODUCTION_RELEASES:JSON.stringify(Object.fromEntries(independentStores.map((s,i)=>[s.domain,{enabled:true,shop:s.domain,profile:s.whop_profile,account_id:independentProfiles[i].account_id,product_id:independentProfiles[i].product_id,approval_reference:'fixture-only',order_write_enabled:true}])))};
 for(let i=0;i<independentStores.length;i++){
   for(let j=0;j<independentProfiles.length;j++){
     assert.equal(checkoutReleaseState(independentProfiles[j],independentStores[i],independentRelease).production_checkout_enabled,i===j);
   }
   const s=independentStores[i],p=independentProfiles[i];
   assert.equal(checkoutReleaseState({...p,sandbox:true},s,independentRelease).production_checkout_enabled,false);
   assert.equal(checkoutReleaseState({...p,product_id:'prod_Wrong'},s,independentRelease).production_checkout_enabled,false);
   assert.equal(checkoutReleaseState(p,{...s,whop_profile:'whop_wrong'},independentRelease).production_checkout_enabled,false);
   assert.equal(checkoutReleaseState(p,{...s,enabled:false},independentRelease).production_checkout_enabled,false);
 }
 console.log('PASS six distinct stores and merchant/product pairs: 36 cross-pair checks, wrong product/profile and environment rejected');

// Reproduce a saved secondary-store request while the global gate is stopped.
const stopped={...live,WHOP_PRODUCTION_ORDER_WRITE_ENABLED:'false'};
const savedRegistry=JSON.parse(stopped.WHOP_PRODUCTION_RELEASES);
savedRegistry[target.domain].enabled=true;
savedRegistry[target.domain].merchant_attestation=true;
savedRegistry[target.domain].approval_reference='previous-merchant-confirmation';
stopped.WHOP_PRODUCTION_RELEASES=JSON.stringify(savedRegistry);
const persist=async(url,options)=>{
 if(options.method==='GET')return Response.json({success:true,result:{bindings:Object.entries(stopped).map(([name,text])=>({name,text,type:'plain_text'}))}});
 for(const binding of JSON.parse(await options.body.get('settings').text()).bindings){
   if(binding.type==='plain_text')stopped[binding.name]=binding.text;
 }
 return Response.json({success:true});
};
const reapply={store_id:'store_02',enabled:true,confirm:target.domain,reapply:true};
assert.equal(checkoutReleaseState(profile,target,stopped).production_checkout_enabled,false);
const refused=await configureProductionRelease({...env,...stopped},{store:target,profile:{...profile,product_id:'prod_Other'},body:reapply},()=>assert.fail('foreign mapping triggered a write'));
assert.equal(refused.status,409);
const restored=await configureProductionRelease({...env,...stopped},{store:target,profile,body:reapply},persist);
assert.equal(restored.result.configuration_persistence_verified,true);
assert.equal(checkoutReleaseState(profile,target,stopped).production_checkout_enabled,true);
for(const other of [store,...additional.slice(1)])assert.equal(checkoutReleaseState(profile,other,stopped).production_checkout_enabled,false);
const disableFirst=await configureProductionRelease({...env,...stopped},{store,profile,body:{enabled:false,confirm:store.domain,store_id:'store_01'}},persist);
assert.equal(disableFirst.status,200);
assert.equal(checkoutReleaseState(profile,target,stopped).production_checkout_enabled,true);
assert.equal(checkoutReleaseState(profile,target,{...stopped,WHOP_PRODUCTION_ORDER_WRITE_ENABLED:'false'}).production_checkout_enabled,false);
console.log('PASS saved secondary release restored alone, legacy disable isolated, global stop retained');
