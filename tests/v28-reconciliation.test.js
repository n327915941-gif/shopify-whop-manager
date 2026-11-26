import test from 'node:test';
import assert from 'node:assert/strict';
import {reconciliationPreflight} from '../v28-reconciliation.js';

const now=1_800_000_000_000;
function fixture(){
  return {
    event:{id:'evt_ok',payment_id:'pay_ok',type:'payment.succeeded'},
    payment:{id:'pay_ok',status:'paid',substatus:'succeeded',account_id:'biz_ok',store_id:'store_ok',
      plan_id:'plan_ok',charged_cents:2042,currency:'USD',cart_fingerprint:'cart_hash_ok',
      refunded:false,disputed:false},
    quote:{store_id:'store_ok',whop_account_id:'biz_ok',plan_id:'plan_ok',currency:'USD',
      total_cents:2042,final_verified:true,estimated:false,shipping_verified:true,
      tax_verified:true,discount_verified:true,expires_at_ms:now+60000,
      cart_fingerprint:'cart_hash_ok',shipping_required:true,address_confirmed:true,
      authenticated_persistence:true},
    existing:{event_seen:false,payment_seen:false,order_id:null,persistent_lock_verified:true},
    now
  };
}
const inspect=f=>reconciliationPreflight(f);
test('complete synthetic evidence is still never authorization to create a Shopify order',()=>{
  const r=inspect(fixture());
  assert.equal(r.eligible_for_manual_review,true);
  assert.equal(r.order_creation_allowed,false);
  assert.equal(r.automatic_order_sync,false);
});
for(const [name,mutate,blocker] of [
  ['duplicate event',f=>f.existing.event_seen=true,'duplicate_or_existing_order'],
  ['existing payment',f=>f.existing.payment_seen=true,'duplicate_or_existing_order'],
  ['amount mismatch',f=>f.payment.charged_cents--,'amount_mismatch'],
  ['currency mismatch',f=>f.payment.currency='EUR','currency_mismatch'],
  ['merchant mismatch',f=>f.payment.account_id='biz_wrong','merchant_or_store_mismatch'],
  ['store mismatch',f=>f.payment.store_id='store_wrong','merchant_or_store_mismatch'],
  ['plan mismatch',f=>f.payment.plan_id='plan_wrong','plan_mismatch'],
  ['failed payment',f=>f.payment.status='failed','payment_not_settled'],
  ['refunded payment',f=>f.payment.refunded=true,'payment_not_settled'],
  ['disputed payment',f=>f.payment.disputed=true,'payment_not_settled'],
  ['estimated quote',f=>f.quote.estimated=true,'final_quote_unverified'],
  ['shipping not verified',f=>f.quote.shipping_verified=false,'final_quote_unverified'],
  ['tax not verified',f=>f.quote.tax_verified=false,'final_quote_unverified'],
  ['discount not verified',f=>f.quote.discount_verified=false,'final_quote_unverified'],
  ['expired quote',f=>f.quote.expires_at_ms=now-1,'quote_expired'],
  ['different cart',f=>f.payment.cart_fingerprint='cart_other','cart_identity_mismatch'],
  ['missing address',f=>f.quote.address_confirmed=false,'shipping_address_unconfirmed'],
  ['missing persistent lock',f=>f.existing.persistent_lock_verified=false,'persistent_deduplication_unverified'],
  ['untrusted persisted quote',f=>f.quote.authenticated_persistence=false,'trusted_quote_persistence_unverified'],
  ['event payment mismatch',f=>f.event.payment_id='pay_other','payment_event_identity_mismatch']
]){
  test('rejects '+name,()=>{
    const f=fixture();mutate(f);
    const r=inspect(f);
    assert.equal(r.eligible_for_manual_review,false);
    assert.equal(r.order_creation_allowed,false);
    assert.ok(r.blockers.includes(blocker));
  });
}
test('missing or malformed evidence fails closed',()=>{
  for(const x of [undefined,null,{}, {event:[]},{event:{},payment:{},quote:{},existing:{}}]){
    const r=inspect(x);
    assert.equal(r.order_creation_allowed,false);
    assert.equal(r.eligible_for_manual_review,false);
  }
});
