import assert from 'node:assert/strict';
import {inspectCheckoutVariantPayment} from '../checkout-variant-payment-evidence.js';
import {buildCheckoutOrderPayload} from '../checkout-order-payload.js';
const digest='b'.repeat(64),intentId='ci_'+digest.slice(0,56),storeId='store_fixture',paymentId='pay_Fixture';
const profile={enabled:true,sandbox:false,account_id:'biz_Fixture',product_id:'prod_Fixture'};
const metadata={shopify_intent_id:intentId,shopify_store_id:storeId,shopify_quote_digest:digest,shopify_total_cents:'12500',shopify_currency:'USD',shopify_checkout_environment:'production'};
const record={environment:'production',account_id:profile.account_id,product_id:profile.product_id,state:'variant_payment_verified',store:storeId,quote_hash:digest,variant_id:'plan_Fixture',variant_amount_cents:12500,total_cents:12500,payment_id:paymentId,payment_amount_cents:12500,payment_variant_id:'plan_Fixture',line_price_snapshot:{items:[{variantId:'123',quantity:2,unit_price_cents:5000}]},selected_shipping:[{title:'Standard',price_cents:1500}]};
const variant={id:'plan_Fixture',account:{id:profile.account_id},product:{id:profile.product_id},billing_type:'one_time',currency:'usd',initial_price:'125.00',metadata};
const payment={id:paymentId,status:'paid',substatus:'succeeded',paid_at:'2026-11-27T00:00:00Z',account_id:profile.account_id,product_id:profile.product_id,variant_id:variant.id,presentment_total:{amount:'125.00',currency:'USD'},presentment_refunded_amount:{amount:'0.00',currency:'USD'},metadata};
const inspect=(patch={})=>inspectCheckoutVariantPayment({environment:'production',profile,record,variant,payment,intentId,storeId,paymentId,...patch});
const evidence=inspect();
assert.equal(evidence.ok,true);
assert.equal(evidence.safe_to_create_order,false);
assert.equal(evidence.shopify_order_created,false);
for(const patch of [
 {profile:{...profile,sandbox:true}},
 {profile:{...profile,enabled:false}},
 {record:{...record,environment:'sandbox'}},
 {record:{...record,environment:undefined}},
 {record:{...record,account_id:'biz_Other'}},
 {record:{...record,payment_id:'pay_Other'}},
 {variant:{...variant,metadata:{...metadata,shopify_checkout_environment:undefined}}},
 {variant:{...variant,test:true}},
 {payment:{...payment,sandbox:true}},
 {payment:{...payment,status:'pending'}},
 {payment:{...payment,presentment_total:{amount:'124.99',currency:'USD'}}},
 {payment:{...payment,presentment_refunded_amount:null}},
 {payment:{...payment,metadata:{...metadata,shopify_checkout_environment:'sandbox'}}},
 {environment:'sandbox'}
])assert.equal(inspect(patch).ok,false);
const order=buildCheckoutOrderPayload({environment:'production',record,customer:{email:'fixture@example.com'},address:{city:'Fixture'},billing:{city:'Fixture'},verifiedTax:[{title:'Tax',rate:0.1,amount_cents:1000}],verifiedDiscount:null,intentId,paymentId});
assert.equal(order.test,false);
assert.equal(order.transactions[0].test,false);
assert.equal(order.transactions[0].amountSet.shopMoney.amount,'125.00');
assert.equal(order.metafields[0].value,paymentId);
console.log('PASS isolated production receipt-to-order payload: explicit environment and merchant, exact amount, rejected sandbox or mismatched evidence; no network writes');
