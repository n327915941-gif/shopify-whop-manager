import test from 'node:test';
import assert from 'node:assert/strict';
import {v38IssueQuoteProof} from '../v38-shopify-quote-proof.js';
import {v41SealSnapshot,v41UnsealSnapshot} from '../v41-shopify-snapshot.js';
import {v39PaymentAudit} from '../v39-payment-audit.js';
import {v71BuildWhopTransactionCandidate} from '../v71-whop-transaction-dryrun.js';
import {v70ClassifyOrderCreateOutcome} from '../v70-order-create-outcome.js';
const secret='v73-offline-full-chain-secret-12345678901234567890';
const now=1800000000000;
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
const paymentId='pay_V73Sandbox123';
const orderId='gid://shopify/Order/4001';
const shopId='gid://shopify/Shop/555';
async function fixture(){
 const cart={items:[{variantId:'123',quantity:2}]};
 const form={email:'synthetic@example.invalid',lastName:'Test',
  address1:'100 Fictional Street',city:'Seattle',provinceCode:'WA',zip:'98101'};
 const quote={ready:true,total_estimated:false,shipping_complete:true,
  currency:'USD',total_cents:1250,shipping_cents:250,discount:{status:'none'},
  shipping_groups:[{selected_handle:'ground',options:[{
   handle:'ground',title:'Ground',price_cents:250}]}],
  line_cost_evidence:{verified:true,line_totals:{
   total_cents:1000,allocated_discount_cents:0},
   lines:[{variant_id:'123',quantity:2,subtotal_cents:1000,
    total_cents:1000,allocated_discount_cents:0}]},
  cart_completeness_evidence:{verified:true},
  shipping_discount_evidence:{verified:true,shipping_discount_cents:0,
   shipping_net_cents:250},
  discount_application_evidence:{verified:true,total_applied_discount_cents:0},
  net_shipping_reconciliation:{verified:true,unclassified_residual_cents:0}
 };
 const proof=await v38IssueQuoteProof({
  secret,now,id:checkoutId,storeId:'store_01',whopProfileId:'whop_01',
  whopAccountId:'biz_V73',whopProductId:'prod_V73',planId:'plan_V73',
  cart,form,quote
 });
 const snapshot={checkout_id:checkoutId,store_id:'store_01',
  reference:proof.reference,cart,form,quote,issued_at:now,expires_at:now+900000};
 const envelope=await v41SealSnapshot({secret,shopId,snapshot,now});
 const decoded=await v41UnsealSnapshot({secret,shopId,checkoutId,
  record:envelope.value,now});
 assert.equal(decoded.ok,true);
 const whop={id:paymentId,account_id:'biz_V73',product_id:'prod_V73',
  variant_id:'plan_V73',status:'paid',substatus:'succeeded',
  total:{amount:'12.50',currency:'usd'},
  metadata:{shopify_checkout_reference:proof.reference}};
 const urls=[];
 const requestFetch=async(url)=>{
  urls.push(url);
  if(url.includes('/api/v1/payments/')){
   return {ok:true,json:async()=>whop};
  }
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'private-token'})};
  if(url.endsWith('/graphql.json'))
   return {ok:true,json:async()=>({data:{
    shop:{id:shopId,currencyCode:'USD',metafield:null},
    orders:{nodes:[]}
   }})};
  throw Error('unexpected provider route');
 };
 const audit=await v39PaymentAudit({
  secret,reference:proof.reference,paymentId,now:now+30000,
  stores:{store_01:{enabled:true,whop_profile:'whop_01',
   domain:'store.myshopify.com',client_id:'id',client_secret:'secret'}},
  whops:{whop_01:{enabled:true,account_id:'biz_V73',
   product_id:'prod_V73',api_environment:'sandbox',api_key:'sandbox-test-key'}},
  requestFetch
 });
 return {audit,urls,whop,decoded,proof,secret,now:now+30000};
}
test('Whop sandbox paid -> encrypted snapshot -> same-order identity and SALE preview -> Shopify paid readback',async()=>{
 const f=await fixture();
 assert.equal(f.audit.payment_identity_verified,true);
 assert.equal(f.audit.provider_environment,'sandbox');
 assert.equal(f.urls[0],'https://sandbox-api.whop.com/api/v1/payments/'+paymentId);
 const draftPreview={ok:true,draft_tax_cents:0,draft_discount_cents:0,
  draft_total_cents:1250,shopify_quote_total_cents:1250,
  storefront_unclassified_residual_cents:0};
 const audit={...f.audit,checkout_snapshot_verified:true};
 const preview=await v71BuildWhopTransactionCandidate({
  audit,snapshot:f.decoded.snapshot,draftPreview,secret:f.secret,
  reference:f.proof.reference,paymentId,now:f.now
 });
 assert.equal(preview.ok,true);
 assert.equal(preview.privateOrderInput.metafields.length,2);
 assert.equal(preview.privateOrderInput.transactions[0].test,true);
 assert.equal(preview.privateOrderInput.transactions[0].amountSet.shopMoney.amount,'12.50');
 const checked=await v70ClassifyOrderCreateOutcome({
  paymentId,checkoutId,expectedCents:1250,
  response:{data:{orderCreate:{order:{id:orderId},userErrors:[]}}},
  graphql:async()=>({node:{
   id:orderId,displayFinancialStatus:'PAID',currencyCode:'USD',
   currentTotalPriceSet:{shopMoney:{amount:'12.50',currencyCode:'USD'}},
   payment:{value:paymentId},checkout:{value:checkoutId}
  }})
 });
 assert.equal(checked.state,'EXACT_ORDER_VERIFIED');
 assert.equal(checked.automatic_retry_allowed,false);
 assert.equal(preview.summary.order_creation_allowed,false);
});
test('a mismatched provider amount prevents even previewing external paid Shopify SALE',async()=>{
 const f=await fixture();
 const audit={...f.audit,checkout_snapshot_verified:true,payment_cents:999};
 const candidate=await v71BuildWhopTransactionCandidate({
  audit,snapshot:f.decoded.snapshot,secret:f.secret,
  reference:f.proof.reference,paymentId,now:f.now,
  draftPreview:{ok:true,draft_tax_cents:0,draft_discount_cents:0,
   draft_total_cents:1250,shopify_quote_total_cents:1250,
   storefront_unclassified_residual_cents:0}
 });
 assert.equal(candidate.ok,false);
 assert.equal(candidate.order_creation_allowed,false);
});
test('even a positive provider mock has no automatic order creation or retries',async()=>{
 const f=await fixture();
 assert.equal(f.audit.order_creation_allowed,false);
 assert.equal(f.audit.automatic_order_sync,false);
 const r=await v70ClassifyOrderCreateOutcome({
  response:null,error:new Error('timeout'),paymentId,checkoutId,expectedCents:1250
 });
 assert.equal(r.automatic_retry_allowed,false);
});
