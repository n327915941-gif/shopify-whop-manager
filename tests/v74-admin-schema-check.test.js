import test from 'node:test';
import assert from 'node:assert/strict';
import {createStandaloneHandler} from '../sandbox/shopify-admin-schema-check-worker.js';
const token='v74-isolated-admin-token-12345678901234567890';
const env={
 SHOPIFY_TEST_DOMAIN:'staging.myshopify.com',
 SHOPIFY_TEST_CLIENT_ID:'test-client-id',
 SHOPIFY_TEST_CLIENT_SECRET:'test-client-secret',
 SHOPIFY_TEST_ADMIN_TOKEN:token,
 SHOPIFY_TEST_ALLOW_WRITE:'false'
};
const request=(path,adminToken=token)=>new Request(
 'https://isolated.example.workers.dev'+path,{
  method:'POST',headers:{'Content-Type':'application/json',
   ...(adminToken?{Authorization:'Bearer '+adminToken}:{})},
  body:'{}'
 });
function mock(scopes=['read_orders'],omitField=false){
 const calls=[];
 const fetcher=async(url,opts)=>{
  calls.push({url,opts});
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'private-shopify-token'})};
  const body=JSON.parse(opts.body);
  assert.ok(body.query.startsWith('query('));
  assert.equal(body.query.includes('mutation'),false);
  const all={
   a:['lineItems','shippingLines','metafields','transactions',
      'sourceIdentifier','shippingAddress','currency','financialStatus','test'],
   b:['amountSet','gateway','kind','status','test'],
   c:['variantId','quantity','priceSet'],
   d:['title','priceSet','code'],
   e:['lineItems','shippingAddress','shippingLine','presentmentCurrencyCode',
      'acceptAutomaticDiscounts']
  };
  if(omitField)all.a.pop();
  const data={currentAppInstallation:{
    accessScopes:scopes.map(handle=>({handle}))
  }};
  for(const [key,fields] of Object.entries(all))
   data[key]={inputFields:fields.map(name=>({name}))};
  return {ok:true,json:async()=>({data})};
 };
 return {calls,fetcher};
}
test('V74 isolated Worker is read-only by default with existing secrets',async()=>{
 const r=await createStandaloneHandler(
  new Request('https://isolated.example.workers.dev/health'),env);
 const o=await r.json();
 assert.equal(o.build,'v80-readonly-paid-order-field-check');
 assert.equal(o.write_probe_enabled,false);
 assert.equal(o.shopify_order_creation,false);
 assert.equal(o.no_whop_access,true);
});
test('admin schema check succeeds even though Shopify test writes are disabled',async()=>{
 const m=mock(['read_orders','write_orders']);
 const r=await createStandaloneHandler(request('/schema-check'),env,m.fetcher);
 assert.equal(r.status,200);
 const o=await r.json();
 assert.equal(o.ok,true);
 assert.equal(o.all_schema_fields_verified,true);
 assert.equal(o.scopes.write_orders,true);
 assert.equal(o.scopes.write_draft_orders,false);
 assert.equal(o.order_creation_allowed,false);
 assert.equal(o.write_test_required,false);
 assert.equal(m.calls.length,2);
 assert.equal(m.calls.some(x=>x.opts.body?.includes('orderCreate(')),false);
 assert.equal(JSON.stringify(o).includes('private-shopify-token'),false);
 assert.equal(JSON.stringify(o).includes('test-client-secret'),false);
});
test('missing Shopify schema input field is reported but never guessed',async()=>{
 const m=mock(['read_orders'],true);
 const r=await createStandaloneHandler(request('/schema-check'),env,m.fetcher);
 const o=await r.json();
 assert.equal(o.all_schema_fields_verified,false);
 assert.ok(o.schema.OrderCreateOrderInput.missing_fields.includes('currency'));
 assert.equal(o.order_creation_allowed,false);
});
test('auth required, no Shopify traffic when denied',async()=>{
 const m=mock();
 const r=await createStandaloneHandler(request('/schema-check',null),env,m.fetcher);
 assert.equal(r.status,401);
 assert.equal(m.calls.length,0);
});
test('schema panel contains functional admin token input, no write toggle',async()=>{
 const r=await createStandaloneHandler(
  new Request('https://isolated.example.workers.dev/schema-panel'),env);
 const html=await r.text();
 assert.equal(r.status,200);
 assert.match(html,/schema-check/);
 assert.match(html,/只读/);
 assert.match(html,/password/);
});
