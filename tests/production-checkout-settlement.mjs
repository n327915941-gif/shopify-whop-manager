import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {sealCheckoutCustomer} from '../checkout-customer.js';
import {issueSandboxBuyerQuoteProof} from '../sandbox-buyer-quote-proof.js';
import {createProductionPaymentFromToken} from '../sandbox-payment-element-charge.js';
import {settleProductionCheckout} from '../production-checkout-settlement.js';
globalThis.crypto??=webcrypto;
const hash='c'.repeat(64),intentId='ci_'+hash.slice(0,56),storeId='fixture',paymentId='pay_Fixture';
const store={enabled:true,domain:'fixture.myshopify.com',whop_profile:'fixture',client_id:'fixture',client_secret:'fixture'};
const profile={enabled:true,sandbox:false,account_id:'biz_Fixture',product_id:'prod_Fixture',api_key:'fixture'};
const env={ADMIN_TOKEN:'fixture-very-long-encryption-secret',WHOP_PRODUCTION_ORDER_WRITE_ENABLED:'true',
  WHOP_PRODUCTION_RELEASE:JSON.stringify({enabled:true,shop:store.domain,account_id:profile.account_id,product_id:profile.product_id,profile:store.whop_profile,approval_reference:'fixture-only-not-a-real-release'})};
const now=Math.floor(Date.now()/1000),quoteProof=await issueSandboxBuyerQuoteProof(env,storeId,hash,now);
const customer={email:'buyer@example.com',lastName:'Fixture',address1:'123 Example Road',city:'Columbus',provinceCode:'OH',zip:'43215'};
const record={v:2,environment:'production',account_id:profile.account_id,product_id:profile.product_id,store:storeId,profile:store.whop_profile,
 quote_hash:hash,state:'variant_created',currency:'USD',subtotal_cents:5000,shipping_cents:1000,tax_cents:0,discount_cents:0,total_cents:6000,
 items:[{variantId:'123',quantity:1}],selected_shipping:[{title:'Standard',price_cents:1000}],
 line_price_snapshot:{source:'shopify_storefront_cart_line_cost',subtotal_cents:5000,items:[{variantId:'123',quantity:1,unit_price_cents:5000,subtotal_cents:5000}]},
 expires_at:now+900,variant_id:'plan_Fixture',variant_amount_cents:6000,sealed_customer:await sealCheckoutCustomer(env,hash,customer)};
const metadata={shopify_intent_id:intentId,shopify_store_id:storeId,shopify_quote_digest:hash,shopify_total_cents:'6000',shopify_currency:'USD',shopify_checkout_environment:'production'};
const variant={id:record.variant_id,account:{id:profile.account_id},product:{id:profile.product_id},billing_type:'one_time',currency:'usd',initial_price:60,metadata};
const payment={id:paymentId,account_id:profile.account_id,product_id:profile.product_id,variant_id:variant.id,status:'paid',substatus:'succeeded',paid_at:new Date().toISOString(),presentment_total:{currency:'usd',amount:'60.00'},presentment_refunded_amount:{currency:'usd',amount:'0.00'},auto_refunded:false,metadata};
const args={env,storeId,store,profile,intentId,paymentId,quoteProof,confirmationToken:'ctok_FixtureOnly'};
function fixture({receiptPatch={},wrongOrder=false}={}){
 let ledger={...record},digest='d0',writes=0,posts=0,orders=0,calls=0;
 const money=amount=>({shopMoney:{amount,currencyCode:'USD'}});
 const fetcher=async(url,opt={})=>{
  calls++;
  if(url.endsWith('/oauth/access_token'))return Response.json({access_token:'fixture'});
  if(url.startsWith('https://api.whop.com/api/v1/')){
   if(url.endsWith('/variants/plan_Fixture'))return Response.json(variant);
   if(url.endsWith('/payments/pay_Fixture'))return Response.json({...payment,...receiptPatch});
   if(url.endsWith('/payments')&&opt.method==='POST'){
    posts++;assert.equal(ledger.state,'payment_confirmation_preparing');
    const body=JSON.parse(opt.body);assert.equal(body.variant_id,variant.id);
    assert.equal(body.metadata.shopify_checkout_environment,'production');
    assert.equal(body.confirmation_token,'ctok_FixtureOnly');
    assert.equal(opt.headers['Idempotency-Key'],'shopify-production-ctok-'+intentId);
    return Response.json(payment);
   }
  }
  assert.ok(url.endsWith('/graphql.json'));
  const {query,variables}=JSON.parse(opt.body);
  if(query.includes('metafieldsSet')){
   assert.equal(variables.m[0].compareDigest,digest);
   ledger=JSON.parse(variables.m[0].value);digest='d'+ ++writes;
   return Response.json({data:{metafieldsSet:{metafields:[{id:'gid://shopify/Metafield/1',compareDigest:digest}],userErrors:[]}}});
  }
  if(query.includes('orderCreate')){
   orders++;assert.equal(ledger.state,'order_create_preparing');
   assert.equal(variables.order.test,false);assert.equal(variables.order.transactions[0].test,false);
   assert.equal(variables.order.transactions[0].amountSet.shopMoney.amount,'60.00');
   return Response.json({data:{orderCreate:{order:{id:'gid://shopify/Order/123'},userErrors:[]}}});
  }
  if(query.includes('order(id:'))return Response.json({data:{order:{id:'gid://shopify/Order/123',test:false,displayFinancialStatus:'PAID',totalPriceSet:money(wrongOrder?'61.00':'60.00'),totalTaxSet:money('0.00'),totalDiscountsSet:money('0.00'),totalShippingPriceSet:money('10.00'),lineItems:{nodes:[{variant:{id:'gid://shopify/ProductVariant/123'},quantity:1,originalUnitPriceSet:money('50.00')}]},metafield:{value:paymentId}}}});
  return Response.json({data:{shop:{id:'gid://shopify/Shop/1',currencyCode:'USD',metafield:{value:JSON.stringify(ledger),compareDigest:digest}}}});
 };
 return {fetcher,stats:()=>({ledger,writes,posts,orders,calls})};
}
const f=fixture();
assert.equal((await createProductionPaymentFromToken(args,f.fetcher,now)).ok,true);
assert.equal(f.stats().ledger.state,'payment_confirmation_submitted');
assert.equal((await settleProductionCheckout(args,f.fetcher)).ok,true);
assert.equal(f.stats().ledger.state,'order_created');
assert.equal(f.stats().posts,1);assert.equal(f.stats().orders,1);
assert.equal((await settleProductionCheckout(args,f.fetcher)).reused,true);
assert.equal((await createProductionPaymentFromToken(args,f.fetcher,now)).ok,false);
assert.equal(f.stats().posts,1);assert.equal(f.stats().orders,1);
assert.doesNotMatch(JSON.stringify(f.stats().ledger),/ctok_|buyer@example.com/);
for(const patch of [{status:'pending'},{presentment_total:{currency:'usd',amount:'59.99'}},{sandbox:true}]){
 const g=fixture({receiptPatch:patch});
 assert.equal((await createProductionPaymentFromToken(args,g.fetcher,now)).ok,true);
 assert.equal((await settleProductionCheckout(args,g.fetcher)).ok,false);
 assert.equal(g.stats().orders,0);
}
const h=fixture({wrongOrder:true});assert.equal((await createProductionPaymentFromToken(args,h.fetcher,now)).ok,true);
assert.equal((await settleProductionCheckout(args,h.fetcher)).ok,false);
assert.equal((await settleProductionCheckout(args,h.fetcher)).ok,false);
assert.equal(h.stats().orders,1);
const denied=fixture();const noRelease={...args,env:{ADMIN_TOKEN:env.ADMIN_TOKEN}};
assert.equal((await createProductionPaymentFromToken(noRelease,denied.fetcher,now)).ok,false);
assert.equal((await settleProductionCheckout(noRelease,denied.fetcher)).ok,false);
assert.equal(denied.stats().calls,0);
console.log('PASS isolated Production token payment -> independently verified receipt -> one paid order -> exact readback; duplicates and mismatches blocked');
