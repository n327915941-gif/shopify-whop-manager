// Offline, redacted preparation of an externally paid Shopify order.
// The v2 Shopify intent is immutable: do not infer missing prices, shipping,
// taxes, discounts, customer data, or payment provider confirmation.
import {openCheckoutCustomer} from './checkout-customer.js';
import {inspectSandboxShopifyOrderReadiness} from './sandbox-shopify-order-readiness.js';

const id=v=>/^\d{1,20}$/.test(String(v||''));
const text=v=>typeof v==='string'&&v.trim().length>0&&v.length<=250;
const amount=v=>Number.isSafeInteger(v)&&v>=0&&v<=100000000;
const fail=(reason,blockers=[])=>({
  ok:false,read_only:true,reason,blockers,
  source:'shopify_checkout_v2',order_creation_allowed:false,
  shopify_order_created:false,automatic_order_sync:false
});
export async function prepareSandboxPaidOrderEvidence(env,{
  record,receiptEvidence,storeId,profile
}){
  const baseline=inspectSandboxShopifyOrderReadiness({record,receiptEvidence});
  if(record?.v!==2||record.store!==storeId||
     record.profile!==profile||!/^([a-f0-9]{64})$/.test(String(record.quote_hash||''))||
     record.state!=='variant_payment_verified'||
     !/^pay_[A-Za-z0-9]{1,100}$/.test(String(record.payment_id||''))||
     record.payment_amount_cents!==record.total_cents)
    return fail('PAID_ORDER_EVIDENCE_IDENTITY_NOT_VERIFIED',baseline.blockers);
  let customer;
  try{
    customer=await openCheckoutCustomer(env,record.quote_hash,
      record.sealed_customer);
  }catch{
    return fail('ENCRYPTED_CUSTOMER_CANNOT_BE_AUTHENTICATED',baseline.blockers);
  }
  // Never return the cleartext PII in an admin diagnostic response.
  const addressVerified=text(customer.email)&&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)&&
    text(customer.lastName)&&text(customer.address1)&&text(customer.city)&&
    /^[A-Z]{2}$/.test(String(customer.provinceCode||''))&&
    /^\d{5}(?:-\d{4})?$/.test(String(customer.zip||''))&&
    (!customer.firstName||customer.firstName.length<=250)&&
    (!customer.phone||customer.phone.length<=30);
  if(!addressVerified)return fail('DECRYPTED_CUSTOMER_INVALID',baseline.blockers);
  // An optional alternate billing address is authenticated inside the same
  // sealed checkout snapshot. Never disclose or derive it from the shipping
  // address when the buyer explicitly chose a different address.
  const billingVerified=customer.billingSameAsShipping!==false || (
    text(customer.billingName)&&text(customer.billingAddress1)&&
    text(customer.billingCity)&&
    /^[A-Z]{2}$/.test(String(customer.billingProvinceCode||''))&&
    /^\\d{5}(?:-\\d{4})?$/.test(String(customer.billingZip||''))&&
    (!customer.billingAddress2||customer.billingAddress2.length<=250)
  );
  if(!billingVerified)return fail('DECRYPTED_BILLING_ADDRESS_INVALID',
    [...baseline.blockers,'BILLING_ADDRESS_VERIFICATION_FAILED']);

  const prices=record.line_price_snapshot;
  const lines=prices?.items;
  const items=record.items;
  const pricesVerified=prices?.source==='shopify_storefront_cart_line_cost'&&
    Array.isArray(lines)&&Array.isArray(items)&&lines.length===items.length&&
    items.length>0&&items.length<=25&&
    lines.every(line=>id(line.variantId)&&
      Number.isSafeInteger(line.quantity)&&line.quantity>0&&
      amount(line.unit_price_cents)&&amount(line.subtotal_cents)&&
      line.quantity*line.unit_price_cents===line.subtotal_cents&&
      items.some(x=>x.variantId===line.variantId&&x.quantity===line.quantity))&&
    new Set(lines.map(x=>x.variantId)).size===lines.length&&
    lines.reduce((n,line)=>n+line.subtotal_cents,0)===
      record.subtotal_cents;
  const shipments=record.selected_shipping;
  const shippingVerified=Array.isArray(shipments)&&shipments.length>0&&
    shipments.length<=10&&shipments.every(s=>text(s.title)&&amount(s.price_cents))&&
    shipments.reduce((n,s)=>n+s.price_cents,0)===record.shipping_cents;
  const zeroTax=record.tax_cents===0,zeroDiscount=record.discount_cents===0;
  const totalVerified=[record.subtotal_cents,record.shipping_cents,
    record.tax_cents,record.discount_cents,record.total_cents].every(amount)&&
    record.subtotal_cents+record.shipping_cents+record.tax_cents-
      record.discount_cents===record.total_cents&&
    record.currency==='USD';
  const paymentVerified=receiptEvidence?.ok===true&&
    receiptEvidence.payment_id===record.payment_id&&
    receiptEvidence.intent_id==='ci_'+record.quote_hash.slice(0,56)&&
    receiptEvidence.amount_cents===record.total_cents&&
    receiptEvidence.variant_id===record.variant_id;
  const blockers=baseline.blockers.filter(x=>x!==
    'CUSTOMER_DELIVERY_DATA_NOT_INDEPENDENTLY_VALIDATED'&&
    !(pricesVerified&&x==='VERIFIED_UNIT_PRICE_SNAPSHOT_REQUIRED'));
  if(!pricesVerified&&!blockers.includes('VERIFIED_UNIT_PRICE_SNAPSHOT_REQUIRED'))
    blockers.push('VERIFIED_UNIT_PRICE_SNAPSHOT_REQUIRED');
  if(!shippingVerified&&!blockers.includes('SHOPIFY_SHIPPING_BREAKDOWN_UNVERIFIED'))
    blockers.push('SHOPIFY_SHIPPING_BREAKDOWN_UNVERIFIED');
  if(!zeroTax&&!blockers.includes('VERIFIED_TAX_RATE_LINE_BREAKDOWN_REQUIRED'))
    blockers.push('VERIFIED_TAX_RATE_LINE_BREAKDOWN_REQUIRED');
  if(!zeroDiscount&&!blockers.includes('VERIFIED_DISCOUNT_ALLOCATION_REQUIRED'))
    blockers.push('VERIFIED_DISCOUNT_ALLOCATION_REQUIRED');
  if(!paymentVerified)blockers.push('PAYMENT_RECEIPT_IDENTITY_NOT_VERIFIED');
  if(!totalVerified)blockers.push('TOTAL_EQUATION_UNVERIFIED');
  // This is only a normalized, PII-free financial preview: it is NOT a
  // Shopify Admin API orderCreate payload and does not authorize a write.
  return {
    ok:false,read_only:true,source:'shopify_checkout_v2',
    order_creation_allowed:false,shopify_order_created:false,
    automatic_order_sync:false,customer_decrypted_and_validated:true,
    billing_address_decrypted_and_validated:billingVerified,
    billing_same_as_shipping:customer.billingSameAsShipping!==false,
    item_price_evidence_verified:pricesVerified,
    shipping_breakdown_verified:shippingVerified,
    zero_tax_verified:zeroTax,zero_discount_verified:zeroDiscount,
    payment_receipt_verified:paymentVerified,total_equation_verified:totalVerified,
    amount_cents:totalVerified?record.total_cents:null,
    item_count:Array.isArray(items)?items.length:0,
    financial_preview:pricesVerified&&shippingVerified&&totalVerified?
      {currency:'USD',subtotal_cents:record.subtotal_cents,
       shipping_cents:record.shipping_cents,tax_cents:record.tax_cents,
       discount_cents:record.discount_cents,total_cents:record.total_cents,
       item_prices:lines.map(line=>({
         variant_id:line.variantId,quantity:line.quantity,
         unit_price_cents:line.unit_price_cents,
         subtotal_cents:line.subtotal_cents
       })),
       shipping_lines:shipments.map(s=>({title:s.title,
         amount_cents:s.price_cents}))}:null,
    blockers:[...new Set(blockers)],
    next_requirement:'VERIFY_ORDER_CREATE_SCHEMA_AND_DURABLE_SHOPIFY_ORDER_DEDUP',
    pii_included:false
  };
}
