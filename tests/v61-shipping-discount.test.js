import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v61VerifyDeliveryDiscounts} from '../v61-shipping-discount.js';
const money=amount=>({amount,currencyCode:'USD'});
const group=(price='5.00',off='1.50')=>({
 selectedDeliveryOption:{handle:'ship',estimatedCost:money(price)},
 deliveryOptions:[{handle:'ship',estimatedCost:money(price)}],
 discountAllocations:off===null?[]:[{targetType:'SHIPPING_LINE',
  discountedAmount:money(off)}]
});
test('Shopify selected delivery option discount is verified in cents, no order writes',()=>{
 const r=v61VerifyDeliveryDiscounts([group('5.00','1.50')],['ship']);
 assert.equal(r.verified,true);
 assert.equal(r.shipping_gross_cents,500);
 assert.equal(r.shipping_discount_cents,150);
 assert.equal(r.shipping_net_cents,350);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.tax_amount_verified,false);
 assert.equal(r.discount_amount_verified,false);
});
test('free shipping equals zero net, but does not authorize order creation',()=>{
 const r=v61VerifyDeliveryDiscounts([group('5.00','5.00')],['ship']);
 assert.equal(r.verified,true);
 assert.equal(r.shipping_net_cents,0);
 assert.equal(r.order_creation_allowed,false);
});
test('multiple groups total uses integer cents and preserves distinct selections',()=>{
 const g=group('4.00',null), h=group('6.00','2.00');
 h.selectedDeliveryOption.handle='express';h.deliveryOptions[0].handle='express';
 const r=v61VerifyDeliveryDiscounts([g,h],['ship','express']);
 assert.equal(r.verified,true);
 assert.equal(r.shipping_gross_cents,1000);
 assert.equal(r.shipping_discount_cents,200);
 assert.equal(r.shipping_net_cents,800);
});
test('reject missing selection, missing allocations, wrong target, invalid currency or excess discount',()=>{
 for(const bad of [
  {...group(),selectedDeliveryOption:null},
  {...group(),discountAllocations:undefined},
  {...group(),discountAllocations:[{targetType:'LINE_ITEM',discountedAmount:money('1.00')}]},
  group('5.00','6.00'),
  group('5.00','1.001'),
  {...group(),selectedDeliveryOption:{handle:'ship',estimatedCost:{amount:'5.00',currencyCode:'EUR'}}}
 ]){
  const r=v61VerifyDeliveryDiscounts([bad],['ship']);
  assert.equal(r.verified,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('rejects unexpected handle or incomplete groups',()=>{
 assert.equal(v61VerifyDeliveryDiscounts([group()],['other']).verified,false);
 assert.equal(v61VerifyDeliveryDiscounts([],[]).verified,false);
 assert.equal(v61VerifyDeliveryDiscounts([group()],['ship','other']).verified,false);
});
test('V26 Server-side Storefront quote requests shipping discounts and exposes read-only evidence',()=>{
 const s=fs.readFileSync(new URL('../v26-shopify-quote.js',import.meta.url),'utf8');
 assert.ok(s.includes('discountAllocations { discountedAmount { amount currencyCode } targetType }'));
 assert.ok(s.includes('shipping_discount_evidence=v61VerifyDeliveryDiscounts('));
 assert.ok(s.includes('line_cost_evidence,shipping_discount_evidence'));
});
