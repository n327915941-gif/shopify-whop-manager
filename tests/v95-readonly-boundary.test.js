import test from 'node:test';
import assert from 'node:assert/strict';
import {v95Handler,v95GuardedFetch} from '../sandbox/v95-readonly-entrypoint.js';
const token='v95-admin-token-123456789012345678901234';
const env={
 SHOPIFY_TEST_DOMAIN:'jxm0cd-e8.myshopify.com',
 SHOPIFY_TEST_CLIENT_ID:'synthetic-client',
 SHOPIFY_TEST_CLIENT_SECRET:'synthetic-secret',
 SHOPIFY_TEST_ADMIN_TOKEN:token,SHOPIFY_TEST_ALLOW_WRITE:'true'
};
const origin='https://isolated.example.workers.dev';
const send=(path,method='GET',auth=false)=>new Request(origin+path,{
 method,headers:auth?{Authorization:'Bearer '+token}:{}
});
test('V95 health always disables write probes even if legacy flag enabled',async()=>{
 const r=await v95Handler(send('/health'),env);
 const b=await r.json();
 assert.equal(b.read_only,true);
 assert.equal(b.write_probe_enabled,false);
 assert.equal(b.order_creation_allowed,false);
 assert.equal(b.permitted_routes.includes('/snapshot-test'),false);
});
test('V95 all old write probe and production checkout routes hard deny',async()=>{
 let called=false;
 for(const path of ['/snapshot-test','/probe-leftovers','/inspect',
  '/checkout','/init-checkout','/webhook','/snapshot-panel','/panel']){
  const r=await v95Handler(send(path,'POST',true),env,async()=>{called=true;});
  assert.equal(r.status,404);
 }
 assert.equal(called,false);
});
test('V95 strict domain pin rejects another configured shop',async()=>{
 const r=await v95Handler(send('/health'),{...env,
  SHOPIFY_TEST_DOMAIN:'different.myshopify.com'});
 assert.equal(r.status,503);
});
test('V95 no credentials means no Shopify upstream requests',async()=>{
 let invoked=false;
 const r=await v95Handler(send('/schema-check','POST'),env,
  async()=>{invoked=true;});
 assert.equal(r.status,401);
 assert.equal(invoked,false);
});
test('V95 authenticated schema check allows only Shopify introspection reads',async()=>{
 const calls=[];
 const upstream=async(url,options)=>{
  calls.push({url,options});
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'synthetic-token'})};
  const query=JSON.parse(options.body).query;
  assert.match(query,/^query\(/);
  const fields={
   a:['lineItems','shippingLines','metafields','transactions','sourceIdentifier',
    'shippingAddress','currency','financialStatus','test'],
   b:['amountSet','gateway','kind','status','test'],
   c:['variantId','quantity','priceSet'],
   d:['title','priceSet','code'],
   e:['lineItems','shippingAddress','shippingLine','presentmentCurrencyCode',
    'acceptAutomaticDiscounts']
  };
  const data={currentAppInstallation:{accessScopes:[
   {handle:'read_orders'},{handle:'write_orders'}]}};
  for(const [key,names] of Object.entries(fields))
   data[key]={inputFields:names.map(name=>({name}))};
  return {ok:true,json:async()=>({data})};
 };
 const result=await v95Handler(send('/schema-check','POST',true),env,upstream);
 const body=await result.json();
 assert.equal(body.ok,true);
 assert.equal(body.order_creation_allowed,false);
 assert.equal(calls.length,2);
 assert.equal(calls.some(x=>String(x.options.body).includes('mutation')),false);
});
test('V95 outgoing query cannot be upgraded to mutation even with valid Shopify host',async()=>{
 let called=false;
 const f=v95GuardedFetch(env,async()=>{called=true;});
 const target='https://jxm0cd-e8.myshopify.com/admin/api/2026-10/graphql.json';
 await assert.rejects(f(target,{method:'POST',
  body:JSON.stringify({query:'mutation {orderCreate(order:{}){userErrors{message}}}'})}));
 await assert.rejects(f('https://example.com/admin/oauth/access_token',
  {method:'POST'}));
 await assert.rejects(f(target,{method:'POST',
  body:JSON.stringify({query:'query($id:ID!){node(id:$id){id}}'})}));
 assert.equal(called,false);
});

test('V95 rejects a mixed GraphQL introspection plus real order lookup',async()=>{
 let called=false;
 const f=v95GuardedFetch(env,async()=>{called=true;});
 const url='https://jxm0cd-e8.myshopify.com/admin/api/2026-10/graphql.json';
 const malicious='query($order:String!){t:__type(name:$order){fields{name}} currentAppInstallation{accessScopes{handle}} orders(first:1){nodes{id}}}';
 await assert.rejects(f(url,{method:'POST',body:JSON.stringify({
  query:malicious,variables:{order:'Order'}
 })}),/graphql_query_denied/);
 assert.equal(called,false);
});
test('V95 rejects unknown extra GraphQL fields even when appended to approved query',async()=>{
 const f=v95GuardedFetch(env,async()=>{throw Error('unexpected upstream');});
 const q='query($order:String!,$transaction:String!){order:__type(name:$order){fields{name args{name}}} transaction:__type(name:$transaction){fields{name}} currentAppInstallation{accessScopes{handle}} node(id:"gid://shopify/Order/1"){id}}';
 await assert.rejects(f('https://jxm0cd-e8.myshopify.com/admin/api/2026-10/graphql.json',
  {method:'POST',body:JSON.stringify({query:q})}),/graphql_query_denied/);
});
