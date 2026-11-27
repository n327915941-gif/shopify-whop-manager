// Shared pure order payload builder. No API calls, no authorization and no writes.
const money=n=>({shopMoney:{amount:(n/100).toFixed(2),currencyCode:'USD'}});
export function buildCheckoutOrderPayload({environment,record:r,customer:c,address,billing,verifiedTax,verifiedDiscount,intentId,paymentId}){
  if(environment!=='sandbox'&&environment!=='production')throw Error('ORDER_ENVIRONMENT_REQUIRED');
  const isTest=environment==='sandbox';
    const order={currency:'USD',financialStatus:'PAID',test:isTest,email:c.email,
      sourceName:'whop',sourceIdentifier:intentId,tags:['whop_external',isTest?'sandbox_test':'production','fulfillment_review_required'],
      shippingAddress:address,billingAddress:billing,
      lineItems:r.line_price_snapshot.items.map(x=>({variantId:'gid://shopify/ProductVariant/'+x.variantId,
        quantity:x.quantity,priceSet:money(x.unit_price_cents),requiresShipping:true})),
      taxLines:verifiedTax.map(x=>({title:x.title,rate:String(x.rate),priceSet:money(x.amount_cents)})),
      shippingLines:r.selected_shipping.map(x=>({title:x.title,priceSet:money(x.price_cents)})),
      metafields:[{namespace:'whop_sync',key:'payment_id',type:'single_line_text_field',value:paymentId}],
      transactions:[{kind:'SALE',status:'SUCCESS',gateway:'Whop',test:isTest,amountSet:money(r.total_cents)}]};
    if(verifiedDiscount)order.discountCode={itemFixedDiscountCode:{
      code:verifiedDiscount.code,amountSet:money(verifiedDiscount.amount_cents)}};
  return order;
}
