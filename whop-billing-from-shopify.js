// Map the already authenticated Shopify contact/delivery snapshot to
// Whop's documented create-payment email, billing_address and shipping_address.
// This module does not persist or log PII, and never accepts client-supplied
// billing fields when the immutable Shopify checkout record is available.
import {openCheckoutCustomer} from './checkout-customer.js';
const field=(v,max=250)=>typeof v==='string'&&v.length<=max?v.trim():null;
export async function whopBuyerFromShopifyIntent(env,record){
  if(record?.v!==2||!/^[a-f0-9]{64}$/.test(String(record.quote_hash||''))||
     record.sealed_customer?.version!==1)
    throw Error('BUYER_SNAPSHOT_MISSING');
  const source=await openCheckoutCustomer(
    env,record.quote_hash,record.sealed_customer);
  const email=field(source.email)?.toLowerCase();
  const first=field(source.firstName)||'';
  const last=field(source.lastName);
  const name=[first,last].filter(Boolean).join(' ');
  const address={
    name,line1:field(source.address1),line2:field(source.address2)||'',
    city:field(source.city),state:field(source.provinceCode,2),
    postal_code:field(source.zip,10),country:'US'
  };
  if(!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||
     !name||!address.line1||!address.city||
     !/^[A-Z]{2}$/.test(address.state||'')||
     !/^\d{5}(?:-\d{4})?$/.test(address.postal_code||''))
    throw Error('BUYER_SNAPSHOT_INVALID');
  let billing={...address};
  if(source.billingSameAsShipping===false){
    billing={name:field(source.billingName),line1:field(source.billingAddress1),
      line2:field(source.billingAddress2)||'',city:field(source.billingCity),
      state:field(source.billingProvinceCode,2),
      postal_code:field(source.billingZip,10),country:'US'};
    if(!billing.name||!billing.line1||!billing.city||
       !/^[A-Z]{2}$/.test(billing.state||'')||
       !/^\\d{5}(?:-\\d{4})?$/.test(billing.postal_code||''))
      throw Error('BILLING_SNAPSHOT_INVALID');
  }
  return {email,billing_address:billing,shipping_address:{...address}};
}
