import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v65VerifyDiscountApplications} from '../v65-discount-application-crosscheck.js';
const money=amount=>({amount,currencyCode:'USD'});
const evidence=(line=200,shipping=150)=>({
 lines:{verified:true,line_totals:{allocated_discount_cents:line}},
 shipping:{verified:true,shipping_discount_cents:shipping}
});
const applications=()=>({discountApplications:[
 {targetType:'LINE_ITEM',totalAllocatedAmount:money('2.00')},
 {targetType:'SHIPPING_LINE',totalAllocatedAmount:money('1.50')}
]});
test('Shopify discount application totals crosscheck line and shipping allocations',()=>{
 const e=evidence(),r=v65VerifyDiscountApplications(applications(),e.lines,e.shipping);
 assert.equal(r.verified,true);
 assert.equal(r.product_discount_cents,200);
 assert.equal(r.shipping_discount_cents,150);
 assert.equal(r.total_applied_discount_cents,350);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.discount_amount_verified,false);
});
test('missing applications but observed discounts must fail closed',()=>{
 const e=evidence(),r=v65VerifyDiscountApplications({discountApplications:[]},e.lines,e.shipping);
 assert.equal(r.verified,false);
 assert.equal(r.reason,'shopify_discount_application_allocation_total_mismatch');
});
test('no discount applications when both allocations zero is consistent but not final order proof',()=>{
 const e=evidence(0,0),r=v65VerifyDiscountApplications({discountApplications:[]},e.lines,e.shipping);
 assert.equal(r.verified,true);
 assert.equal(r.order_creation_allowed,false);
});
test('mismatched per-target totals must not silently move shipping discount to line items',()=>{
 const e=evidence();
 const wrong={discountApplications:[
  {targetType:'LINE_ITEM',totalAllocatedAmount:money('3.50')}
 ]};
 const r=v65VerifyDiscountApplications(wrong,e.lines,e.shipping);
 assert.equal(r.verified,false);
 assert.equal(r.checkout_trial_allowed,false);
});
test('reject currency, excess fractional cents, unexpected targets and missing fields',()=>{
 const e=evidence();
 for(const a of [
  [{targetType:'LINE_ITEM',totalAllocatedAmount:{amount:'2.00',currencyCode:'EUR'}}],
  [{targetType:'LINE_ITEM',totalAllocatedAmount:money('2.001')}],
  [{targetType:'ORDER',totalAllocatedAmount:money('2.00')}],
  [{targetType:'LINE_ITEM'}]
 ]){
  const r=v65VerifyDiscountApplications({discountApplications:a},e.lines,e.shipping);
  assert.equal(r.verified,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('V26 reads Shopify discountApplications and V64 gate requires matching totals',()=>{
 const source=fs.readFileSync(new URL('../v26-shopify-quote.js',import.meta.url),'utf8');
 const gate=fs.readFileSync(new URL('../v64-shopify-quote-gate.js',import.meta.url),'utf8');
 assert.ok(source.includes('discountApplications { targetType totalAllocatedAmount { amount currencyCode } }'));
 assert.ok(source.includes('discount_application_evidence=v65VerifyDiscountApplications('));
 assert.ok(gate.includes('shopify_discount_application_totals_unverified'));
});
