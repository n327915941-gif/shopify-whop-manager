import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v38IssueQuoteProof} from '../v38-shopify-quote-proof.js';
import {v57AdminOrderOutcome} from '../v57-admin-order-outcome.js';
const now=1800000000000,secret='v57-secret-for-test-12345678901234567890123456';
const paymentId='pay_VerifyV57',orderId='gid://shopify/Order/985';
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
async function fixture(){
 const signed=await v38IssueQuoteProof({secret,now,id:checkoutId,
  storeId:'store_01',whopProfileId:'whop_01',whopAccountId:'biz_test123',
  whopProductId:'prod_test123',planId:'plan_test123',
  cart:{items:[{variantId:'123',quantity:1}]},
  form:{email:'private@example.com',lastName:'User',address1:'Hidden Road',
    city:'San Francisco',provinceCode:'CA',zip:'94107'},
  quote:{total_cents:250,currency:'USD',ready:true,
    total_estimated:false,shipping_complete:true,shipping_groups:[],
    discount:{status:'none'}}});
 const audit={payment_identity_verified:true,quote_signature_verified:true,
  metadata_reference_matched:true,payment_id:paymentId,
  store_id:'store_01',quoted_cents:250};
 const stores={store_01:{enabled:true,domain:'test.myshopify.com',
  client_id:'client_id',client_secret:'client_secret'}};
 const calls=[];
 const requestFetch=async(url,opts)=>{
  calls.push({url,opts});
  if(url.includes('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'mock_access'})};
  if(url.includes('/graphql.json')){
   const body=JSON.parse(opts.body);
   assert.equal(body.variables.id,orderId);
   return {ok:true,json:async()=>({data:{node:{
    id:orderId,displayFinancialStatus:'PAID',currencyCode:'USD',
    currentTotalPriceSet:{shopMoney:{amount:'2.50',currencyCode:'USD'}},
    payment:{value:paymentId},checkout:{value:checkoutId}
   }}})};
  }
  throw Error('unexpected URL');
 };
 return {secret,now,reference:signed.reference,
   paymentId,orderId,audit,stores,requestFetch,calls};
}
test('admin exact order lookup succeeds using actual Shopify paid order evidence',async()=>{
 const f=await fixture();
 const r=await v57AdminOrderOutcome(f);
 assert.equal(r.verified,true);
 assert.equal(r.matched_order_id,orderId);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_retry_allowed,false);
 assert.equal(f.calls.length,2);
 assert.equal(f.calls.some(x=>x.opts.body?.includes('orderCreate')),false);
 assert.equal(JSON.stringify(r).includes('private@example.com'),false);
 assert.equal(JSON.stringify(r).includes('mock_access'),false);
});
test('unverified Whop paid audit blocks all Shopify calls',async()=>{
 const f=await fixture();
 f.audit.payment_identity_verified=false;
 const r=await v57AdminOrderOutcome(f);
 assert.equal(r.verified,false);
 assert.equal(r.reason,'verified_whop_paid_payment_required');
 assert.equal(f.calls.length,0);
});
test('tampered signed reference cannot fetch Shopify order',async()=>{
 const f=await fixture();
 f.reference+='bad';
 const r=await v57AdminOrderOutcome(f);
 assert.equal(r.verified,false);
 assert.equal(f.calls.length,0);
});
test('bad Shopify Order ID cannot reach GraphQL',async()=>{
 const f=await fixture();
 f.orderId='wrong';
 const r=await v57AdminOrderOutcome(f);
 assert.equal(r.verified,false);
 assert.equal(f.calls.length,1);
});
test('production code only attaches outcome when explicitly requested',()=>{
 const worker=fs.readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 assert.ok(worker.includes('body.inspect_shopify_order===true'));
 assert.ok(worker.includes('shopify_order_outcome:exactOrder'));
 assert.ok(worker.includes("if(!await authorized(req,env))return reply({error:'Unauthorized'},401)"));
});
