import assert from 'node:assert/strict';
import {processSandboxVariantWebhookReceipt as process} from '../sandbox-variant-webhook-receipt.js';
const hash='a'.repeat(64),intent='ci_'+hash.slice(0,56);
const store={enabled:true,whop_embed_test_enabled:true,whop_profile:'sandbox'};
const whop={enabled:true,sandbox:true,api_key:'abc',
  account_id:'biz_Test',product_id:'prod_Test'};
const config={whops:{sandbox:whop},stores:{store_01:store}};
const data={config,profileId:'sandbox',paymentId:'pay_Test',accountId:'biz_Test'};
const payment={id:'pay_Test',account_id:'biz_Test',product_id:'prod_Test',
  status:'paid',substatus:'succeeded',paid_at:'2026-11-27T01:00:00Z',
  variant_id:'plan_Test',presentment_total:{currency:'usd',amount:'71.99'},
  presentment_refunded_amount:{currency:'usd',amount:'0.00'},
  refunded_at:null,auto_refunded:false};
const variant={id:'plan_Test',account:{id:'biz_Test'},product:{id:'prod_Test'},
  billing_type:'one_time',currency:'usd',initial_price:71.99,
  metadata:{shopify_store_id:'store_01',shopify_intent_id:intent,
    shopify_quote_digest:hash,shopify_total_cents:'7199',
    shopify_currency:'USD'}};
const mock=(pay=payment,plan=variant)=>{
  let calls=0;
  return {fetcher:async url=>{calls++;
    if(url.endsWith('/payments/pay_Test'))return Response.json(pay);
    if(url.endsWith('/variants/plan_Test'))return Response.json(plan);
    throw Error('Unexpected URL');
  },getCalls:()=>calls};
};
let admitted=[];
const accept=async args=>{admitted.push(args);return {ok:true};};
const good=mock();
const result=await process(data,good.fetcher,accept);
assert.equal(result.ok,true);
assert.equal(result.receipt_recorded,true);
assert.equal(result.order_created,false);
assert.equal(result.automatic_retry_allowed,false);
assert.equal(result.store_id,'store_01');
assert.equal(good.getCalls(),2);
assert.equal(admitted.length,1);
assert.equal(admitted[0].intentId,intent);
assert.equal(admitted[0].paymentId,'pay_Test');
admitted=[];
const wrongOwner=await process({...data,accountId:'biz_Else'},
  mock().fetcher,accept);
assert.equal(wrongOwner.ok,false);
assert.equal(admitted.length,0);
const wrongPayment=await process(data,
  mock({...payment,variant_id:'plan_Other'}).fetcher,accept);
assert.equal(wrongPayment.ok,false);
assert.equal(admitted.length,0);
const mismatched=await process(data,
  mock(payment,{...variant,metadata:{shopify_store_id:'store_02',
    shopify_intent_id:intent}}).fetcher,accept);
assert.equal(mismatched.ok,false);
assert.equal(admitted.length,0);
const tamperedDigest=await process(data,mock(payment,{
  ...variant,metadata:{...variant.metadata,shopify_quote_digest:'b'.repeat(64)}
}).fetcher,accept);
assert.equal(tamperedDigest.ok,false);
assert.equal(admitted.length,0);
const missingAmount=await process(data,mock(payment,{
  ...variant,metadata:{...variant.metadata,shopify_total_cents:''}
}).fetcher,accept);
assert.equal(missingAmount.ok,false);
assert.equal(admitted.length,0);
const wrongCurrency=await process(data,mock(payment,{
  ...variant,metadata:{...variant.metadata,shopify_currency:'EUR'}
}).fetcher,accept);
assert.equal(wrongCurrency.ok,false);
assert.equal(admitted.length,0);
for(const badPayment of [
  {...payment,presentment_total:{currency:'usd',amount:'72.00'}},
  {...payment,presentment_total:{currency:'eur',amount:'71.99'}},
  {...payment,presentment_refunded_amount:{currency:'usd',amount:'0.01'}},
  {...payment,refunded_at:'2026-11-27T02:00:00Z'},
  {...payment,auto_refunded:true},
  {...payment,paid_at:null},
  {...payment,product_id:'prod_Other'}
]){
  const outcome=await process(data,mock(badPayment).fetcher,accept);
  assert.equal(outcome.ok,false);
  assert.equal(admitted.length,0);
}
const wrongPlanPrice=await process(data,mock(payment,{
  ...variant,initial_price:72.00}).fetcher,accept);
assert.equal(wrongPlanPrice.ok,false);
assert.equal(admitted.length,0);
const skipped=await process(data,mock().fetcher,async()=>({ok:false}));
assert.equal(skipped.ok,false);
assert.equal(skipped.order_created,false);
assert.equal(skipped.automatic_retry_allowed,false);
const early=await process(data,mock().fetcher,async()=>({
  ok:false,reason:'SHOPIFY_INTENT_LOCKED_OR_ALREADY_USED',
  state:'payment_confirmation_preparing'}));
assert.equal(early.ok,false);
assert.equal(early.retry_receipt_read,true);
assert.equal(early.automatic_retry_allowed,false);
const ambiguous=await process(data,mock().fetcher,async()=>({
  ok:false,reason:'RECEIPT_LEDGER_COMPARE_AND_SET_REJECTED'}));
assert.notEqual(ambiguous.retry_receipt_read,true);
console.log('PASS signed Sandbox event routes through provider plan metadata to receipt only, never creates orders');

const {processProductionVariantWebhookReceipt:productionProcess}=await import('../sandbox-variant-webhook-receipt.js');
const prodData={...data,config:{...config,whops:{sandbox:{...whop,sandbox:false}}},diagnosticOnly:true};
const pendingFixture=mock({...payment,status:'open',substatus:'pending',paid_at:null});
const pending=await productionProcess(prodData,pendingFixture.fetcher,accept);
assert.equal(pending.ok,false);
assert.equal(pending.environment,'production');
assert.equal(pending.http_status,200);
assert.equal(pending.status,'open');
assert.equal(pending.substatus,'pending');
assert.equal(pending.paid_at_present,false);
assert.deepEqual(pending.failure_reasons,['payment_status_paid','payment_substatus_succeeded']);
assert.equal(pendingFixture.getCalls(),1);
assert.equal(admitted.length,0);
const declined=await productionProcess(prodData,mock({...payment,status:'open',substatus:'failed',paid_at:null,decline_code:'insufficient_funds',error_message:'never-expose-provider-message'}).fetcher,accept);
assert.equal(declined.decline_code,'insufficient_funds');
assert.equal(JSON.stringify(declined).includes('never-expose-provider-message'),false);
const foreign=await productionProcess(prodData,mock({...payment,account_id:'biz_Other',status:'open',decline_code:'insufficient_funds'}).fetcher,accept);
assert.equal(foreign.checks.account_matched,false);
assert.equal(foreign.status,undefined);
assert.equal(foreign.decline_code,undefined);
const unreadable=await productionProcess(prodData,async()=>new Response('',{status:401}),accept);
assert.equal(unreadable.http_status,401);
assert.equal(unreadable.environment,'production');
assert.equal(admitted.length,0);
console.log('PASS redacted read-only Production payment diagnostics; no admission for pending, declined, foreign or unreadable payment');

const sharedStoreConfig={...prodData.config,stores:{
  store_01:{...store,whop_profile:'sandbox'},
  store_03:{...store,whop_profile:'sandbox'}
}};
const pendingPlan={...variant,metadata:{...variant.metadata,shopify_store_id:'store_03',shopify_checkout_environment:'production'}};
for(const selected of ['store_01','store_03']){
  const fixture=mock({...payment,status:'open',substatus:'incomplete',paid_at:null},pendingPlan);
  const diagnostic=await productionProcess({...prodData,config:sharedStoreConfig,expectedStoreId:selected},fixture.fetcher,accept);
  assert.equal(diagnostic.ok,false);
  assert.equal(diagnostic.reason,'PRODUCTION_WEBHOOK_PAYMENT_NOT_VERIFIED');
  assert.equal(diagnostic.store_attribution.verified,true);
  assert.equal(diagnostic.store_attribution.store_id,'store_03');
  assert.equal(diagnostic.store_attribution.selected_store_matched,selected==='store_03');
  assert.equal(fixture.getCalls(),2);
  assert.equal(admitted.length,0);
}
const foreignPlan=mock({...payment,status:'open',substatus:'incomplete'}, {...pendingPlan,account:{id:'biz_Other'}});
const foreignAttribution=await productionProcess({...prodData,config:sharedStoreConfig,expectedStoreId:'store_03'},foreignPlan.fetcher,accept);
assert.equal(foreignAttribution.store_attribution.verified,false);
assert.equal(foreignAttribution.store_attribution.store_id,undefined);
assert.equal(admitted.length,0);
console.log('PASS pending production payment store attribution without receipt admission');
