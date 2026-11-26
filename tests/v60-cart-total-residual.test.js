import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v60CartTotalResidual} from '../v60-cart-total-residual.js';
function quote(total=1200,shipping=200,line=900){
 return {total_cents:total,shipping_cents:shipping,
  line_cost_evidence:{verified:true,line_totals:{total_cents:line}}};
}
test('positive residual is deliberately UNATTRIBUTED, not fabricated tax',()=>{
 const r=v60CartTotalResidual(quote());
 assert.equal(r.verified,true);
 assert.equal(r.residual_cents,100);
 assert.equal(r.tax_amount_verified,false);
 assert.equal(r.discount_amount_verified,false);
 assert.equal(r.residual_identified,false);
 assert.equal(r.order_creation_allowed,false);
});
test('negative residual is not assumed to equal a discount',()=>{
 const r=v60CartTotalResidual(quote(1000,200,1100));
 assert.equal(r.verified,true);
 assert.equal(r.residual_cents,-300);
 assert.equal(r.residual_identified,false);
 assert.equal(r.order_creation_allowed,false);
});
test('zero residual still never implies taxes/discounts are fully accounted for',()=>{
 const r=v60CartTotalResidual(quote(1100,200,900));
 assert.equal(r.verified,true);
 assert.equal(r.residual_cents,0);
 assert.equal(r.tax_amount_verified,false);
 assert.equal(r.discount_amount_verified,false);
 assert.equal(r.order_creation_allowed,false);
});
test('invalid or incomplete price evidence stays blocked',()=>{
 for(const q of [
  {line_cost_evidence:{verified:false}},
  quote(1200,null,900),
  quote('12.00',200,900),
  quote(1200,200,-1)
 ]){
  const r=v60CartTotalResidual(q);
  assert.equal(r.verified,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('V26 quote integrates residual only as read-only evidence',()=>{
 const src=fs.readFileSync(new URL('../v26-shopify-quote.js',import.meta.url),'utf8');
 assert.match(src,/cart_total_residual:v60CartTotalResidual\(quote\)/);
 assert.match(src,/tax_amount_verified:false/);
 assert.match(src,/discount_amount_verified:false/);
});
