import test from 'node:test';
import assert from 'node:assert/strict';
import {v38IssueQuoteProof} from '../v38-shopify-quote-proof.js';
import {v39PaymentAudit} from '../v39-payment-audit.js';
const secret='v39-signing-test-only-123456789012345678901234';
const now=1800000000000;
const storeId='store_01';
const companyId='biz_ukZR6ReoaEcKAE';
const planId='plan_qPTerllrdvJsJ',productId='prod_MLz3uYzYkWZ3w';
async function fixture(){
 const quote=await v38IssueQuoteProof({
  secret,now,storeId,whopProfileId:'whop_01',
  whopAccountId:companyId,whopProductId:productId,planId,
  cart:{items:[{variantId:'777',quantity:1}]},
  form:{email:'secret@example.com',firstName:'Test',lastName:'Customer',
    address1:'Hidden Address 11',city:'New York',provinceCode:'NY',zip:'10001'},
  quote:{ready:true,total_estimated:false,shipping_complete:true,
    currency:'USD',total_cents:100,discount:{status:'none'},shipping_groups:[]}
 });
 return {
  secret,reference:quote.reference,paymentId:'pay_mock123',now,
  stores:{store_01:{enabled:true,whop_profile:'whop_01',
    domain:'test-shop.myshopify.com',client_id:'client123',client_secret:'secret123'}},
  whops:{whop_01:{enabled:true,account_id:companyId,product_id:productId,
    api_key:'whop-sandbox-fixture-key'}},
  payment:{id:'pay_mock123',account_id:companyId,variant_id:planId,
    product_id:productId,status:'paid',substatus:'succeeded',
    refunded_at:null,auto_refunded:false,dispute_created_at:null,
    total:{amount:'1.00',currency:'usd'},
    metadata:{shopify_checkout_reference:quote.reference}}
 };
}
function fakeFetch(fx,{lock=false,order=false,failShopify=false}={}){
 const calls=[];
 const fn=async(url,options)=>{
  calls.push({url,method:options.method});
  if(url==='https://api.whop.com/api/v1/payments/pay_mock123'){
   assert.equal(options.method,'GET');
   assert.equal(options.headers.Authorization,'Bearer whop-sandbox-fixture-key');
   return {ok:true,status:200,json:async()=>fx.payment};
  }
  if(url.endsWith('/admin/oauth/access_token')){
   assert.equal(options.method,'POST');
   return failShopify?{ok:false,status:401}:{ok:true,json:async()=>({access_token:'mock-admin-token'})};
  }
  if(url.endsWith('/admin/api/2026-10/graphql.json')){
   assert.equal(options.method,'POST');
   const body=JSON.parse(options.body);
   assert.match(body.query,/metafield\(namespace:"whop_sync"/);
   assert.match(body.variables.key,/^p_[a-f0-9]{64}$/);
   return {ok:true,json:async()=>({data:{
    shop:{id:'gid://shopify/Shop/12',currencyCode:'USD',
      metafield:lock?{value:'pending',compareDigest:'abc'}:null},
    orders:{nodes:order?[{id:'gid://shopify/Order/11',
      metafield:{value:'pay_mock123'}}]:[]}
   }})};
  }
  throw Error('Unexpected network path '+url);
 };
 return {fn,calls};
}
test('independently verifies quote, payment, Shopify lock but never authorizes order',async()=>{
 const fx=await fixture(),fetcher=fakeFetch(fx);
 const result=await v39PaymentAudit({...fx,requestFetch:fetcher.fn});
 assert.equal(result.payment_quote_checks_passed,true);
 assert.equal(result.verified,false);
 assert.equal(result.order_creation_allowed,false);
 assert.equal(result.automatic_order_sync,false);
 assert.equal(result.metadata_reference_matched,true);
 assert.equal(result.shopify_lock_checked,true);
 assert.equal(result.payment_cents,100);
 assert.deepEqual(result.blockers,['durable_checkout_snapshot_missing','safe_order_recovery_not_implemented']);
 assert.equal(fetcher.calls.length,3);
 const serialized=JSON.stringify(result);
 for(const sensitive of ['secret@example.com','Hidden Address 11','whop-sandbox-fixture-key','mock-admin-token',fx.reference])
  assert.equal(serialized.includes(sensitive),false);
});
test('invalid signature rejects without upstream calls',async()=>{
 const fx=await fixture();
 let calls=0;
 const r=await v39PaymentAudit({...fx,reference:'fake',requestFetch:async()=>{calls++;}});
 assert.equal(calls,0);
 assert.deepEqual(r.blockers,['signed_shopify_quote_invalid']);
});
test('wrong merchant binding rejects without provider calls',async()=>{
 const fx=await fixture();fx.whops.whop_01.account_id='biz_wrong';
 let calls=0;
 const r=await v39PaymentAudit({...fx,requestFetch:async()=>{calls++;}});
 assert.equal(calls,0);
 assert.deepEqual(r.blockers,['shopify_whop_binding_mismatch']);
});
for(const [name,edit,expected] of [
 ['nonmatching payment ID',p=>p.id='pay_different','whop_payment_identity_or_status_mismatch'],
 ['unpaid',p=>p.status='pending','whop_payment_identity_or_status_mismatch'],
 ['different account',p=>p.account_id='biz_wrong','whop_payment_identity_or_status_mismatch'],
 ['wrong plan',p=>p.variant_id='plan_wrong','whop_payment_identity_or_status_mismatch'],
 ['wrong product',p=>p.product_id='prod_wrong','whop_payment_identity_or_status_mismatch'],
 ['refund',p=>p.refunded_amount={amount:'1.00',currency:'usd'},'whop_payment_identity_or_status_mismatch'],
 ['wrong amount',p=>p.total.amount='1.01','whop_amount_vs_shopify_quote_mismatch'],
 ['wrong currency',p=>p.total.currency='eur','whop_amount_vs_shopify_quote_mismatch'],
 ['metadata missing',p=>p.metadata={},'shopify_checkout_reference_not_in_whop_payment']
]){
 test('mismatched '+name+' fails closed',async()=>{
  const fx=await fixture();edit(fx.payment);
  const fetcher=fakeFetch(fx);
  const r=await v39PaymentAudit({...fx,requestFetch:fetcher.fn});
  assert.ok(r.blockers.includes(expected));
  assert.equal(r.payment_quote_checks_passed,false);
  assert.equal(r.order_creation_allowed,false);
 });
}
test('existing Shopify payment lock blocks duplicate order candidate',async()=>{
 const fx=await fixture(),fetcher=fakeFetch(fx,{lock:true});
 const r=await v39PaymentAudit({...fx,requestFetch:fetcher.fn});
 assert.ok(r.blockers.includes('payment_already_locked_or_ordered'));
 assert.equal(r.shopify_lock_present,true);
 assert.equal(r.order_creation_allowed,false);
});
test('existing Shopify order in recent audit blocks',async()=>{
 const fx=await fixture(),fetcher=fakeFetch(fx,{order:true});
 const r=await v39PaymentAudit({...fx,requestFetch:fetcher.fn});
 assert.ok(r.blockers.includes('payment_already_locked_or_ordered'));
 assert.equal(r.existing_order_in_recent_sample,true);
});
test('Shopify authorization unavailable fails without exposing secrets',async()=>{
 const fx=await fixture(),fetcher=fakeFetch(fx,{failShopify:true});
 const r=await v39PaymentAudit({...fx,requestFetch:fetcher.fn});
 assert.ok(r.blockers.includes('shopify_lock_status_unavailable'));
 assert.equal(r.shopify_lock_checked,false);
 assert.equal(r.order_creation_allowed,false);
});
test('malformed payment ID fails before quote or fetch',async()=>{
 const fx=await fixture();let calls=0;
 const r=await v39PaymentAudit({...fx,paymentId:'invalid',
   requestFetch:async()=>{calls++}});
 assert.equal(calls,0);
 assert.deepEqual(r.blockers,['payment_id_invalid']);
});
