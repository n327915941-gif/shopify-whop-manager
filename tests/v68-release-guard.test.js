import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v64ShopifyQuoteGate} from '../v64-shopify-quote-gate.js';
import {v66CalculateNoDiscountDraftTax} from '../v66-draft-tax-preview.js';
import {v67RedactedOrderCreatePreflight} from '../v67-order-create-dryrun.js';
test('checkout gate fails closed when discount application evidence is absent',()=>{
 const q={ready:true,shipping_complete:true,total_estimated:false,
  currency:'USD',total_cents:100,
  discount:{status:'none'},
  line_cost_evidence:{verified:true},
  cart_completeness_evidence:{verified:true},
  shipping_discount_evidence:{verified:true},
  net_shipping_reconciliation:{verified:true}};
 const r=v64ShopifyQuoteGate(q);
 assert.equal(r.checkout_trial_allowed,false);
 assert.equal(r.proof_issuance_allowed,false);
 assert.equal(r.order_creation_allowed,false);
});
test('tax preview never calls Shopify without a fresh explicit opt-in',async()=>{
 let calls=0;
 const r=await v66CalculateNoDiscountDraftTax({
   allowCalculation:false,graphql:async()=>{calls++;}});
 assert.equal(r.ok,false);
 assert.equal(calls,0);
 assert.equal(r.order_creation_allowed,false);
});
test('order payload preview without complete evidence never creates an order',()=>{
 const r=v67RedactedOrderCreatePreflight({});
 assert.equal(r.ok,false);
 assert.equal(r.order_creation_allowed,false);
});
test('production route retains existing opt-ins and does not import new order write module',()=>{
 const worker=fs.readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 for(const term of [
  'WHOP_ELEMENTS_METADATA_TEST',
  'WHOP_SNAPSHOT_WRITE_TEST',
  'v26ShopifyQuote(store,cart,body)'
 ])assert.ok(worker.includes(term));
 assert.ok(!worker.includes("from './v67-order-create-dryrun.js'"));
 assert.ok(!worker.includes("from './v66-draft-tax-preview.js'"));
});
