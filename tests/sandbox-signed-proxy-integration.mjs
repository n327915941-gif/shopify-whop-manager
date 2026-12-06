import assert from 'node:assert/strict';
import worker from '../worker.js';
import {issueMerchantPreviewTicket,verifyMerchantPreviewTicket} from '../merchant-preview-ticket.js';
import {issueSandboxBuyerQuoteProof} from '../sandbox-buyer-quote-proof.js';
import {webcrypto} from 'node:crypto';
globalThis.crypto??=webcrypto;
const enc=new TextEncoder();
const storeId='store_01';
const store={enabled:true,whop_embed_test_enabled:true,whop_profile:'sandbox',
  domain:'example.myshopify.com',client_id:'client1',client_secret:'secret1'};
const profile={enabled:true,sandbox:true,account_id:'biz_Test',
  product_id:'prod_Test',api_key:'testAPI',webhook_secret:'testHook'};
const env={WHOP_PAYMENT_COMPONENT_ORIGIN:'https://payment-component.example.test',
  WORKER_BASE_URL:'https://worker.test',SHOPIFY_STORES:JSON.stringify({[storeId]:store}),
  WHOP_ACCOUNTS:JSON.stringify({sandbox:profile}),
  ADMIN_TOKEN:'test-long-admin-token-that-exceeds-minimum-24'};
const buyer={email:'test@example.com',firstName:'Test',lastName:'Customer',
  address1:'123 Test Road',address2:'',city:'Austin',provinceCode:'TX',
  zip:'78701',phone:'5551234567',shippingHandles:['Express']};
const cart={currency:'USD',totalCents:5699,
  items:[{variant_id:'123',quantity:1}]};
const sha=async data=>Array.from(new Uint8Array(
  await crypto.subtle.digest('SHA-256',enc.encode(JSON.stringify(data)))))
  .map(x=>x.toString(16).padStart(2,'0')).join('');
const fpKey=await crypto.subtle.importKey('raw',enc.encode(env.ADMIN_TOKEN),
  {name:'HMAC',hash:'SHA-256'},false,['sign']);
const buyerString=JSON.stringify({email:'test@example.com',first:'Test',
  last:'Customer',address1:'123 Test Road',address2:'',city:'Austin',
  province:'TX',zip:'78701',phone:'5551234567',
  billingSameAsShipping:true});
const buyerFingerprint=Array.from(new Uint8Array(await crypto.subtle.sign(
  'HMAC',fpKey,enc.encode(buyerString))))
  .map(x=>x.toString(16).padStart(2,'0')).join('');
const cartHash=await sha({storeId,items:[{variantId:'123',quantity:1}]});
const quoteHash=await sha({buyerFingerprint,cartHash,subtotal:5699,
  shipping:1500,tax:0,discount:0,total:7199,handles:['Express'],
  postal:'78701',province:'TX',country:'US'});
const intentId='ci_'+quoteHash.slice(0,56);
const quoteProof=await issueSandboxBuyerQuoteProof(env,storeId,quoteHash);
let ledger={v:2,store:storeId,profile:'sandbox',state:'variant_created',
  cart_hash:cartHash,quote_hash:quoteHash,subtotal_cents:5699,
  shipping_cents:1500,tax_cents:0,discount_cents:0,total_cents:7199,
  currency:'USD',expires_at:Math.floor(Date.now()/1000)+900,
  sealed_customer:{version:1},variant_id:'plan_Test',
  variant_amount_cents:7199};
const metadata={shopify_intent_id:intentId,shopify_store_id:storeId,
  shopify_quote_digest:quoteHash,shopify_total_cents:'7199',
  shopify_currency:'USD'};
const plan={id:'plan_Test',account:{id:profile.account_id},
  product:{id:profile.product_id},billing_type:'one_time',
  initial_price:71.99,currency:'usd',release_method:'buy_now',
  visibility:'hidden',allow_multiple_quantity:false,
  active:true,available:true,unlimited_stock:false,stock:1,metadata};
const pay={id:'pay_Test',status:'paid',substatus:'succeeded',
  paid_at:'2026-11-27T01:00:00Z',account_id:profile.account_id,
  product_id:profile.product_id,variant_id:plan.id,
  presentment_total:{amount:'71.99',currency:'usd'},
  presentment_refunded_amount:{amount:'0.00',currency:'usd'},
  refunded_at:null,auto_refunded:false,metadata:{}};
let writes=0,apiCalls=0;
globalThis.fetch=async(url,opts={})=>{
  const path=String(url);apiCalls++;
  if(path.endsWith('/admin/oauth/access_token'))
    return Response.json({access_token:'shopToken'});
  if(path.endsWith('/graphql.json')){
    const body=JSON.parse(opts.body);
    if(body.query.startsWith('mutation')){
      assert.equal(body.variables.m[0].compareDigest,'digest');
      ledger=JSON.parse(body.variables.m[0].value);writes++;
      assert(!body.query.includes('orderCreate'));
      return Response.json({data:{metafieldsSet:{metafields:[
        {id:'gid://shopify/Metafield/1'}],userErrors:[]}}});
    }
    return Response.json({data:{shop:{id:'gid://shopify/Shop/1',
      metafield:{value:JSON.stringify(ledger),compareDigest:'digest'}}}});
  }
  if(path.endsWith('/variants/plan_Test'))return Response.json(plan);
  if(path.endsWith('/payments/pay_Test'))return Response.json(pay);
  throw Error('Unexpected outbound request '+path);
};
async function signedUrl(path,valid=true,extra={}){
  const params=new URLSearchParams({shop:store.domain,
    timestamp:String(Math.floor(Date.now()/1000)),
    path_prefix:'/a/checkouts',
    data:Buffer.from(JSON.stringify(cart)).toString('base64'),...extra});
  const text=[...params].map(([k,v])=>k+'='+v).sort().join('');
  const key=await crypto.subtle.importKey('raw',enc.encode(store.client_secret),
    {name:'HMAC',hash:'SHA-256'},false,['sign']);
  const signature=Buffer.from(await crypto.subtle.sign('HMAC',key,enc.encode(text)))
    .toString('hex');
  params.set('signature',valid?signature:'0'.repeat(64));
  return 'https://worker.test'+path+'?'+params.toString();
}
// The same low-volume provider-backed address autocomplete must work in
// both checkout modes even when Production payment is still disabled.
{
 const previousFetch=globalThis.fetch;
 const calls=[];
 const addressEnv={...env,ADDRESS_LOOKUP_LIMITER:{limit:async()=>({success:true})}};
 const productionEnv={...addressEnv,WHOP_ACCOUNTS:JSON.stringify({sandbox:{...profile,sandbox:false}})};
 const request=async(input,valid=true)=>new Request(await signedUrl('/proxy/address-suggestions',valid),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input})});
 globalThis.fetch=async url=>{
   const u=new URL(url);calls.push(u);
   if(u.hostname==='photon.komoot.io')return Response.json({features:[{properties:{countrycode:'US',housenumber:'123',street:'Test Road',city:'Austin',state:'Texas',postcode:'78701'}}]});
   if(u.hostname==='api.geoapify.com')return Response.json({results:[{country_code:'us',housenumber:'123',street:'Test Road',city:'Austin',state_code:'TX',postcode:'78701'}]});
   throw Error('Unexpected address provider');
 };
 try{
   for(const e of [addressEnv,productionEnv]){
     const res=await worker.fetch(await request('123 Test'),e);
     assert.equal(res.status,200);const data=await res.json();
     assert.equal(data.enabled,true);assert.equal(data.source,'photon');
     assert.deepEqual(data.suggestions[0].address,{street:'123 Test Road',city:'Austin',state:'TX',zip:'78701',unit:''});
   }
   assert.equal(calls.length,2);
   const geo=await (await worker.fetch(await request('123 Test'),{...productionEnv,GEOAPIFY_API_KEY:'fixture-key'})).json();
   assert.equal(geo.source,'geoapify');assert.equal(geo.suggestions[0].address.state,'TX');
   assert.equal(calls.length,3);
   assert.equal((await worker.fetch(await request('123 Test',false),productionEnv)).status,401);
   assert.equal((await worker.fetch(await request('123 Test'),{...productionEnv,ADDRESS_LOOKUP_LIMITER:{limit:async()=>({success:false})}})).status,429);
   assert.equal((await (await worker.fetch(await request('123 Test'),{...productionEnv,PHOTON_ADDRESS_FALLBACK_DISABLED:'true'})).json()).enabled,false);
   assert.equal((await (await worker.fetch(await request('123 Test'),{...productionEnv,ADDRESS_LOOKUP_LIMITER:undefined})).json()).enabled,false);
   assert.equal((await (await worker.fetch(await request('123 Test\nbuyer@example.com'),productionEnv)).json()).suggestions.length,0);
   assert.equal(calls.length,3);
 }finally{globalThis.fetch=previousFetch;}
}
console.log('PASS shared Sandbox and Production address suggestions: provider priority, same normalized results, signed requests and rate limit');
// Merchant preview tickets authorize only a short-lived read-only route.
{
 const live={...env,WHOP_ACCOUNTS:JSON.stringify({sandbox:{...profile,sandbox:false}})};
 const ticket=await issueMerchantPreviewTicket(env,storeId,store.domain);
 assert.equal(await verifyMerchantPreviewTicket(env,storeId,store.domain,ticket),true);
 assert.equal(await verifyMerchantPreviewTicket(env,'other',store.domain,ticket),false);
 assert.equal(await verifyMerchantPreviewTicket(env,storeId,'other.myshopify.com',ticket),false);
 assert.equal(await verifyMerchantPreviewTicket(env,storeId,store.domain,ticket,Math.floor(Date.now()/1000)+901),false);
 const before=apiCalls;
 const endpoint='https://worker.test/admin/merchant-preview-ticket';
 const request=headers=>new Request(endpoint,{method:'POST',headers,body:JSON.stringify({store_id:storeId})});
 assert.equal((await worker.fetch(request({}),live)).status,401);
 const issued=await worker.fetch(request({Authorization:'Bearer '+env.ADMIN_TOKEN}),live);
 assert.equal(issued.status,200);
 const launch=await issued.json();
 assert.equal(launch.payment_enabled,false);assert.equal(launch.order_creation_enabled,false);
 assert.match(launch.launch_url,/\/cart#merchant-preview=mp1\./);
 const noTicket=await worker.fetch(new Request(await signedUrl('/proxy/merchant-preview')),live);
 assert.equal(noTicket.status,403);
 const invalidSignature=await worker.fetch(new Request(await signedUrl('/proxy/merchant-preview',false,{preview_ticket:ticket})),live);
 assert.equal(invalidSignature.status,401);
 const url=await signedUrl('/proxy/merchant-preview',true,{preview_ticket:ticket});
 assert.equal((await worker.fetch(new Request(url),env)).status,403);
 const forbidden=await worker.fetch(new Request(url,{method:'POST',body:JSON.stringify({prepare_intent:true})}),live);
 assert.equal(forbidden.status,409);
 assert.equal(apiCalls,before);
}
// The navigation switch is independent of token and order write switches.
{
 const before=apiCalls;
 const live={...env,WHOP_ACCOUNTS:JSON.stringify({sandbox:{...profile,sandbox:false}})};
 const tokenBody=JSON.stringify({intent_id:intentId,quote_proof:quoteProof,confirmation_token:'ctok_FixtureOnly'});
 const unsigned=await worker.fetch(new Request(await signedUrl('/proxy/production-payment-token',false),{method:'POST',body:tokenBody}),live);
 assert.equal(unsigned.status,401);
 const denied=await worker.fetch(new Request(await signedUrl('/proxy/production-payment-token'),{method:'POST',body:tokenBody}),live);
 assert.equal(denied.status,409);
 assert.equal((await denied.json()).payment_attempted,false);
 assert.equal(apiCalls,before);
 for(const [sandbox,enabled,expected] of [[true,true,true],[true,false,false],[false,true,false],[false,false,false]]){
   const result=await worker.fetch(new Request(await signedUrl('/proxy/diagnostic')),{
     ...env,SHOPIFY_STORES:JSON.stringify({[storeId]:{...store,whop_embed_test_enabled:enabled}}),
     WHOP_ACCOUNTS:JSON.stringify({sandbox:{...profile,sandbox}})
   });
   assert.equal(result.status,200);
   const data=await result.json();
   assert.equal(data.sandbox_checkout_ready,expected);
   assert.equal(data.production_checkout_navigation_ready,!sandbox);
   assert.equal(data.checkout_entry,sandbox?(expected?'whop_sandbox':'whop_checkout_unavailable'):'whop_production_unavailable');
   assert.equal(data.production_checkout_enabled,false);
   assert.equal(data.payment_enabled,false);
   assert.equal(data.automatic_order_sync,false);
 }
 // Released production diagnostics must not report the old unavailable route.
 const released={...live,WHOP_PRODUCTION_ORDER_WRITE_ENABLED:'true',
   WHOP_PRODUCTION_RELEASE:JSON.stringify({enabled:true,shop:store.domain,profile:store.whop_profile,
     account_id:profile.account_id,product_id:profile.product_id,approval_reference:'fixture-only'}),
   WHOP_ORDER_QUEUE:{send(){throw Error('diagnostic must not enqueue');}},
   SHOPIFY_STORES:JSON.stringify({[storeId]:{...store,enable_order_import:true,enable_webhook_order_sync:true}}),
   WHOP_AUTO_ORDER_SYNC_ENABLED:'true'};
 for(const [config,ready] of [[released,true],[{...released,WHOP_ORDER_QUEUE:undefined},false],[{...released,WHOP_PRODUCTION_ORDER_WRITE_ENABLED:'false'},false]]){
   const response=await worker.fetch(new Request(await signedUrl('/proxy/diagnostic')),config);
   assert.equal(response.status,200);
   const d=await response.json();
   assert.equal(d.checkout_entry,ready?'whop_production':'whop_production_unavailable');
   assert.equal(d.production_checkout_enabled,ready);
   assert.equal(d.diagnostic_only,true);
   assert.equal(d.legacy_execution_flags_are_diagnostic_only,true);
   assert.equal(d.payment_attempted,false);assert.equal(d.order_created,false);
   assert.deepEqual(d.order_sync_config,{store_order_import:true,store_webhook_sync:true,global_sync:true});
   assert.equal(d.payment_enabled,false);assert.equal(d.automatic_order_sync,false);
 }
 assert.equal(apiCalls,before);
}
// Browser evidence is issued only after a genuine Shopify proxy signature.
{
 const url=await signedUrl('/proxy/diagnostic',true,{onboarding_evidence:'1'});
 const r=await worker.fetch(new Request(url),env);
 assert.equal(r.status,200);
 const d=await r.json();assert.equal(d.proxy_verified,true);assert.equal(typeof d.evidence,'string');
 const denied=await worker.fetch(new Request(await signedUrl('/proxy/diagnostic',false,{onboarding_evidence:'1'})),env);
 assert.equal(denied.status,401);
 const target='https://worker.test/admin/shopify-onboarding-evidence?id='+storeId;
 const opts={method:'POST',headers:{Authorization:'Bearer '+env.ADMIN_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({confirm:storeId,evidence:d.evidence+'x'})};
 assert.equal((await worker.fetch(new Request(target,opts),env)).status,400);
}
// Disabled/unbound stores may use only the exact signed read-only diagnostic.
{
 const before=apiCalls;
 const disabled={...env,SHOPIFY_STORES:JSON.stringify({[storeId]:{...store,enabled:false,whop_profile:'',whop_embed_test_enabled:false,enable_order_import:false,enable_webhook_order_sync:false}})};
 const valid=await worker.fetch(new Request(await signedUrl('/proxy/diagnostic')),disabled);
 assert.equal(valid.status,200);
 const data=await valid.json();
 assert.equal(data.proxy_verified,true);
 assert.equal(data.diagnostic_only,true);
 assert.equal(data.payment_enabled,false);
 assert.equal(data.automatic_order_sync,false);
 assert.equal(data.production_checkout_enabled,false);
 assert.equal((await worker.fetch(new Request(await signedUrl('/proxy/diagnostic',false)),disabled)).status,401);
 assert.equal((await worker.fetch(new Request(await signedUrl('/proxy/zip')),disabled)).status,401);
 assert.equal(apiCalls,before);
}
// Production merchant acceptance reads actual catalog in deployment; fixture
// here checks authentication and that only Shopify quote operations are issued.
{
 const before=globalThis.fetch;
 const liveEnv={...env,WHOP_ACCOUNTS:JSON.stringify({sandbox:{...profile,sandbox:false}})};
 const url='https://worker.test/admin/production-cart-acceptance';
 const data={store_id:storeId,cart:{currency:'USD',total_price:5699,items:[{variant_id:123,quantity:1}]}};
 const form={...buyer,billingSameAsShipping:true,shippingHandles:[]};
 const headers={Authorization:'Bearer '+env.ADMIN_TOKEN,'Content-Type':'application/json'};
 let calls=0;
 try{
   globalThis.fetch=async (url,options={})=>{
     calls++;
     assert.match(String(url),/^https:\/\/example\.myshopify\.com\//);
     if(String(url).endsWith('/admin/oauth/access_token'))return Response.json({access_token:'fixture'});
     const q=JSON.parse(options.body).query;
     if(q.includes('nodes(ids:'))return Response.json({data:{shop:{currencyCode:'USD'},nodes:[{id:'gid://shopify/ProductVariant/123',title:'Variant',price:'56.99',product:{title:'Actual catalog fixture',status:'ACTIVE'}}]}});
     assert.match(q,/cartCreate/);assert.doesNotMatch(q,/orderCreate|draftOrderCreate/);
     const money=amount=>({amount,currencyCode:'USD'});
     return Response.json({data:{cartCreate:{userErrors:[],cart:{id:'fixture-cart',lines:{edges:[{node:{quantity:1,merchandise:{id:'gid://shopify/ProductVariant/123'},cost:{amountPerQuantity:money('56.99'),subtotalAmount:money('56.99')},discountAllocations:[]}}]},deliveryGroups:{edges:[{node:{id:'fixture-group',deliveryOptions:[{handle:'Standard',title:'Standard',estimatedCost:money('7.00')}],selectedDeliveryOption:null,discountAllocations:[]}}]},cost:{subtotalAmount:money('56.99'),totalAmount:money('56.99'),totalAmountEstimated:true}}}}});
   };
   const send=(payload,requestHeaders=headers,e=liveEnv)=>worker.fetch(new Request(url,{method:'POST',headers:requestHeaders,body:JSON.stringify(payload)}),e);
   assert.equal((await send(data,{})).status,401);
   assert.equal((await send(data,headers,env)).status,409);
   assert.equal(calls,0);
   const checkoutUrl=await signedUrl('/proxy/checkout');
   const publicPage=await worker.fetch(new Request(checkoutUrl),liveEnv);
   assert.equal(publicPage.status,200);
   const publicHtml=await publicPage.text();
   assert.match(publicHtml,/Actual catalog fixture/);
   assert.match(publicHtml,/data-checkout-mode="production-quote-only"/);
   assert.match(publicHtml,/checkout-theme-header-row/);
   assert.match(publicHtml,/reference-shipping-option/);
   assert.match(publicHtml,/checkout-address-suggestions/);
   assert.match(publicHtml,/checkout-billing-address/);
   assert.match(publicHtml,/if\(quoteOnly \|\| paymentAttemptLocked \|\| prepare\.disabled/);
   assert.match(publicHtml,/data-live-checkout-unavailable="true"/);
   assert.match(publicHtml,/id="shopify-production-provider-card"/);
   assert.match(publicHtml,/production_preview=1/);
   assert.match(publicHtml,/inert tabindex="-1"/);
   assert.doesNotMatch(publicHtml,/id="shopify-early-provider-card"|data-sandbox-token-pay-enabled="true"/);
   const publicQuote=(payload)=>worker.fetch(new Request(checkoutUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),liveEnv);
   const quoted=await publicQuote(form);
   assert.equal(quoted.status,200);
   const quoteData=await quoted.json();
   assert.equal(quoteData.subtotal_cents,5699);
   assert.equal(quoteData.shipping_groups[0].options[0].handle,'Standard');
   assert.equal(quoteData.payment_enabled,false);
   assert.equal(quoteData.automatic_order_sync,false);
   const beforeBlocked=calls;
   for(const payload of [{...form,prepare_intent:true},{...form,confirmation_token:'ctok_Test'},{...form,payment_id:'pay_Test'}]){
     assert.equal((await publicQuote(payload)).status,409);
   }
   assert.equal(calls,beforeBlocked,'Production writes blocked before any external API request');
   calls=0; // Independent acceptance fixture below counts its own API calls.
   const layout=await (await send(data)).json();
   assert.equal(layout.ok,true);assert.equal(layout.subtotal_cents,5699);
   assert.match(layout.checkout_html,/Actual catalog fixture/);
   assert.doesNotMatch(layout.checkout_html,/id="shopify-early-provider-card"/);
   const r=await (await send({...data,form})).json();
   assert.equal(r.ok,true);assert.equal(r.address_mapping_verified,true);
   assert.deepEqual(r.address_checks,{email:true,shipping:true,billing:true});
   assert.match(r.checkout_html,/Estimated total/);
   assert.match(r.checkout_html,/Taxes<\/span><span>Not calculated/);
   assert.equal(r.quote.shipping_complete,false);
   assert.equal(r.quote.payment_reconciliation_ready,false);
   assert.equal(r.payment_attempted,false);assert.equal(r.order_created,false);
   assert.equal(r.whop_address_sent,false);assert.equal(r.customer_persisted,false);
   assert.doesNotMatch(JSON.stringify(r),/test@example.com|123 Test Road/);
   assert.equal(calls,5);
   const separate={...form,billingSameAsShipping:false,billingName:'Different Payer',
     billingAddress1:'88 Billing Lane',billingAddress2:'Suite 12',billingCity:'Cleveland',
     billingProvinceCode:'OH',billingZip:'44101'};
   const distinct=await (await send({...data,form:separate})).json();
   assert.equal(distinct.address_mapping_verified,true);
   assert.deepEqual(distinct.address_checks,{email:true,shipping:true,billing:true});
   assert.doesNotMatch(JSON.stringify(distinct),/88 Billing Lane|Different Payer/);
   const invalid=await (await send({...data,form:{...separate,billingZip:'invalid'}})).json();
   assert.equal(invalid.address_mapping_verified,false);
   assert.equal(invalid.payment_attempted,false);
   assert.equal(invalid.order_created,false);
   assert.equal(calls,11);
 }finally{globalThis.fetch=before;}
}
// Token-payment route is staged but must be inert until both explicit opt-ins
// are enabled. A valid signed Shopify URL alone cannot authorize a charge.
const tokenUrl=await signedUrl('/proxy/sandbox-payment-token');
const disabledToken=await worker.fetch(new Request(tokenUrl,{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({intent_id:intentId,quote_proof:quoteProof,
    confirmation_token:'ctok_TestValid'})
}),env);
assert.equal(disabledToken.status,409);
assert.equal((await disabledToken.json()).reason,'SANDBOX_TOKEN_PAYMENT_NOT_ENABLED');
// Even with both opt-ins enabled, malformed or missing confirmation tokens
// must fail before Shopify/Whop requests or any payment authorization.
const malformedToken=await worker.fetch(new Request(tokenUrl,{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({intent_id:intentId,quote_proof:quoteProof,
    confirmation_token:'not_a_token'})
}),{
  ...env,WHOP_SANDBOX_TOKEN_PAYMENTS_ENABLED:'true',
  SHOPIFY_STORES:JSON.stringify({[storeId]:{
    ...store,whop_token_payment_enabled:true}})
});
assert.equal(malformedToken.status,400);
assert.equal((await malformedToken.json()).reason,'PAYMENT_TOKEN_PROOF_OR_ID_INVALID');
const rejectedToken=await worker.fetch(new Request(
  await signedUrl('/proxy/sandbox-payment-token',false),{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({intent_id:intentId,quote_proof:quoteProof,
      confirmation_token:'ctok_TestValid'})
  }),env);
assert.equal(rejectedToken.status,401);
const readyUrl=await signedUrl('/proxy/sandbox-variant-ready');
const ready=await worker.fetch(new Request(readyUrl,{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({intent_id:intentId,buyer,quote_proof:quoteProof})}),env);
const read=await ready.json();
assert.equal(ready.status,200,'Buyer readiness returned '+JSON.stringify(read));
assert.equal(read.ok,true);
assert.equal(read.plan_id,plan.id);
assert.equal(read.amount_cents,7199);
assert.equal(read.payment_attempted,false);
assert.equal(read.shopify_order_created,false);
assert.equal(writes,0);
const callCount=apiCalls;
const forged=await worker.fetch(new Request(
  await signedUrl('/proxy/sandbox-variant-ready',false),{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({intent_id:intentId,buyer,quote_proof:quoteProof})}),env);
assert.equal(forged.status,401);
assert.equal(apiCalls,callCount);
const receiptUrl=await signedUrl('/proxy/sandbox-variant-receipt');
const makeReceipt=()=>new Request(receiptUrl,{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({intent_id:intentId,payment_id:'pay_Test'})
});
const response=await worker.fetch(makeReceipt(),env);
assert.equal(response.status,200);
const admitted=await response.json();
assert.equal(admitted.ok,true);
assert.equal(admitted.receipt_recorded,true);
assert.equal(admitted.shopify_order_created,false);
assert.equal(ledger.state,'variant_payment_verified');
assert.equal(ledger.payment_id,'pay_Test');
assert.equal(writes,1);
const replay=await worker.fetch(makeReceipt(),env);
assert.equal(replay.status,200);
assert.equal((await replay.json()).reused,true);
assert.equal(writes,1);
const disabled=await worker.fetch(new Request(readyUrl,{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({intent_id:intentId,buyer,quote_proof:quoteProof})}),{
    ...env,WHOP_ACCOUNTS:JSON.stringify({sandbox:{...profile,sandbox:false}})
  });
assert.equal(disabled.status,409);
console.log('PASS signed App Proxy buyer Plan readiness, invalid signature, receipt CAS, replay, zero order writes');

 // Independent, read-only connection check of an unbound account.
 // The active shop remains associated with its sandbox profile.
 const diagnosticEnv={...env,WHOP_ACCOUNTS:JSON.stringify({sandbox:profile,live_fixture:{
   ...profile,sandbox:false,account_id:'biz_LiveFixture',product_id:'prod_LiveFixture',api_key:'fixture-api-key'
 }})};
 const previousFetch=globalThis.fetch;
 let diagnosticCalls=0;
 let productResponse={id:'prod_LiveFixture',account:{id:'biz_LiveFixture'}};
 const diagnosticUrl='https://manager.example/admin/test/whop?id=live_fixture';
 try{
   globalThis.fetch=async(url,options={})=>{
     diagnosticCalls++;
     assert.equal(String(url),'https://api.whop.com/api/v1/products/prod_LiveFixture');
     assert.equal(options.method??'GET','GET');
     return Response.json(productResponse);
   };
   const denied=await worker.fetch(new Request(diagnosticUrl),diagnosticEnv);
   assert.equal(denied.status,401);
   assert.equal(diagnosticCalls,0);
   const response=await worker.fetch(new Request(diagnosticUrl,{
     headers:{Authorization:'Bearer '+env.ADMIN_TOKEN}
   }),diagnosticEnv);
   assert.equal(response.status,200);
   const result=await response.json();
   assert.equal(result.connected,true);
   assert.equal(result.account_ownership_verified,true);
   assert.equal(JSON.stringify(result).includes('fixture-api-key'),false);
   assert.equal(diagnosticCalls,1);
   // Missing, mismatched, or conflicting owner evidence must never be marked verified.
   for(const [evidence,expected] of [
     [{company:{id:'biz_LiveFixture'}},'matched'],
     [{},'not_returned'],
     [{account:{id:'biz_Other'}},'mismatch'],
     [{account:{id:'biz_LiveFixture'},company_id:'biz_Other'},'mismatch']
   ]){
     productResponse={id:'prod_LiveFixture',...evidence};
     const check=await worker.fetch(new Request(diagnosticUrl,{
       headers:{Authorization:'Bearer '+env.ADMIN_TOKEN}
     }),diagnosticEnv);
     const data=await check.json();
     assert.equal(data.ownership_status,expected);
     assert.equal(data.account_ownership_verified,expected==='matched');
   }
   assert.equal(diagnosticCalls,5);
   assert.equal(JSON.parse(diagnosticEnv.SHOPIFY_STORES)[storeId].whop_profile,'sandbox');
 }finally{globalThis.fetch=previousFetch;}
 console.log('PASS independent account product diagnostic is authorized, read-only and preserves existing binding');

 // Theme diagnostics distinguish storefront access refusal from missing API scopes.
 const themeUrl='https://manager.example/admin/theme-compatibility?id='+storeId;
 for(const hasScope of [false,true]){
   let themeQueries=0,publicReads=0;
   const original=globalThis.fetch;
   try{
     globalThis.fetch=async(url,options={})=>{
       const u=new URL(String(url));
       if(u.pathname==='/'||u.pathname==='/cart'){publicReads++;return new Response('Forbidden',{status:403});}
       if(u.pathname==='/admin/oauth/access_token')return Response.json({access_token:'theme-fixture-token'});
       assert.match(u.pathname,/graphql\.json$/);
       const q=JSON.parse(options.body).query;
       if(q.includes('currentAppInstallation'))return Response.json({data:{currentAppInstallation:{accessScopes:hasScope?[{handle:'read_themes'}]:[]}}});
       if(q.includes('theme(id:'))return Response.json({data:{theme:{id:'gid://shopify/OnlineStoreTheme/123',role:'MAIN',files:{nodes:[
         {filename:'config/settings_data.json',body:{content:JSON.stringify({current:{blocks:{fixture:{type:'shopify://apps/fixture/blocks/theme-compatibility/example',disabled:false}},show_dynamic_checkout:true,unrelated:'private-theme-fixture'}})}}
       ]}}}});
       assert.match(q,/themes\(first:2,roles:\[MAIN\]\)/);
       themeQueries++;
       return Response.json({data:{themes:{nodes:[{id:'gid://shopify/OnlineStoreTheme/123',name:'Fixture',role:'MAIN'}]}}});
     };
     const result=await worker.fetch(new Request(themeUrl,{headers:{Authorization:'Bearer '+env.ADMIN_TOKEN}}),env);
     assert.equal(result.status,200);
     const data=await result.json();
     assert.equal(data.storefront_access_denied,true);
     assert.equal(data.ok,hasScope);
     assert.equal(data.admin_theme_check.status,hasScope?'published_theme_verified':'permission_required');
     if(hasScope){
       assert.equal(data.admin_theme_check.configuration.status,'read_only_scan_completed');
       const file=data.admin_theme_check.configuration.files[0];
       assert.equal(file.app_block_candidates[0].identity_verified,false);
       assert.equal(file.known_boolean_settings[0].value,true);
       assert.equal(JSON.stringify(data).includes('private-theme-fixture'),false);
     }
     assert.equal(data.dynamic_quick_view_verified,false);
     assert.equal(data.theme_modified,false);
     assert.equal(themeQueries,hasScope?1:0);
     assert.equal(publicReads,2);
     assert.equal(JSON.stringify(data).includes('theme-fixture-token'),false);
   }finally{globalThis.fetch=original;}
 }
 console.log('PASS theme diagnostic respects storefront denial and Admin API permission boundaries');

 // An old signed cart URL after switching away from Sandbox must not show
 // an empty but apparently payable credit-card form.
 {
   const original=globalThis.fetch;
   let reads=0;
   try{
     globalThis.fetch=async(url,options={})=>{
       reads++;
       if(String(url).endsWith('/admin/oauth/access_token'))return Response.json({access_token:'fixture'});
       assert.match(String(url),/\/graphql\.json$/);
       assert.match(JSON.parse(options.body).query,/nodes\(ids:/);
       return Response.json({data:{shop:{currencyCode:'USD'},nodes:[{id:'gid://shopify/ProductVariant/123',title:'Fixture',price:'56.99',product:{title:'Fixture product',status:'ACTIVE'}}]}});
     };
     const response=await worker.fetch(new Request(await signedUrl('/proxy/checkout')),{
       ...env,WHOP_ACCOUNTS:JSON.stringify({sandbox:{...profile,sandbox:false}})
     });
     assert.equal(response.status,200);
     const html=await response.text();
     assert.match(html,/data-live-checkout-unavailable="true"/);
     assert.match(html,/Payment is currently unavailable on this page/);
     assert.doesNotMatch(html,/<iframe title="Whop Sandbox secure credit-card fields"/);
     assert.doesNotMatch(html,/id="shopify-early-provider-card"/);
     assert.equal(reads,2);
   }finally{globalThis.fetch=original;}
 }
 console.log('PASS stale checkout URL shows explicit unavailable status after live rebinding, without payment calls');

 // Technical production preflight never makes a charge or order request.
 {
   const original=globalThis.fetch;
   const liveStore={...store,domain:'fixture-store.myshopify.com'};
   const liveProfile={...profile,sandbox:false};
   const liveEnv={...env,SHOPIFY_STORES:JSON.stringify({[storeId]:liveStore}),
     WHOP_ACCOUNTS:JSON.stringify({sandbox:liveProfile})};
   let calls=0,scope='read_products,read_orders,write_orders,write_draft_orders',owner=profile.account_id,paymentStatus=200,hasReceipt=false,detailOwner=profile.account_id;
   try{
     globalThis.fetch=async(url,options={})=>{
       calls++;
       if(String(url)==='https://fixture-store.myshopify.com/admin/oauth/access_token'){
         assert.equal(options.method,'POST');
         return Response.json({access_token:'fixture-preflight-secret',scope});
       }
       if(String(url).startsWith('https://api.whop.com/api/v1/payments?')){
         assert.equal(options.method,'GET');
         assert.equal(new URL(url).searchParams.get('account_id'),profile.account_id);
         assert.equal(options.headers['Api-Version-Date'],'2026-11-25');
         return paymentStatus===200?Response.json({data:hasReceipt?[{id:'pay_FixtureRead',account_id:profile.account_id,product_id:profile.product_id}]:[]}):Response.json({error:{type:'forbidden',message:'Missing permission payment:basic:read',code:'fixture-private-detail'}},{status:paymentStatus});
       }
       if(String(url)==='https://api.whop.com/api/v1/payments/pay_FixtureRead'){
         assert.equal(options.method,'GET');
         return Response.json({id:'pay_FixtureRead',account_id:detailOwner,product_id:profile.product_id,
           status:'paid',substatus:'succeeded',customer_email:'private-fixture@example.com',client_secret:'private-fixture-value'});
       }
       assert.equal(String(url),'https://api.whop.com/api/v1/products/'+profile.product_id);
       assert.equal(options.method??'GET','GET');
       return Response.json({id:profile.product_id,account:{id:owner}});
     };
     const url='https://worker.test/admin/production-preflight?id='+storeId;
     assert.equal((await worker.fetch(new Request(url),liveEnv)).status,401);
     assert.equal(calls,0);
     const check=async()=>{
       const r=await worker.fetch(new Request(url,{headers:{Authorization:'Bearer '+env.ADMIN_TOKEN}}),liveEnv);
       assert.equal(r.status,200);
       const j=await r.json();
       assert.equal(j.production_checkout_enabled,false);
       assert.equal(j.payment_attempted,false);
       assert.equal(j.order_created,false);
       assert.equal(j.formal_payment_authorization,'not_verified');
       assert.equal(JSON.stringify(j).includes('fixture-preflight-secret'),false);
       return j;
     };
     const first=await check();
     assert.equal(first.technical_preflight_passed,true);
     assert.equal(first.whop_payment_read_verified,true);
     assert.equal(first.whop_payment_read_http_status,200);
     assert.equal(first.whop_payment_charge_verified,false);
     assert.equal(first.whop_payment_detail_read_status,'no_matching_payment_available');
     hasReceipt=true;
     const detail=await check();
     assert.equal(detail.whop_payment_detail_read_verified,true);
     assert.equal(detail.whop_payment_detail_read_http_status,200);
     assert.equal(detail.whop_payment_charge_verified,false);
     assert.doesNotMatch(JSON.stringify(detail),/pay_FixtureRead|private-fixture/);
     detailOwner='biz_Other';
     const wrongDetail=await check();
     assert.equal(wrongDetail.whop_payment_detail_read_verified,false);
     assert.equal(wrongDetail.whop_payment_detail_read_status,'identity_mismatch');
     paymentStatus=403;
     scope='read_products,write_orders,write_draft_orders';
     const implied=await check();
     assert.equal(implied.technical_preflight_passed,true);
     assert.deepEqual(implied.missing_shopify_scopes,[]);
     assert.equal(implied.whop_payment_read_verified,false);
     assert.equal(implied.whop_payment_read_http_status,403);
     assert.equal(implied.whop_payment_read_diagnostic,'PROVIDER_PERMISSION_DENIED');
     assert.equal(implied.whop_payment_read_api_version,'2026-11-25');
     assert.doesNotMatch(JSON.stringify(implied),/fixture-private-detail|Missing permission payment:basic:read/);
     scope='read_products,read_orders';owner='biz_Other';
     const blocked=await check();
     assert.equal(blocked.technical_preflight_passed,false);
     assert.deepEqual(blocked.missing_shopify_scopes,['write_orders','write_draft_orders']);
     assert.ok(blocked.technical_blockers.includes('WHOP_PRODUCT_OWNERSHIP_UNVERIFIED'));
     assert.equal(calls,16);
   }finally{globalThis.fetch=original;}
 }
 console.log('PASS production technical preflight distinguishes read-only access, missing scopes and ownership from formal authorization');
