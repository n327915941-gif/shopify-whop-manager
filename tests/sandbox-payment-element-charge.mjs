import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {sealCheckoutCustomer} from '../checkout-customer.js';
import {issueSandboxBuyerQuoteProof} from '../sandbox-buyer-quote-proof.js';
import {createSandboxPaymentFromToken} from '../sandbox-payment-element-charge.js';
import {admitSandboxVariantReceipt} from '../sandbox-variant-receipt-ledger.js';
globalThis.crypto??=webcrypto;
const env={ADMIN_TOKEN:'sandbox-payment-test-secret-0123456789'};
const storeId='store_01',hash='a'.repeat(64),intentId='ci_'+hash.slice(0,56);
const store={enabled:true,whop_embed_test_enabled:true,whop_profile:'sandbox',
  domain:'example.myshopify.com',client_id:'client',client_secret:'secret'};
const profile={enabled:true,sandbox:true,account_id:'biz_Test',
  product_id:'prod_Test',api_key:'key'};
const now=Math.floor(Date.now()/1000);
const quoteProof=await issueSandboxBuyerQuoteProof(env,storeId,hash,now);
const shipping={email:'buyer@example.com',firstName:'Shipping',lastName:'Customer',
  address1:'123 Shipping Way',address2:'Apt 2',city:'Columbus',
  provinceCode:'OH',zip:'43215',phone:'5551110000'};
const metadata={shopify_intent_id:intentId,shopify_store_id:storeId,
  shopify_quote_digest:hash,shopify_total_cents:'7199',
  shopify_currency:'USD'};
const variant={id:'plan_Test',account:{id:'biz_Test'},product:{id:'prod_Test'},
  billing_type:'one_time',currency:'usd',initial_price:71.99,metadata};
const payment={id:'pay_Test',status:'paid',substatus:'succeeded',
  paid_at:'2026-11-27T01:00:00Z',account_id:'biz_Test',
  product_id:'prod_Test',variant_id:'plan_Test',
  presentment_total:{currency:'usd',amount:'71.99'},
  presentment_refunded_amount:{currency:'usd',amount:'0.00'},
  refunded_at:null,auto_refunded:false,metadata:{}};
async function simulate(buyer,{paymentHttpStatus=200,variantOverride=null}={}){
  const sealed_customer=await sealCheckoutCustomer(env,hash,buyer);
  let ledger={v:2,store:storeId,profile:'sandbox',state:'variant_created',
    quote_hash:hash,currency:'USD',total_cents:7199,
    variant_id:'plan_Test',variant_amount_cents:7199,sealed_customer};
  let digest='digest1',writes=0,paymentPosts=0,postSnapshot=null,preClaimState=null;
  const fetcher=async(url,opts={})=>{
    const target=String(url);
    if(target.endsWith('/admin/oauth/access_token'))
      return Response.json({access_token:'test-token'});
    if(target.endsWith('/graphql.json')){
      const body=JSON.parse(opts.body);
      if(body.query.startsWith('mutation')){
        assert.equal(body.variables.m[0].compareDigest,digest);
        ledger=JSON.parse(body.variables.m[0].value);
        writes++;digest='digest'+(writes+1);
        return Response.json({data:{metafieldsSet:{
          metafields:[{id:'gid://shopify/Metafield/1',compareDigest:digest}],
          userErrors:[]}}});
      }
      return Response.json({data:{shop:{id:'gid://shopify/Shop/1',
        metafield:{value:JSON.stringify(ledger),compareDigest:digest}}}});
    }
    if(target.endsWith('/variants/plan_Test'))return Response.json(variantOverride||variant);
    if(target.endsWith('/payments/pay_Test'))return Response.json(payment);
    if(target.endsWith('/api/v1/payments')&&opts.method==='POST'){
      paymentPosts++;preClaimState=ledger.state;
      postSnapshot=JSON.parse(opts.body);
      return Response.json(payment,{status:paymentHttpStatus});
    }
    throw Error('Unexpected external request '+target);
  };
  const request={env,storeId,store,profile,intentId,quoteProof,
    confirmationToken:'ctok_ValidTest123'};
  const result=await createSandboxPaymentFromToken(request,fetcher,now);
  return {result,ledger,writes,paymentPosts,postSnapshot,preClaimState,
    fetcher,request,getLedger:()=>ledger,getWrites:()=>writes};
}
const a=await simulate({...shipping,billingSameAsShipping:true});
assert.equal(a.result.ok,true);
assert.equal(a.ledger.state,'payment_confirmation_submitted');
assert.equal(a.writes,2);
assert.equal(a.paymentPosts,1);
assert.equal(a.preClaimState,'payment_confirmation_preparing',
  'Shopify compareDigest claim MUST precede payment POST');
assert.equal(a.postSnapshot.email,'buyer@example.com');
assert.equal(a.postSnapshot.billing_address,undefined,'card confirmation tokens carry billing; top-level billing_address is PayPal-only');
assert.equal(a.postSnapshot.shipping_address.line1,'123 Shipping Way');
assert.equal(JSON.stringify(a.ledger).includes('ctok_'),false,
  'never persist token or raw card fields');
const replay=await createSandboxPaymentFromToken(a.request,a.fetcher,now);
assert.equal(replay.ok,false);
assert.equal(replay.reason,'PAYMENT_INTENT_NOT_READY_OR_LOCKED');
assert.equal(a.paymentPosts,1,'no replayed charges');
// Exercise the entire simulated confirmation-token -> provider paid receipt
// -> Shopify CAS verified state transition, without any live network call.
const admitted=await admitSandboxVariantReceipt({
  storeId,store,profile,intentId,paymentId:'pay_Test'
},a.fetcher);
assert.equal(admitted.ok,true);
assert.equal(admitted.state,'variant_payment_verified');
assert.equal(admitted.amount_cents,7199);
assert.equal(a.getLedger().state,'variant_payment_verified');
assert.equal(a.getWrites(),3);
const admittedAgain=await admitSandboxVariantReceipt({
  storeId,store,profile,intentId,paymentId:'pay_Test'
},a.fetcher);
assert.equal(admittedAgain.ok,true);
assert.equal(admittedAgain.reused,true);
assert.equal(a.getWrites(),3,'repeated paid callback must not rewrite Shopify ledger');
const differentReceipt=await admitSandboxVariantReceipt({
  storeId,store,profile,intentId,paymentId:'pay_Other'
},a.fetcher);
assert.equal(differentReceipt.ok,false);
assert.equal(a.getWrites(),3);
const b=await simulate({...shipping,billingSameAsShipping:false,
  billingName:'Different Payer',billingAddress1:'55 Billing Street',
  billingAddress2:'Floor 3',billingCity:'Cleveland',
  billingProvinceCode:'OH',billingZip:'44101'});
assert.equal(b.result.ok,true);
assert.equal(b.postSnapshot.billing_address,undefined,'do not send PayPal-only field with a card token');
assert.equal(b.postSnapshot.shipping_address.line1,'123 Shipping Way');
assert.equal(b.postSnapshot.shipping_address.postal_code,'43215');
assert.equal(JSON.stringify(b.ledger).includes('55 Billing Street'),false,
  'no raw billing details in Shopify ledger');
assert.equal(b.writes,2);
assert.equal(b.paymentPosts,1);
const bad=await createSandboxPaymentFromToken({...a.request,
  quoteProof:'invalid'},a.fetcher,now);
assert.equal(bad.ok,false);
assert.equal(a.paymentPosts,1);
// Missing or conflicting store/amount/one-time Plan metadata is rejected
// before Shopify payment claim or any outbound charge.
for(const brokenVariant of [
  {...variant,metadata:{...metadata,shopify_store_id:'store_Other'}},
  {...variant,metadata:{...metadata,shopify_total_cents:'7200'}},
  {...variant,metadata:{...metadata,shopify_currency:'EUR'}},
  {...variant,billing_type:'recurring'},
  {...variant,initial_price:71.99001},
  {...variant,initial_price:'71.999'},
  {...variant,initial_price:71.98}
]){
  const rejected=await simulate({...shipping,billingSameAsShipping:true},
    {variantOverride:brokenVariant});
  assert.equal(rejected.result.ok,false);
  assert.equal(rejected.result.reason,'WHOP_VARIANT_NOT_SAME_ORDER_OR_AMOUNT');
  assert.equal(rejected.writes,0);
  assert.equal(rejected.paymentPosts,0);
}
// A non-success Whop response has an uncertain settlement outcome.
// Shopify CAS must remain locked, and a repeated browser attempt must not
// send a second payment POST even when the provider reports HTTP 500.
const unknown=await simulate({...shipping,billingSameAsShipping:true},
  {paymentHttpStatus:500});
assert.equal(unknown.result.ok,false);
assert.equal(unknown.result.locked_for_review,true);
assert.equal(unknown.result.reason,'WHOP_PAYMENT_OUTCOME_REQUIRES_RECONCILIATION');
assert.equal(unknown.ledger.state,'payment_confirmation_preparing');
assert.equal(unknown.writes,2,'claim plus redacted provider diagnostic');
assert.equal(unknown.ledger.payment_provider_http_status,500);
assert.equal(unknown.ledger.payment_failure_reason,'WHOP_PAYMENT_OUTCOME_REQUIRES_RECONCILIATION');
assert.equal(unknown.paymentPosts,1);
const unknownRetry=await createSandboxPaymentFromToken(
  unknown.request,unknown.fetcher,now);
assert.equal(unknownRetry.ok,false);
assert.equal(unknownRetry.reason,'PAYMENT_INTENT_NOT_READY_OR_LOCKED');
assert.equal(unknown.paymentPosts,1,'ambiguous settlement must NEVER trigger a retry');
const denied=await simulate({...shipping,billingSameAsShipping:true},{paymentHttpStatus:403});
assert.equal(denied.result.reason,'WHOP_PAYMENT_CREATE_PERMISSION_DENIED');
assert.equal(denied.ledger.state,'payment_confirmation_preparing');
assert.equal(denied.ledger.payment_provider_http_status,403);
assert.equal(denied.paymentPosts,1);
console.log('PASS simulated Whop payment: decimal total, billing separation, CAS-before-charge, no replay and no secret leakage');

 // A live or ambiguous profile must be rejected before any network request.
 for(const mode of [false,undefined]){
   let calls=0;
   const result=await createSandboxPaymentFromToken({...a.request,profile:{...profile,sandbox:mode}},
     async()=>{calls++;throw Error('unexpected request');},now);
   assert.equal(result.ok,false);
   assert.equal(result.reason,'SANDBOX_PAYMENT_BINDING_INVALID');
   assert.equal(calls,0);
 }
 console.log('PASS sandbox payment rejects production and unclassified account bindings without network calls');
