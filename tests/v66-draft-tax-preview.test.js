import test from 'node:test';
import assert from 'node:assert/strict';
import {v66CalculateNoDiscountDraftTax,V66_DRAFT_CALCULATE_MUTATION} from '../v66-draft-tax-preview.js';
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
const money=amount=>({amount,currencyCode:'USD'});
function fixture(){
 const q={currency:'USD',ready:true,total_estimated:false,shipping_complete:true,
  total_cents:1080,shipping_cents:200,discount:{status:'none'},
  shipping_groups:[{selected_handle:'standard',options:[{
   handle:'standard',title:'Standard',price_cents:200}]}],
  cart_completeness_evidence:{verified:true},
  line_cost_evidence:{verified:true,line_totals:{allocated_discount_cents:0}},
  shipping_discount_evidence:{verified:true,shipping_discount_cents:0,
   shipping_net_cents:200},
  discount_application_evidence:{verified:true,total_applied_discount_cents:0},
  net_shipping_reconciliation:{verified:true,unclassified_residual_cents:80}
 };
 const snapshot={checkout_id:checkoutId,store_id:'store_01',
  form:{email:'synthetic@example.invalid',firstName:'Test',lastName:'Person',
    address1:'100 Private Street',city:'Los Angeles',provinceCode:'CA',zip:'90001'},
  cart:{items:[{variantId:'123',quantity:2}]},quote:q};
 const quoteProof={verified:true,checkout_id:checkoutId,store_id:'store_01',total_cents:1080};
 const calls=[];
 const graphql=async(query,variables)=>{
  calls.push({query,variables});
  return {draftOrderCalculate:{calculatedDraftOrder:{
   totalPriceSet:{shopMoney:money('10.80')},
   totalTaxSet:{shopMoney:money('0.80')},
   totalDiscountsSet:{shopMoney:money('0.00')}
  },userErrors:[]}};
 };
 return {snapshot,quoteProof,graphql,calls};
}
test('defaults to disabled; never invokes Shopify Admin API',async()=>{
 const f=fixture();
 const r=await v66CalculateNoDiscountDraftTax(f);
 assert.equal(r.ok,false);
 assert.equal(r.reason,'draft_tax_calculation_disabled');
 assert.equal(f.calls.length,0);
});
test('consented preview only uses draftOrderCalculate, never creates an order',async()=>{
 const f=fixture();
 const r=await v66CalculateNoDiscountDraftTax({...f,allowCalculation:true});
 assert.equal(r.ok,true);
 assert.equal(r.draft_tax_cents,80);
 assert.equal(r.shopify_quote_total_cents,1080);
 assert.equal(r.shopify_order_created,false);
 assert.equal(r.draft_order_created,false);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.final_order_totals_verified,false);
 assert.equal(f.calls.length,1);
 assert.equal(f.calls[0].query,V66_DRAFT_CALCULATE_MUTATION);
 assert.ok(!f.calls[0].query.includes('orderCreate('));
 assert.ok(!f.calls[0].query.includes('draftOrderCreate('));
 assert.deepEqual(f.calls[0].variables.input.lineItems,[{
  variantId:'gid://shopify/ProductVariant/123',quantity:2
 }]);
 assert.equal(f.calls[0].variables.input.shippingAddress.countryCode,'US');
 assert.equal(f.calls[0].variables.input.shippingLine.priceWithCurrency.amount,'2.00');
 const serialized=JSON.stringify(r);
 assert.ok(!serialized.includes('synthetic@example.invalid'));
 assert.ok(!serialized.includes('100 Private Street'));
});
test('mismatched Shopify tax fails closed instead of inventing allocation',async()=>{
 const f=fixture();
 f.graphql=async()=>({draftOrderCalculate:{calculatedDraftOrder:{
  totalPriceSet:{shopMoney:money('10.80')},
  totalTaxSet:{shopMoney:money('0.70')},
  totalDiscountsSet:{shopMoney:money('0.00')}
 },userErrors:[]}});
 const r=await v66CalculateNoDiscountDraftTax({...f,allowCalculation:true});
 assert.equal(r.ok,false);
 assert.equal(r.reason,'draft_tax_preview_differs_from_storefront_quote');
 assert.equal(r.order_creation_allowed,false);
});
test('discounted Storefront cart is rejected before calling Admin calculator',async()=>{
 for(const mutate of [
  f=>f.snapshot.quote.discount.status='applied',
  f=>f.snapshot.quote.discount_application_evidence.total_applied_discount_cents=100,
  f=>f.snapshot.quote.line_cost_evidence.line_totals.allocated_discount_cents=100,
  f=>f.snapshot.quote.shipping_discount_evidence.shipping_discount_cents=100
 ]){
  const f=fixture();mutate(f);
  const r=await v66CalculateNoDiscountDraftTax({...f,allowCalculation:true});
  assert.equal(r.ok,false);
  assert.equal(r.reason,'discounted_checkout_not_supported_for_draft_tax_preview');
  assert.equal(f.calls.length,0);
 }
});
test('multiple shipping groups, missing evidence, wrong buyer address block call',async()=>{
 for(const mutate of [
  f=>f.snapshot.quote.shipping_groups.push(f.snapshot.quote.shipping_groups[0]),
  f=>f.snapshot.quote.cart_completeness_evidence.verified=false,
  f=>f.snapshot.form.provinceCode='invalid',
  f=>f.quoteProof.total_cents=123
 ]){
  const f=fixture();mutate(f);
  const r=await v66CalculateNoDiscountDraftTax({...f,allowCalculation:true});
  assert.equal(r.ok,false);assert.equal(f.calls.length,0);
 }
});
test('unknown GraphQL network result and userErrors cannot be considered accepted',async()=>{
 for(const graphql of [
  async()=>{throw Error('network timeout');},
  async()=>({draftOrderCalculate:{userErrors:[{message:'No scope'}],
     calculatedDraftOrder:null}})
 ]){
  const f=fixture();
  const r=await v66CalculateNoDiscountDraftTax({...f,graphql,allowCalculation:true});
  assert.equal(r.ok,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
