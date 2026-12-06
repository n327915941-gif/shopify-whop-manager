import assert from 'node:assert/strict';
import {createSandboxCartVariant,readProductionTemplatePolicy,normalizeTemplatePaymentPolicy} from '../sandbox-variant-create.js';
const hash='a'.repeat(64),intentId='ci_'+hash.slice(0,56);
const store={domain:'test.myshopify.com',client_id:'id',client_secret:'secret',
  enabled:true,whop_embed_test_enabled:true,whop_profile:'sandbox'};
const profile={enabled:true,sandbox:true,account_id:'biz_ABC',
  product_id:'prod_ABC',api_key:'test'};
const record={v:2,state:'quoted',store:'store',profile:'sandbox',
  quote_hash:hash,subtotal_cents:6499,shipping_cents:0,
  tax_cents:0,discount_cents:0,total_cents:6499,
  currency:'USD',items:[{variantId:'1',quantity:1}],
  expires_at:Math.floor(Date.now()/1000)+900};
const input={storeId:'store',store,profile,intentId};
let posted=0,ledger={...record},writeCount=0;
const fetcher=async(url,options)=>{
  if(url.includes('/admin/oauth/access_token'))
    return Response.json({access_token:'shop-token'});
  if(url.includes('/graphql.json')){
    const b=JSON.parse(options.body);
    if(b.query.startsWith('query'))
      return Response.json({data:{shop:{id:'gid://shopify/Shop/1',
        metafield:{value:JSON.stringify(ledger),compareDigest:'digest'}}}});
    ledger=JSON.parse(b.variables.m[0].value);writeCount++;
    return Response.json({data:{metafieldsSet:{metafields:[{id:'gid://shopify/Metafield/1',
      compareDigest:'digest2'}],userErrors:[]}}});
  }
  if(options.method==='POST'&&url.includes('/variants')){
    posted++;
    const p=JSON.parse(options.body);
    assert.equal(p.initial_price,64.99);
    assert.equal(p.metadata.shopify_intent_id,intentId);
    return Response.json({id:'plan_Test123'});
  }
  if(options.method==='GET'&&url.includes('/variants/plan_'))
    return Response.json({id:'plan_Test123',account:{id:profile.account_id},
      product:{id:profile.product_id},billing_type:'one_time',
      release_method:'buy_now',currency:'usd',visibility:'hidden',
      initial_price:64.99,renewal_price:0,stock:1,
      unlimited_stock:false,allow_multiple_quantity:false,
      initial_price_due:{amount:'64.99'},metadata:{
        shopify_intent_id:intentId,shopify_store_id:'store',
        shopify_quote_digest:hash,shopify_total_cents:'6499',
        shopify_currency:'USD'}});
  throw Error('unexpected URL');
};
const created=await createSandboxCartVariant(input,fetcher);
assert.equal(created.ok,true);
assert.equal(created.state,'variant_created');
assert.equal(created.safe_to_charge,false);
assert.equal(writeCount,2);
assert.equal(posted,1);
assert.equal(ledger.state,'variant_created');
const reused=await createSandboxCartVariant(input,fetcher);
assert.equal(reused.ok,true);
assert.equal(reused.reused,true);
assert.equal(posted,1);
ledger={...record,state:'variant_created',variant_id:'plan_Test123',store:'other'};
const wrongStore=await createSandboxCartVariant(input,fetcher);
assert.equal(wrongStore.status,409);
assert.equal(posted,1);
ledger={...record,state:'checkout_preparing'};
const locked=await createSandboxCartVariant(input,fetcher);
assert.equal(locked.status,409);
assert.equal(posted,1);
console.log('PASS: guarded variant CAS, response readback, reuse and locked-intent rejection');

const templateProfile={...profile,sandbox:false,template_product_id:'prod_Template',template_plan_id:'plan_Template'};
const template={id:'plan_Template',account:{id:profile.account_id},product:{id:'prod_Template'},billing_type:'one_time',currency:'usd',visibility:'visible',initial_price:1,payment_method_configuration:{enabled:['google_pay','card','apple_pay','card'],disabled:['paypal'],include_platform_defaults:false}};
let reads=0;
const templateFetch=async(url,opts)=>{reads++;assert.equal(opts.method,'GET');assert.equal(opts.redirect,'manual');assert.ok(url.endsWith('/variants/plan_Template'));assert.equal(opts.headers.Authorization,'Bearer '+profile.api_key);return Response.json(template);};
assert.deepEqual(await readProductionTemplatePolicy({...profile,sandbox:false},templateFetch),{configured:false});
assert.equal(reads,0);
assert.deepEqual(await readProductionTemplatePolicy(templateProfile,templateFetch),{configured:true,policy:{enabled:['apple_pay','card','google_pay'],disabled:['paypal'],include_platform_defaults:false}});
assert.equal(reads,1);
assert.deepEqual(await readProductionTemplatePolicy(templateProfile,async()=>Response.json({...template,payment_method_configuration:null})),{configured:true,policy:null});
await assert.rejects(()=>readProductionTemplatePolicy(templateProfile,async()=>Response.json({...template,product:{id:'prod_Other'}})),/TEMPLATE_IDENTITY_MISMATCH/);
await assert.rejects(()=>readProductionTemplatePolicy(templateProfile,async()=>Response.json({...template,account:{id:'biz_Other'}})),/TEMPLATE_IDENTITY_MISMATCH/);
await assert.rejects(()=>readProductionTemplatePolicy(templateProfile,async()=>Response.json({...template,payment_method_configuration:undefined})),/TEMPLATE_PAYMENT_POLICY_UNKNOWN/);
await assert.rejects(()=>readProductionTemplatePolicy(templateProfile,async()=>Response.json({...template,active:false})),/TEMPLATE_IDENTITY_MISMATCH/);
assert.throws(()=>normalizeTemplatePaymentPolicy({enabled:['bad value'],disabled:[],include_platform_defaults:true}),/TEMPLATE_PAYMENT_POLICY_INVALID/);
console.log('PASS production template policy: read-only, ownership, defaults and strict malformed data rejection');
