import assert from 'node:assert/strict';
import {ensureBuyerSandboxPlan} from '../sandbox-variant-buyer-create.js';
import {issueSandboxBuyerQuoteProof} from '../sandbox-buyer-quote-proof.js';

const env={ADMIN_TOKEN:'test-long-secret-for-shopify-quote-proof'};
const hash='a'.repeat(64),intentId='ci_'+hash.slice(0,56);
const storeId='store_01';
const store={domain:'sample.myshopify.com',client_id:'client',
  client_secret:'secret',enabled:true,
  whop_embed_test_enabled:true,whop_profile:'sandbox'};
const profile={enabled:true,sandbox:true,
  account_id:'biz_Test',product_id:'prod_Test',api_key:'testApi'};
const proof=await issueSandboxBuyerQuoteProof(env,storeId,hash);
const quoted={v:2,state:'quoted',store:storeId,profile:'sandbox',
  quote_hash:hash,currency:'USD',subtotal_cents:5699,
  shipping_cents:1500,tax_cents:0,discount_cents:0,
  total_cents:7199,items:[{variantId:'123',quantity:1}],
  expires_at:Math.floor(Date.now()/1000)+900};
const meta={shopify_intent_id:intentId,shopify_store_id:storeId,
  shopify_quote_digest:hash,shopify_total_cents:'7199',
  shopify_currency:'USD'};
const plan={id:'plan_Test',account:{id:'biz_Test'},
  product:{id:'prod_Test'},billing_type:'one_time',
  release_method:'buy_now',currency:'usd',visibility:'hidden',
  unlimited_stock:false,allow_multiple_quantity:false,stock:1,
  initial_price:71.99,initial_price_due:{amount:'71.99'},
  renewal_price:0,metadata:meta};
let ledger={...quoted},writes=0,providerCreates=0;
const fetcher=async(url,opts={})=>{
  const target=String(url);
  if(target.includes('/admin/oauth/access_token'))
    return Response.json({access_token:'token'});
  if(target.includes('/graphql.json')){
    const input=JSON.parse(opts.body);
    if(input.query.startsWith('mutation')){
      const args=input.variables.m[0];
      assert.equal(args.compareDigest,writes?'digest2':'digest1');
      ledger=JSON.parse(args.value);writes++;
      return Response.json({data:{metafieldsSet:{
        metafields:[{id:'gid://shopify/Metafield/1',compareDigest:'digest2'}],
        userErrors:[]}}});
    }
    return Response.json({data:{shop:{id:'gid://shopify/Shop/1',
      metafield:{value:JSON.stringify(ledger),
        compareDigest:writes?'digest2':'digest1'}}}});
  }
  if(target.endsWith('/api/v1/variants')&&opts.method==='POST'){
    providerCreates++;
    assert.equal(JSON.parse(opts.body).initial_price,71.99);
    return Response.json({id:'plan_Test'});
  }
  if(target.endsWith('/api/v1/variants/plan_Test'))return Response.json(plan);
  throw Error('Unexpected '+target);
};
const input={env,storeId,store,profile,intentId,quoteProof:proof};
const created=await ensureBuyerSandboxPlan(input,fetcher);
assert.equal(created.ok,true);
assert.equal(created.state,'variant_created');
assert.equal(created.amount_cents,7199);
assert.equal(created.shopify_order_created,false);
assert.equal(created.payment_attempted,false);
assert.equal(providerCreates,1);
assert.equal(writes,2);
const reused=await ensureBuyerSandboxPlan(input,fetcher);
assert.equal(reused.ok,true);
assert.equal(reused.reused,true);
assert.equal(providerCreates,1);
assert.equal(writes,2);
const wrong=await ensureBuyerSandboxPlan({...input,
  quoteProof:proof.slice(0,-1)+(proof.at(-1)==='a'?'b':'a')},fetcher);
assert.equal(wrong.ok,false);
assert.equal(wrong.reason,'BUYER_FRESH_QUOTE_PROOF_REQUIRED');
assert.equal(providerCreates,1);
const wrongStore=await ensureBuyerSandboxPlan({...input,storeId:'store_02'},fetcher);
assert.equal(wrongStore.ok,false);
assert.equal(providerCreates,1);
ledger={...quoted,state:'variant_preparing'};
const locked=await ensureBuyerSandboxPlan(input,fetcher);
assert.equal(locked.ok,false);
assert.equal(locked.reason,'BUYER_INTENT_ALREADY_LOCKED_NO_RETRY');
assert.equal(providerCreates,1);
assert.equal(writes,2);
console.log('PASS fresh buyer proof creates one Sandbox Plan; reuses saved plan and rejects replay/locks');
