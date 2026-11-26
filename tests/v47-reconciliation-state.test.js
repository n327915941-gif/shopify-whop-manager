import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v47ReconciliationState} from '../v47-reconciliation-state.js';
const good=()=>({
  quote_signature_verified:true,metadata_reference_matched:true,
  payment_identity_verified:true,payment_quote_checks_passed:true,shopify_lock_checked:true,
  shopify_lock_present:false,existing_order_in_recent_sample:false,
  checkout_snapshot_verified:true,blockers:['safe_order_recovery_not_implemented']
});
test('even complete Shopify/Whop audit cannot create or retry orders',()=>{
 const r=v47ReconciliationState(good());
 assert.equal(r.state,'AWAITING_ATOMIC_COMMIT_DESIGN');
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_order_sync,false);
 assert.equal(r.automatic_retry_allowed,false);
 assert.equal(r.database_required,false);
});
for(const [label,change,state] of [
 ['no evidence',()=>null,'UNVERIFIED'],
 ['bad payment',x=>({...x,metadata_reference_matched:false}),'PAYMENT_UNVERIFIED'],
 ['unverified amount',x=>({...x,payment_identity_verified:false,payment_quote_checks_passed:false}),'PAYMENT_UNVERIFIED'],
 ['lock lookup down',x=>({...x,shopify_lock_checked:false}),'SHOPIFY_STATE_UNKNOWN'],
 ['pending lock',x=>({...x,shopify_lock_present:true}),'LOCK_PRESENT'],
 ['existing order',x=>({...x,existing_order_in_recent_sample:true}),'ORDER_OBSERVED'],
 ['unknown lock',x=>({...x,shopify_lock_present:null}),'SHOPIFY_STATE_UNKNOWN'],
 ['snapshot absent',x=>({...x,checkout_snapshot_verified:false}),'SNAPSHOT_UNVERIFIED'],
 ['other blocker',x=>({...x,blockers:['safe_order_recovery_not_implemented','refund_unverified']}),'OTHER_BLOCKERS']
]){
 test('fail closed for '+label,()=>{
  const x=good();const r=v47ReconciliationState(change(x));
  assert.equal(r.state,state);
  assert.equal(r.order_creation_allowed,false);
  assert.equal(r.automatic_retry_allowed,false);
  assert.equal(r.requires_manual_review,true);
 });
}
test('no sensitive customer attributes exposed by the state machine',()=>{
 const x=good();
 x.customer_email='private@example.com';x.shipping_address='12 Private Road';
 const s=JSON.stringify(v47ReconciliationState(x));
 assert.equal(s.includes('private@example.com'),false);
 assert.equal(s.includes('12 Private Road'),false);
});
test('Admin Worker always imports and invokes state classifier on protected route',()=>{
 const worker=fs.readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 assert.ok(worker.includes("import {v47ReconciliationState} from './v47-reconciliation-state.js'"));
 assert.ok(worker.includes('reconciliation_state:v47ReconciliationState(audit)'));
 assert.ok(worker.includes("if(!await authorized(req,env))return reply({error:'Unauthorized'},401)"));
});
