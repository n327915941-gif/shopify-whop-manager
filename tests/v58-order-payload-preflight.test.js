import test from 'node:test';
import assert from 'node:assert/strict';
import {v58OrderPayloadPreflight} from '../v58-order-payload-preflight.js';
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
function fixture(){
 const snapshot={checkout_id:checkoutId,store_id:'store_01',
   reference:'signed.test.reference',
   cart:{items:[{variantId:'1234',quantity:2}]},
   form:{email:'private@example.com',lastName:'Buyer',
     address1:'Private Road 2',city:'Los Angeles',provinceCode:'CA',zip:'90001'},
   quote:{ready:true,total_estimated:false,shipping_complete:true,
     total_cents:1250,currency:'USD',shipping_cents:250,
     tax_amount_verified:false,discount_amount_verified:false,
     shipping_groups:[{group_index:0,selected_handle:'ship',
       options:[{handle:'ship',price_cents:250}]}]}
 };
 const quoteProof={verified:true,checkout_id:checkoutId,
  store_id:'store_01',total_cents:1250};
 const audit={payment_identity_verified:true,quote_signature_verified:true,
  metadata_reference_matched:true,checkout_snapshot_verified:true};
 return {snapshot,quoteProof,audit};
}
test('paid+encrypted+Shopify quote still never permits orderCreate without tax and pricing proof',()=>{
 const r=v58OrderPayloadPreflight(fixture());
 assert.equal(r.ready_for_order_create,false);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_retry_allowed,false);
 assert.ok(r.blockers.includes('tax_breakdown_not_verified_for_order_create'));
 assert.ok(r.blockers.includes('discount_allocation_not_verified_for_order_create'));
 assert.ok(r.blockers.includes('shopify_variant_line_amounts_not_independently_verified'));
 assert.ok(r.blockers.includes('order_create_atomic_recovery_not_implemented'));
 assert.equal(r.quantity_count,2);
 assert.equal(r.quoted_total_cents,1250);
});
test('invalid address is blocked but never appears in JSON',()=>{
 const f=fixture();f.snapshot.form.zip='!';
 const r=v58OrderPayloadPreflight(f);
 assert.ok(r.blockers.includes('complete_us_shipping_identity_missing'));
 assert.ok(!JSON.stringify(r).includes('Private Road 2'));
 assert.ok(!JSON.stringify(r).includes('private@example.com'));
});
test('mismatched quote total, missing payment verification, shipping omission all block',()=>{
 const f=fixture();f.quoteProof.total_cents=1249;
 f.audit.payment_identity_verified=false;f.snapshot.quote.shipping_groups=[];
 const r=v58OrderPayloadPreflight(f);
 assert.ok(r.blockers.includes('signed_shopify_quote_snapshot_binding_missing'));
 assert.ok(r.blockers.includes('independently_verified_whop_paid_receipt_missing'));
 assert.ok(r.blockers.includes('shopify_selected_shipping_rate_not_proven'));
});
test('even future exact tax and discount flags cannot bypass absent line allocation and atomicity',()=>{
 const f=fixture();
 f.snapshot.quote.tax_amount_verified=true;
 f.snapshot.quote.discount_amount_verified=true;
 const r=v58OrderPayloadPreflight(f);
 assert.equal(r.order_creation_allowed,false);
 assert.ok(r.blockers.includes('shopify_variant_line_amounts_not_independently_verified'));
 assert.ok(r.blockers.includes('order_create_atomic_recovery_not_implemented'));
});
