import assert from 'node:assert/strict';
import {admitSandboxVariantReceipt} from '../sandbox-variant-receipt-ledger.js';
const hash='a'.repeat(64),intentId='ci_'+hash.slice(0,56),paymentId='pay_Test';
const store={enabled:true,whop_embed_test_enabled:true,whop_profile:'sandbox',
  domain:'example.myshopify.com',client_id:'id',client_secret:'secret'};
const profile={enabled:true,sandbox:true,api_key:'api_test',
  account_id:'biz_Test',product_id:'prod_Test'};
const record={v:2,store:'store',profile:'sandbox',state:'variant_created',
  quote_hash:hash,variant_id:'plan_Test',variant_amount_cents:7199,
  total_cents:7199};
const meta={shopify_intent_id:intentId,shopify_store_id:'store',
  shopify_quote_digest:hash,shopify_total_cents:'7199',shopify_currency:'USD'};
const variant={id:'plan_Test',account:{id:profile.account_id},
  product:{id:profile.product_id},billing_type:'one_time',
  currency:'usd',initial_price:71.99,metadata:meta};
const payment={id:paymentId,status:'paid',substatus:'succeeded',
  paid_at:'2026-11-27T00:00:00Z',account_id:profile.account_id,
  product_id:profile.product_id,variant_id:'plan_Test',
  presentment_total:{amount:'71.99',currency:'usd'},
  presentment_refunded_amount:{amount:'0.00',currency:'usd'},
  refunded_at:null,auto_refunded:false,metadata:{}};
const input={storeId:'store',store,profile,intentId,paymentId};
const makeFetcher=({plan=variant,pay=payment,casErrors=[],readOnClaim=null}={})=>{
  let ledger={...record},paymentsGet=0,variantGet=0,writes=0;
  const fetcher=async(url,options)=>{
    if(url.endsWith('/admin/oauth/access_token'))return Response.json({access_token:'token'});
    if(url.endsWith('/graphql.json')){
      const b=JSON.parse(options.body);
      if(b.query.startsWith('query'))
        return Response.json({data:{shop:{id:'gid://shopify/Shop/123',
          metafield:{value:JSON.stringify(ledger),compareDigest:'digest1'}}}});
      writes++;
      if(readOnClaim)readOnClaim();
      if(casErrors.length)
        return Response.json({data:{metafieldsSet:{metafields:[],userErrors:casErrors}}});
      assert.equal(b.variables.m[0].compareDigest,'digest1');
      ledger=JSON.parse(b.variables.m[0].value);
      return Response.json({data:{metafieldsSet:{metafields:[
        {id:'gid://shopify/Metafield/55',compareDigest:'digest2'}],userErrors:[]}}});
    }
    if(url.endsWith('/variants/plan_Test')){variantGet++;return Response.json(plan);}
    if(url.endsWith('/payments/pay_Test')){paymentsGet++;return Response.json(pay);}
    throw Error('Unexpected outbound URL');
  };
  return {fetcher,get:()=>({ledger,paymentsGet,variantGet,writes}),
    setLedger:value=>ledger=value};
};
const mock=makeFetcher();
const created=await admitSandboxVariantReceipt(input,mock.fetcher);
assert.equal(created.ok,true);
assert.equal(created.state,'variant_payment_verified');
assert.equal(created.shopify_order_created,false);
assert.equal(created.safe_to_create_order,false);
assert.equal(created.automatic_order_sync,false);
assert.deepEqual(mock.get().ledger.payment_id,paymentId);
assert.equal(mock.get().writes,1);
assert.equal(mock.get().paymentsGet,1);
assert.equal(mock.get().variantGet,1);
const reused=await admitSandboxVariantReceipt(input,mock.fetcher);
assert.equal(reused.ok,true);
assert.equal(reused.reused,true);
assert.equal(mock.get().writes,1);
assert.equal(mock.get().paymentsGet,1);
const another=await admitSandboxVariantReceipt({...input,paymentId:'pay_Other'},mock.fetcher);
assert.equal(another.ok,false);
assert.equal(another.status,409);
assert.equal(mock.get().writes,1);
// A later signed webhook can resume order creation after browser admission,
 // and a completed order must be reused without another write.
const finalized=makeFetcher();
finalized.setLedger({...mock.get().ledger,state:'order_created',
  shopify_order_id:'gid://shopify/Order/123'});
const finished=await admitSandboxVariantReceipt(input,finalized.fetcher);
assert.equal(finished.ok,true);
assert.equal(finished.receipt_recorded,true);
assert.equal(finished.shopify_order_created,true);
assert.equal(finalized.get().writes,0);
assert.equal((await admitSandboxVariantReceipt({...input,paymentId:'pay_Other'},finalized.fetcher)).ok,false);
// Confirmation-token payments reach this intermediate state before
// provider settlement is independently verified by the receipt collector.
const submitted=makeFetcher();
submitted.setLedger({...record,state:'payment_confirmation_submitted',
  payment_id:paymentId,payment_amount_cents:7199,
  payment_variant_id:'plan_Test'});
const submittedAdmitted=await admitSandboxVariantReceipt(input,submitted.fetcher);
assert.equal(submittedAdmitted.ok,true);
assert.equal(submittedAdmitted.state,'variant_payment_verified');
assert.equal(submitted.get().writes,1);
assert.equal(submitted.get().paymentsGet,1);
const submittedReplay=await admitSandboxVariantReceipt(input,submitted.fetcher);
assert.equal(submittedReplay.ok,true);
assert.equal(submittedReplay.reused,true);
assert.equal(submitted.get().writes,1);
// A different pay_ reference must be rejected before reading provider data.
const wrongSubmitted=makeFetcher();
wrongSubmitted.setLedger({...record,state:'payment_confirmation_submitted',
  payment_id:'pay_Other',payment_amount_cents:7199,
  payment_variant_id:'plan_Test'});
const rejectSubmitted=await admitSandboxVariantReceipt(input,wrongSubmitted.fetcher);
assert.equal(rejectSubmitted.ok,false);
assert.equal(rejectSubmitted.reason,'SUBMITTED_PAYMENT_IDENTITY_MISMATCH');
assert.equal(wrongSubmitted.get().paymentsGet,0);
assert.equal(wrongSubmitted.get().writes,0);
// Unknown provider outcomes stay locked; no automatic reconciliation by guess.
const uncertain=makeFetcher();
uncertain.setLedger({...record,state:'payment_confirmation_preparing',
  payment_amount_cents:7199,payment_variant_id:'plan_Test'});
assert.equal((await admitSandboxVariantReceipt(input,uncertain.fetcher)).ok,false);
assert.equal(uncertain.get().paymentsGet,0);
const lock=makeFetcher();
lock.setLedger({...record,state:'checkout_preparing'});
assert.equal((await admitSandboxVariantReceipt(input,lock.fetcher)).status,409);
assert.equal(lock.get().paymentsGet,0);
assert.equal(lock.get().writes,0);
const wrong=makeFetcher({pay:{...payment,presentment_total:{amount:'72.00',currency:'usd'}}});
assert.equal((await admitSandboxVariantReceipt(input,wrong.fetcher)).status,409);
assert.equal(wrong.get().writes,0);
const mismatched=makeFetcher({plan:{...variant,metadata:{}}});
assert.equal((await admitSandboxVariantReceipt(input,mismatched.fetcher)).status,409);
assert.equal(mismatched.get().writes,0);
const race=makeFetcher({casErrors:[{code:'STALE_OBJECT',message:'conflict'}]});
const raced=await admitSandboxVariantReceipt(input,race.fetcher);
assert.equal(raced.ok,false);
assert.equal(raced.reason,'RECEIPT_LEDGER_COMPARE_AND_SET_REJECTED');
assert.equal(raced.automatic_retry_allowed,undefined);
assert.equal(race.get().writes,1);
assert.equal((await admitSandboxVariantReceipt({...input,profile:{...profile,sandbox:false}},
  mock.fetcher)).ok,false);
console.log('PASS Sandbox receipt admission: provider evidence, CAS, reuse, lock, mismatch, no orders');
