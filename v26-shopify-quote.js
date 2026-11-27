import {snapshotShopifyCartLinePrices} from './shopify-line-price-snapshot.js';
// Shopify Storefront Cart quotes for V26 (no Whop charge, no Shopify order).
// Uses each store's own Storefront token. Never trust browser-supplied totals.
const CART_FIELDS = `fragment V26CartQuote on Cart {
  id
  totalQuantity
  discountCodes { code applicable }
  cost {
    subtotalAmount { amount currencyCode }
    totalAmount { amount currencyCode }
    totalAmountEstimated
    totalTaxAmount { amount currencyCode }
    totalTaxAmountEstimated
    totalDutyAmount { amount currencyCode }
    totalDutyAmountEstimated
  }
  lines(first: 25) {
    edges { node { quantity merchandise { ... on ProductVariant { id } }
      cost {
        amountPerQuantity { amount currencyCode }
        subtotalAmount { amount currencyCode }
      }
      discountAllocations(lineLevelOnly:false) { discountedAmount { amount currencyCode } __typename ... on CartCodeDiscountAllocation { code sourceDiscountApplication { value { ... on MoneyV2 { amount currencyCode } } } } }
    } }
  }
  deliveryGroups(first: 10) {
    edges { node {
      id
      groupType
      discountAllocations { discountedAmount { amount currencyCode } }
      deliveryOptions {
        handle title deliveryMethodType
        estimatedCost { amount currencyCode }
      }
      selectedDeliveryOption { handle }
    } }
  }
}`;

const CART_CREATE = CART_FIELDS + '\nmutation V26CreateCart($input: CartInput!) { cartCreate(input:$input) { cart { ...V26CartQuote } userErrors { message } } }';
const SHIPPING_SELECT = CART_FIELDS + '\nmutation V26SelectShipping($cartId: ID!, $selectedDeliveryOptions:[CartSelectedDeliveryOptionInput!]!) { cartSelectedDeliveryOptionsUpdate(cartId:$cartId,selectedDeliveryOptions:$selectedDeliveryOptions) { cart { ...V26CartQuote } userErrors { message } } }';

function cents(value) {
  const s = String(value ?? '');
  if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(s)) throw Error('Invalid Shopify monetary value');
  const [whole, fraction=''] = s.split('.');
  const n = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(n)) throw Error('Shopify amount out of range');
  return n;
}
function field(value, size = 120) {
  const s = String(value ?? '').trim();
  if (s.length > size) throw Error('Address field too long');
  return s;
}
function checkAddress(form) {
  if (!form || typeof form !== 'object' || Array.isArray(form)) throw Error('Address required');
  const email = field(form.email, 200);
  const lastName = field(form.lastName, 100);
  const firstName = field(form.firstName, 100);
  const address1 = field(form.address1, 150);
  const address2 = field(form.address2, 150);
  const city = field(form.city, 100);
  const provinceCode = field(form.provinceCode, 3).toUpperCase();
  const zip = field(form.zip, 15);
  const phone = field(form.phone, 25);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !lastName || !address1 ||
      !city || !/^[A-Z]{2}$/.test(provinceCode) || !/^[A-Za-z0-9 -]{3,15}$/.test(zip))
    throw Error('Complete contact and delivery address required');
  return {
    email, countryCode:'US',
    address: {firstName,lastName,address1,address2,city,provinceCode,zip,countryCode:'US',phone}
  };
}
async function storefront(store, query, variables, requestFetch = fetch) {
  const response=await requestFetch('https://'+store.domain+'/api/2026-10/graphql.json',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{
      'Content-Type':'application/json',
      ...(typeof store.storefront_access_token==='string' && store.storefront_access_token
        ? {'X-Shopify-Storefront-Access-Token':store.storefront_access_token}
        : {})
    },
    body:JSON.stringify({query,variables})
  });
  if(!response.ok) throw Error('Shopify Storefront quote unavailable ('+response.status+')');
  const j=await response.json();
  if(j.errors?.length) throw Error('Shopify Storefront quote GraphQL error');
  return j.data;
}
function parseCartResult(data,key) {
  const object=data?.[key];
  if (!object?.cart || object.userErrors?.length) throw Error('Shopify cart quote failed');
  const cart=object.cart;
  if (!Array.isArray(cart.deliveryGroups?.edges) || !Array.isArray(cart.lines?.edges))
    throw Error('Shopify cart quote incomplete');
  return cart;
}
function moneyUSD(value) {
  if(value?.currencyCode !== 'USD') throw Error('Only USD quotes supported');
  return cents(value?.amount);
}
function linesMatch(cart,expected) {
  const left=new Map();
  for(const item of expected.items){
    const id='gid://shopify/ProductVariant/'+item.variantId;
    left.set(id,(left.get(id)||0)+item.quantity);
  }
  const right=new Map();
  for(const entry of cart.lines.edges){
    const id=entry.node?.merchandise?.id;
    const n=entry.node?.quantity;
    if(!/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(id || '')||!Number.isSafeInteger(n)) return false;
    right.set(id,(right.get(id)||0)+n);
  }
  return left.size===right.size && [...left].every(([id,n])=>right.get(id)===n);
}
export async function v26ShopifyQuote(store,cart,form,requestFetch=fetch) {
  const identity=checkAddress(form);
  const promo=field(form.discountCode,100);
  if (promo && !/^[A-Za-z0-9_-]{1,100}$/.test(promo)) throw Error('Invalid discount code format');
  const input={
    lines:cart.items.map(item=>({merchandiseId:'gid://shopify/ProductVariant/'+item.variantId,quantity:item.quantity})),
    discountCodes:promo?[promo]:[],
    buyerIdentity:{countryCode:'US',email:identity.email},
    delivery:{addresses:[{address:{deliveryAddress:identity.address},selected:true,oneTimeUse:true}]}
  };
  let cartResult=parseCartResult(await storefront(store,CART_CREATE,{input},requestFetch),'cartCreate');
  if(!linesMatch(cartResult,cart))throw Error('Shopify cart items changed during quote');
  let groups=cartResult.deliveryGroups.edges.map(edge=>edge.node);
  if(groups.length>10)throw Error('Too many shipping groups');
  const chosen=Array.isArray(form.shippingHandles)?form.shippingHandles:[];
  if(chosen.length>10)throw Error('Too many delivery choices');
  if(chosen.length){
    if(groups.length!==chosen.length)throw Error('Shipping groups changed');
    const selected=groups.map((group,i)=>{
      const handle=String(chosen[i]||'');
      if(!group.deliveryOptions.some(opt=>opt.handle===handle))
        throw Error('Selected shipping method not available');
      return {deliveryGroupId:group.id,deliveryOptionHandle:handle};
    });
    cartResult=parseCartResult(await storefront(store,SHIPPING_SELECT,{cartId:cartResult.id,selectedDeliveryOptions:selected},requestFetch),'cartSelectedDeliveryOptionsUpdate');
    groups=cartResult.deliveryGroups.edges.map(edge=>edge.node);
  }
  const promoResult=promo?cartResult.discountCodes?.find(x=>x.code.toLowerCase()===promo.toLowerCase()):null;
  const discount=promo?{status:promoResult?.applicable===true?'applied':'invalid_or_inapplicable',code:promo}:{status:'none'};
  const shipping_groups=groups.map((group,i)=>({
    group_index:i,
    options:group.deliveryOptions.map(option=>({
      handle:option.handle,title:option.title||option.handle,
      type:option.deliveryMethodType,price_cents:moneyUSD(option.estimatedCost)
    })),
    selected_handle:group.selectedDeliveryOption?.handle||null
  }));
  const shipping_complete=groups.length>0 && groups.every(group=>
    !!group.selectedDeliveryOption?.handle && group.deliveryOptions.some(option=>
      option.handle===group.selectedDeliveryOption.handle));
  let shipping_cents=null;
  if(shipping_complete){
    shipping_cents=shipping_groups.reduce((sum,g)=>{
      const opt=g.options.find(o=>o.handle===g.selected_handle);
      return sum+(opt?.price_cents||0);
    },0);
  }
  const subtotal_cents=moneyUSD(cartResult.cost?.subtotalAmount);
  // Optional independently reconciled source pricing evidence for future
  // paid-order preparation. Missing/mismatched prices never fabricate rows.
  const line_price_snapshot=snapshotShopifyCartLinePrices(
    cartResult,cart.items,subtotal_cents
  );
  const total_cents=moneyUSD(cartResult.cost?.totalAmount);
  const estimate=cartResult.cost?.totalAmountEstimated!==false;
  const taxValue=cartResult.cost?.totalTaxAmount;
  const tax_known=taxValue!=null && cartResult.cost?.totalTaxAmountEstimated===false;
  const tax_cents=tax_known?moneyUSD(taxValue):null;
  const dutyValue=cartResult.cost?.totalDutyAmount;
  const duties_known=dutyValue!=null && cartResult.cost?.totalDutyAmountEstimated===false;
  const duty_cents=duties_known?moneyUSD(dutyValue):null;
  const allocations=[...cartResult.lines.edges.map(x=>x.node?.discountAllocations),
    ...groups.map(g=>g.discountAllocations)];
  const allAllocationsKnown=allocations.every(Array.isArray);
  const discounts_cents=allAllocationsKnown?allocations.reduce((sum,arr)=>
    sum+arr.reduce((s,x)=>s+moneyUSD(x.discountedAmount),0),0):null;
  // orderCreate supports a single code, not arbitrary per-line allocation.
  // Restrict this adapter to one variant/one cart line with a genuine fixed
  // amount item code; never turn shipping/automatic/stacked discounts into codes.
  let discount_snapshot=null;
  const onlyLine=cartResult.lines.edges.length===1?cartResult.lines.edges[0].node:null;
  const onlyAllocation=onlyLine?.discountAllocations?.length===1?onlyLine.discountAllocations[0]:null;
  if(discount.status==='applied'&&discounts_cents>0&&discounts_cents<=subtotal_cents&&
     onlyAllocation?.__typename==='CartCodeDiscountAllocation'&&
     typeof onlyAllocation.code==='string'&&onlyAllocation.code.toLowerCase()===promo.toLowerCase()&&
     onlyAllocation.sourceDiscountApplication?.value?.currencyCode==='USD'&&
     groups.every(g=>Array.isArray(g.discountAllocations)&&g.discountAllocations.length===0)&&
     moneyUSD(onlyAllocation.discountedAmount)===discounts_cents){
    discount_snapshot={source:'shopify_storefront_cart_code_allocation',
      type:'one_fixed_item_discount',code:onlyAllocation.code,amount_cents:discounts_cents,
      variant_id:onlyLine.merchandise.id.replace('gid://shopify/ProductVariant/','')};
  }
  const equationValid=tax_cents!==null && duty_cents!==null &&
    discounts_cents!==null && shipping_cents!==null &&
    subtotal_cents+shipping_cents+tax_cents+duty_cents-discounts_cents===total_cents;
  const monetaryBreakdownVerified=!estimate && shipping_complete &&
    equationValid && discount.status!=='invalid_or_inapplicable';
  // Shopify CartCost represents an estimate until Shopify explicitly says otherwise.
  // Report independent blockers so a merchant can diagnose why an otherwise
  // plausible total cannot safely be used as the Whop charge amount.
  const quote_blockers=[];
  if(!shipping_complete) quote_blockers.push('SHIPPING_SELECTION_UNCONFIRMED');
  if(estimate) quote_blockers.push('SHOPIFY_TOTAL_ESTIMATED');
  if(!tax_known) quote_blockers.push('SHOPIFY_TAX_UNVERIFIED');
  if(!duties_known) quote_blockers.push('SHOPIFY_DUTIES_UNVERIFIED');
  if(!allAllocationsKnown) quote_blockers.push('SHOPIFY_DISCOUNTS_UNVERIFIED');
  if(discount.status==='invalid_or_inapplicable') quote_blockers.push('DISCOUNT_NOT_APPLICABLE');
  if(!equationValid && shipping_complete && tax_known && duties_known && allAllocationsKnown)
    quote_blockers.push('CART_AMOUNT_EQUATION_MISMATCH');
  return {
    ready:shipping_complete && !estimate && discount.status!=='invalid_or_inapplicable',
    currency:'USD',subtotal_cents,total_cents,shipping_cents,
    line_price_snapshot,discount_snapshot,
    total_estimated:estimate,shipping_complete,
    quote_blockers,quote_diagnostics:{
      shipping_selected:shipping_complete,
      shopify_total_estimated:estimate,
      tax_verified:tax_known,
      duty_verified:duties_known,
      discounts_verified:allAllocationsKnown,
      equation_verified:equationValid
    },
    discount,shipping_groups,
    tax_cents,discount_cents:discounts_cents,duty_cents,
    tax_amount_verified:tax_known && !estimate,
    discount_amount_verified:allAllocationsKnown && !estimate,
    amount_equation_verified:equationValid,
    payment_reconciliation_ready:monetaryBreakdownVerified,
    payment_enabled:false
  };
}
