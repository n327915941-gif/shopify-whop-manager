import test from 'node:test';
import assert from 'node:assert/strict';
import {v38IssueQuoteProof} from '../v38-shopify-quote-proof.js';
import {v78CheckZeroWritePreflight} from '../v78-zero-write-preflight.js';
const secret='v78-test-signed-checkout-secret-12345678901234567890',now=1800000000000;
const shopId='gid://shopify/Shop/1234',checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9',paymentId='pay_V78Secure';
async function fixture(){
 const cart={items:[{variantId:'123',quantity:2}]};
 const form={email:'sensitive@example.invalid',lastName:'Sensitive',address1:'100 Private Road',city:'Seattle',provinceCode:'WA',zip:'98101'};
 const quote={ready:true,total_estimated:false,shipping_complete:true,currency:'USD',total_cents:1250,shipping_cents:250,discount:{status:'none'},
  shipping_groups:[{selected_handle:'standard',options:[{handle:'standard',title:'Standard',price_cents:250}]}],
  cart_completeness_evidence:{verified:true},
  line_cost_evidence:{verified:true,line_totals:{total_cents:1000,allocated_discount_cents:0},lines:[{variant_id:'123',quantity:2,subtotal_cents:1000,total_cents:1000,allocated_discount_cents:0}]},
  shipping_discount_evidence:{verified:true,shipping_net_cents:250,shipping_discount_cents:0},
  discount_application_evidence:{verified:true,total_applied_discount_cents:0},
  net_shipping_reconciliation:{verified:true,unclassified_residual_cents:0}};
 const proof=await v38IssueQuoteProof({secret,now,id:checkoutId,storeId:'store_01',whopProfileId:'whop_01',whopAccountId:'biz_V78',whopProductId:'prod_V78',planId:'plan_V78',cart,form,quote});
 const snapshot={checkout_id:checkoutId,store_id:'store_01',reference:proof.reference,quote,cart,form};
 const audit={payment_id:paymentId,payment_cents:1250,quoted_cents:1250,store_id:'store_01',
  payment_identity_verified:true,quote_signature_verified:true,metadata_reference_matched:true,
  checkout_snapshot_verified:true,provider_environment:'sandbox',provider_environment_verified:true};
 const draftPreview={ok:true,draft_tax_cents:0,draft_discount_cents:0,draft_total_cents:1250,shopify_quote_total_cents:1250,storefront_unclassified_residual_cents:0};
 const key='p_'.padEnd(64,'a');
 let record=null,reads=0;
 const graphql=async(query)=>{
  reads++;
  if(query.includes('shop{id metafield(namespace:'))
   return {shop:{id:shopId,metafield:record}};
  if(query.includes('orders(first:'))
   return {orders:{pageInfo:{hasNextPage:false,endCursor:null},nodes:[]}};
  if(query.includes('node(id:$id)'))
   return {node:{id:'gid://shopify/Order/9',displayFinancialStatus:'PAID',currencyCode:'USD',
    currentTotalPriceSet:{shopMoney:{amount:'12.50',currencyCode:'USD'}},
    payment:{value:paymentId},checkout:{value:checkoutId}}};
  throw Error('unexpected query');
 };
 return {secret,reference:proof.reference,paymentId,shopId,snapshot,audit,draftPreview,now:now+30000,graphql,
  setLock(x){record=x},get reads(){return reads}};
}
test('no lock and complete evidence yields human-review candidate, never permission to create',async()=>{
 const f=await fixture(),r=await v78CheckZeroWritePreflight(f);
 assert.equal(r.state,'STAGING_CANDIDATE');
 assert.equal(r.verified,true);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_retry_allowed,false);
 assert.equal(r.manual_review_required,true);
 assert.equal(r.search_exhaustive,false);
 const json=JSON.stringify(r);
 for(const secret of [f.paymentId,f.reference,'sensitive@example.invalid','100 Private Road'])
  assert.equal(json.includes(secret),false);
});
test('reserved lock prevents any new candidate even after an unknown order response',async()=>{
 const f=await fixture();
 f.setLock({compareDigest:'digest',value:JSON.stringify({
  v:51,state:'reserved',payment_id:paymentId,checkout_id:checkoutId,reserved_at:now})});
 const r=await v78CheckZeroWritePreflight(f);
 assert.equal(r.state,'RESERVED');assert.equal(r.verified,false);
 assert.equal(r.automatic_retry_allowed,false);
});
test('committed lock routes to independent order status, never a second candidate',async()=>{
 const f=await fixture();
 f.setLock({compareDigest:'digest',value:JSON.stringify({
  v:51,state:'committed',payment_id:paymentId,checkout_id:checkoutId,
  reserved_at:now,shopify_order_id:'gid://shopify/Order/9'})});
 const r=await v78CheckZeroWritePreflight(f);
 assert.equal(r.state,'ALREADY_RESERVED_OR_COMMITTED');
 assert.equal(r.independently_verified_order,true);
 assert.equal(r.order_creation_allowed,false);
});
test('mismatched payment amount and unknown lock read fail closed',async()=>{
 const f=await fixture();f.audit.payment_cents=1251;
 assert.equal((await v78CheckZeroWritePreflight(f)).state,'EVIDENCE_MISSING');
 const g=await fixture();
 g.graphql=async()=>{throw Error('timeout')};
 const r=await v78CheckZeroWritePreflight(g);
 assert.equal(r.state,'LOCK_UNKNOWN');
 assert.equal(r.automatic_retry_allowed,false);
});


test('even with absent lock, a matching Shopify order blocks the new-order candidate',async()=>{
 const f=await fixture(),base=f.graphql;
 f.graphql=async(query,vars)=>{
  if(query.includes('orders(first:'))return {orders:{
   pageInfo:{hasNextPage:false,endCursor:null},
   nodes:[{id:'gid://shopify/Order/9',payment:{value:paymentId},
    checkout:{value:checkoutId}}]
  }};
  return base(query,vars);
 };
 const r=await v78CheckZeroWritePreflight(f);
 assert.equal(r.state,'ORDER_MAY_EXIST');
 assert.equal(r.discovery_state,'MATCHED_ORDER');
 assert.equal(r.independently_verified_order,true);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_retry_allowed,false);
});
test('Shopify order search timeout blocks candidate even when lock appears absent',async()=>{
 const f=await fixture(),base=f.graphql;
 f.graphql=async(query,vars)=>{
  if(query.includes('orders(first:'))throw Error('Shopify unavailable');
  return base(query,vars);
 };
 const r=await v78CheckZeroWritePreflight(f);
 assert.equal(r.state,'ORDER_MAY_EXIST');
 assert.equal(r.discovery_state,'UNKNOWN');
 assert.equal(r.verified,false);
 assert.equal(r.automatic_retry_allowed,false);
});
test('payment marker in Shopify order bound to a different checkout is a hard conflict',async()=>{
 const f=await fixture(),base=f.graphql;
 f.graphql=async(query,vars)=>{
  if(query.includes('orders(first:'))return {orders:{
   pageInfo:{hasNextPage:false,endCursor:null},
   nodes:[{id:'gid://shopify/Order/9',payment:{value:paymentId},
    checkout:{value:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'}}]
  }};
  return base(query,vars);
 };
 const r=await v78CheckZeroWritePreflight(f);
 assert.equal(r.state,'ORDER_MAY_EXIST');
 assert.equal(r.discovery_state,'CONFLICT');
 assert.equal(r.order_creation_allowed,false);
});
