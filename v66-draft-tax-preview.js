// V66: optional, isolated Shopify Admin draftOrderCalculate tax comparison.
// The Shopify mutation calculates without saving a draft order, but requires
// write_draft_orders scope. NEVER enabled or called by production routes.
// Only a single shipping group, no-discount US quote is supported here.
// We intentionally do not try to reproduce complex Shopify discounts.
const moneyToCents=m=>{
 if(m?.currencyCode!=='USD'||typeof m.amount!=='string'||
    !/^\d{1,10}(?:\.\d{1,2})?$/.test(m.amount))return null;
 const [a,b='']=m.amount.split('.');
 const n=Number(a)*100+Number(b.padEnd(2,'0'));
 return Number.isSafeInteger(n)?n:null;
};
const money=c=>({amount:(c/100).toFixed(2),currencyCode:'USD'});
const block=(reason,more={})=>({
 version:'v66-draft-tax-preview',ok:false,reason,calculation_only:true,
 draft_order_created:false,shopify_order_created:false,
 order_creation_allowed:false,automatic_order_sync:false,
 automatic_retry_allowed:false,customer_pii_exposed:false,
 database_required:false,...more
});
export const V66_DRAFT_CALCULATE_MUTATION='mutation($input:DraftOrderInput!){draftOrderCalculate(input:$input){calculatedDraftOrder{totalPriceSet{shopMoney{amount currencyCode}} totalTaxSet{shopMoney{amount currencyCode}} totalDiscountsSet{shopMoney{amount currencyCode}}} userErrors{field message}}}';
const validVariant=x=>/^\d{1,20}$/.test(String(x||''));
export async function v66CalculateNoDiscountDraftTax({
 snapshot,quoteProof,graphql,allowCalculation=false
}={}){
 if(allowCalculation!==true)return block('draft_tax_calculation_disabled');
 if(typeof graphql!=='function')return block('shopify_admin_calculation_unavailable');
 const q=snapshot?.quote,form=snapshot?.form;
 if(quoteProof?.verified!==true||
    quoteProof.checkout_id!==snapshot?.checkout_id||
    quoteProof.store_id!==snapshot?.store_id||
    quoteProof.total_cents!==q?.total_cents||
    q?.currency!=='USD'||q?.ready!==true||
    q?.total_estimated!==false||q?.shipping_complete!==true||
    q?.cart_completeness_evidence?.verified!==true||
    q?.line_cost_evidence?.verified!==true||
    q?.shipping_discount_evidence?.verified!==true||
    q?.discount_application_evidence?.verified!==true||
    q?.net_shipping_reconciliation?.verified!==true)
   return block('independently_verified_shopify_checkout_required');
 const items=snapshot?.cart?.items;
 const shipping=q?.shipping_groups;
 const s=shipping?.[0];
 const selected=s?.options?.find(x=>x.handle===s.selected_handle);
 const discounts=q?.discount_application_evidence;
 if(discounts?.total_applied_discount_cents!==0||
    q.shipping_discount_evidence.shipping_discount_cents!==0||
    q.line_cost_evidence.line_totals.allocated_discount_cents!==0||
    q?.discount?.status!=='none')
   return block('discounted_checkout_not_supported_for_draft_tax_preview');
 if(!Array.isArray(items)||items.length<1||items.length>20||
    items.some(x=>!validVariant(x.variantId)||
      !Number.isSafeInteger(x.quantity)||x.quantity<1||x.quantity>99)||
    !Array.isArray(shipping)||shipping.length!==1||
    !selected||!Number.isSafeInteger(selected.price_cents)||
    selected.price_cents<0||selected.price_cents!==q.shipping_cents||
    q.shipping_discount_evidence.shipping_net_cents!==selected.price_cents)
   return block('single_verified_shipping_group_and_valid_variants_required');
 if(typeof form?.email!=='string'||!/^.+@.+\..+$/.test(form.email)||
    !form.lastName||!form.address1||!form.city||
    !/^[A-Z]{2}$/.test(form.provinceCode||'')||
    !/^[A-Za-z0-9 -]{3,15}$/.test(form.zip||''))
   return block('valid_us_delivery_details_required');
 // The customer address is sent only to the trusted Shopify Admin GraphQL
 // calculator. It must NEVER be returned in this preview's public response.
 const address={
   firstName:form.firstName||'',lastName:form.lastName,
   address1:form.address1,address2:form.address2||'',
   city:form.city,provinceCode:form.provinceCode,
   zip:form.zip,countryCode:'US',phone:form.phone||''
 };
 const input={
   lineItems:items.map(x=>({
     variantId:'gid://shopify/ProductVariant/'+x.variantId,
     quantity:x.quantity
   })),
   presentmentCurrencyCode:'USD',
   email:form.email,shippingAddress:address,
   shippingLine:{title:String(selected.title||'Shipping').slice(0,100),
     priceWithCurrency:money(selected.price_cents)},
   acceptAutomaticDiscounts:false,taxExempt:false
 };
 let output;
 try{
  output=(await graphql(V66_DRAFT_CALCULATE_MUTATION,{input}))?.draftOrderCalculate;
 }catch{return block('draft_tax_calculation_unknown_or_unavailable');}
 if(!output||output.userErrors?.length||
    !output.calculatedDraftOrder)
   return block('draft_tax_calculation_rejected');
 const o=output.calculatedDraftOrder;
 const total=moneyToCents(o.totalPriceSet?.shopMoney),
   tax=moneyToCents(o.totalTaxSet?.shopMoney),
   discount=moneyToCents(o.totalDiscountsSet?.shopMoney);
 if([total,tax,discount].some(x=>x===null))
   return block('draft_tax_calculation_money_invalid');
 const checkoutTotal=q.total_cents;
 const residual=q.net_shipping_reconciliation.unclassified_residual_cents;
 const exact=total===checkoutTotal&&discount===0&&tax===residual;
 return {
  version:'v66-draft-tax-preview',ok:exact,calculation_only:true,
  draft_order_created:false,shopify_order_created:false,
  order_creation_allowed:false,automatic_order_sync:false,
  automatic_retry_allowed:false,database_required:false,
  customer_pii_exposed:false,
  reason:exact?'draft_tax_preview_matches_storefront_quote':
    'draft_tax_preview_differs_from_storefront_quote',
  draft_total_cents:total,shopify_quote_total_cents:checkoutTotal,
  draft_tax_cents:tax,draft_discount_cents:discount,
  storefront_unclassified_residual_cents:residual,
  // Even matching values cannot prove OrderCreate financial correctness:
  // discount eligibility, tax rules and inventory can change later.
  final_order_totals_verified:false
 };
}
