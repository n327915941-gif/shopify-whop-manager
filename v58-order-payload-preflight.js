// V58 no-write Shopify order payload preflight.
// A paid Whop receipt + signed Shopify quote + encrypted checkout snapshot
// are NOT sufficient to reconstruct a financially exact Shopify OrderCreate.
// V26 Storefront quote does not yet provide independently verified tax and
// discount allocation or durable shipping line mapping.
const fail=(blockers,more={})=>({
 version:'v58-order-payload-preflight',read_only:true,
 ready_for_order_create:false,order_creation_allowed:false,
 automatic_retry_allowed:false,automatic_order_sync:false,
 database_required:false,customer_pii_exposed:false,
 blockers:[...new Set(blockers)],...more
});
const variantOk=v=>/^\d{1,20}$/.test(String(v??''));
const validEmail=x=>typeof x==='string'&&
 /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)&&x.length<=200;
export function v58OrderPayloadPreflight({snapshot,quoteProof,audit}={}){
 const blockers=[];
 const q=snapshot?.quote,cart=snapshot?.cart,form=snapshot?.form;
 if(audit?.payment_identity_verified!==true||
    audit?.quote_signature_verified!==true||
    audit?.metadata_reference_matched!==true)
  blockers.push('independently_verified_whop_paid_receipt_missing');
 if(audit?.checkout_snapshot_verified!==true)
  blockers.push('authenticated_encrypted_shopify_checkout_missing');
 if(quoteProof?.verified!==true||
    snapshot?.checkout_id!==quoteProof?.checkout_id||
    snapshot?.store_id!==quoteProof?.store_id||
    snapshot?.reference===undefined||
    snapshot?.quote?.total_cents!==quoteProof?.total_cents||
    snapshot?.quote?.currency!=='USD')
  blockers.push('signed_shopify_quote_snapshot_binding_missing');
 const items=cart?.items;
 if(!Array.isArray(items)||items.length<1||items.length>20||
    !items.every(i=>variantOk(i.variantId)&&
     Number.isSafeInteger(i.quantity)&&i.quantity>0&&i.quantity<=99))
  blockers.push('shopify_variant_cart_invalid');
 const shipping=q?.shipping_groups;
 if(q?.ready!==true||q?.total_estimated!==false||
    q?.shipping_complete!==true||
    !Number.isSafeInteger(q?.total_cents)||q.total_cents<1||
    !Number.isSafeInteger(q?.shipping_cents)||q.shipping_cents<0||
    !Array.isArray(shipping)||!shipping.length||
    shipping.some(g=>!g?.selected_handle||
      !g.options?.some(x=>x.handle===g.selected_handle&&
        Number.isSafeInteger(x.price_cents))))
  blockers.push('shopify_selected_shipping_rate_not_proven');
 if(!validEmail(form?.email)||
    typeof form?.lastName!=='string'||!form.lastName||
    typeof form?.address1!=='string'||!form.address1||
    typeof form?.city!=='string'||!form.city||
    !/^[A-Z]{2}$/.test(String(form?.provinceCode||''))||
    !/^[A-Za-z0-9 -]{3,15}$/.test(String(form?.zip||'')))
  blockers.push('complete_us_shipping_identity_missing');
 if(q?.tax_amount_verified!==true)
  blockers.push('tax_breakdown_not_verified_for_order_create');
 if(q?.discount_amount_verified!==true)
  blockers.push('discount_allocation_not_verified_for_order_create');
 // Shopify OrderCreate needs verified line-level amounts, including discount,
 // tax and shipping allocation. Never allocate by dividing the gross total.
 blockers.push('shopify_variant_line_amounts_not_independently_verified');
 blockers.push('order_create_atomic_recovery_not_implemented');
 return fail(blockers,{
  line_count:Array.isArray(items)?items.length:null,
  quantity_count:Array.isArray(items)&&items.every(x=>Number.isSafeInteger(x.quantity))?
    items.reduce((n,x)=>n+x.quantity,0):null,
  // Only publish non-PII facts; no raw line items or shipping address.
  currency:q?.currency==='USD'?'USD':null,
  quoted_total_cents:Number.isSafeInteger(q?.total_cents)?q.total_cents:null,
  shipping_group_count:Array.isArray(shipping)?shipping.length:null,
  requires_manual_review:true
 });
}
