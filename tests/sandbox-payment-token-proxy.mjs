import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import worker from '../worker.js';
import {sealCheckoutCustomer} from '../checkout-customer.js';
import {issueSandboxBuyerQuoteProof} from '../sandbox-buyer-quote-proof.js';
globalThis.crypto??=webcrypto;

const enc=new TextEncoder();
const storeId='store_01',hash='b'.repeat(64),intentId='ci_'+hash.slice(0,56);
const store={domain:'example.myshopify.com',client_id:'client',
  client_secret:'secret',enabled:true,whop_profile:'sandbox',
  whop_embed_test_enabled:true,whop_token_payment_enabled:true};
const profile={enabled:true,sandbox:true,account_id:'biz_Test',
  product_id:'prod_Test',api_key:'sandbox-api-key',webhook_secret:'whsec_test'};
const env={ADMIN_TOKEN:'this-is-a-long-test-admin-token-1234567890',
  WHOP_SANDBOX_TOKEN_PAYMENTS_ENABLED:'true',
  SHOPIFY_STORES:JSON.stringify({[storeId]:store}),
  WHOP_ACCOUNTS:JSON.stringify({sandbox:profile})};
const buyer={email:'buyer@example.com',firstName:'Test',lastName:'Customer',
  address1:'100 Example Ave',address2:'Apt 4',city:'Columbus',
  provinceCode:'OH',zip:'43215',phone:'5551000000',billingSameAsShipping:false,
  billingName:'Alternate Payer',billingAddress1:'200 Billing Road',
  billingAddress2:'Suite 5',billingCity:'Cleveland',
  billingProvinceCode:'OH',billingZip:'44101'};
let ledger={v:2,store:storeId,profile:'sandbox',state:'variant_created',
  quote_hash:hash,currency:'USD',total_cents:7199,
  variant_id:'plan_Test',variant_amount_cents:7199,
  sealed_customer:await sealCheckoutCustomer(env,hash,buyer)};
const proof=await issueSandboxBuyerQuoteProof(env,storeId,hash);
const cart={currency:'USD',totalCents:5699,items:[{variant_id:'123',quantity:1}]};
async function signedUrl(){
  const params=new URLSearchParams({shop:store.domain,
    timestamp:String(Math.floor(Date.now()/1000)),
    path_prefix:'/a/checkouts',
    data:Buffer.from(JSON.stringify(cart)).toString('base64')});
  const toSign=[...params].map(([k,v])=>k+'='+v).sort().join('');
  const key=await crypto.subtle.importKey('raw',enc.encode(store.client_secret),
    {name:'HMAC',hash:'SHA-256'},false,['sign']);
  const signature=Buffer.from(await crypto.subtle.sign('HMAC',key,enc.encode(toSign)))
    .toString('hex');
  params.set('signature',signature);
  return 'https://worker.test/proxy/sandbox-payment-token?'+params.toString();
}
const variant={id:'plan_Test',account:{id:'biz_Test'},product:{id:'prod_Test'},
  billing_type:'one_time',currency:'usd',initial_price:71.99,
  metadata:{shopify_intent_id:intentId,shopify_store_id:storeId,
    shopify_quote_digest:hash,shopify_total_cents:'7199',
    shopify_currency:'USD'}};
const payment={id:'pay_Test',status:'paid',account_id:'biz_Test',
  variant_id:'plan_Test',presentment_total:{amount:'71.99',currency:'usd'}};
let digest='d1',writes=0,paymentPosts=0;
globalThis.fetch=async(url,opts={})=>{
  const path=String(url);
  if(path.endsWith('/admin/oauth/access_token'))
    return Response.json({access_token:'shop-token'});
  if(path.endsWith('/graphql.json')){
    const input=JSON.parse(opts.body);
    if(input.query.startsWith('mutation')){
      const arg=input.variables.m[0];
      assert.equal(arg.compareDigest,digest);
      ledger=JSON.parse(arg.value);
      writes++;digest='d'+(writes+1);
      return Response.json({data:{metafieldsSet:{
        metafields:[{id:'gid://shopify/Metafield/5',compareDigest:digest}],
        userErrors:[]}}});
    }
    return Response.json({data:{shop:{id:'gid://shopify/Shop/1',
      metafield:{value:JSON.stringify(ledger),compareDigest:digest}}}});
  }
  if(path.endsWith('/variants/plan_Test'))return Response.json(variant);
  if(path.endsWith('/api/v1/payments')&&opts.method==='POST'){
    paymentPosts++;
    assert.equal(ledger.state,'payment_confirmation_preparing');
    const body=JSON.parse(opts.body);
    assert.equal(body.billing_address,undefined,'card billing belongs in the SDK confirmation token');
    assert.equal(body.shipping_address.line1,'100 Example Ave');
    assert.equal(body.metadata.shopify_intent_id,intentId);
    return Response.json(payment);
  }
  throw Error('Unexpected network call '+path);
};
const url=await signedUrl();
const request=()=>new Request(url,{method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({intent_id:intentId,quote_proof:proof,
    confirmation_token:'ctok_OneTimeSandboxTest'})});
const first=await worker.fetch(request(),env);
const firstBody=await first.json();
assert.equal(first.status,200,JSON.stringify(firstBody));
assert.equal(firstBody.ok,true);
assert.equal(firstBody.state,'payment_confirmation_submitted');
assert.equal(ledger.state,'payment_confirmation_submitted');
assert.equal(paymentPosts,1);
assert.equal(writes,2);
assert.equal(JSON.stringify(ledger).includes('ctok_'),false);
const replay=await worker.fetch(request(),env);
const replayBody=await replay.json();
assert.equal(replay.status,409);
assert.equal(replayBody.reason,'PAYMENT_INTENT_NOT_READY_OR_LOCKED');
assert.equal(paymentPosts,1);
assert.equal(writes,2);
// Enable the isolated test-order pipeline. Stale intent lacking financial
// evidence must fail before any provider payment POST.
const orderStore={...store,whop_sandbox_order_write_enabled:true};
const orderEnv={...env,WHOP_SANDBOX_ORDER_WRITE_ENABLED:'true',
  SHOPIFY_STORES:JSON.stringify({[storeId]:orderStore})};
const saved={...ledger,state:'variant_created'};
ledger=saved;digest='d1';writes=0;paymentPosts=0;
const withoutQueue=await worker.fetch(request(),orderEnv);
assert.equal((await withoutQueue.json()).reason,'SANDBOX_ORDER_QUEUE_NOT_CONFIGURED');
assert.equal(paymentPosts,0);
const queued=[];
const readyEnv={...orderEnv,WHOP_ORDER_QUEUE:{send:async message=>queued.push(message)}};
const stale=await worker.fetch(request(),readyEnv);
assert.equal(stale.status,409);
assert.equal(paymentPosts,0);
ledger={...saved,subtotal_cents:5699,shipping_cents:1500,tax_cents:0,discount_cents:0,
  items:[{variantId:'123',quantity:1}],
  selected_shipping:[{title:'Express',price_cents:1500}],
  line_price_snapshot:{source:'shopify_storefront_cart_line_cost',subtotal_cents:5699,
    items:[{variantId:'123',quantity:1,unit_price_cents:5699,subtotal_cents:5699}]}};
const ordered=await worker.fetch(request(),readyEnv);
const orderedBody=await ordered.json();
assert.equal(ordered.status,200,JSON.stringify(orderedBody));
assert.equal(orderedBody.receipt_reconciliation_queued,true);
assert.equal(queued.length,1);
assert.equal(queued[0].kind,'verified_whop_sandbox_variant_v1');
assert.equal(queued[0].payment_id,'pay_Test');
assert.equal(paymentPosts,1);
assert.equal(writes,2);
console.log('PASS signed Shopify token payment route: explicit opt-in, sealed distinct billing, CAS before Whop payment, no replay');
