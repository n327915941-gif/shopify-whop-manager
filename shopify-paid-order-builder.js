// Pure, OFFLINE adapter for a trusted, already-verified Whop paid receipt
// and an immutable Shopify checkout snapshot. Not wired to orderCreate.
// Never accept direct browser values as evidence or infer missing tax rates.
const asInt=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12;
const id=x=>typeof x==='string'&&/^[0-9]{1,20}$/.test(x);
const safe=x=>typeof x==='string'&&x.length>0&&x.length<=200;
const money=n=>(n/100).toFixed(2);
const bag=n=>({shopMoney:{amount:money(n),currencyCode:'USD'}});
const fail=(code,more={})=>({ok:false,read_only:true,
 order_creation_allowed:false,reason:code,...more});
export function previewWhopPaidShopifyOrder(input){
 if(!input||typeof input!=='object')return fail('missing_evidence');
 const {receipt,checkout}=input;
 if(!receipt||!checkout||receipt.provider!=='Whop'||
   receipt.status!=='paid'||receipt.substatus!=='succeeded'||
   receipt.refunded!==false||receipt.disputed!==false||
   receipt.currency!=='USD'||checkout.currency!=='USD')
   return fail('provider_payment_not_verified');
 if(!safe(receipt.payment_id)||!/^pay_[A-Za-z0-9]{1,100}$/.test(receipt.payment_id)||
   !safe(receipt.account_id)||!safe(checkout.whop_account_id)||
   checkout.whop_account_id!==receipt.account_id||
   !safe(receipt.checkout_id)||receipt.checkout_id!==checkout.checkout_id||
   !safe(checkout.store_id)||!safe(checkout.shop_domain)||
   !/^[a-z0-9-]+\.myshopify\.com$/.test(checkout.shop_domain)||
   checkout.source_verified!==true)
   return fail('cross_provider_checkout_identity_unverified');
 if(!asInt(receipt.charged_cents)||receipt.charged_cents<1||
   !asInt(checkout.total_cents)||
   receipt.charged_cents!==checkout.total_cents)
   return fail('charged_total_mismatch');
 if(checkout.quote_estimated!==false||
   checkout.shipping_verified!==true||
   checkout.tax_verified!==true||
   checkout.discounts_verified!==true||
   checkout.variant_mapping_verified!==true)
   return fail('shopify_checkout_component_unverified');
 if(!Array.isArray(checkout.items)||checkout.items.length<1||
   checkout.items.length>20)return fail('line_items_missing');
 let subtotal=0;
 const rows=[];
 for(const line of checkout.items){
  if(!id(line.variant_id)||!safe(line.title)||
    !Number.isSafeInteger(line.quantity)||line.quantity<1||line.quantity>999||
    !asInt(line.unit_price_cents))return fail('mapped_variant_invalid');
  subtotal+=line.quantity*line.unit_price_cents;
  if(!Number.isSafeInteger(subtotal))return fail('line_total_overflow');
  rows.push({
    variantId:'gid://shopify/ProductVariant/'+line.variant_id,
    title:line.title,quantity:line.quantity,
    priceSet:bag(line.unit_price_cents),
    requiresShipping:true
  });
 }
 if(!asInt(checkout.subtotal_cents)||
    checkout.subtotal_cents!==subtotal)return fail('shopify_subtotal_mismatch');
 if(!Array.isArray(checkout.shipping_lines)||checkout.shipping_lines.length>10)
   return fail('shipping_breakdown_missing');
 let shipping=0;
 const shippingLines=[];
 for(const line of checkout.shipping_lines){
   if(!safe(line.title)||!asInt(line.amount_cents)||
      (line.code!==undefined&&!safe(line.code)))
      return fail('invalid_shipping_method');
   shipping+=line.amount_cents;
   shippingLines.push({title:line.title,
    code:line.code||undefined,source:'shopify_checkout',
    priceSet:bag(line.amount_cents)});
 }
 if(!asInt(checkout.shipping_cents)||checkout.shipping_cents!==shipping)
   return fail('shipping_amount_mismatch');
 if(!Array.isArray(checkout.tax_lines)||checkout.tax_lines.length>20)
   return fail('tax_breakdown_missing');
 let tax=0;
 const taxLines=[];
 for(const line of checkout.tax_lines){
   if(!safe(line.title)||!asInt(line.amount_cents)||
     typeof line.rate!=='string'||!/^(0(?:\.\d{1,6})?|1(?:\.0{1,6})?)$/.test(line.rate))
     return fail('tax_line_invalid');
   tax+=line.amount_cents;
   taxLines.push({title:line.title,rate:line.rate,
    priceSet:bag(line.amount_cents)});
 }
 if(!asInt(checkout.tax_cents)||checkout.tax_cents!==tax)
   return fail('tax_amount_mismatch');
 if(!asInt(checkout.duty_cents)||checkout.duty_cents!==0)
   return fail('duties_not_allocated');
 const discounts=checkout.discounts;
 if(!discounts||!asInt(discounts.amount_cents))
   return fail('discount_breakdown_missing');
 if(discounts.amount_cents>0 && (
   !safe(discounts.code)||!/^[A-Za-z0-9_-]{1,100}$/.test(discounts.code)||
   discounts.type!=='one_fixed_item_discount'))
   return fail('discount_type_not_supported');
 if(subtotal+shipping+tax-discounts.amount_cents!==checkout.total_cents)
   return fail('amount_equation_invalid');
 const a=checkout.shipping_address;
 if(!a||!safe(a.firstName)||!safe(a.lastName)||
   !safe(a.address1)||!safe(a.city)||!safe(a.provinceCode)||
   !safe(a.zip)||a.countryCode!=='US'||
   !safe(checkout.email)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(checkout.email))
   return fail('confirmed_shipping_address_required');
 const billingSame=checkout.billing_same_as_shipping!==false;
 const b=billingSame?a:checkout.billing_address;
 if(!b||!safe(b.firstName)||!safe(b.lastName)||
   !safe(b.address1)||!safe(b.city)||!safe(b.provinceCode)||
   !safe(b.zip)||b.countryCode!=='US')
   return fail('confirmed_billing_address_required');
 const billingAddress={
   firstName:b.firstName,lastName:b.lastName,
   address1:b.address1,address2:b.address2||'',
   city:b.city,provinceCode:b.provinceCode,zip:b.zip,countryCode:'US',
   phone:b.phone||''
 };
 const order={
   currency:'USD',financialStatus:'PAID',
   test:receipt.sandbox===true,
   email:checkout.email,
   sourceName:'whop',
   sourceIdentifier:checkout.checkout_id,
   tags:['whop_external','fulfillment_review_required'],
   lineItems:rows,
   shippingAddress:{
     firstName:a.firstName,lastName:a.lastName,
     address1:a.address1,address2:a.address2||'',
     city:a.city,provinceCode:a.provinceCode,zip:a.zip,countryCode:'US',
     phone:a.phone||''
   },
   billingAddress,shippingLines,taxLines,
   metafields:[{namespace:'whop_sync',key:'payment_id',
    type:'single_line_text_field',value:receipt.payment_id}],
   transactions:[{kind:'SALE',status:'SUCCESS',
     gateway:'Whop',test:receipt.sandbox===true,
     amountSet:bag(receipt.charged_cents)}]
 };
 if(discounts.amount_cents>0)
   order.discountCode={itemFixedDiscountCode:{
    code:discounts.code,amountSet:bag(discounts.amount_cents)}};
 // Preview only. A separate integration must verify the actual shop schema,
 // checkout snapshot signature, persistent dedup lock & order readback.
 return {ok:true,read_only:true,order_creation_allowed:false,
  order,preview_total:money(checkout.total_cents),
  requires_manual_review:true,
  schema_validation_required:true,paid_order_readback_required:true};
}
