import assert from 'node:assert/strict';
import {sealCheckoutCustomer} from '../checkout-customer.js';
import {whopBuyerFromShopifyIntent} from '../whop-billing-from-shopify.js';
const env={ADMIN_TOKEN:'my-test-secret-long-enough-for-customer-encryption'};
const hash='b'.repeat(64);
const buyer={email:'Shipping-Buyer@Example.com',firstName:'Test',lastName:'Recipient',
  address1:'10 Example Road',address2:'Apt 3',city:'Columbus',
  provinceCode:'OH',zip:'43215',phone:'5550000000'};
const record={v:2,quote_hash:hash,sealed_customer:await sealCheckoutCustomer(env,hash,buyer)};
const whop=await whopBuyerFromShopifyIntent(env,record);
assert.deepEqual(whop,{
  email:'shipping-buyer@example.com',
  billing_address:{name:'Test Recipient',line1:'10 Example Road',line2:'Apt 3',
    city:'Columbus',state:'OH',postal_code:'43215',country:'US'},
  shipping_address:{name:'Test Recipient',line1:'10 Example Road',line2:'Apt 3',
    city:'Columbus',state:'OH',postal_code:'43215',country:'US'}
});
assert.notEqual(whop.billing_address,whop.shipping_address);
const separate={...buyer,billingSameAsShipping:false,
  billingName:'Different Payer',billingAddress1:'88 Billing Lane',
  billingAddress2:'Suite 12',billingCity:'Cleveland',
  billingProvinceCode:'OH',billingZip:'44101'};
const separateRecord={v:2,quote_hash:hash,
  sealed_customer:await sealCheckoutCustomer(env,hash,separate)};
const distinct=await whopBuyerFromShopifyIntent(env,separateRecord);
assert.equal(distinct.email,'shipping-buyer@example.com');
assert.equal(distinct.shipping_address.line1,'10 Example Road');
assert.equal(distinct.shipping_address.city,'Columbus');
assert.deepEqual(distinct.billing_address,{
  name:'Different Payer',line1:'88 Billing Lane',line2:'Suite 12',
  city:'Cleveland',state:'OH',postal_code:'44101',country:'US'
});
assert.notDeepEqual(distinct.billing_address,distinct.shipping_address);
await assert.rejects(()=>sealCheckoutCustomer(env,hash,{
  ...separate,billingZip:'invalid'
}),/BILLING_DETAILS_INCOMPLETE/);
await assert.rejects(()=>sealCheckoutCustomer(env,hash,{
  ...separate,billingName:''
}),/BILLING_DETAILS_INCOMPLETE/);
const invalid={...record,quote_hash:'c'.repeat(64)};
await assert.rejects(()=>whopBuyerFromShopifyIntent(env,invalid));
await assert.rejects(()=>whopBuyerFromShopifyIntent({
  ADMIN_TOKEN:'another-long-secret-not-matching-encryption'
},record));
const incomplete={...buyer,zip:'not a zip'};
const invalidInput={...record,sealed_customer:await sealCheckoutCustomer(
  env,hash,incomplete)};
await assert.rejects(()=>whopBuyerFromShopifyIntent(env,invalidInput));
console.log('PASS Whop payment email/billing/shipping originate only from encrypted Shopify buyer snapshot');
