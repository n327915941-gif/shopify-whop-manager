import assert from 'node:assert/strict';
import {processSandboxVariantWebhookReceipt as process} from '../sandbox-variant-webhook-receipt.js';
const hash='a'.repeat(64),intent='ci_'+hash.slice(0,56);
const store={enabled:true,whop_embed_test_enabled:true,whop_profile:'sandbox'};
const whop={enabled:true,sandbox:true,api_key:'abc',
  account_id:'biz_Test',product_id:'prod_Test'};
const config={whops:{sandbox:whop},stores:{store_01:store}};
const data={config,profileId:'sandbox',paymentId:'pay_Test',accountId:'biz_Test'};
const payment={id:'pay_Test',account_id:'biz_Test',status:'paid',
  substatus:'succeeded',variant_id:'plan_Test'};
const variant={id:'plan_Test',account:{id:'biz_Test'},product:{id:'prod_Test'},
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
const skipped=await process(data,mock().fetcher,async()=>({ok:false}));
assert.equal(skipped.ok,false);
assert.equal(skipped.order_created,false);
assert.equal(skipped.automatic_retry_allowed,false);
console.log('PASS signed Sandbox event routes through provider plan metadata to receipt only, never creates orders');
