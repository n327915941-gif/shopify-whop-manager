import test from 'node:test';
import assert from 'node:assert/strict';
import {v37OrderPreflight} from '../v37-order-preflight.js';
const fixture=()=>({
 quote:{ready:true,total_estimated:false,shipping_complete:true,
   discount:{status:'none'},currency:'USD',total_cents:100},
 checkout:{checkout_id:'6e6b0e79-6b11-4716-9d81-fccde30ab7a9',
   store_id:'store_01',plan_id:'plan_qPTerllrdvJsJ',cart_digest:'a'.repeat(64),
   total_cents:100,currency:'USD',signature_verified:true,
   shopify_quote_verified:true},
 payment:{id:'pay_VrkHXbrIj7txYD',status:'paid',substatus:'succeeded',
   account_verified:true,plan_verified:true,
   checkout_signature_verified:true,
   checkout_id:'6e6b0e79-6b11-4716-9d81-fccde30ab7a9',
   plan_id:'plan_qPTerllrdvJsJ',
   total:{amount:'1.00',currency:'usd'},refunded:false,disputed:false},
 lock:{shopify_shop_verified:true,payment_lock_checked:true,
   existing_payment_lock:false,existing_order_found:false}
});
test('even valid-looking quote/payment/lock does not permit order creation',()=>{
 const r=v37OrderPreflight(fixture());
 assert.equal(r.validation_passed,true);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_order_sync,false);
 assert.equal(r.database_required,false);
 assert.equal(r.blockers.includes('durable_shopify_checkout_snapshot_not_implemented'),true);
 assert.equal(r.blockers.includes('atomic_order_commit_and_recovery_not_implemented'),true);
});
for(const [label,change,blocker] of [
 ['estimated quote',d=>d.quote.total_estimated=true,'shopify_quote_not_final'],
 ['missing shipping',d=>d.quote.shipping_complete=false,'shopify_quote_not_final'],
 ['quote mismatch',d=>d.checkout.total_cents=99,'checkout_quote_amount_mismatch'],
 ['invalid signature',d=>d.checkout.signature_verified=false,'signed_shopify_checkout_not_verified'],
 ['not independently verified',d=>d.checkout.shopify_quote_verified=false,'signed_shopify_checkout_not_verified'],
 ['unpaid',d=>d.payment.status='pending','whop_payment_or_correlation_unverified'],
 ['wrong payment correlation',d=>d.payment.checkout_id='another','whop_payment_or_correlation_unverified'],
 ['wrong plan',d=>d.payment.plan_id='plan_wrong','whop_checkout_plan_mismatch'],
 ['refund',d=>d.payment.refunded=true,'whop_payment_or_correlation_unverified'],
 ['wrong charge',d=>d.payment.total.amount='1.01','whop_amount_not_equal_to_shopify_quote'],
 ['missing price',d=>delete d.payment.total,'whop_amount_not_equal_to_shopify_quote'],
 ['currency',d=>d.payment.total.currency='eur','whop_amount_not_equal_to_shopify_quote'],
 ['existing lock',d=>d.lock.existing_payment_lock=true,'shopify_idempotency_state_unverified'],
 ['unchecked lock',d=>d.lock.payment_lock_checked=false,'shopify_idempotency_state_unverified'],
 ['existing order',d=>d.lock.existing_order_found=true,'shopify_idempotency_state_unverified'],
]){
 test('blocks '+label,()=>{
  const d=fixture();change(d);
  const r=v37OrderPreflight(d);
  assert.ok(r.blockers.includes(blocker));
  assert.equal(r.order_creation_allowed,false);
 });
}
test('never treats the Sandbox signed checkout ID as verified Shopify cart',()=>{
 const d=fixture();
 d.checkout.shopify_quote_verified=false;
 const r=v37OrderPreflight(d);
 assert.equal(r.validation_passed,false);
 assert.equal(r.order_creation_allowed,false);
});
test('missing inputs fail closed',()=>{
 const r=v37OrderPreflight();
 assert.equal(r.validation_passed,false);
 assert.equal(r.order_creation_allowed,false);
 assert.ok(r.blockers.length>=5);
});
