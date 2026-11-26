import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeSandboxReceipt,createSandboxHandler} from '../sandbox/sandbox-worker.js';

const company='biz_ukZR6ReoaEcKAE', paymentId='pay_test123';
const payment=()=>({
 id:paymentId,company:{id:company},status:'paid',substatus:'succeeded',
 currency:'usd',amount:1,plan:{id:'plan_qPTerllrdvJsJ'},
 product:{id:'prod_MLz3uYzYkWZ3w'},
 metadata:{shopify_checkout_reference:'sensitive-reference',other:'private'},
 customer:{email:'never-expose@example.com'},card_last4:'1234'
});
test('valid sandbox paid receipt is read-only and redacted',()=>{
 const r=summarizeSandboxReceipt(payment(),paymentId,company);
 assert.equal(r.verified,true);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_order_sync,false);
 assert.equal(r.metadata_present,true);
 assert.deepEqual(r.metadata_keys,['shopify_checkout_reference','other']);
 const json=JSON.stringify(r);
 for(const secret of ['sensitive-reference','never-expose@example.com','1234'])assert.ok(!json.includes(secret));
});
for(const [name,edit,reason] of [
 ['identity',p=>p.id='pay_wrong','payment_id_mismatch'],
 ['company',p=>p.company.id='biz_other','company_mismatch'],
 ['failed status',p=>p.status='failed','payment_not_confirmed'],
 ['pending',p=>p.substatus='pending','payment_not_confirmed'],
 ['wrong price',p=>p.amount=1.99,'payment_amount_or_currency_mismatch'],
 ['wrong currency',p=>p.currency='eur','payment_amount_or_currency_mismatch'],
 ['wrong plan',p=>p.plan.id='plan_wrong','plan_not_matched']
]){
 test('fails closed for '+name,()=>{
   const p=payment();edit(p);
   const r=summarizeSandboxReceipt(p,paymentId,company);
   assert.equal(r.verified,false);
   assert.equal(r.reason,reason);
   assert.equal(r.order_creation_allowed,false);
 });
}
const env={WHOP_SANDBOX_API_KEY:'test-only-key',
 WHOP_SANDBOX_COMPANY_ID:company,SANDBOX_CHECK_TOKEN:'x'.repeat(48)};
test('receipt endpoint requires token and exact payment identifier',async()=>{
 let calls=0;
 const handler=createSandboxHandler(async()=>{calls++;return {ok:true,json:async()=>payment()};});
 const root='https://sandbox.example.workers.dev/receipt-check?payment_id=';
 assert.equal((await handler(new Request(root+paymentId),env)).status,401);
 assert.equal((await handler(new Request(root+'wrong',{headers:{'X-Sandbox-Check-Token':env.SANDBOX_CHECK_TOKEN}}),env)).status,400);
 assert.equal(calls,0);
 const r=await handler(new Request(root+paymentId,{headers:{'X-Sandbox-Check-Token':env.SANDBOX_CHECK_TOKEN}}),env);
 assert.equal(r.status,200);
 assert.equal((await r.json()).verified,true);
 assert.equal(calls,1);
});
test('upstream 403 never exposes full provider body',async()=>{
 const handler=createSandboxHandler(async()=>({ok:false,status:403,json:async()=>({secret:'do-not-expose'})}));
 const r=await handler(new Request('https://sandbox.example.workers.dev/receipt-check?payment_id='+paymentId,
 {headers:{'X-Sandbox-Check-Token':env.SANDBOX_CHECK_TOKEN}}),env);
 assert.equal(r.status,502);
 const json=await r.text();
 assert.ok(!json.includes('do-not-expose'));
});
