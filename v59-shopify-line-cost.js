// V59 — observe Shopify Storefront cart line costs without inventing totals.
// Pure parser. A price preview is NOT authority to call Shopify orderCreate.
const cents=m=>{
 if(!m||m.currencyCode!=='USD'||typeof m.amount!=='string'||
    !/^\d{1,10}(?:\.\d{1,2})?$/.test(m.amount))return null;
 const [a,b='']=m.amount.split('.');
 const n=Number(a)*100+Number(b.padEnd(2,'0'));
 return Number.isSafeInteger(n)?n:null;
};
const blocked=(reason,more={})=>({
 version:'v59-shopify-line-cost-verification',verified:false,
 reason,order_creation_allowed:false,automatic_order_sync:false,
 tax_verified:false,discount_allocation_verified:false,
 ...more
});
export function v59VerifyShopifyCartLineCosts(cart,requested){
 const edges=cart?.lines?.edges;
 const desired=requested?.items;
 if(!Array.isArray(edges)||!Array.isArray(desired)||
    edges.length<1||edges.length>25||desired.length<1||desired.length>20)
   return blocked('shopify_cart_line_cost_data_unavailable');
 const expected=new Map();
 for(const r of desired){
  const id=String(r?.variantId??'');
  if(!/^\d{1,20}$/.test(id)||!Number.isSafeInteger(r.quantity)||
     r.quantity<1||r.quantity>99)
    return blocked('requested_cart_invalid');
  expected.set(id,(expected.get(id)||0)+r.quantity);
 }
 const actual=new Map(),priced=new Map();
 for(const edge of edges){
  const line=edge?.node;
  const gid=line?.merchandise?.id;
  const variant=/^gid:\/\/shopify\/ProductVariant\/(\d{1,20})$/.exec(gid||'')?.[1];
  if(!variant||!Number.isSafeInteger(line.quantity)||line.quantity<1)
    return blocked('shopify_line_variant_or_quantity_invalid');
  const unit=cents(line.cost?.amountPerQuantity);
  const subtotal=cents(line.cost?.subtotalAmount);
  const total=cents(line.cost?.totalAmount);
  if(unit===null||subtotal===null||total===null||total>subtotal)
    return blocked('shopify_cart_line_cost_invalid_or_missing');
  const allocated=line.discountAllocations;
  if(!Array.isArray(allocated)||allocated.some(x=>cents(x?.discountedAmount)===null))
    return blocked('shopify_line_discount_allocations_unavailable');
  const discounts=allocated.reduce((n,x)=>n+cents(x.discountedAmount),0);
  if(!Number.isSafeInteger(discounts)||discounts<0||discounts>subtotal)
    return blocked('shopify_line_discount_allocations_invalid');
  actual.set(variant,(actual.get(variant)||0)+line.quantity);
  const old=priced.get(variant)||{quantity:0,subtotal_cents:0,
    total_cents:0,allocated_discount_cents:0};
  priced.set(variant,{
   quantity:old.quantity+line.quantity,
   subtotal_cents:old.subtotal_cents+subtotal,
   total_cents:old.total_cents+total,
   allocated_discount_cents:old.allocated_discount_cents+discounts
  });
 }
 if(expected.size!==actual.size||[...expected].some(([v,n])=>actual.get(v)!==n))
  return blocked('shopify_cart_lines_not_matched');
 const totals=[...priced.values()].reduce((o,v)=>({
  subtotal_cents:o.subtotal_cents+v.subtotal_cents,
  total_cents:o.total_cents+v.total_cents,
  allocated_discount_cents:o.allocated_discount_cents+v.allocated_discount_cents
 }),{subtotal_cents:0,total_cents:0,allocated_discount_cents:0});
 if(Object.values(totals).some(v=>!Number.isSafeInteger(v)))
  return blocked('shopify_cart_line_money_overflow');
 // Never conclude tax or discount allocation is final. Global cart discounts,
 // tax inclusive pricing, shipping discounts and Shopify Functions affect this.
 return blocked('observed_line_costs_not_order_create_authority',{
  verified:true,line_count:edges.length,variant_count:expected.size,
  line_totals:totals,
  lines:[...priced.entries()].sort(([a],[b])=>a.localeCompare(b))
   .map(([variant_id,values])=>({variant_id,...values}))
 });
}
