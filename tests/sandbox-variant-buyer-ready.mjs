import assert from 'node:assert/strict';
import {inspectSandboxBuyerPlanReadiness} from '../sandbox-variant-buyer-ready.js';
import {issueSandboxBuyerQuoteProof} from '../sandbox-buyer-quote-proof.js';
const env={ADMIN_TOKEN:'verylong-test-admin-token-0123456789'};
const storeId='store_01';
const store={enabled:true,whop_embed_test_enabled:true,whop_profile:'sandbox',
  domain:'example.myshopify.com',client_id:'id',client_secret:'secret'};
const profile={enabled:true,sandbox:true,account_id:'biz_Test',
  product_id:'prod_Test',api_key:'token'};
const form={email:'TEST@example.com',firstName:'Test',lastName:'Customer',
  address1:'123 Test Road',address2:'',city:'Austin',provinceCode:'TX',
  zip:'78701',phone:'5551234567',shippingHandles:['Express']};
const cart={items:[{variantId:'123',quantity:1}]};
const sha=async value=>Array.from(new Uint8Array(await crypto.subtle.digest(
  'SHA-256',new TextEncoder().encode(JSON.stringify(value)))))
  .map(x=>x.toString(16).padStart(2,'0')).join('');
const fingerKey=await crypto.subtle.importKey('raw',
  new TextEncoder().encode(env.ADMIN_TOKEN),
  {name:'HMAC',hash:'SHA-256'},false,['sign']);
const buyerInput=JSON.stringify({email:'test@example.com',first:'Test',
  last:'Customer',address1:'123 Test Road',address2:'',city:'Austin',
  province:'TX',zip:'78701',phone:'5551234567',
  billingSameAsShipping:true});
const buyerFingerprint=Array.from(new Uint8Array(await crypto.subtle.sign(
  'HMAC',fingerKey,new TextEncoder().encode(buyerInput))))
  .map(x=>x.toString(16).padStart(2,'0')).join('');
const cartHash=await sha({storeId,items:cart.items});
const quoteHash=await sha({buyerFingerprint,cartHash,subtotal:5699,
  shipping:1500,tax:0,discount:0,total:7199,handles:['Express'],
  postal:'78701',province:'TX',country:'US'});
const intentId='ci_'+quoteHash.slice(0,56),now=1700000000;
const quoteProof=await issueSandboxBuyerQuoteProof(env,storeId,quoteHash,now);
const record={v:2,store:storeId,profile:'sandbox',state:'variant_created',
  cart_hash:cartHash,quote_hash:quoteHash,subtotal_cents:5699,
  shipping_cents:1500,tax_cents:0,discount_cents:0,total_cents:7199,
  currency:'USD',expires_at:now+900,sealed_customer:{version:1},
  variant_id:'plan_Test',variant_amount_cents:7199};
const metadata={shopify_intent_id:intentId,shopify_store_id:storeId,
  shopify_quote_digest:quoteHash,shopify_total_cents:'7199',
  shopify_currency:'USD'};
const variant={id:'plan_Test',account:{id:profile.account_id},
  product:{id:profile.product_id},billing_type:'one_time',currency:'usd',
  initial_price:71.99,release_method:'buy_now',visibility:'hidden',
  allow_multiple_quantity:false,active:true,available:true,
  unlimited_stock:false,stock:1,metadata};
const request={env,storeId,store,profile,intentId,cart,form,quoteProof};
let providerCalls=0;
const makeFetch=(stored=record,plan=variant)=>async(url,opts)=>{
  if(url.endsWith('/admin/oauth/access_token'))return Response.json({access_token:'shopToken'});
  if(url.endsWith('/graphql.json'))return Response.json({data:{shop:{
    metafield:{value:JSON.stringify(stored)}}}});
  if(url.endsWith('/variants/plan_Test')){providerCalls++;return Response.json(plan);}
  throw Error('Unexpected URL '+url);
};
const result=await inspectSandboxBuyerPlanReadiness(request,makeFetch(),now);
assert.equal(result.ok,true);
assert.equal(result.plan_id,'plan_Test');
assert.equal(result.amount_cents,7199);
assert.equal(result.payment_attempted,false);
assert.equal(result.shopify_order_created,false);
assert.equal(providerCalls,1);
providerCalls=0;
const buyerMismatch=await inspectSandboxBuyerPlanReadiness({...request,
  form:{...form,address1:'999 Other Street'}},makeFetch(),now);
assert.equal(buyerMismatch.ok,false);
assert.equal(buyerMismatch.reason,'BUYER_DETAILS_OR_SHIPPING_CHANGED');
assert.equal(providerCalls,0);
const shippingMismatch=await inspectSandboxBuyerPlanReadiness({...request,
  form:{...form,shippingHandles:['Standard']}},makeFetch(),now);
assert.equal(shippingMismatch.ok,false);
assert.equal(providerCalls,0);
const expired=await inspectSandboxBuyerPlanReadiness(request,
  makeFetch({...record,expires_at:now-1}),now);
assert.equal(expired.ok,true,
  'a previously created Plan may be reused after a fresh verified quote');
const missingProof=await inspectSandboxBuyerPlanReadiness({
  ...request,quoteProof:null
},makeFetch(),now);
assert.equal(missingProof.reason,'FRESH_SHOPIFY_QUOTE_PROOF_REQUIRED');
const staleProof=await inspectSandboxBuyerPlanReadiness({
  ...request,quoteProof:await issueSandboxBuyerQuoteProof(env,storeId,quoteHash,now-301)
},makeFetch(),now);
assert.equal(staleProof.reason,'FRESH_SHOPIFY_QUOTE_PROOF_REQUIRED');
const wrongPlan=await inspectSandboxBuyerPlanReadiness(request,makeFetch(record,{
  ...variant,initial_price:72.00}),now);
assert.equal(wrongPlan.ok,false);
assert.equal(wrongPlan.reason,'SANDBOX_PLAN_ACCOUNT_AMOUNT_OR_METADATA_MISMATCH');
assert.equal((await inspectSandboxBuyerPlanReadiness(request,makeFetch(record,{
  ...variant,metadata:{}}),now)).ok,false);
assert.equal((await inspectSandboxBuyerPlanReadiness(request,makeFetch(record,{
  ...variant,stock:0}),now)).ok,false);
assert.equal((await inspectSandboxBuyerPlanReadiness({...request,
  profile:{...profile,sandbox:false}},makeFetch(),now)).ok,false);
console.log('PASS signed buyer plan readiness checks exact cart/buyer/shipping/expiry/Whop account and amount');
