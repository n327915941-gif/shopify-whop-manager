import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v38IssueQuoteProof} from '../v38-shopify-quote-proof.js';
import {v41SealSnapshot} from '../v41-shopify-snapshot.js';
import {v43PaymentSnapshotAudit} from '../v43-payment-snapshot-audit.js';

const secret='v43-secret-for-tests-12345678901234567890123';
const now=1800000000000,shopId='gid://shopify/Shop/12345';
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
async function fixture(){
 const fields={
  secret,now,id:checkoutId,
  storeId:'store_01',whopProfileId:'whop_01',
  whopAccountId:'biz_ukZR6ReoaEcKAE',
  whopProductId:'prod_MLz3uYzYkWZ3w',planId:'plan_qPTerllrdvJsJ',
  cart:{items:[{variantId:'101',quantity:1}]},
  form:{email:'secretbuyer@example.com',firstName:'Test',lastName:'Buyer',
   address1:'Private Road 99',city:'San Francisco',provinceCode:'CA',
   zip:'94110',shippingHandles:['ship1']},
  quote:{ready:true,shipping_complete:true,total_estimated:false,
   currency:'USD',total_cents:100,discount:{status:'none'},
   shipping_groups:[{group_index:0,selected_handle:'ship1'}]}
 };
 const proof=await v38IssueQuoteProof(fields);
 const snapshot={checkout_id:proof.checkout_id,store_id:fields.storeId,
  reference:proof.reference,cart:fields.cart,form:fields.form,quote:fields.quote,
  issued_at:now,expires_at:now+900000};
 const record=await v41SealSnapshot({secret,shopId,snapshot,now});
 const payment={id:'pay_test123',account_id:fields.whopAccountId,
  variant_id:fields.planId,product_id:fields.whopProductId,
  status:'paid',substatus:'succeeded',
  total:{amount:'1.00',currency:'usd'},
  metadata:{shopify_checkout_reference:proof.reference}};
 const config={
  secret,reference:proof.reference,paymentId:payment.id,now,
  stores:{store_01:{enabled:true,domain:'example-shop.myshopify.com',
    client_id:'shop-client',client_secret:'shop-secret',whop_profile:'whop_01'}},
  whops:{whop_01:{enabled:true,api_key:'whop-key-fixture',
    account_id:fields.whopAccountId,product_id:fields.whopProductId}}
 };
 return {config,fields,payment,record,snapshot};
}
function mock(fx,{missing=false,failWhop=false}={}){
 const calls=[];
 const requestFetch=async(url,opts)=>{
  calls.push(url);
  if(url.includes('api.whop.com/api/v1/payments/'))
   return failWhop?{ok:false,status:403}:{ok:true,status:200,json:async()=>fx.payment};
  if(url.endsWith('oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'test-admin-token'})};
  if(url.includes('/graphql.json')){
   const {query}=JSON.parse(opts.body);
   if(query.includes('whop_sync'))
    return {ok:true,json:async()=>({data:{
     shop:{id:shopId,currencyCode:'USD',metafield:null},
     orders:{nodes:[]}}})};
   if(query.includes('query{shop{id}}'))
    return {ok:true,json:async()=>({data:{shop:{id:shopId}}})};
   if(query.includes('whop_checkout'))
    return {ok:true,json:async()=>({data:{shop:{id:shopId,
      metafield:missing?null:{
        value:fx.record.value,compareDigest:'test-digest'}}}})};
  }
  throw Error('Unexpected test URL');
 };
 return {requestFetch,calls};
}
test('recovers encrypted Shopify snapshot after verifying actual payment/reference',async()=>{
 const fx=await fixture(),upstream=mock(fx);
 const r=await v43PaymentSnapshotAudit({...fx.config,requestFetch:upstream.requestFetch});
 assert.equal(r.checkout_snapshot_verified,true);
 assert.equal(r.checkout_snapshot_reason,'encrypted_shopify_snapshot_and_signed_quote_matched');
 assert.equal(r.payment_quote_checks_passed,true);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.verified,false);
 assert.equal(r.automatic_order_sync,false);
 assert.equal(r.customer_pii_exposed,false);
 assert.deepEqual(r.blockers,['safe_order_recovery_not_implemented']);
 const json=JSON.stringify(r);
 for(const sensitive of ['secretbuyer@example.com','Private Road 99',
  'test-admin-token','shop-secret',fx.config.reference])
  assert.equal(json.includes(sensitive),false);
 assert.equal(upstream.calls.length,6);
});
test('missing encrypted Shopify snapshot keeps durable snapshot blocker',async()=>{
 const fx=await fixture(),upstream=mock(fx,{missing:true});
 const r=await v43PaymentSnapshotAudit({...fx.config,requestFetch:upstream.requestFetch});
 assert.equal(r.checkout_snapshot_verified,false);
 assert.ok(r.blockers.includes('durable_checkout_snapshot_missing'));
 assert.ok(r.blockers.includes('encrypted_shopify_checkout_snapshot_missing'));
 assert.equal(r.order_creation_allowed,false);
});
test('encrypted snapshot with wrong address rejected even if encrypted correctly',async()=>{
 const fx=await fixture(),altered={...fx.snapshot,
  form:{...fx.snapshot.form,address1:'Fake Changed Address'}};
 fx.record=await v41SealSnapshot({secret,shopId,snapshot:altered,now});
 const r=await v43PaymentSnapshotAudit({...fx.config,requestFetch:mock(fx).requestFetch});
 assert.equal(r.checkout_snapshot_verified,false);
 assert.ok(r.blockers.includes('encrypted_snapshot_does_not_match_signed_shopify_quote'));
});
test('invalid Whop metadata prevents any private snapshot read',async()=>{
 const fx=await fixture();fx.payment.metadata={};
 const m=mock(fx),r=await v43PaymentSnapshotAudit({...fx.config,requestFetch:m.requestFetch});
 assert.equal(r.checkout_snapshot_verified,false);
 assert.ok(r.blockers.includes('prior_whop_payment_or_quote_check_failed'));
 assert.equal(m.calls.some(x=>x.includes('whop_checkout')),false);
});
test('provider payment failure does not query customer snapshot',async()=>{
 const fx=await fixture(),m=mock(fx,{failWhop:true});
 const r=await v43PaymentSnapshotAudit({...fx.config,requestFetch:m.requestFetch});
 assert.equal(r.checkout_snapshot_verified,false);
 assert.equal(m.calls.length,1);
});
test('Worker actually imports every helper used by the signed quote and snapshot route',()=>{
 const worker=fs.readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 for(const exported of ['v38IssueQuoteProof','v42PersistVerifiedCheckout',
  'v43PaymentSnapshotAudit'])
  assert.match(worker,new RegExp('import \\\\{'+exported+'\\\\}'));
 assert.equal(worker.includes('await v39PaymentAudit({'),false);
 assert.match(worker,/await v43PaymentSnapshotAudit\(/);
});
