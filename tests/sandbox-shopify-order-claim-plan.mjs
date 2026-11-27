import assert from 'node:assert/strict';
import {planSandboxShopifyOrderClaim as plan} from '../sandbox-shopify-order-claim-plan.js';
const hash='a'.repeat(64),intentId='ci_'+hash.slice(0,56);
const record={v:2,store:'store',quote_hash:hash,
 state:'variant_payment_verified',payment_id:'pay_Test',
 payment_amount_cents:7199,total_cents:7199,
 variant_id:'plan_Test',payment_variant_id:'plan_Test'};
const req=(r=record,evidence={})=>plan({record:r,orderEvidence:evidence,
 storeId:'store',intentId,paymentId:'pay_Test'});
const incomplete=req();
assert.equal(incomplete.ok,false);
assert.equal(incomplete.reason,'ORDER_EVIDENCE_OR_SCHEMA_NOT_LIVE_VERIFIED');
assert.equal(incomplete.order_creation_allowed,false);
const evidence={ok:true,schema_validated:true,buyer_and_tax_verified:true,
 order_idempotency_readback_verified:true};
const planned=req(record,evidence);
assert.equal(planned.ok,true);
assert.equal(planned.read_only,true);
assert.equal(planned.order_creation_allowed,false);
assert.equal(planned.compare_digest_required,true);
assert.equal(planned.can_retry_order_create,false);
assert.equal(planned.unknown_provider_result_state,'order_create_unknown');
for(const state of ['order_create_preparing','order_create_unknown']){
 const blocked=req({...record,state},evidence);
 assert.equal(blocked.ok,false);
 assert.equal(blocked.can_retry_order_create,false);
}
assert.equal(req({...record,state:'order_created',shopify_order_id:'gid://shopify/Order/1'},
 evidence).reason,'ORDER_ALREADY_CREATED');
assert.equal(req({...record,payment_id:'pay_Different'},evidence).ok,false);
assert.equal(req({...record,store:'other'},evidence).ok,false);
assert.equal(req({...record,payment_variant_id:'plan_Other'},evidence).ok,false);
assert.equal(req({...record,payment_amount_cents:7100},evidence).ok,false);
assert.equal(req({...record,state:'quoted'},evidence).ok,false);
console.log('PASS dry-run Shopify order claim rejects payment mismatch, claimed/unknown writes and retries');
