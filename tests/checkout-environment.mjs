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
