import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v63VerifyCartCompleteness} from '../v63-cart-completeness.js';
const money=n=>({amount:n,currencyCode:'USD'});
const item=(qty=2,subtotal='20.00',total='18.00',allocation='2.00')=>({
 node:{quantity:qty,cost:{
   subtotalAmount:money(subtotal),totalAmount:money(total)
  },discountAllocations:[{targetType:'LINE_ITEM',discountedAmount:money(allocation)}]}
});
const cart=()=>({totalQuantity:2,lines:{
 pageInfo:{hasNextPage:false},edges:[item()]
}});
const requested={items:[{variantId:'12345',quantity:2}]};
test('complete Shopify line set allows only read-only integrity evidence',()=>{
 const r=v63VerifyCartCompleteness(cart(),requested);
 assert.equal(r.verified,true);
 assert.equal(r.total_quantity,2);
 assert.equal(r.observed_line_price_reduction_cents,200);
 assert.equal(r.observed_allocations_cents,200);
 assert.equal(r.unclassified_line_price_difference_cents,0);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.discount_fully_verified,false);
});
test('extra unseen Shopify page blocks even when current lines match',()=>{
 const c=cart();c.lines.pageInfo.hasNextPage=true;
 const r=v63VerifyCartCompleteness(c,requested);
 assert.equal(r.verified,false);
 assert.equal(r.reason,'shopify_cart_line_pagination_or_quantity_unverified');
});
test('missing pageInfo blocks rather than treating first 25 as complete',()=>{
 const c=cart();delete c.lines.pageInfo;
 assert.equal(v63VerifyCartCompleteness(c,requested).verified,false);
});
test('requested and aggregate totalQuantity mismatches block',()=>{
 const c=cart();c.totalQuantity=3;
 assert.equal(v63VerifyCartCompleteness(c,requested).verified,false);
 const r=v63VerifyCartCompleteness(cart(),{items:[{variantId:'12345',quantity:1}]});
 assert.equal(r.verified,false);
});
test('wrong discount target, excessive discounts, missing allocations fail closed',()=>{
 for(const change of [
  c=>c.lines.edges[0].node.discountAllocations[0].targetType='SHIPPING_LINE',
  c=>c.lines.edges[0].node.discountAllocations[0].discountedAmount.amount='3.00',
  c=>delete c.lines.edges[0].node.discountAllocations,
  c=>c.lines.edges[0].node.discountAllocations[0].discountedAmount.amount='2.001'
 ]){
  const c=cart();change(c);
  const r=v63VerifyCartCompleteness(c,requested);
  assert.equal(r.verified,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('unclassified line reduction remains unknown despite exact line allocations',()=>{
 const c=cart();c.lines.edges[0].node.discountAllocations[0].discountedAmount.amount='1.50';
 const r=v63VerifyCartCompleteness(c,requested);
 assert.equal(r.verified,true);
 assert.equal(r.unclassified_line_price_difference_cents,50);
 assert.equal(r.discount_fully_verified,false);
});
test('Storefront cart query explicitly requests pagination and discount target',()=>{
 const src=fs.readFileSync(new URL('../v26-shopify-quote.js',import.meta.url),'utf8');
 assert.ok(src.includes('pageInfo { hasNextPage }'));
 assert.ok(src.includes('cart_completeness_evidence=v63VerifyCartCompleteness(cartResult,cart)'));
 assert.ok(src.includes('line_cost_evidence,shipping_discount_evidence,cart_completeness_evidence'));
});
