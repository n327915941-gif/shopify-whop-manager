import assert from 'node:assert/strict';
import {v103DraftQuote} from '../shopify-admin-draft-quote.js';
const store={domain:'example.myshopify.com',client_id:'id',client_secret:'secret'};
const cart={items:[{variantId:'12345',quantity:2}]};
const form={email:'buyer@example.com',firstName:'Jane',lastName:'Doe',
  address1:'123 Main',city:'Salem',provinceCode:'OR',zip:'97303',phone:''};
const quote={shipping_complete:true,shipping_groups:[{selected_handle:'standard',
  options:[{handle:'standard',title:'Standard',price_cents:0}]}],
  discount:{status:'none'},discount_cents:0,
  total_estimated:true,subtotal_cents:22796,total_cents:22796,shipping_cents:0,
  quote_diagnostics:{}};
const money=amount=>({presentmentMoney:{amount,currencyCode:'USD'}});
const response={
 data:{draftOrderCalculate:{userErrors:[],calculatedDraftOrder:{
 presentmentCurrencyCode:'USD',warnings:[],taxesIncluded:false,
 lineItems:[{variant:{id:'gid://shopify/ProductVariant/12345'},quantity:2}],
 totalLineItemsPriceSet:money('227.96'),
 totalShippingPriceSet:money('0.00'),totalTaxSet:money('0.00'),
 totalDiscountsSet:money('0.00'),totalPriceSet:money('227.96')
 }}}};
let calls=0;
const mock=async(url,options)=>{
 calls++;
 if(url.includes('/admin/oauth/access_token'))return Response.json({access_token:'test'});
 assert.equal(options.headers['X-Shopify-Access-Token'],'test');
 const body=JSON.parse(options.body);
 assert.equal(body.variables.input.shippingLine.priceWithCurrency.amount,'0.00');
 assert.equal(body.variables.input.lineItems[0].quantity,2);
 return Response.json(response);
};
const verified=await v103DraftQuote(store,cart,form,quote,mock);
assert.equal(calls,2);
assert.equal(verified.payment_reconciliation_ready,true);
assert.equal(verified.total_estimated,false);
assert.equal(verified.quote_source,'shopify_admin_draft_calculate_sandbox');
assert.equal(verified.tax_cents,0);
const deniedDiscount={...quote,discount_cents:100};
await assert.rejects(()=>v103DraftQuote(store,cart,form,deniedDiscount,mock),/DRAFT_QUOTE_NOT_ELIGIBLE/);
let altered=structuredClone(response);
altered.data.draftOrderCalculate.calculatedDraftOrder.totalPriceSet=money('227.97');
await assert.rejects(()=>v103DraftQuote(store,cart,form,quote,async(url)=>{
 if(url.includes('/oauth/'))return Response.json({access_token:'test'});
 return Response.json(altered);
}),/DRAFT_FINANCIAL_RECONCILIATION_FAILED/);
await assert.rejects(()=>v103DraftQuote(store,cart,form,quote,async(url)=>{
 if(url.includes('/oauth/'))return Response.json({access_token:'test'});
 return Response.json({errors:[{message:'Access denied for draftOrderCalculate. Required access: write_draft_orders'}]});
}),/DRAFT_CALCULATION_REQUIRES_WRITE_DRAFT_ORDERS/);
console.log('PASS: Shopify Admin tax verification is exact and fails closed');
