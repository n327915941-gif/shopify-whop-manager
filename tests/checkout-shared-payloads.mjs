import assert from 'node:assert/strict';
import {buildCheckoutPaymentRequest} from '../checkout-payment-request.js';
import {buildCheckoutOrderPayload} from '../checkout-order-payload.js';
const record={variant_id:'plan_Fixture',quote_hash:'a'.repeat(64),total_cents:12500,
 line_price_snapshot:{items:[{variantId:'123',quantity:2,unit_price_cents:5000}]},
 selected_shipping:[{title:'Standard',price_cents:1500}]};
const customer={email:'fixture@example.com'},address={city:'Fixture'},billing={city:'Fixture'};
const whopBuyer={email:customer.email,shipping_address:address};
const intentId='ci_'+'a'.repeat(56),paymentId='pay_Fixture';
for(const environment of ['sandbox','production']){
 const profile={sandbox:environment==='sandbox',account_id:'biz_Fixture'};
 const request=buildCheckoutPaymentRequest({environment,profile,record,confirmationToken:'ctok_Fixture',whopBuyer,intentId,storeId:'store_01'});
 assert.equal(request.url,environment==='sandbox'?'https://sandbox-api.whop.com/api/v1/payments':'https://api.whop.com/api/v1/payments');
 assert.equal(request.idempotencyKey,'shopify-'+environment+'-ctok-'+intentId);
 assert.equal(request.body.metadata.shopify_total_cents,'12500');
 assert.equal(request.body.variant_id,record.variant_id);
 assert.throws(()=>buildCheckoutPaymentRequest({environment,profile:{...profile,sandbox:!profile.sandbox},record,confirmationToken:'ctok_Fixture',whopBuyer,intentId,storeId:'store_01'}),/ENVIRONMENT_MISMATCH/);
 const order=buildCheckoutOrderPayload({environment,record,customer,address,billing,verifiedTax:[{title:'Tax',rate:0.1,amount_cents:1000}],verifiedDiscount:null,intentId,paymentId});
 assert.equal(order.test,environment==='sandbox');
 assert.equal(order.transactions[0].test,environment==='sandbox');
 assert.equal(order.transactions[0].amountSet.shopMoney.amount,'125.00');
 assert.equal(order.lineItems[0].priceSet.shopMoney.amount,'50.00');
 assert.equal(order.shippingLines[0].priceSet.shopMoney.amount,'15.00');
 assert.equal(order.taxLines[0].priceSet.shopMoney.amount,'10.00');
 assert.equal(order.metafields[0].value,paymentId);
 assert.equal(order.tags.includes('sandbox_test'),environment==='sandbox');
}
assert.throws(()=>buildCheckoutOrderPayload({environment:'unclassified'}),/ORDER_ENVIRONMENT_REQUIRED/);
console.log('PASS common payment and order payloads: both modes, exact amounts, separate idempotency and correct test flags; no network writes');
