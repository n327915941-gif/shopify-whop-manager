import test from 'node:test';
import assert from 'node:assert/strict';
import {v75FindExistingOrderByMarkers} from '../v75-order-marker-discovery.js';
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9',paymentId='pay_V75lookup';
const orderId='gid://shopify/Order/99999';
function simulate(pages,opts={}){
 let search=0,reads=0;
 const graphql=async(query,variables)=>{
  if(query.includes('orders(first:')){
   const page=pages[search++]||{nodes:[],pageInfo:{hasNextPage:false,endCursor:null}};
   assert.equal(variables.filter,'tag:whop_external');
   assert.equal(variables.first,100);
   return {orders:page};
  }
  if(query.includes('node(id:$id)')){
   reads++;
   return {node:{id:orderId,displayFinancialStatus:opts.status||'PAID',
    currencyCode:'USD',
    currentTotalPriceSet:{shopMoney:{amount:opts.amount||'12.50',currencyCode:'USD'}},
    payment:{value:paymentId},checkout:{value:checkoutId}}};
  }
  throw Error('unexpected query');
 };
 return {graphql,get reads(){return reads},get search(){return search}};
}
const page=(nodes,next=false,cursor='cursor')=>({nodes,pageInfo:{hasNextPage:next,endCursor:cursor}});
const item=(id=orderId,pay=paymentId,checkout=checkoutId)=>({
 id,payment:{value:pay},checkout:{value:checkout}});
const run=(graphql,extra={})=>v75FindExistingOrderByMarkers({
 paymentId,checkoutId,expectedCents:1250,graphql,...extra});
test('no marker found is UNKNOWN, not proof that Shopify failed orderCreate',async()=>{
 const m=simulate([page([item(orderId,'pay_different')])]);
 const r=await run(m.graphql);
 assert.equal(r.state,'NOT_FOUND_IN_SAMPLE');
 assert.equal(r.verified,false);
 assert.equal(r.automatic_retry_allowed,false);
 assert.equal(r.order_creation_allowed,false);
});
test('marker on second page is independently verified by exact Order GID read',async()=>{
 const m=simulate([page([item(orderId,'pay_different')],true,'p1'),
  page([item()])]);
 const r=await run(m.graphql);
 assert.equal(r.state,'MATCHED_ORDER');
 assert.equal(r.verified,true);
 assert.equal(r.matched_order_id,orderId);
 assert.equal(r.search_exhaustive,false);
 assert.equal(r.manual_review_required,true);
 assert.equal(m.reads,1);
 assert.equal(m.search,2);
});
test('duplicate payment marker is CONFLICT even when checkout ID disagrees',async()=>{
 const m=simulate([page([item(orderId,paymentId,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')])]);
 const r=await run(m.graphql);
 assert.equal(r.state,'CONFLICT');
 assert.equal(r.automatic_retry_allowed,false);
 assert.equal(m.reads,0);
});
test('multiple Shopify orders sharing one payment are rejected',async()=>{
 const m=simulate([page([item(),item('gid://shopify/Order/10000')])]);
 const r=await run(m.graphql);
 assert.equal(r.state,'DUPLICATE');
 assert.equal(r.verified,false);
 assert.equal(r.automatic_retry_allowed,false);
 assert.equal(m.reads,0);
});
test('Shopify PAID status must be verified before positive match',async()=>{
 const m=simulate([page([item()])],{status:'PENDING'});
 const r=await run(m.graphql);
 assert.equal(r.state,'CANDIDATE_UNVERIFIED');
 assert.equal(r.verified,false);
 assert.equal(r.automatic_retry_allowed,false);
});
test('Shopify cents mismatch and incomplete pages fail closed',async()=>{
 const a=simulate([page([item()])],{amount:'12.51'});
 assert.equal((await run(a.graphql)).state,'CANDIDATE_UNVERIFIED');
 const b=simulate([page([],true,'dup'),page([],true,'dup')]);
 const out=await run(b.graphql);
 assert.equal(out.state,'UNKNOWN');
 assert.equal(out.reason,'shopify_order_search_cursor_invalid');
});
test('search scope and query are fixed, customer supplied ID cannot change filter',async()=>{
 const m=simulate([page([])]);
 const r=await run(m.graphql);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_retry_allowed,false);
 const invalid=await run(async()=>{throw Error('must not reach');},{paymentId:'invalid'});
 assert.equal(invalid.state,'UNKNOWN');
});
