import assert from 'node:assert/strict';
import {inspectSandboxShopifyOrderReadiness as inspect} from '../sandbox-shopify-order-readiness.js';
const data={v:2,quote_hash:'a'.repeat(64),state:'variant_payment_verified',
  currency:'USD',subtotal_cents:5699,shipping_cents:1500,
  discount_cents:0,tax_cents:0,total_cents:7199,
  sealed_customer:{version:1,iv:'base64url',ciphertext:'opaque'},
  items:[{variantId:'987654321',quantity:1}],
  selected_shipping:[{title:'Express',price_cents:1500}],
  payment_id:'pay_Test123',payment_amount_cents:7199,
  variant_id:'plan_Test',payment_variant_id:'plan_Test'};
const check=(record=data,evidence={ok:true,
  intent_id:'ci'+'_'+data.quote_hash.slice(0,56),payment_id:'pay_Test123',
  variant_id:'plan_Test',amount_cents:7199})=>
  inspect({record,receiptEvidence:evidence});
const good=check();
assert.equal(good.ok,false);
assert.equal(good.order_creation_allowed,false);
assert.equal(good.automatic_order_sync,false);
assert.equal(good.shopify_order_created,false);
assert.equal(good.total_cents,7199);
assert.equal(good.verified.includes('shopify_total_equation'),true);
assert.equal(good.blockers.includes('VERIFIED_UNIT_PRICE_SNAPSHOT_REQUIRED'),true);
assert.equal(good.verified.includes('provider_plan_payment_quote_evidence'),true);
for(const badEvidence of [
  {ok:true,intent_id:'ci_'+ 'b'.repeat(56),payment_id:'pay_Test123',
    variant_id:'plan_Test',amount_cents:7199},
  {ok:true,intent_id:'ci_'+data.quote_hash.slice(0,56),
    payment_id:'pay_Other',variant_id:'plan_Test',amount_cents:7199},
  {ok:true,intent_id:'ci_'+data.quote_hash.slice(0,56),
    payment_id:'pay_Test123',variant_id:'plan_Wrong',amount_cents:7199},
  {ok:true,intent_id:'ci_'+data.quote_hash.slice(0,56),
    payment_id:'pay_Test123',variant_id:'plan_Test',amount_cents:7200}
]) {
  assert.equal(check(data,badEvidence).blockers.includes(
    'FRESH_WHOP_RECEIPT_EVIDENCE_REQUIRED'),true);
}
const withPrices={...data,line_price_snapshot:{
  source:'shopify_storefront_cart_line_cost',subtotal_cents:5699,
  items:[{variantId:'987654321',quantity:1,
    unit_price_cents:5699,subtotal_cents:5699}]
}};
assert.equal(check(withPrices).blockers.includes('VERIFIED_UNIT_PRICE_SNAPSHOT_REQUIRED'),false);
assert.equal(check(withPrices).verified.includes('shopify_line_unit_price_snapshot'),true);
const duplicateLine={...withPrices,items:[
  {variantId:'987654321',quantity:1},{variantId:'987654321',quantity:1}],
  line_price_snapshot:{source:'shopify_storefront_cart_line_cost',
    subtotal_cents:5699,items:[
      {variantId:'987654321',quantity:1,unit_price_cents:5699,subtotal_cents:5699},
      {variantId:'987654321',quantity:1,unit_price_cents:0,subtotal_cents:0}]}
};
assert.equal(check(duplicateLine).blockers.includes(
  'VERIFIED_UNIT_PRICE_SNAPSHOT_REQUIRED'),true);

assert.equal(check({...withPrices,line_price_snapshot:{
  ...withPrices.line_price_snapshot,
  items:[{...withPrices.line_price_snapshot.items[0],unit_price_cents:5698}]
}}).blockers.includes('VERIFIED_UNIT_PRICE_SNAPSHOT_REQUIRED'),true);

assert.equal(good.blockers.includes('SHOPIFY_ORDER_CAS_IDEMPOTENCY_NOT_IMPLEMENTED'),true);
assert.equal(good.blockers.includes('VERIFIED_TAX_RATE_LINE_BREAKDOWN_REQUIRED'),false);
assert.equal(check({...data,tax_cents:50,total_cents:7249}).blockers
 .includes('VERIFIED_TAX_RATE_LINE_BREAKDOWN_REQUIRED'),true);
assert.equal(check({...data,discount_cents:100,total_cents:7099}).blockers
 .includes('VERIFIED_DISCOUNT_ALLOCATION_REQUIRED'),true);
assert.equal(check({...data,state:'variant_created',payment_id:null}).blockers
 .includes('PERSISTED_PAYMENT_RECEIPT_REQUIRED'),true);
assert.equal(check({...data,shipping_cents:50}).blockers
 .includes('SHOPIFY_AMOUNT_EQUATION_NOT_VERIFIED'),true);
assert.equal(check({...data,items:[]}).blockers
 .includes('SHOPIFY_LINE_ITEMS_INVALID'),true);
assert.equal(check(data,{ok:false}).blockers
 .includes('FRESH_WHOP_RECEIPT_EVIDENCE_REQUIRED'),true);
assert.equal(JSON.stringify(good).includes('opaque'),false);
console.log('PASS paid-order readiness is redacted, precise and always blocks premature writes');
