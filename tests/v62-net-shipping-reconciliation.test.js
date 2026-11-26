import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v62ReconcileNetShippingQuote} from '../v62-net-shipping-reconciliation.js';
const quote=(total=1250,product=1000,gross=400,discount=150)=>({
 total_cents:total,shipping_cents:gross,
 line_cost_evidence:{verified:true,line_totals:{total_cents:product}},
 shipping_discount_evidence:{verified:true,shipping_gross_cents:gross,
  shipping_discount_cents:discount,shipping_net_cents:gross-discount}
});
test('line net and shipping net reconcile exact cart total with no tax assumption',()=>{
 const r=v62ReconcileNetShippingQuote(quote());
 assert.equal(r.verified,true);
 assert.equal(r.unclassified_residual_cents,0);
 assert.equal(r.selected_shipping_net_cents,250);
 assert.equal(r.shipping_discount_cents,150);
 assert.equal(r.tax_verified,false);
 assert.equal(r.order_creation_allowed,false);
});
test('positive and negative residual remain unclassified',()=>{
 for(const [total,expected] of [[1350,100],[1150,-100]]){
  const r=v62ReconcileNetShippingQuote(quote(total));
  assert.equal(r.verified,true);
  assert.equal(r.unclassified_residual_cents,expected);
  assert.equal(r.residual_classified,false);
 }
});
test('shipping allocations cannot be double counted or omitted without rejection',()=>{
 const q=quote();q.shipping_cents=250;
 const r=v62ReconcileNetShippingQuote(q);
 assert.equal(r.verified,false);
 assert.equal(r.reason,'selected_shipping_gross_does_not_match_quote');
});
test('missing evidence and discount greater than gross reject',()=>{
 const q=quote();q.shipping_discount_evidence.shipping_net_cents=-1;
 assert.equal(v62ReconcileNetShippingQuote(q).verified,false);
 const m=quote();m.line_cost_evidence.verified=false;
 assert.equal(v62ReconcileNetShippingQuote(m).verified,false);
});
test('V26 quote carries V62 independent net shipping reconciliation',()=>{
 const source=fs.readFileSync(new URL('../v26-shopify-quote.js',import.meta.url),'utf8');
 assert.ok(source.includes('net_shipping_reconciliation:v62ReconcileNetShippingQuote(quote)'));
 assert.ok(source.includes('tax_amount_verified:false'));
});
