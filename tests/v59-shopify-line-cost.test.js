import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v59VerifyShopifyCartLineCosts} from '../v59-shopify-line-cost.js';
import {v26ShopifyQuote} from '../v26-shopify-quote.js';
const m=x=>({amount:x,currencyCode:'USD'});
function cart(){
 return {lines:{edges:[
  {node:{quantity:2,merchandise:{id:'gid://shopify/ProductVariant/123'},
   cost:{amountPerQuantity:m('10.00'),subtotalAmount:m('20.00'),totalAmount:m('18.00')},
   discountAllocations:[{discountedAmount:m('2.00')}] }},
  {node:{quantity:1,merchandise:{id:'gid://shopify/ProductVariant/456'},
   cost:{amountPerQuantity:m('5.00'),subtotalAmount:m('5.00'),totalAmount:m('5.00')},
   discountAllocations:[]}}
 ]}};
}
const requested={items:[{variantId:'123',quantity:2},{variantId:'456',quantity:1}]};
test('line totals and allocations remain integer USD cents',()=>{
 const r=v59VerifyShopifyCartLineCosts(cart(),requested);
 assert.equal(r.verified,true);
 assert.deepEqual(r.line_totals,{subtotal_cents:2500,total_cents:2300,allocated_discount_cents:200});
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.tax_verified,false);
 assert.equal(r.discount_allocation_verified,false);
});
test('wrong quantities fail closed',()=>{
 const c=cart();c.lines.edges[0].node.quantity=3;
 const r=v59VerifyShopifyCartLineCosts(c,requested);
 assert.equal(r.verified,false);
 assert.equal(r.reason,'shopify_cart_lines_not_matched');
});
test('missing allocations, EUR, invalid precision and excessive discounts fail closed',()=>{
 for(const edit of [
  x=>delete x.lines.edges[0].node.discountAllocations,
  x=>x.lines.edges[0].node.cost.totalAmount.currencyCode='EUR',
  x=>x.lines.edges[0].node.cost.totalAmount.amount='18.001',
  x=>x.lines.edges[0].node.cost.subtotalAmount.amount='0.50',
  x=>x.lines.edges[0].node.discountAllocations[0].discountedAmount.amount='30.00'
 ]){
  const c=cart();edit(c);
  const r=v59VerifyShopifyCartLineCosts(c,requested);
  assert.equal(r.verified,false);assert.equal(r.order_creation_allowed,false);
 }
});
test('V26 quote requests line cost evidence but never calls orderCreate',async()=>{
 const source=fs.readFileSync(new URL('../v26-shopify-quote.js',import.meta.url),'utf8');
 assert.match(source,/discountAllocations\(lineLevelOnly: false\)/);
 assert.match(source,/amountPerQuantity \{ amount currencyCode \}/);
 const shared={id:'gid://shopify/Cart/1',totalQuantity:3,
   lines:cart().lines,discountCodes:[],cost:{subtotalAmount:m('25.00'),
   totalAmount:m('25.00'),totalAmountEstimated:false},
   deliveryGroups:{edges:[{node:{id:'gid://shopify/CartDeliveryGroup/1',
    groupType:'ONE_TIME_PURCHASE',selectedDeliveryOption:{handle:'standard'},
    deliveryOptions:[{handle:'standard',title:'Standard',
      deliveryMethodType:'SHIPPING',estimatedCost:m('0.00')}]
   }}]}
 };
 let calls=0;
 const requestFetch=async (_url,opts)=>{
  calls++;
  const body=JSON.parse(opts.body);
  assert.match(body.query,/discountAllocations\(lineLevelOnly: false\)/);
  return {ok:true,json:async()=>({data:{cartCreate:{cart:shared,userErrors:[]}}})};
 };
 const quote=await v26ShopifyQuote({
  domain:'synthetic.myshopify.com',storefront_access_token:'synthetic'
 },requested,{
  email:'fake@example.invalid',firstName:'Fake',lastName:'Person',
  address1:'100 Test Street',city:'Test',provinceCode:'CA',zip:'90001',
  shippingHandles:[]
 },requestFetch);
 assert.equal(calls,1);
 assert.equal(quote.line_cost_evidence.verified,true);
 assert.equal(quote.line_cost_evidence.line_totals.total_cents,2300);
 assert.equal(quote.tax_amount_verified,false);
 assert.equal(quote.discount_amount_verified,false);
 assert.equal(quote.payment_enabled,false);
});
