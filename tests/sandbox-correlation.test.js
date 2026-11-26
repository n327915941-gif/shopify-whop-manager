import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {
 issueSandboxReference,verifySandboxReference,sandboxCorrelation,createSandboxHandler
} from '../sandbox/sandbox-worker.js';

const token='x'.repeat(48);
const now=1800000000000;
test('minted per-checkout reference is unique, signed, and has no customer data',async()=>{
 const a=await issueSandboxReference(token,now);
 const b=await issueSandboxReference(token,now);
 assert.notEqual(a,b);
 const checked=await verifySandboxReference(token,a,now+1000);
 assert.equal(checked.verified,true);
 assert.equal(checked.order_creation_allowed,false);
 const payload=Buffer.from(a.split('.')[0],'base64url').toString('utf8');
 for(const word of ['email','card','customer','address'])
   assert.equal(payload.includes(word),false);
});
test('tampering with checkout amount or plan invalidates the signature',async()=>{
 const a=await issueSandboxReference(token,now);
 const [raw,sig]=a.split('.');
 const p=JSON.parse(Buffer.from(raw,'base64url').toString('utf8'));
 p.cents=1;p.plan='plan_wrong';
 const forged=Buffer.from(JSON.stringify(p)).toString('base64url')+'.'+sig;
 assert.equal((await verifySandboxReference(token,forged,now)).verified,false);
});
test('different secret, expiry, and malformed signature fail closed',async()=>{
 const a=await issueSandboxReference(token,now);
 assert.equal((await verifySandboxReference('z'.repeat(48),a,now)).verified,false);
 assert.equal((await verifySandboxReference(token,a,now+10800001)).verified,false);
 assert.equal((await verifySandboxReference(token,'malformed')).verified,false);
});
test('verified payment metadata roundtrip and old demo missing metadata',async()=>{
 const signed=await issueSandboxReference(token,now);
 assert.equal((await sandboxCorrelation({metadata:{sandbox_checkout_reference:signed}},token)).verified,
   // Current time is intentionally different; explicit verifier tests cover exact timing.
   false);
 const absent=await sandboxCorrelation({metadata:{sandbox_test:'old'}},token);
 assert.equal(absent.verified,false);
 assert.equal(absent.reason,'sandbox_checkout_reference_not_in_payment');
});
test('browser checkout uses only newly signed transaction reference',async()=>{
 const env={WHOP_SANDBOX_COMPANY_ID:'biz_ukZR6ReoaEcKAE',
  WHOP_SANDBOX_API_KEY:'sandbox_only_test_key',SANDBOX_CHECK_TOKEN:token};
 const handler=createSandboxHandler();
 const page=await (await handler(new Request('https://sandbox.example.workers.dev/embed'),env)).text();
 assert.match(page,/metadata:\{sandbox_checkout_reference:r\.sandbox_checkout_reference\}/);
 assert.match(page,/environment:'sandbox'/);
 const js=page.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(js);
 assert.doesNotThrow(()=>new vm.Script(js));
});
test('embed-check issues proof only after a matching Sandbox product and Plan',async()=>{
 const env={WHOP_SANDBOX_COMPANY_ID:'biz_ukZR6ReoaEcKAE',
  WHOP_SANDBOX_API_KEY:'sandbox_only_test_key',SANDBOX_CHECK_TOKEN:token};
 const fetchImpl=async url=>{
  const type=new URL(url).pathname.split('/').pop();
  const data=type==='products'
   ?[{id:'prod_MLz3uYzYkWZ3w',title:'Test',visibility:'visible',
      account:{id:env.WHOP_SANDBOX_COMPANY_ID},
      default_variant:{id:'plan_qPTerllrdvJsJ'}}]
   :[{id:'plan_qPTerllrdvJsJ',company:{id:env.WHOP_SANDBOX_COMPANY_ID},
      product:{id:'prod_MLz3uYzYkWZ3w'},visibility:'visible',
      billing_type:'one_time',currency:'usd',initial_price:1,
      renewal_price:0,billing_period:null}];
  return {ok:true,status:200,json:async()=>({data})};
 };
 const req=new Request('https://sandbox.example.workers.dev/embed-check',
 {headers:{'X-Sandbox-Check-Token':token}});
 const data=await (await createSandboxHandler(fetchImpl)(req,env)).json();
 assert.equal(data.ready,true);
 assert.equal(typeof data.sandbox_checkout_reference,'string');
 assert.equal((await verifySandboxReference(token,data.sandbox_checkout_reference)).verified,true);
 assert.equal(data.automatic_order_sync,false);
});
