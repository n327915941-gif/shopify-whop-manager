import assert from 'node:assert/strict';
import {previewWhopPaidShopifyOrder as build} from '../shopify-paid-order-builder.js';
const base={
 receipt:{provider:'Whop',payment_id:'pay_Test123',
  account_id:'biz_Test123',checkout_id:'checkout_ABC',
  status:'paid',substatus:'succeeded',refunded:false,disputed:false,
  currency:'USD',charged_cents:11300,sandbox:true},
 checkout:{store_id:'store_01',shop_domain:'example.myshopify.com',
  whop_account_id:'biz_Test123',checkout_id:'checkout_ABC',
  source_verified:true,currency:'USD',quote_estimated:false,
  total_cents:11300,subtotal_cents:10000,shipping_cents:500,
  tax_cents:1000,duty_cents:0,
  shipping_verified:true,tax_verified:true,
  discounts_verified:true,variant_mapping_verified:true,
  items:[{variant_id:'1234567890',title:'Supplement',
   quantity:2,unit_price_cents:5000}],
  shipping_lines:[{title:'Ground',code:'standard',amount_cents:500}],
  tax_lines:[{title:'State tax',rate:'0.1',amount_cents:1000}],
  discounts:{type:'one_fixed_item_discount',code:'SAVE200',amount_cents:200},
  email:'test@example.org',shipping_address:{
    firstName:'Sample',lastName:'Customer',
    address1:'123 Test Ave',city:'Los Angeles',provinceCode:'CA',
    countryCode:'US',zip:'90001'}
 }
};
const result=build(base);
assert.equal(result.ok,true);
assert.equal(result.read_only,true);
assert.equal(result.order_creation_allowed,false);
assert.equal(result.preview_total,'113.00');
assert.equal(result.order.test,true);
assert.equal(result.order.transactions[0].amountSet.shopMoney.amount,'113.00');
assert.equal(result.order.shippingLines[0].priceSet.shopMoney.amount,'5.00');
assert.equal(result.order.taxLines[0].rate,'0.1');
assert.equal(result.order.discountCode.itemFixedDiscountCode.code,'SAVE200');
assert.equal(result.order.lineItems[0].variantId,'gid://shopify/ProductVariant/1234567890');
assert.equal(result.order.shippingAddress.address1,'123 Test Ave');
assert.equal(result.order.billingAddress.address1,'123 Test Ave');
const differentBilling={firstName:'Separate',lastName:'Payer',
  address1:'45 Payment Road',city:'San Diego',provinceCode:'CA',
  countryCode:'US',zip:'92101'};
const separateResult=build({...base,checkout:{...base.checkout,
  billing_same_as_shipping:false,billing_address:differentBilling}});
assert.equal(separateResult.ok,true);
assert.equal(separateResult.order.shippingAddress.address1,'123 Test Ave');
assert.equal(separateResult.order.billingAddress.address1,'45 Payment Road');
assert.equal(separateResult.order.billingAddress.firstName,'Separate');
assert.equal(build({...base,checkout:{...base.checkout,
  billing_same_as_shipping:false,billing_address:null}})
 .reason,'confirmed_billing_address_required');

assert.equal(build({...base,receipt:{...base.receipt,charged_cents:11299}}).reason,'charged_total_mismatch');
assert.equal(build({...base,receipt:{...base.receipt,refunded:true}}).reason,'provider_payment_not_verified');
assert.equal(build({...base,receipt:{...base.receipt,account_id:'biz_Other'}}).reason,'cross_provider_checkout_identity_unverified');
assert.equal(build({...base,checkout:{...base.checkout,source_verified:false}}).reason,'cross_provider_checkout_identity_unverified');
assert.equal(build({...base,checkout:{...base.checkout,discounts:{amount_cents:200,type:'automatic'}}}).reason,'discount_type_not_supported');
assert.equal(build({...base,checkout:{...base.checkout,shipping_cents:400}}).reason,'shipping_amount_mismatch');
assert.equal(build({...base,checkout:{...base.checkout,tax_lines:[{title:'Tax',rate:'0.1',amount_cents:100}]}}).reason,'tax_amount_mismatch');
assert.equal(build({...base,checkout:{...base.checkout,items:[{variant_id:'bad',title:'X',quantity:1,unit_price_cents:10000}]}}).reason,'mapped_variant_invalid');
assert.equal(build({...base,checkout:{...base.checkout,duty_cents:150}}).reason,'duties_not_allocated');
assert.equal(build({...base,checkout:{...base.checkout,shipping_address:null}}).reason,'confirmed_shipping_address_required');
assert.equal(build({...base,checkout:{...base.checkout,quote_estimated:true}}).reason,'shopify_checkout_component_unverified');
assert.equal(build(null).order_creation_allowed,false);
console.log('PASS: exact paid order preview with shipping tax coupon variant IDs, strict mismatch protection');
