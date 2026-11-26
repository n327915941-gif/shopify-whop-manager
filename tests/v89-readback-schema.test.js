import test from 'node:test';
import assert from 'node:assert/strict';
import {createStandaloneHandler} from '../sandbox/shopify-admin-schema-check-worker.js';
const secret='v89-admin-secret-123456789012345678901234';
const env={SHOPIFY_TEST_DOMAIN:'test.myshopify.com',
 SHOPIFY_TEST_CLIENT_ID:'client-id',SHOPIFY_TEST_CLIENT_SECRET:'client-secret',
 SHOPIFY_TEST_ADMIN_TOKEN:secret,SHOPIFY_TEST_ALLOW_WRITE:'false'};
const request=(token=secret)=>new Request('https://isolated.example.workers.dev/order-readback-schema-check',{
 method:'POST',headers:{Authorization:'Bearer '+token}});
const fields={
 order:['id','displayFinancialStatus','currencyCode','currentTotalPriceSet','test','transactions','transactionsCount','metafield'],
 transaction:['id','gateway','kind','status','test','amountSet']
};
function mock({remove=null,scopes=['read_orders']}={}){
 const calls=[];
 const fetcher=async(url,opts)=>{
  calls.push({url,opts});
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'nonpublic-token'})};
  const body=JSON.parse(opts.body);
  assert.match(body.query,/^query\(/);
  assert.equal(body.query.includes('mutation'),false);
  assert.deepEqual(body.variables,{order:'Order',transaction:'OrderTransaction'});
  const data={currentAppInstallation:{accessScopes:scopes.map(handle=>({handle}))}};
  for(const key of ['order','transaction']){
   const names=fields[key].filter(x=>!(remove?.key===key&&remove?.field===x));
   data[key]={fields:names.map(name=>({name,...(key==='order'&&name==='transactions'?{args:[{name:'first'}]}:key==='order'&&name==='metafield'?{args:[{name:'namespace'},{name:'key'}]}:{})}))};
  }
  return {ok:true,json:async()=>({data})};
 };
 return {calls,fetcher};
}
test('V89 introspection only: both readback types present, no order query',async()=>{
 const m=mock();
 const o=await (await createStandaloneHandler(request(),env,m.fetcher)).json();
 assert.equal(o.ok,true);
 assert.equal(o.all_readback_fields_verified,true);
 assert.equal(o.read_orders_scope_verified,true);
 assert.equal(o.manual_review_required,false);
 assert.equal(o.order_creation_allowed,false);
 assert.equal(o.automatic_order_sync,false);
 assert.equal(m.calls.length,2);
 assert.equal(JSON.stringify(o).includes('nonpublic-token'),false);
});
test('V89 missing Order test field fails readiness',async()=>{
 const m=mock({remove:{key:'order',field:'test'}});
 const o=await (await createStandaloneHandler(request(),env,m.fetcher)).json();
 assert.equal(o.all_readback_fields_verified,false);
 assert.deepEqual(o.schema.Order.missing_fields,['test']);
 assert.equal(o.manual_review_required,true);
 assert.equal(o.order_creation_allowed,false);
});
test('V89 missing read_orders scope fails readiness',async()=>{
 const m=mock({scopes:['write_orders']});
 const o=await (await createStandaloneHandler(request(),env,m.fetcher)).json();
 assert.equal(o.ok,true);
 assert.equal(o.read_orders_scope_verified,false);
 assert.equal(o.manual_review_required,true);
});
test('V89 requires auth before any Shopify traffic',async()=>{
 const m=mock();
 const r=await createStandaloneHandler(request('invalid'),env,m.fetcher);
 assert.equal(r.status,401);
 assert.equal(m.calls.length,0);
});
test('V89 GraphQL errors fail closed without revealing tokens',async()=>{
 const fetcher=async(url)=>{
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'nonpublic-token'})};
  return {ok:true,json:async()=>({errors:[{message:'forbidden'}]})};
 };
 const o=await (await createStandaloneHandler(request(),env,fetcher)).json();
 assert.equal(o.ok,false);
 assert.equal(o.all_readback_fields_verified,false);
 assert.equal(o.manual_review_required,true);
 assert.equal(o.order_creation_allowed,false);
 assert.equal(JSON.stringify(o).includes('nonpublic-token'),false);
});

test('V92 missing transactionsCount blocks readback readiness',async()=>{
 const m=mock({remove:{key:'order',field:'transactionsCount'}});
 const result=await createStandaloneHandler(request(),env,m.fetcher);
 const body=await result.json();
 assert.equal(body.ok,true);
 assert.equal(body.all_readback_fields_verified,false);
 assert.deepEqual(body.schema.Order.missing_fields,['transactionsCount']);
 assert.equal(body.manual_review_required,true);
 assert.equal(body.order_creation_allowed,false);
});
test('V92 missing order metafield lookup blocks marker-readback readiness',async()=>{
 const m=mock({remove:{key:'order',field:'metafield'}});
 const body=await (await createStandaloneHandler(request(),env,m.fetcher)).json();
 assert.equal(body.all_readback_fields_verified,false);
 assert.deepEqual(body.schema.Order.missing_fields,['metafield']);
 assert.equal(body.order_creation_allowed,false);
});

test('V93 required transaction pagination arg is verified',async()=>{
 const m=mock();
 const result=await createStandaloneHandler(request(),env,m.fetcher);
 const body=await result.json();
 assert.equal(body.schema.Order.required_arguments_verified,true);
 assert.deepEqual(body.schema.Order.missing_arguments,[]);
 assert.equal(body.all_readback_fields_verified,true);
});
test('V93 absent transaction first argument blocks schema readiness',async()=>{
 const m=mock();
 const modified=async(url,opts)=>{
  const res=await m.fetcher(url,opts);
  if(url.includes('/graphql.json')){
   const parsed=await res.json();
   parsed.data.order.fields.find(x=>x.name==='transactions').args=[];
   return {ok:true,json:async()=>parsed};
  }
  return res;
 };
 const body=await (await createStandaloneHandler(request(),env,modified)).json();
 assert.equal(body.all_readback_fields_verified,false);
 assert.deepEqual(body.schema.Order.missing_arguments,['transactions.first']);
 assert.equal(body.order_creation_allowed,false);
});
test('V93 absent namespace/key metafield args block readiness',async()=>{
 const m=mock();
 const modified=async(url,opts)=>{
  const res=await m.fetcher(url,opts);
  if(url.includes('/graphql.json')){
   const parsed=await res.json();
   parsed.data.order.fields.find(x=>x.name==='metafield').args=[{name:'namespace'}];
   return {ok:true,json:async()=>parsed};
  }
  return res;
 };
 const body=await (await createStandaloneHandler(request(),env,modified)).json();
 assert.equal(body.all_readback_fields_verified,false);
 assert.deepEqual(body.schema.Order.missing_arguments,['metafield.key']);
});
