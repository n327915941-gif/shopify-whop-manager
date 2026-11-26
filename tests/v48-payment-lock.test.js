import test from 'node:test';
import assert from 'node:assert/strict';
import {v38IssueQuoteProof} from '../v38-shopify-quote-proof.js';
import {v39PaymentAudit} from '../v39-payment-audit.js';
import {v47ReconciliationState} from '../v47-reconciliation-state.js';
const secret='test-secret-v48-123456789012345678901234567890',now=1800000000000;
async function ctx({lock=false,order=false,amount='1.00',status='paid'}={}){
 const quote=await v38IssueQuoteProof({
   secret,now,storeId:'store_01',whopProfileId:'whop_01',
   whopAccountId:'biz_ukZR6ReoaEcKAE',whopProductId:'prod_MLz3uYzYkWZ3w',
   planId:'plan_qPTerllrdvJsJ',
   cart:{items:[{variantId:'12',quantity:1}]},
   form:{email:'private@example.com',lastName:'Buyer',address1:'Hidden House',
    city:'Los Angeles',provinceCode:'CA',zip:'90001'},
   quote:{ready:true,total_estimated:false,shipping_complete:true,
    currency:'USD',total_cents:100,discount:{status:'none'},shipping_groups:[]}
 });
 const payment={id:'pay_V48Test',account_id:'biz_ukZR6ReoaEcKAE',
   variant_id:'plan_qPTerllrdvJsJ',product_id:'prod_MLz3uYzYkWZ3w',
   status,substatus:'succeeded',total:{amount,currency:'usd'},
   metadata:{shopify_checkout_reference:quote.reference}};
 const requestFetch=async (url,init)=>{
   if(url.includes('api.whop.com'))return {ok:true,json:async()=>payment};
   if(url.endsWith('/admin/oauth/access_token'))
     return {ok:true,json:async()=>({access_token:'mock-token'})};
   if(url.endsWith('/graphql.json'))
     return {ok:true,json:async()=>({data:{
       shop:{id:'gid://shopify/Shop/123',currencyCode:'USD',
        metafield:lock?{value:'pending',compareDigest:'sha'}:null},
       orders:{nodes:order?[{id:'gid://shopify/Order/99',metafield:{value:payment.id}}]:[]}
     }})};
   throw Error('Unexpected URL');
 };
 return {
   secret,reference:quote.reference,paymentId:payment.id,now,requestFetch,
   stores:{store_01:{enabled:true,domain:'test.myshopify.com',
    client_id:'id',client_secret:'secret',whop_profile:'whop_01'}},
   whops:{whop_01:{enabled:true,account_id:'biz_ukZR6ReoaEcKAE',
    product_id:'prod_MLz3uYzYkWZ3w',api_key:'key'}}
 };
}
test('paid Whop with existing Shopify lock is LOCK_PRESENT, not unpaid',async()=>{
 const audit=await v39PaymentAudit(await ctx({lock:true}));
 assert.equal(audit.payment_identity_verified,true);
 assert.equal(audit.payment_quote_checks_passed,false);
 assert.equal(v47ReconciliationState(audit).state,'LOCK_PRESENT');
 assert.equal(v47ReconciliationState(audit).order_creation_allowed,false);
});
test('paid Whop with observed order is ORDER_OBSERVED, not duplicate candidate',async()=>{
 const audit=await v39PaymentAudit(await ctx({order:true}));
 assert.equal(audit.payment_identity_verified,true);
 assert.equal(v47ReconciliationState(audit).state,'ORDER_OBSERVED');
});
test('wrong Whop amount is PAYMENT_UNVERIFIED despite a Shopify lock',async()=>{
 const audit=await v39PaymentAudit(await ctx({lock:true,amount:'2.00'}));
 assert.equal(audit.payment_identity_verified,false);
 assert.equal(v47ReconciliationState(audit).state,'PAYMENT_UNVERIFIED');
});
test('unpaid Whop status is PAYMENT_UNVERIFIED even if an order exists',async()=>{
 const audit=await v39PaymentAudit(await ctx({order:true,status:'pending'}));
 assert.equal(audit.payment_identity_verified,false);
 assert.equal(v47ReconciliationState(audit).state,'PAYMENT_UNVERIFIED');
});
test('missing snapshot remains unverified even if payment and lock are clear',async()=>{
 const audit=await v39PaymentAudit(await ctx());
 assert.equal(audit.payment_identity_verified,true);
 assert.equal(v47ReconciliationState(audit).state,'SNAPSHOT_UNVERIFIED');
});
