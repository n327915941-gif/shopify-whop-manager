import assert from 'node:assert/strict';
import {inspectProductionWhopPayment} from '../production-whop-payment-readback.js';
const profile={enabled:true,sandbox:false,account_id:'biz_Fixture',product_id:'prod_Fixture',api_key:'fixture-not-a-secret'};
const expected={payment_id:'pay_Fixture',variant_id:'plan_Fixture',account_id:profile.account_id,product_id:profile.product_id,currency:'USD',amount_cents:599};
const payment={id:expected.payment_id,variant_id:expected.variant_id,account_id:profile.account_id,product_id:profile.product_id,status:'paid',substatus:'succeeded',paid_at:'2026-11-27T00:00:00Z',presentment_total:{amount:'5.99',currency:'USD'},presentment_refunded_amount:{amount:'0.00',currency:'USD'},refunded_at:null,auto_refunded:false};
let calls=0;
const fixture=body=>async(url,opts)=>{
 calls++;
 assert.equal(url,'https://api.whop.com/api/v1/payments/pay_Fixture');
 assert.equal(opts.method,'GET');
 return Response.json(body);
};
const good=await inspectProductionWhopPayment({profile,expected},fixture(payment));
assert.equal(good.ok,true);
assert.equal(good.checkout_enabled,false);
assert.equal(good.order_created,false);
assert.equal(good.payment_attempted,false);
assert.equal(JSON.stringify(good).includes(profile.api_key),false);
for(const [patch,reason] of [
 [{account_id:'biz_Other'},'PROVIDER_PAYMENT_IDENTITY_MISMATCH'],
 [{variant_id:'plan_Other'},'PROVIDER_PAYMENT_IDENTITY_MISMATCH'],
 [{status:'pending'},'PAYMENT_NOT_FINAL_PAID'],
 [{presentment_total:{amount:'6.00',currency:'USD'}},'PAYMENT_AMOUNT_OR_CURRENCY_MISMATCH'],
 [{presentment_total:{amount:'5.99',currency:'EUR'}},'PAYMENT_AMOUNT_OR_CURRENCY_MISMATCH'],
 [{presentment_refunded_amount:null},'PAYMENT_REFUND_EVIDENCE_UNVERIFIED'],
 [{sandbox:true},'PROVIDER_TEST_PAYMENT_NOT_ACCEPTED']
]){
 const result=await inspectProductionWhopPayment({profile,expected},fixture({...payment,...patch}));
 assert.equal(result.ok,false);
 assert.equal(result.reason,reason);
}
const before=calls;
for(const sandbox of [true,undefined]){
 const result=await inspectProductionWhopPayment({profile:{...profile,sandbox},expected},fixture(payment));
 assert.equal(result.reason,'EXPLICIT_PRODUCTION_ACCOUNT_REQUIRED');
}
assert.equal(calls,before);
console.log('PASS production receipt readback isolated fixtures: account, amount, currency, finality and test-mode isolation; no charges or order writes');
