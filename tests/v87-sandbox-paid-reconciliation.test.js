import test from 'node:test';
import assert from 'node:assert/strict';
import {v87CompareSandboxPaidEvidence as compare} from '../sandbox/v87-sandbox-paid-reconciliation.js';
const expected={paymentId:'pay_TestSandbox123',checkoutId:'synthetic-checkout-001',
 totalCents:1250};
const whop={id:expected.paymentId,environment:'sandbox',
 environment_verified:true,status:'paid',substatus:'succeeded',
 refunded:false,disputed:false,currency:'USD',amount_cents:1250,
 checkout_id:expected.checkoutId,provider_verified:true};
const shopify={id:'gid://shopify/Order/123',displayFinancialStatus:'PAID',
 test:true,currencyCode:'USD',payment_id:expected.paymentId,
 checkout_id:expected.checkoutId,total_amount:'12.50'};
const check=(changes={})=>compare({whop,shopify,expected,...changes});
test('V87 matching sandbox evidence never authorizes orderCreate or retry',()=>{
 const r=check();
 assert.equal(r.matched,true);
 assert.equal(r.state,'SANDBOX_EVIDENCE_MATCHED');
 assert.equal(r.read_only,true);
 assert.equal(r.live_api_write_verified,false);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_retry_allowed,false);
 assert.equal(r.automatic_order_sync,false);
});
test('V87 provider failures and refund/dispute always block',()=>{
 for(const patch of [
  {status:'pending'},{substatus:'failed'},{refunded:true},
  {disputed:true},{environment:'live'},{provider_verified:false},
  {environment_verified:false},{amount_cents:1251},
  {checkout_id:'other-checkout'}, {id:'pay_OtherPayment'}]){
  const r=check({whop:{...whop,...patch}});
  assert.equal(r.state,'BLOCKED');
  assert.equal(r.order_creation_allowed,false);
 }
});
test('V87 Shopify order mismatches never count as paid order',()=>{
 for(const patch of [
  {displayFinancialStatus:'PENDING'},{test:false},
  {currencyCode:'EUR'},{total_amount:'12.51'},
  {payment_id:'pay_OtherPayment'},{checkout_id:'wrong-checkout'},
  {id:'invalid-order'}, {total_amount:'not-money'}]){
  const r=check({shopify:{...shopify,...patch}});
  assert.equal(r.matched,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('V87 no personal identifiers or provider data in audit response',()=>{
 const p={...whop,email:'private@example.invalid',
 customer_name:'Sensitive Customer'};
 const r=check({whop:p});
 assert.equal(JSON.stringify(r).includes('private@example.invalid'),false);
 assert.equal(JSON.stringify(r).includes(expected.paymentId),false);
});
test('V87 rejects absent expected evidence',()=>{
 const r=check({expected:null});
 assert.equal(r.state,'BLOCKED');
 assert.equal(r.automatic_retry_allowed,false);
});
