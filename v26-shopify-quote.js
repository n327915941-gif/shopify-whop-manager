import {v59VerifyShopifyCartLineCosts} from './v59-shopify-line-cost.js';
import {v60CartTotalResidual} from './v60-cart-total-residual.js';
import {v61VerifyDeliveryDiscounts} from './v61-shipping-discount.js';
import {v62ReconcileNetShippingQuote} from './v62-net-shipping-reconciliation.js';
import {v63VerifyCartCompleteness} from './v63-cart-completeness.js';
import {v64ShopifyQuoteGate} from './v64-shopify-quote-gate.js';
import {v65VerifyDiscountApplications} from './v65-discount-application-crosscheck.js';
// Shopify Storefront Cart quotes for V26 (no Whop charge, no Shopify order).
// Uses each store's own Storefront token. Never trust browser-supplied totals.
const CART_FIELDS = `fragment V26CartQuote on Cart {
  id
  totalQuantity
  discountCodes { code applicable }
  discountApplications { targetType totalAllocatedAmount { amount currencyCode } }
  cost {
    subtotalAmount { amount currencyCode }
    totalAmount { amount currencyCode }
    totalAmountEstimated
  }
  lines(first: 25) {
    pageInfo { hasNextPage }
    edges { node {
      quantity merchandise { ... on ProductVariant { id } }
      ... on CartLine {
        cost {
          amountPerQuantity { amount currencyCode }
          subtotalAmount { amount currencyCode }
          totalAmount { amount currencyCode }
        }
        discountAllocations(lineLevelOnly: false) {
          discountedAmount { amount currencyCode }
          targetType
        }
      }
    } }
  }
  deliveryGroups(first: 10) {
    edges { node {
      id
      groupType
      deliveryOptions {
        handle title deliveryMethodType
        estimatedCost { amount currencyCode }
      }
      selectedDeliveryOption { handle estimatedCost { amount currencyCode } }
      discountAllocations { discountedAmount { amount currencyCode } targetType }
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
  // Shipping discounts are observed independently from selected delivery
  // options. Keep V26's legacy shipping_cents unmodified for compatibility.
  const shipping_discount_evidence=v61VerifyDeliveryDiscounts(
    groups,chosen.length?chosen:null);
  const line_cost_evidence=v59VerifyShopifyCartLineCosts(cartResult,cart);
  const cart_completeness_evidence=v63VerifyCartCompleteness(cartResult,cart);
  const discount_application_evidence=v65VerifyDiscountApplications(
    cartResult,line_cost_evidence,shipping_discount_evidence);
  const subtotal_cents=moneyUSD(cartResult.cost?.subtotalAmount);
  const total_cents=moneyUSD(cartResult.cost?.totalAmount);
  const estimate=cartResult.cost?.totalAmountEstimated!==false;
  const quote = {
    ready:shipping_complete && !estimate && discount.status!=='invalid_or_inapplicable',
    currency:'USD',subtotal_cents,total_cents,shipping_cents,
    total_estimated:estimate,shipping_complete,
    discount,shipping_groups,
    line_cost_evidence,shipping_discount_evidence,cart_completeness_evidence,
    discount_application_evidence,
    // Tax and discount breakdown can differ; do not infer individual amounts.
    tax_amount_verified:false,discount_amount_verified:false,
    payment_enabled:false
  };
  const enriched={...quote,cart_total_residual:v60CartTotalResidual(quote),
    net_shipping_reconciliation:v62ReconcileNetShippingQuote(quote)};
  const quote_gate=v64ShopifyQuoteGate(enriched);
  // Existing Worker checks result.ready before any Whop metadata trial or
  // signed proof. Keep the quote visible for troubleshooting, but fail closed.
  return {...enriched,ready:quote.ready&&quote_gate.verified,
    quote_integrity_gate:quote_gate};
}
