import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v64ShopifyQuoteGate} from '../v64-shopify-quote-gate.js';
const quote=()=>({
 ready:true,total_estimated:false,shipping_complete:true,currency:'USD',
 total_cents:1200,discount:{status:'none'},
 line_cost_evidence:{verified:true},
 cart_completeness_evidence:{verified:true},
 shipping_discount_evidence:{verified:true},
 discount_application_evidence:{verified:true},
 net_shipping_reconciliation:{verified:true,unclassified_residual_cents:100}
});
test('complete quote may enter signed checkout trial but NEVER authorize Shopify orders',()=>{
 const r=v64ShopifyQuoteGate(quote());
 assert.equal(r.verified,true);
 assert.equal(r.checkout_trial_allowed,true);
 assert.equal(r.proof_issuance_allowed,true);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.final_tax_verified,false);
 assert.equal(r.residual_classified,false);
});
for(const [title,field] of [
 ['line items','line_cost_evidence'],
 ['cart pagination','cart_completeness_evidence'],
 ['shipping allocations','shipping_discount_evidence'],
 ['net shipping residual','net_shipping_reconciliation']
]){
 test('missing or failed '+title+' blocks Whop metadata checkout trial',()=>{
  for(const val of [undefined,{verified:false}]){
   const q=quote();q[field]=val;
   const r=v64ShopifyQuoteGate(q);
   assert.equal(r.verified,false);
   assert.equal(r.checkout_trial_allowed,false);
   assert.equal(r.proof_issuance_allowed,false);
   assert.equal(r.order_creation_allowed,false);
  }
 });
}
test('estimated quote, invalid discount, missing shipping and bad cents all block',()=>{
 for(const change of [
  q=>q.total_estimated=true,
  q=>q.ready=false,
  q=>q.shipping_complete=false,
  q=>q.discount.status='invalid_or_inapplicable',
  q=>q.total_cents=1.25,
  q=>q.currency='EUR'
 ]){
  const q=quote();change(q);
  assert.equal(v64ShopifyQuoteGate(q).checkout_trial_allowed,false);
 }
});
test('new Shopify quote gate actively sets result.ready rather than only reporting warnings',()=>{
 const s=fs.readFileSync(new URL('../v26-shopify-quote.js',import.meta.url),'utf8');
 assert.ok(s.includes('const quote_gate=v64ShopifyQuoteGate(enriched)'));
 assert.ok(s.includes('ready:quote.ready&&quote_gate.verified'));
 const w=fs.readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 assert.ok(w.includes('result.ready===true'));
});
