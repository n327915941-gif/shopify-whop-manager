import test from 'node:test';
import assert from 'node:assert/strict';
import {v38IssueQuoteProof} from '../v38-shopify-quote-proof.js';
import {v39PaymentAudit} from '../v39-payment-audit.js';
const secret='v72-environment-verified-secret-12345678901234567890';
const now=1800000000000;
async function fixture(env='sandbox'){
 const proof=await v38IssueQuoteProof({secret,now,
  storeId:'store_01',whopProfileId:'whop_01',
  whopAccountId:'biz_v72Test',whopProductId:'prod_v72Test',
  planId:'plan_v72Test',
  cart:{items:[{variantId:'555',quantity:1}]},
  form:{email:'hidden@example.invalid',lastName:'Test',
   address1:'100 Hidden Road',city:'Seattle',provinceCode:'WA',zip:'98101'},
  quote:{ready:true,total_estimated:false,shipping_complete:true,
   currency:'USD',total_cents:100,discount:{status:'none'},shipping_groups:[]}
 });
 const paymentId='pay_testV72';
 const payment={id:paymentId,account_id:'biz_v72Test',
  variant_id:'plan_v72Test',product_id:'prod_v72Test',
  status:'paid',substatus:'succeeded',total:{amount:'1.00',currency:'usd'},
  metadata:{shopify_checkout_reference:proof.reference}};
 const whops={whop_01:{enabled:true,account_id:'biz_v72Test',
  product_id:'prod_v72Test',api_key:'private-api-key',
  ...(env===undefined?{}:{api_environment:env})}};
 const stores={store_01:{enabled:true,whop_profile:'whop_01',
  domain:'test.myshopify.com',client_id:'client',client_secret:'secret'}};
 const called=[];
 const requestFetch=async(url,opts)=>{
  called.push(url);
  if(url.includes('/api/v1/payments/'))return {ok:true,json:async()=>payment};
  if(url.includes('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'shopify-test-access'})};
  if(url.endsWith('/graphql.json'))
   return {ok:true,json:async()=>({data:{
    shop:{id:'gid://shopify/Shop/123',currencyCode:'USD',metafield:null},
    orders:{nodes:[]}}})};
  throw Error('unexpected URL');
 };
 return {secret,reference:proof.reference,paymentId,now,
  stores,whops,requestFetch,called};
}
test('sandbox profile reads authenticated Whop sandbox API and marks provider environment',async()=>{
 const f=await fixture('sandbox');
 const r=await v39PaymentAudit(f);
 assert.equal(r.payment_identity_verified,true);
 assert.equal(r.provider_environment,'sandbox');
 assert.equal(r.provider_environment_verified,true);
 assert.equal(f.called[0],'https://sandbox-api.whop.com/api/v1/payments/pay_testV72');
 assert.equal(r.order_creation_allowed,false);
});
test('default historic credentials retain production API behavior',async()=>{
 const f=await fixture(undefined);
 delete f.whops.whop_01.api_environment;
 const r=await v39PaymentAudit(f);
 assert.equal(r.payment_identity_verified,true);
 assert.equal(r.provider_environment,'live');
 assert.equal(f.called[0],'https://api.whop.com/api/v1/payments/pay_testV72');
});
test('invalid environment cannot be sent to arbitrary Whop host',async()=>{
 const f=await fixture('http://malicious.invalid');
 const r=await v39PaymentAudit(f);
 assert.deepEqual(r.blockers,['whop_api_environment_invalid']);
 assert.equal(f.called.length,0);
});
test('redacted payment audit never exposes Whop or Shopify secrets',async()=>{
 const f=await fixture('sandbox');
 const r=await v39PaymentAudit(f);
 const json=JSON.stringify(r);
 for(const item of ['private-api-key','shopify-test-access','hidden@example.invalid'])
  assert.equal(json.includes(item),false);
});
