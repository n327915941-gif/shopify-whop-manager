async function quoteFetch(requestFetch,url,options){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),15000);
  try{
    const response=await requestFetch(url,{...options,signal:controller.signal});
    const body=await response.text();
    return {ok:response.ok,status:response.status,json:async()=>JSON.parse(body)};
  }finally{clearTimeout(timer);}
}
// Independent Shopify tax calculation for US carts whose Storefront CartCost is estimated.
// Sandbox testing only. Never use this calculation to mark a paid Shopify order.
const MUTATION = `mutation Quote($input:DraftOrderInput!) {
 draftOrderCalculate(input:$input) {
  userErrors { message }
  calculatedDraftOrder {
   presentmentCurrencyCode
   warnings { errorCode }
   taxesIncluded
   discountCodes
   taxLines { title rate priceSet { presentmentMoney { amount currencyCode } } }
   lineItems { variant { id } quantity }
   totalLineItemsPriceSet { presentmentMoney { amount currencyCode } }
   totalShippingPriceSet { presentmentMoney { amount currencyCode } }
   totalTaxSet { presentmentMoney { amount currencyCode } }
   totalDiscountsSet { presentmentMoney { amount currencyCode } }
   totalPriceSet { presentmentMoney { amount currencyCode } }
  }
 }
}`;
const cents = money => {
  if(money?.currencyCode!=='USD'||!/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/.test(String(money.amount)))
    throw Error('DRAFT_CURRENCY_OR_AMOUNT_INVALID');
  const [a,b='']=String(money.amount).split('.');
  const n=Number(a)*100+Number(b.padEnd(2,'0'));
  if(!Number.isSafeInteger(n))throw Error('DRAFT_AMOUNT_OVERFLOW');
  return n;
};
const take=object=>cents(object?.presentmentMoney);
const sameLines=(actual,items)=>{
  if(!Array.isArray(actual))return false;
  const expected=new Map(),observed=new Map();
  for(const item of items)expected.set(String(item.variantId),
    (expected.get(String(item.variantId))||0)+item.quantity);
  for(const line of actual) {
    const id=String(line.variant?.id||'').replace('gid://shopify/ProductVariant/','');
    if(!/^\d+$/.test(id)||!Number.isSafeInteger(line.quantity)||line.quantity<1)return false;
    observed.set(id,(observed.get(id)||0)+line.quantity);
  }
  return expected.size===observed.size && [...expected].every(([id,n])=>observed.get(id)===n);
};
export async function v103DraftQuote(store,cart,form,quote,requestFetch=fetch){
  // Require a single selected shipping group and exact line/amount reconciliation.
  // For a final Storefront quote, require an independent exact match. Never
  // substitute an estimated discounted amount for a confirmed native total.
  const promo=quote.discount_snapshot;
  const noDiscount=quote.discount?.status==='none'&&!form.discountCode&&quote.discount_cents===0;
  const fixedDiscount=quote.total_estimated===false&&quote.discount?.status==='applied'&&
    promo?.source==='shopify_storefront_cart_code_allocation'&&
    promo.type==='one_fixed_item_discount'&&typeof promo.code==='string'&&
    promo.code.toLowerCase()===String(form.discountCode||'').toLowerCase()&&
    promo.amount_cents===quote.discount_cents&&promo.amount_cents>0;
  if(!quote.shipping_complete || quote.shipping_groups?.length!==1 ||
     !(noDiscount||fixedDiscount) ||
     !Array.isArray(cart.items)||!cart.items.length)
    throw Error('DRAFT_QUOTE_NOT_ELIGIBLE');
  const group=quote.shipping_groups[0];
  const shipping=group.options.find(x=>x.handle===group.selected_handle);
  if(!shipping||shipping.price_cents!==quote.shipping_cents)
    throw Error('DRAFT_SHIPPING_MISMATCH');
  const auth=await quoteFetch(requestFetch,'https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!auth.ok)throw Error('DRAFT_SHOPIFY_AUTH_UNAVAILABLE');
  const token=(await auth.json()).access_token;
  if(typeof token!=='string'||!token)throw Error('DRAFT_SHOPIFY_AUTH_UNAVAILABLE');
  const addr={
    firstName:String(form.firstName||''),lastName:String(form.lastName||''),
    address1:String(form.address1||''),address2:String(form.address2||''),
    city:String(form.city||''),provinceCode:String(form.provinceCode||''),
    zip:String(form.zip||''),countryCode:'US',phone:String(form.phone||'')
  };
  const input={
    email:String(form.email||''),shippingAddress:addr,presentmentCurrencyCode:'USD',
    taxExempt:false,acceptAutomaticDiscounts:false,
    ...(fixedDiscount?{discountCodes:[promo.code]}:{}),
    lineItems:cart.items.map(x=>({variantId:'gid://shopify/ProductVariant/'+x.variantId,quantity:x.quantity})),
    shippingLine:{title:String(shipping.title),priceWithCurrency:{
      amount:(shipping.price_cents/100).toFixed(2),currencyCode:'USD'
    }}
  };
  const response=await quoteFetch(requestFetch,'https://'+store.domain+'/admin/api/2026-10/graphql.json',{
    method:'POST',redirect:'manual',
    headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
    body:JSON.stringify({query:MUTATION,variables:{input}})
  });
  if(!response.ok)throw Error('DRAFT_CALCULATION_HTTP_'+response.status);
  const json=await response.json();
  if(json.errors?.length){
    const forbidden=json.errors.some(x=>/access denied|write_draft_orders/i.test(x.message||''));
    throw Error(forbidden?'DRAFT_CALCULATION_REQUIRES_WRITE_DRAFT_ORDERS':'DRAFT_CALCULATION_GRAPHQL_ERROR');
  }
  const payload=json.data?.draftOrderCalculate;
  if(payload?.userErrors?.length||!payload?.calculatedDraftOrder)
    throw Error('DRAFT_CALCULATION_REJECTED');
  const draft=payload.calculatedDraftOrder;
  if(draft.presentmentCurrencyCode!=='USD'||draft.taxesIncluded===true||
     draft.warnings?.length||!sameLines(draft.lineItems,cart.items))
    throw Error('DRAFT_LINE_OR_TAX_STATUS_MISMATCH');
  const subtotal=take(draft.totalLineItemsPriceSet);
  const shippingCents=take(draft.totalShippingPriceSet);
  const tax=take(draft.totalTaxSet);
  const discount=take(draft.totalDiscountsSet);
  const total=take(draft.totalPriceSet);
  if(subtotal!==quote.subtotal_cents||shippingCents!==quote.shipping_cents||
     discount!==quote.discount_cents||total!==subtotal+shippingCents+tax-discount||
     (fixedDiscount&&(!Array.isArray(draft.discountCodes)||draft.discountCodes.length!==1||
       draft.discountCodes[0].toLowerCase()!==promo.code.toLowerCase()))||
     (quote.total_estimated===false&&((quote.tax_cents!=null&&quote.tax_cents!==tax)||quote.total_cents!==total||(quote.duty_cents!=null&&quote.duty_cents!==0))))
    throw Error('DRAFT_FINANCIAL_RECONCILIATION_FAILED');
  const taxLines=Array.isArray(draft.taxLines)?draft.taxLines.map(line=>{
    if(typeof line.title!=='string'||!line.title.trim()||
       !/^(0(?:\.\d{1,6})?|1(?:\.0{1,6})?)$/.test(String(line.rate)))
      throw Error('DRAFT_TAX_LINE_INVALID');
    return {title:line.title,rate:String(line.rate),amount_cents:take(line.priceSet)};
  }):[];
  const taxEvidence=taxLines.reduce((sum,x)=>sum+x.amount_cents,0)===tax?
    {source:'shopify_admin_draft_calculate',lines:taxLines}:null;
  if(tax>0&&!taxEvidence)throw Error('DRAFT_TAX_BREAKDOWN_NOT_RECONCILED');
  return {...quote,
    requires_admin_tax_calculation:false,
    ...(taxEvidence?{tax_line_snapshot:taxEvidence}:{}),
    ready:true,total_cents:total,total_estimated:false,
    tax_cents:tax,duty_cents:0,discount_cents:discount,
    tax_amount_verified:true,discount_amount_verified:true,
    amount_equation_verified:true,payment_reconciliation_ready:true,
    quote_source:'shopify_admin_draft_calculate_sandbox',
    quote_blockers:[],
    quote_diagnostics:{...quote.quote_diagnostics,shopify_total_estimated:quote.total_estimated===true,
      independent_admin_calculation:true,tax_verified:true,duty_verified:true,
      discounts_verified:true,equation_verified:true}
  };
}
