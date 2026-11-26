// V67 — Shopify OrderCreate input ASSEMBLY PREVIEW ONLY.
// No transaction, no orderCreate call, no live Worker route.
// This intentionally supports only tax-zero, discount-zero, exact USD totals,
// one selected shipping group and cents-exact per-unit variant prices.
// Never serialize private input to browser, logs, test output or admin JSON.
const denied=(reason)=>({
 version:'v67-order-create-input-dryrun',ok:false,reason,
 order_creation_allowed:false,automatic_order_sync:false,
 automatic_retry_allowed:false,database_required:false
});
const money=c=>({shopMoney:{amount:(c/100).toFixed(2),currencyCode:'USD'}});
const variant=s=>/^\d{1,20}$/.test(String(s||''));
const email=s=>typeof s==='string'&&s.length<=200&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
function compile(snapshot,draftPreview){
 const q=snapshot?.quote,cart=snapshot?.cart,form=snapshot?.form;
 if(draftPreview?.ok!==true||draftPreview?.draft_tax_cents!==0||
    draftPreview?.draft_discount_cents!==0||
    draftPreview?.shopify_quote_total_cents!==q?.total_cents||
    draftPreview?.draft_total_cents!==q?.total_cents||
    draftPreview?.storefront_unclassified_residual_cents!==0)
   return denied('independently_matching_zero_tax_and_discount_required');
 if(q?.ready!==true||q.currency!=='USD'||q.total_estimated!==false||
    q.shipping_complete!==true||
    q.cart_completeness_evidence?.verified!==true||
    q.line_cost_evidence?.verified!==true||
    q.shipping_discount_evidence?.verified!==true||
    q.discount_application_evidence?.verified!==true||
    q.net_shipping_reconciliation?.verified!==true||
    q.discount_application_evidence.total_applied_discount_cents!==0||
    q.shipping_discount_evidence.shipping_discount_cents!==0||
    q.line_cost_evidence.line_totals.allocated_discount_cents!==0||
    q.net_shipping_reconciliation.unclassified_residual_cents!==0)
   return denied('verified_zero_discount_cart_evidence_required');
 const lines=cart?.items,priced=q.line_cost_evidence.lines;
 if(!Array.isArray(lines)||!lines.length||lines.length>20||
    !Array.isArray(priced)||priced.length!==lines.length)
   return denied('complete_variant_pricing_required');
 const expected=new Map();
 for(const item of lines){
  if(!variant(item.variantId)||!Number.isSafeInteger(item.quantity)||
     item.quantity<1||item.quantity>99||
     expected.has(String(item.variantId)))
   return denied('unique_variant_lines_and_quantities_required');
  expected.set(String(item.variantId),item.quantity);
 }
 let lineTotal=0;
 const lineItems=[];
 for(const p of priced){
  const qty=expected.get(p.variant_id);
  if(!qty||p.quantity!==qty||!Number.isSafeInteger(p.subtotal_cents)||
     !Number.isSafeInteger(p.total_cents)||
     !Number.isSafeInteger(p.allocated_discount_cents)||
     p.allocated_discount_cents!==0||p.subtotal_cents!==p.total_cents||
     p.total_cents<0||p.total_cents%qty!==0)
   return denied('variant_unit_prices_not_exact_in_usd_cents');
  const unit=p.total_cents/qty;
  lineTotal+=p.total_cents;
  lineItems.push({variantId:'gid://shopify/ProductVariant/'+p.variant_id,
    quantity:qty,priceSet:money(unit)});
 }
 if(!Number.isSafeInteger(lineTotal)||
    lineTotal!==q.line_cost_evidence.line_totals.total_cents)
   return denied('shopify_variant_line_totals_mismatch');
 const groups=q.shipping_groups;
 if(!Array.isArray(groups)||groups.length!==1)
   return denied('single_shipping_method_required');
 const g=groups[0],selected=g?.options?.find(x=>x.handle===g.selected_handle);
 const ship=selected?.price_cents;
 if(!Number.isSafeInteger(ship)||ship<0||
    ship!==q.shipping_cents||
    ship!==q.shipping_discount_evidence.shipping_net_cents||
    lineTotal+ship!==q.total_cents)
   return denied('quoted_shipping_and_order_total_mismatch');
 if(!email(form?.email)||!form?.lastName||!form.address1||
    !form.city||!/^[A-Z]{2}$/.test(form.provinceCode||'')||
    !/^[A-Za-z0-9 -]{3,15}$/.test(form.zip||''))
   return denied('complete_us_shipping_address_required');
 const shippingAddress={
  firstName:String(form.firstName||''),lastName:String(form.lastName),
  address1:String(form.address1),address2:String(form.address2||''),
  city:String(form.city),provinceCode:form.provinceCode,zip:form.zip,
  countryCode:'US',phone:String(form.phone||'')
 };
 const privateOrderInput={
  currency:'USD',
  email:form.email,shippingAddress,
  lineItems,
  shippingLines:[{
   title:String(selected.title||'Shipping').slice(0,100),
   code:String(selected.handle||'').slice(0,100),
   priceSet:money(ship)
  }],
  // No tax line is fabricated; actual tax computation still needs confirmation.
  taxesIncluded:false,
  tags:['whop_external'],
  // No financialStatus and no transactions: never mark paid based on preview.
 };
 return {ok:true,privateOrderInput,
  summary:{
   version:'v67-order-create-input-dryrun',
   ready_for_manual_schema_review:true,
   order_creation_allowed:false,automatic_order_sync:false,
   automatic_retry_allowed:false,database_required:false,
   customer_pii_exposed:false,
   variant_count:lineItems.length,
   quantity_total:lines.reduce((n,x)=>n+x.quantity,0),
   subtotal_cents:lineTotal,shipping_cents:ship,
   draft_tax_cents:0,discount_cents:0,
   calculated_total_cents:lineTotal+ship,
   reason:'strict_zero_tax_zero_discount_order_input_assembled'
  }
 };
}
// Only a private server-side integration is allowed to hold the private input.
// Never pass it to Response.json or an administrator diagnostics endpoint.
export function v67BuildPrivateOrderCreateCandidate(args){return compile(args?.snapshot,args?.draftPreview);}
export function v67RedactedOrderCreatePreflight(args){
 const r=compile(args?.snapshot,args?.draftPreview);
 return r.ok?r.summary:r;
}
