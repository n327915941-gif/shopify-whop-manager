// Pure validation shared by pre-payment gates and order creation.
// The source is the server's immutable Shopify ledger, not browser prices.
const cents=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000000;
const title=s=>typeof s==='string'&&s.trim().length>0&&s.length<=250;
const variant=s=>typeof s==='string'&&/^\d{1,20}$/.test(s);
export function validateSandboxOrderFinancialSnapshot(r){
  if(!r||r.currency!=='USD'||![r.subtotal_cents,r.shipping_cents,r.tax_cents,
    r.discount_cents,r.total_cents].every(cents)||r.total_cents<1||
    r.subtotal_cents+r.shipping_cents+r.tax_cents-r.discount_cents!==r.total_cents)
    return {ok:false,reason:'ORDER_AMOUNT_EQUATION_UNVERIFIED'};
  const items=r.items,prices=r.line_price_snapshot;
  if(!Array.isArray(items)||!items.length||items.length>25||
     new Set(items.map(x=>x.variantId)).size!==items.length||
     prices?.source!=='shopify_storefront_cart_line_cost'||
     prices.subtotal_cents!==r.subtotal_cents||
     !Array.isArray(prices.items)||prices.items.length!==items.length||
     new Set(prices.items.map(x=>x.variantId)).size!==prices.items.length||
     prices.items.some(x=>!variant(x.variantId)||!Number.isSafeInteger(x.quantity)||x.quantity<1||
       !cents(x.unit_price_cents)||!cents(x.subtotal_cents)||
       x.unit_price_cents*x.quantity!==x.subtotal_cents||
       !items.some(y=>y.variantId===x.variantId&&y.quantity===x.quantity))||
     prices.items.reduce((n,x)=>n+x.subtotal_cents,0)!==r.subtotal_cents)
    return {ok:false,reason:'ORDER_ITEM_PRICE_EVIDENCE_UNVERIFIED'};
  const ships=r.selected_shipping;
  if(!Array.isArray(ships)||!ships.length||ships.length>10||
     ships.some(x=>!title(x.title)||!cents(x.price_cents))||
     ships.reduce((n,x)=>n+x.price_cents,0)!==r.shipping_cents)
    return {ok:false,reason:'ORDER_SHIPPING_EVIDENCE_UNVERIFIED'};
  const tax=r.tax_line_snapshot;
  if(r.tax_cents>0&&(tax?.source!=='shopify_admin_draft_calculate'||
     !Array.isArray(tax.lines)||!tax.lines.length||tax.lines.length>20||
     tax.lines.some(x=>!title(x.title)||!/^(0(?:\.\d{1,6})?|1(?:\.0{1,6})?)$/.test(String(x.rate))||
       !cents(x.amount_cents))||tax.lines.reduce((n,x)=>n+x.amount_cents,0)!==r.tax_cents))
    return {ok:false,reason:'ORDER_TAX_EVIDENCE_UNVERIFIED'};
  const discount=r.discount_snapshot;
  if(r.discount_cents>0&&(discount?.source!=='shopify_storefront_cart_code_allocation'||
     discount.type!=='one_fixed_item_discount'||!/^[A-Za-z0-9_-]{1,100}$/.test(discount.code||'')||
     discount.amount_cents!==r.discount_cents||r.discount_cents>r.subtotal_cents||
     items.length!==1||items[0].variantId!==discount.variant_id))
    return {ok:false,reason:'ORDER_DISCOUNT_EVIDENCE_UNVERIFIED'};
  return {ok:true};
}
