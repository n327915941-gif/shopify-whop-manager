import assert from 'node:assert/strict';
import {checkoutEnvironment,whopApiBase,checkoutReleaseState,usdPresentmentCents} from '../checkout-environment.js';
const store={enabled:true,whop_embed_test_enabled:true};
const sandbox={enabled:true,sandbox:true},production={enabled:true,sandbox:false};
assert.equal(checkoutEnvironment(sandbox),'sandbox');
assert.equal(checkoutEnvironment(production),'production');
for(const invalid of [{},{sandbox:'false'},{sandbox:null},null]){
 assert.equal(checkoutEnvironment(invalid),'unclassified');
 assert.throws(()=>whopApiBase(invalid,'production'),/ENVIRONMENT_MISMATCH/);
 assert.equal(checkoutReleaseState(invalid,store).sandbox_ready,false);
}
assert.equal(whopApiBase(sandbox,'sandbox'),'https://sandbox-api.whop.com/api/v1');
assert.equal(whopApiBase(production,'production'),'https://api.whop.com/api/v1');
assert.throws(()=>whopApiBase(production,'sandbox'),/ENVIRONMENT_MISMATCH/);
assert.throws(()=>whopApiBase(sandbox,'production'),/ENVIRONMENT_MISMATCH/);
assert.equal(checkoutReleaseState(sandbox,store).sandbox_ready,true);
assert.equal(checkoutReleaseState(production,store).sandbox_ready,false);
assert.equal(checkoutReleaseState(sandbox,{...store,enabled:false}).sandbox_ready,false);
assert.equal(checkoutReleaseState({...sandbox,enabled:false},store).sandbox_ready,false);
for(const profile of [sandbox,production,{}]){
 assert.equal(checkoutReleaseState(profile,{...store,production_checkout_enabled:true}).production_checkout_enabled,false);
}
assert.equal(usdPresentmentCents({amount:'243.98',currency:'usd'}),24398);
assert.equal(usdPresentmentCents({amount:'0',currency:'USD'}),0);
for(const amount of ['1.999','-1','1e2','NaN','']){
 assert.equal(usdPresentmentCents({amount,currency:'USD'}),null);
}
assert.equal(usdPresentmentCents({amount:'243.98',currency:'EUR'}),null);
console.log('PASS shared checkout environment policy: strict mode, exact cents, no cross-environment endpoints or production activation');

// Exercise the actual Worker QA endpoint with synthetic data and a network tripwire.
const worker=(await import('../worker.js')).default;
const {webcrypto}=await import('node:crypto');
globalThis.crypto??=webcrypto;
const qaAdmin='qa-admin-token-is-at-least-32-characters';
const qaStore={name:'QA',domain:'qa-store.myshopify.com',client_id:'qaid',client_secret:'qasecret',whop_profile:'whop_01',enabled:true};
const qaProfile={name:'QA',account_id:'biz_QA123',product_id:'prod_QA123',api_key:'qaapi',webhook_secret:'qahook',enabled:true,sandbox:false};
const qaEnv={ADMIN_TOKEN:qaAdmin,SHOPIFY_STORES:JSON.stringify({store_01:qaStore}),WHOP_ACCOUNTS:JSON.stringify({whop_01:qaProfile})};
const qaParams=new URLSearchParams({store_id:'store_01',subtotal_cents:'4999',shipping_cents:'700',tax_cents:'200',discount_cents:'100',expected_total_cents:'5799'});
const qaUrl='https://worker.test/admin/production-qa-simulate?';
const qaCall=(params,env=qaEnv,auth=true)=>worker.fetch(new Request(qaUrl+params.toString(),{headers:auth?{Authorization:'Bearer '+qaAdmin}:{}}),env);
const oldFetch=globalThis.fetch;let outbound=0;
globalThis.fetch=async()=>{outbound++;throw Error('Synthetic QA must not access provider APIs');};
try{
 const ok=await qaCall(qaParams);assert.equal(ok.status,200);const result=await ok.json();
 assert.equal(result.total_cents,5799);assert.equal(result.simulation_only,true);assert.equal(result.payment_attempted,false);assert.equal(result.order_created,false);assert.equal(result.production_checkout_enabled,false);
 assert.equal((await qaCall(qaParams,qaEnv,false)).status,401);
 const wrong=new URLSearchParams(qaParams);wrong.set('expected_total_cents','5800');assert.equal((await qaCall(wrong)).status,409);
 const token=new URLSearchParams(qaParams);token.set('confirmation_token','ctok_fixture');assert.equal((await qaCall(token)).status,400);
 const repeated=new URLSearchParams(qaParams);repeated.append('tax_cents','200');assert.equal((await qaCall(repeated)).status,400);
 assert.equal((await qaCall(qaParams,{...qaEnv,WHOP_ACCOUNTS:JSON.stringify({whop_01:{...qaProfile,sandbox:true}})})).status,409);
 assert.equal(outbound,0);
}finally{globalThis.fetch=oldFetch;}
console.log('PASS Production synthetic QA: exact cents, authorization, environment isolation, reject token and duplicate input, zero outbound requests');

// Manager can embed only the isolated preview host; cannot itself be framed.
const manager=await worker.fetch(new Request('https://worker.test/manager'),qaEnv);
assert.equal(manager.status,200);
const csp=manager.headers.get('Content-Security-Policy');
assert.match(csp,/frame-src https:\/\/whop-payment-element-preview\.n327915941\.workers\.dev;/);
assert.match(csp,/frame-ancestors 'none';/);
assert.match(csp,/form-action 'none'/);
console.log('PASS manager CSP permits the isolated component host only');

// Password setup/reset must never write the plaintext or replace ADMIN_TOKEN.
const {managerAuth,verifyManagerSession}=await import('../manager-auth.js');
const authEnv={...qaEnv,CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_MANAGEMENT_TOKEN:'t'.repeat(40),
 ADDRESS_LOOKUP_LIMITER:{limit:async()=>({success:true})}};
const authReq=(op,body,token)=>new Request('https://worker.test/admin/auth/'+op,{method:'POST',
 headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
let savedVerifier,writes=0;
const fakeSave=async(url,opts)=>{
 assert.equal(url,'https://api.cloudflare.com/client/v4/accounts/'+'a'.repeat(32)+'/workers/scripts/whop-to-shopify/secrets');
 const b=JSON.parse(opts.body);
 assert.equal(b.name,'ADMIN_PASSWORD_VERIFIER');assert.equal(b.type,'secret_text');
 assert.match(b.text,/^v2:[0-9a-f]{32}:[0-9a-f]{64}$/);
 savedVerifier=b.text;writes++;return Response.json({success:true});
};
const pwd='628413';
assert.equal((await managerAuth(authReq('recover',{proof:'bad',new_password:pwd}),authEnv,'recover',fakeSave)).status,401);
assert.equal(writes,0);
assert.equal((await managerAuth(authReq('recover',{proof:qaAdmin,new_password:'12345'}),authEnv,'recover',fakeSave)).status,400);
assert.equal((await managerAuth(authReq('recover',{proof:qaAdmin,new_password:'      '}),authEnv,'recover',fakeSave)).status,400);
assert.equal(writes,0);
assert.equal((await managerAuth(authReq('recover',{proof:qaAdmin,new_password:pwd}),authEnv,'recover',fakeSave)).status,200);
assert.equal(writes,1);assert.ok(!savedVerifier.includes(pwd));
const setEnv={...authEnv,ADMIN_PASSWORD_VERIFIER:savedVerifier};
assert.equal((await managerAuth(authReq('login',{password:'incorrect-password'}),setEnv,'login',fakeSave)).status,401);
const missingLimiter=await managerAuth(authReq('login',{password:pwd}),{...setEnv,ADDRESS_LOOKUP_LIMITER:undefined},'login',fakeSave);
assert.equal(missingLimiter.status,503);assert.equal((await missingLimiter.json()).reason,'AUTH_RATE_LIMIT_BINDING_MISSING');
const exceeded=await managerAuth(authReq('login',{password:pwd}),{...setEnv,ADDRESS_LOOKUP_LIMITER:{limit:async()=>({success:false})}},'login',fakeSave);
assert.equal(exceeded.status,429);assert.equal((await exceeded.json()).reason,'AUTH_RATE_LIMIT_EXCEEDED');
const login=await managerAuth(authReq('login',{password:pwd}),setEnv,'login',fakeSave);
assert.equal(login.status,200);const {session_token}=await login.json();
assert.notEqual(session_token,qaAdmin);assert.equal(await verifyManagerSession(setEnv,session_token),true);
assert.equal((await managerAuth(authReq('login',{password:pwd}),{...setEnv,ADMIN_TOKEN:'different-recovery-token-32-characters'},'login',fakeSave)).status,401);
assert.equal(await verifyManagerSession(setEnv,session_token+'0'),false);
const managerConfig=await worker.fetch(new Request('https://worker.test/admin/config',{headers:{Authorization:'Bearer '+session_token}}),setEnv);
assert.equal(managerConfig.status,200);
assert.equal((await managerAuth(authReq('change',{proof:pwd,new_password:'中文A!2字'},session_token),setEnv,'change',fakeSave)).status,200);
assert.equal(await verifyManagerSession({...setEnv,ADMIN_PASSWORD_VERIFIER:savedVerifier},session_token),false);
const writeProbe=authReq('recover',{proof:qaAdmin,new_password:pwd});
let attempts=0;
const timeoutResult=await managerAuth(writeProbe,authEnv,'recover',async()=>{attempts++;throw new DOMException('timeout','TimeoutError');});
assert.equal(timeoutResult.status,502);assert.equal((await timeoutResult.json()).reason,'SECRET_WRITE_TIMEOUT');assert.equal(attempts,1);
const rejected=await managerAuth(authReq('recover',{proof:qaAdmin,new_password:pwd}),authEnv,'recover',async()=>Response.json({success:false,errors:[{code:10053,message:'sensitive detail'}]},{status:400}));
const rejection=await rejected.json();assert.equal(rejection.reason,'SECRET_WRITE_REJECTED');assert.equal(rejection.http_status,400);assert.deepEqual(rejection.cloudflare_error_codes,[10053]);assert.ok(!JSON.stringify(rejection).includes('sensitive detail'));
console.log('PASS password write timeout is not retried and safe diagnostics omit provider message');
console.log('PASS manager password setup, recovery, rate limiting, session authentication and password-change invalidation');
const qaSyncEnv={...qaEnv,SHOPIFY_STORES:JSON.stringify({store_01:{...qaStore,whop_embed_test_plan_id:'plan_QA123'}}),WHOP_ORDER_QUEUE:{send:async()=>{throw Error('must never send');}}};
const syncUrl='https://worker.test/admin/order-sync-qa?store_id=store_01&global=true&import=true&webhook=true';
const syncRes=await worker.fetch(new Request(syncUrl,{headers:{Authorization:'Bearer '+qaAdmin}}),qaSyncEnv);
assert.equal(syncRes.status,200);const syncData=await syncRes.json();
assert.equal(syncData.simulated_ready,true);assert.equal(syncData.actual_configuration_changed,false);assert.equal(syncData.queue_message_sent,false);assert.equal(syncData.order_created,false);
console.log('PASS simulated sync toggles do not write configuration, enqueue messages or create orders');

// Storefront QA path uses the real App Proxy signature and read-only variant lookup.
const proxyQaUrl=async(data,valid=true)=>{
 const u=new URL('https://worker.test/proxy/checkout');
 const p=u.searchParams;p.set('production_qa','1');p.set('shop',qaStore.domain);
 p.set('timestamp',String(Math.floor(Date.now()/1000)));p.set('path_prefix','/a/checkouts');
 if(data!==undefined)p.set('data',data);
 const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(qaStore.client_secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sig=await crypto.subtle.sign('HMAC',key,enc.encode([...p].map(([k,v])=>k+'='+v).sort().join('')));
 p.set('signature',valid?Buffer.from(sig).toString('hex'):'0'.repeat(64));return u.href;
};
const launch=await worker.fetch(new Request(await proxyQaUrl()),qaEnv);
assert.equal(launch.status,200);assert.match(await launch.text(),/fetch\("\/cart\.js"/);
assert.equal((await worker.fetch(new Request(await proxyQaUrl(undefined,false)),qaEnv)).status,401);
assert.equal((await worker.fetch(new Request(await proxyQaUrl()),{...qaEnv,WHOP_ACCOUNTS:JSON.stringify({whop_01:{...qaProfile,sandbox:true}})})).status,409);
const cartPayload=Buffer.from(JSON.stringify({currency:'USD',totalCents:2799,items:[{variant_id:'123456',quantity:1}]})).toString('base64');
const originalFetch=globalThis.fetch;let reads=0;
globalThis.fetch=async(url,opts)=>{
 reads++;
 if(String(url).endsWith('/admin/oauth/access_token'))return Response.json({access_token:'qa-fixture'});
 if(String(url).endsWith('/graphql.json')){
   assert.match(JSON.parse(opts.body).query,/^query/);
   return Response.json({data:{shop:{currencyCode:'USD'},nodes:[{id:'gid://shopify/ProductVariant/123456',title:'QA Variant',price:'27.99',product:{title:'QA Product',status:'ACTIVE'}}]}});
 }
 throw Error('unexpected outbound request');
};
try{
 const page=await worker.fetch(new Request(await proxyQaUrl(cartPayload)),qaEnv);
 assert.equal(page.status,200);const html=await page.text();
 assert.match(html,/QA Product/);assert.match(html,/USD 27\.99/);
 assert.match(html,/不扣款/);assert.doesNotMatch(html,/<input|<iframe|confirmation_token|<form/i);
 assert.equal(reads,2);
}finally{globalThis.fetch=originalFetch;}
console.log('PASS signed storefront QA: real cart readback fixture, no payment data or writes');
