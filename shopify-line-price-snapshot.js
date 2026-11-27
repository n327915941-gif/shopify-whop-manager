// Pure extraction of independent Storefront CartLine per-unit prices.
// Never infer a line price from an aggregate subtotal or user cart claims.
const moneyUSD=money=>{
  if(money?.currencyCode!=='USD')return null;
  const raw=String(money.amount??'');
  if(!/^(0|[1-9]\d{0,9})(?:\.\d{1,2})?$/.test(raw))return null;
  const [whole,fraction='']=raw.split('.');
  const cents=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  return Number.isSafeInteger(cents)&&cents>=0?cents:null;
};
export function snapshotShopifyCartLinePrices(cart,requested,subtotalCents){
  if(!Number.isSafeInteger(subtotalCents)||subtotalCents<0||
     !Array.isArray(cart?.lines?.edges)||!Array.isArray(requested)||
     requested.length<1||requested.length>25)
    return null;
  const expected=new Map();
  for(const row of requested){
    const id=String(row.variantId||'');
    if(!/^\d+$/.test(id)||!Number.isSafeInteger(row.quantity)||
       row.quantity<=0||expected.has(id))return null;
    expected.set(id,row.quantity);
  }
  let sum=0;
  const rows=[];
  for(const edge of cart.lines.edges){
    const node=edge?.node;
    const variant=String(node?.merchandise?.id||'')
      .replace('gid://shopify/ProductVariant/','');
    if(!expected.has(variant)||rows.some(x=>x.variantId===variant)||
       node.quantity!==expected.get(variant))return null;
    const unit=moneyUSD(node?.cost?.amountPerQuantity);
    const lineSubtotal=moneyUSD(node?.cost?.subtotalAmount);
    if(unit===null||lineSubtotal===null||
       unit*node.quantity!==lineSubtotal||
       !Number.isSafeInteger(unit*node.quantity))return null;
    sum+=lineSubtotal;
    if(!Number.isSafeInteger(sum))return null;
    rows.push({variantId:variant,quantity:node.quantity,
      unit_price_cents:unit,subtotal_cents:lineSubtotal});
  }
  if(rows.length!==expected.size||sum!==subtotalCents)return null;
  rows.sort((a,b)=>a.variantId.localeCompare(b.variantId));
  return {source:'shopify_storefront_cart_line_cost',
    subtotal_cents:sum,items:rows};
}
