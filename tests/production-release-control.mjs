import assert from 'node:assert/strict';
import {configureProductionRelease} from '../v27-secrets.js';
import {checkoutReleaseState} from '../checkout-environment.js';
const store={domain:'fixture.myshopify.com',enabled:true,whop_profile:'fixture'};
const profile={enabled:true,sandbox:false,account_id:'biz_Fixture',product_id:'prod_Fixture',webhook_secret:'fixture'};
const env={CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_MANAGEMENT_TOKEN:'t'.repeat(40),WHOP_ORDER_QUEUE:{send(){throw Error('no queue writes');}}};
const base={store_id:'store_01',enabled:true,confirm:store.domain,merchant_attestation:true,approval_reference:'fixture-only'};
let calls=[],patched;
const fake=async(url,options)=>{
 calls.push(options.method);
 assert.match(url,/\/workers\/scripts\/whop-to-shopify\/settings$/);
 if(options.method==='GET')return Response.json({success:true,result:{bindings:[{name:'ADMIN_TOKEN',type:'secret_text'},{name:'WHOP_ORDER_QUEUE',type:'queue'}]}});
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
assert.deepEqual(calls,['GET','PATCH']);
assert.deepEqual(patched.filter(b=>b.type==='inherit'),[{name:'ADMIN_TOKEN',type:'inherit'},{name:'WHOP_ORDER_QUEUE',type:'inherit'}]);
const release=Object.fromEntries(patched.filter(b=>b.type==='plain_text').map(b=>[b.name,b.text]));
assert.equal(checkoutReleaseState(profile,store,release).production_checkout_enabled,true);
assert.equal(checkoutReleaseState(profile,store,release).production_authorization_verified,false);
assert.equal(checkoutReleaseState(profile,{...store,domain:'other.myshopify.com'},release).production_checkout_enabled,false);
const stale=await configureProductionRelease({...env,...release},{store,profile,body:{store_id:'store_01',enabled:false,confirm:store.domain}},fake);
assert.equal(stale.status,409);
console.log('PASS merchant release switch: explicit attestation, exact store binding, atomic settings update, no payment/order or platform-verification claim');
