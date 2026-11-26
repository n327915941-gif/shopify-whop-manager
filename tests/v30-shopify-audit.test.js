import test from 'node:test';
import assert from 'node:assert/strict';
import {auditShopifyPayment} from '../v30-shopify-audit.js';

const store={
  domain:'example-shop.myshopify.com',client_id:'example_client',client_secret:'example_secret'
};
function mockShopify({lock=null,orders=[],hasMore=false,apiFail=false,graphqlErrors=false}={}){
  const requests=[];
  const fetcher=async(url,options)=>{
    requests.push({url,options});
    if(url.endsWith('/admin/oauth/access_token'))
      return {ok:true,json:async()=>({access_token:'private_token'})};
    if(apiFail)return {ok:false,status:500};
    const body=JSON.parse(options.body);
    assert.match(body.query,/shop\{id metafield/);
    assert.equal(body.variables.after,null);
    assert.match(body.variables.key,/^p_[a-f0-9]{64}$/);
    assert.equal(body.variables.key.includes('pay_demo'),false);
    if(graphqlErrors)return {ok:true,json:async()=>({errors:[{message:'denied'}]})};
    return {ok:true,json:async()=>({data:{
      shop:{id:'gid://shopify/Shop/123',metafield:lock===null?null:{value:lock}},
      orders:{nodes:orders,pageInfo:{hasNextPage:hasMore,endCursor:null}}
    }})};
  };
  return {fetcher,requests};
}
test('no lock/no orders is inconclusive and never authorizes order creation',async()=>{
  const mock=mockShopify();
  const result=await auditShopifyPayment(store,'pay_demo',mock.fetcher);
  assert.equal(result.database_required,false);
  assert.equal(result.lock_status,'absent');
  assert.equal(result.scan_complete,true);
  assert.equal(result.safe_to_auto_create,false);
  assert.equal(result.requires_manual_review,true);
  assert.ok(result.blockers.includes('global_uniqueness_not_proven'));
  assert.equal(mock.requests.length,2);
  assert.equal(mock.requests[1].options.method,'POST');
});
test('existing lock is highlighted',async()=>{
  const mock=mockShopify({lock:'pending'});
  const result=await auditShopifyPayment(store,'pay_demo',mock.fetcher);
  assert.equal(result.lock_status,'pending');
  assert.equal(result.lock_present,true);
  assert.ok(result.blockers.includes('existing_shopify_lock'));
  assert.equal(result.safe_to_auto_create,false);
});
test('matching order is shown even with no shop lock',async()=>{
  const mock=mockShopify({orders:[
    {id:'gid://shopify/Order/123',name:'#1001',metafield:{value:'pay_demo'}},
    {id:'gid://shopify/Order/124',name:'#1002',metafield:{value:'pay_other'}}
  ]});
  const result=await auditShopifyPayment(store,'pay_demo',mock.fetcher);
  assert.equal(result.matching_orders.length,1);
  assert.equal(result.matching_orders[0].id,'gid://shopify/Order/123');
  assert.ok(result.blockers.includes('matching_shopify_order_found'));
});
test('incomplete Shopify scan is clearly flagged',async()=>{
  const mock=mockShopify({hasMore:true});
  const result=await auditShopifyPayment(store,'pay_demo',mock.fetcher);
  assert.equal(result.scan_complete,false);
  assert.ok(result.blockers.includes('order_scan_incomplete'));
});
test('recorded order ref is returned only for expected GID format',async()=>{
  const lock='gid://shopify/Order/123456';
  const result=await auditShopifyPayment(store,'pay_demo',mockShopify({lock}).fetcher);
  assert.equal(result.linked_order_reference,lock);
  const other=await auditShopifyPayment(store,'pay_demo',mockShopify({lock:'unexpected'}).fetcher);
  assert.equal(other.linked_order_reference,null);
});
test('Shopify GraphQL errors fail closed',async()=>{
  await assert.rejects(
    auditShopifyPayment(store,'pay_demo',mockShopify({graphqlErrors:true}).fetcher),
    /Shopify GraphQL audit failed/
  );
});
test('Shopify HTTP failures fail closed',async()=>{
  await assert.rejects(
    auditShopifyPayment(store,'pay_demo',mockShopify({apiFail:true}).fetcher),
    /Shopify audit query failed/
  );
});
test('invalid payment ID is rejected before any network request',async()=>{
  let called=false;
  await assert.rejects(auditShopifyPayment(store,'not-payment',async()=>{
    called=true;throw Error('should not fetch');
  }),/Invalid Shopify audit request/);
  assert.equal(called,false);
});
