import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v67BuildPrivateOrderCreateCandidate,v67RedactedOrderCreatePreflight} from '../v67-order-create-dryrun.js';
const f=()=>{
 const quote={
  ready:true,total_estimated:false,shipping_complete:true,currency:'USD',
  total_cents:1250,shipping_cents:250,
  discount_application_evidence:{verified:true,total_applied_discount_cents:0},
  cart_completeness_evidence:{verified:true},
  line_cost_evidence:{verified:true,line_totals:{
   total_cents:1000,allocated_discount_cents:0},
   lines:[{variant_id:'123',quantity:2,
     subtotal_cents:1000,total_cents:1000,allocated_discount_cents:0}]},
  shipping_discount_evidence:{verified:true,shipping_discount_cents:0,
   shipping_net_cents:250},
  net_shipping_reconciliation:{verified:true,unclassified_residual_cents:0},
  shipping_groups:[{selected_handle:'standard',options:[{
   handle:'standard',title:'Standard',price_cents:250}]}]
 };
 const snapshot={cart:{items:[{variantId:'123',quantity:2}]},
  form:{firstName:'Secret',lastName:'Buyer',address1:'100 Private Drive',
   city:'Portland',provinceCode:'OR',zip:'97201',email:'secret@example.invalid'},
  quote};
 const draftPreview={ok:true,draft_tax_cents:0,draft_discount_cents:0,
  shopify_quote_total_cents:1250,draft_total_cents:1250,
  storefront_unclassified_residual_cents:0};
 return {snapshot,draftPreview};
};
test('creates an exact USD order input shape without triggering Shopify API',()=>{
 const args=f(),r=v67BuildPrivateOrderCreateCandidate(args);
 assert.equal(r.ok,true);
 assert.deepEqual(r.privateOrderInput.lineItems,[{
  variantId:'gid://shopify/ProductVariant/123',quantity:2,
  priceSet:{shopMoney:{amount:'5.00',currencyCode:'USD'}}
 }]);
 assert.equal(r.privateOrderInput.shippingLines[0].priceSet.shopMoney.amount,'2.50');
 assert.equal(r.privateOrderInput.taxesIncluded,false);
 assert.equal(r.privateOrderInput.financialStatus,undefined);
 assert.equal(r.privateOrderInput.transactions,undefined);
 assert.equal(r.summary.order_creation_allowed,false);
 assert.equal(r.summary.calculated_total_cents,1250);
});
test('redacted preview never leaks customer address/email/name or private order input',()=>{
 const args=f(),r=v67RedactedOrderCreatePreflight(args),json=JSON.stringify(r);
 assert.equal(r.ready_for_manual_schema_review,true);
 for(const secret of ['100 Private Drive','secret@example.invalid','Secret','Buyer'])
  assert.ok(!json.includes(secret));
 assert.equal(json.includes('privateOrderInput'),false);
});
test('tax-positive and discount-positive calculations reject without guessing lines',()=>{
 for(const key of ['draft_tax_cents','draft_discount_cents']){
  const args=f();args.draftPreview[key]=100;
  const r=v67RedactedOrderCreatePreflight(args);
  assert.equal(r.ok,false);assert.equal(r.order_creation_allowed,false);
 }
});
test('non-integral unit price cannot silently round cents',()=>{
 const args=f();args.snapshot.quote.line_cost_evidence.lines[0].total_cents=999;
 args.snapshot.quote.line_cost_evidence.lines[0].subtotal_cents=999;
 const r=v67RedactedOrderCreatePreflight(args);
 assert.equal(r.ok,false);
 assert.equal(r.reason,'variant_unit_prices_not_exact_in_usd_cents');
});
test('wrong shipping, duplicated variants, two delivery groups and incomplete address fail closed',()=>{
 for(const mutate of [
  a=>a.snapshot.quote.shipping_cents=200,
  a=>a.snapshot.quote.shipping_groups.push(a.snapshot.quote.shipping_groups[0]),
  a=>a.snapshot.cart.items.push(a.snapshot.cart.items[0]),
  a=>a.snapshot.form.zip='!',
  a=>a.snapshot.quote.net_shipping_reconciliation.verified=false
 ]){
  const args=f();mutate(args);
  const r=v67RedactedOrderCreatePreflight(args);
  assert.equal(r.ok,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('there is no GraphQL orderCreate mutation or direct network dependency',()=>{
 const s=fs.readFileSync(new URL('../v67-order-create-dryrun.js',import.meta.url),'utf8');
 assert.equal(s.includes('fetch('),false);
 assert.equal(s.includes('mutation('),false);
});
