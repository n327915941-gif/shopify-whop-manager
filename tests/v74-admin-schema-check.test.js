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
 assert.ok(o.schema.OrderCreateOrderInput.missing_fields.includes('test'));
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

test('V81 missing financialStatus independently blocks readiness without allowing writes',async()=>{
 const calls=[];
 const fetcher=async(url,opts)=>{
  calls.push({url,opts});
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'temporary-token'})};
  const body=JSON.parse(opts.body);
  assert.match(body.query,/^query\(/);
  const all={
   a:['lineItems','shippingLines','metafields','transactions',
      'sourceIdentifier','shippingAddress','currency','test'],
   b:['amountSet','gateway','kind','status','test'],
   c:['variantId','quantity','priceSet'],
   d:['title','priceSet','code'],
   e:['lineItems','shippingAddress','shippingLine','presentmentCurrencyCode',
      'acceptAutomaticDiscounts']
  };
  const data={currentAppInstallation:{accessScopes:[
   {handle:'read_orders'},{handle:'write_orders'}]}};
  for(const [key,fields] of Object.entries(all))
   data[key]={inputFields:fields.map(name=>({name}))};
  return {ok:true,json:async()=>({data})};
 };
 const r=await createStandaloneHandler(request('/schema-check'),env,fetcher);
 const o=await r.json();
 assert.equal(o.ok,true);
 assert.equal(o.all_schema_fields_verified,false);
 assert.deepEqual(o.schema.OrderCreateOrderInput.missing_fields,['financialStatus']);
 assert.equal(o.order_creation_allowed,false);
 assert.equal(o.automatic_order_sync,false);
 assert.equal(calls.length,2);
 assert.ok(calls.every(c=>!JSON.stringify(c.opts).includes('orderCreate(')));
});
test('V81 missing Shopify input object fails closed without write operations',async()=>{
 const fetcher=async(url,opts)=>{
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'temporary-token'})};
  const data={currentAppInstallation:{accessScopes:[{handle:'write_orders'}]}};
  for(const key of ['b','c','d','e'])data[key]={inputFields:[]};
  return {ok:true,json:async()=>({data})};
 };
 const o=await (await createStandaloneHandler(request('/schema-check'),env,fetcher)).json();
 assert.equal(o.all_schema_fields_verified,false);
 assert.equal(o.schema.OrderCreateOrderInput.available,false);
 assert.ok(o.schema.OrderCreateOrderInput.missing_fields.includes('financialStatus'));
 assert.equal(o.order_creation_allowed,false);
});
test('V81 Shopify GraphQL failures fail closed with no leaked token',async()=>{
 let gqlCalls=0;
 const fetcher=async(url,opts)=>{
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'v81-private-token'})};
  gqlCalls++;
  assert.equal(JSON.parse(opts.body).query.includes('mutation'),false);
  return {ok:true,json:async()=>({errors:[{message:'unavailable'}]})};
 };
 const o=await (await createStandaloneHandler(request('/schema-check'),env,fetcher)).json();
 assert.equal(gqlCalls,1);
 assert.equal(o.ok,false);
 assert.equal(o.manual_review_required,true);
 assert.equal(o.reason,'shopify_admin_schema_or_scopes_query_unavailable');
 assert.equal(JSON.stringify(o).includes('v81-private-token'),false);
 assert.notEqual(o.order_creation_allowed,true);
});

test('V82 reports presence without granting order creation',async()=>{
 const m=mock(['read_orders','write_orders']);
 const o=await (await createStandaloneHandler(request('/schema-check'),env,m.fetcher)).json();
 assert.equal(o.schema_readiness,'FIELDS_PRESENT');
 assert.equal(o.paid_order_fields_verified,true);
 assert.equal(o.order_scopes_verified,true);
 assert.equal(o.manual_review_required,false);
 assert.equal(o.order_creation_allowed,false);
 assert.equal(o.automatic_order_sync,false);
});
test('V82 missing paid field blocks schema readiness',async()=>{
 const m=mock(['read_orders','write_orders'],true);
 const o=await (await createStandaloneHandler(request('/schema-check'),env,m.fetcher)).json();
 assert.equal(o.paid_order_fields_verified,false);
 assert.equal(o.schema_readiness,'BLOCKED');
 assert.equal(o.manual_review_required,true);
 assert.equal(o.order_creation_allowed,false);
});
test('V82 missing write_orders scope blocks readiness, not schema introspection',async()=>{
 const m=mock(['read_orders']);
 const o=await (await createStandaloneHandler(request('/schema-check'),env,m.fetcher)).json();
 assert.equal(o.all_schema_fields_verified,true);
 assert.equal(o.paid_order_fields_verified,true);
 assert.equal(o.order_scopes_verified,false);
 assert.equal(o.schema_readiness,'BLOCKED');
 assert.equal(o.manual_review_required,true);
 assert.equal(o.order_creation_allowed,false);
});

test('V83 invalid Shopify domain explicitly blocks all order creation',async()=>{
 const m=mock();
 const bad={...env,SHOPIFY_TEST_DOMAIN:'invalid.example.com'};
 const o=await (await createStandaloneHandler(request('/schema-check'),bad,m.fetcher)).json();
 assert.equal(o.ok,false);
 assert.equal(o.reason,'shopify_domain_invalid');
 assert.equal(o.schema_readiness,'BLOCKED');
 assert.equal(o.paid_order_fields_verified,false);
 assert.equal(o.order_scopes_verified,false);
 assert.equal(o.all_schema_fields_verified,false);
 assert.equal(o.manual_review_required,true);
 assert.equal(o.order_creation_allowed,false);
 assert.equal(o.automatic_order_sync,false);
 assert.equal(m.calls.length,0);
});
test('V83 OAuth failure explicitly blocks all order creation',async()=>{
 let calls=0;
 const fetcher=async(url,opts)=>{
  calls++;
  assert.ok(url.endsWith('/admin/oauth/access_token'));
  return {ok:false,json:async()=>({error:'unauthorized'})};
 };
 const o=await (await createStandaloneHandler(request('/schema-check'),env,fetcher)).json();
 assert.equal(calls,1);
 assert.equal(o.ok,false);
 assert.equal(o.reason,'shopify_oauth_unavailable');
 assert.equal(o.schema_readiness,'BLOCKED');
 assert.equal(o.manual_review_required,true);
 assert.equal(o.order_creation_allowed,false);
 assert.equal(o.automatic_order_sync,false);
});
test('V83 GraphQL error response explicitly blocks order creation',async()=>{
 const fetcher=async(url,opts)=>{
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'private-test-token'})};
  return {ok:false,json:async()=>({errors:[{message:'failed'}]})};
 };
 const o=await (await createStandaloneHandler(request('/schema-check'),env,fetcher)).json();
 assert.equal(o.ok,false);
 assert.equal(o.schema_readiness,'BLOCKED');
 assert.equal(o.manual_review_required,true);
 assert.equal(o.order_creation_allowed,false);
 assert.equal(o.automatic_order_sync,false);
 assert.equal(JSON.stringify(o).includes('private-test-token'),false);
});
