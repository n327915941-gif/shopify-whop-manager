import assert from 'node:assert/strict';
import {v26ShopifyQuote} from '../v26-shopify-quote.js';
import {updateCredential} from '../v27-secrets.js';
const store={domain:'test-store.myshopify.com'};
const cart={items:[{variantId:'123456789',quantity:1}]};
const user={email:'user@example.org',firstName:'Example',lastName:'Buyer',
 address1:'123 Elm St',address2:'',city:'Los Angeles',
 provinceCode:'CA',zip:'90001',phone:'',discountCode:'SAVE10',
 shippingHandles:['standard']};
function mockShopify({tax='3.00',duty='0.00',discount='2.00',selected='standard',
 missingAllocations=false,total='16.00',estimated=false,fixedCode=false,shippingDiscount=false}={}){
 return async(url,req)=>{
  const {query}=JSON.parse(req.body);
  const group={id:'gid://shopify/CartDeliveryGroup/123',
   deliveryOptions:[{handle:'standard',title:'Standard',deliveryMethodType:'SHIPPING',
    estimatedCost:{amount:'5.00',currencyCode:'USD'}}],
   selectedDeliveryOption:selected?{handle:selected}:null};
  if(!missingAllocations)group.discountAllocations=shippingDiscount?[{discountedAmount:{amount:'1.00',currencyCode:'USD'}}]:[];
  const line={quantity:1,merchandise:{id:'gid://shopify/ProductVariant/123456789'}};
  if(!missingAllocations)line.discountAllocations=[
    {discountedAmount:{amount:discount,currencyCode:'USD'},...(fixedCode?{__typename:'CartCodeDiscountAllocation',code:'SAVE10',sourceDiscountApplication:{value:{amount:discount,currencyCode:'USD'}}}:{})}];
  const node={id:'gid://shopify/Cart/123',totalQuantity:1,
   discountCodes:[{code:'SAVE10',applicable:true}],
   cost:{subtotalAmount:{amount:'10.00',currencyCode:'USD'},
    totalAmount:{amount:total,currencyCode:'USD'},
    totalAmountEstimated:estimated,
    totalTaxAmount:tax===null?null:{amount:tax,currencyCode:'USD'},
    totalTaxAmountEstimated:tax===null,
    totalDutyAmount:{amount:duty,currencyCode:'USD'},
    totalDutyAmountEstimated:false},
   lines:{edges:[{node:line}]},deliveryGroups:{edges:[{node:group}]}};
  return Response.json({data:query.includes('V26SelectShipping')?
    {cartSelectedDeliveryOptionsUpdate:{cart:node,userErrors:[]}}:
    {cartCreate:{cart:node,userErrors:[]}}});
 };
}
const verified=await v26ShopifyQuote(store,cart,user,mockShopify());
assert.equal(verified.ready,true);
assert.equal(verified.tax_cents,300);
assert.equal(verified.shipping_cents,500);
assert.equal(verified.discount_cents,200);
assert.equal(verified.duty_cents,0);
assert.equal(verified.amount_equation_verified,true);
assert.equal(verified.payment_reconciliation_ready,true);
assert.deepEqual(verified.quote_blockers,[]);
const fixed=await v26ShopifyQuote(store,cart,user,mockShopify({fixedCode:true}));
assert.deepEqual(fixed.discount_snapshot,{source:'shopify_storefront_cart_code_allocation',
 type:'one_fixed_item_discount',code:'SAVE10',amount_cents:200,variant_id:'123456789'});
assert.equal(verified.discount_snapshot,null);
const shippingPromo=await v26ShopifyQuote(store,cart,user,mockShopify({fixedCode:true,shippingDiscount:true,total:'15.00'}));
assert.equal(shippingPromo.discount_snapshot,null);
const estimateOnly=await v26ShopifyQuote(store,cart,user,mockShopify({estimated:true}));
assert.equal(estimateOnly.total_estimated,true);
assert.equal(estimateOnly.payment_reconciliation_ready,false);
assert.deepEqual(estimateOnly.quote_blockers,['SHOPIFY_TOTAL_ESTIMATED']);
assert.equal(estimateOnly.quote_diagnostics.shipping_selected,true);
assert.equal(estimateOnly.quote_diagnostics.tax_verified,true);
assert.equal(estimateOnly.quote_diagnostics.equation_verified,true);
const unknownTax=await v26ShopifyQuote(store,cart,user,mockShopify({tax:null}));
assert.equal(unknownTax.payment_reconciliation_ready,false);
assert.equal(unknownTax.tax_amount_verified,false);
assert.ok(unknownTax.quote_blockers.includes('SHOPIFY_TAX_UNVERIFIED'));
const missing=await v26ShopifyQuote(store,cart,user,
 mockShopify({missingAllocations:true}));
assert.equal(missing.payment_reconciliation_ready,false);
assert.equal(missing.discount_amount_verified,false);
assert.ok(missing.quote_blockers.includes('SHOPIFY_DISCOUNTS_UNVERIFIED'));
const mismatch=await v26ShopifyQuote(store,cart,user,mockShopify({total:'19.00'}));
assert.equal(mismatch.payment_reconciliation_ready,false);
assert.equal(mismatch.amount_equation_verified,false);
assert.ok(mismatch.quote_blockers.includes('CART_AMOUNT_EQUATION_MISMATCH'));
const badCents=await v26ShopifyQuote(store,cart,user,mockShopify({discount:'3.00'}));
assert.equal(badCents.payment_reconciliation_ready,false);
const env={CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),
 CLOUDFLARE_MANAGEMENT_TOKEN:'test-long-token-123456789012345678901234',
 SHOPIFY_STORES:JSON.stringify({store_01:{domain:store.domain,
  client_id:'client',client_secret:'private',enabled:true,
  whop_profile:'whop_01'}}),
 WHOP_ACCOUNTS:JSON.stringify({whop_01:{enabled:true,account_id:'biz_ABC123',
  product_id:'prod_ABC123',api_key:'api-secret',webhook_secret:'webhook-secret'}})};
const patch=x=>({kind:'shopify',id:'store_01',confirm:'store_01',
 patch:{variant_mapping:x}});
let captured;
const fetcher=async(url,opts)=>{
 if(opts.method==='GET')return Response.json({success:true,result:{bindings:[
  {name:'SHOPIFY_STORES',type:'plain_text',text:env.SHOPIFY_STORES},
  {name:'WHOP_ACCOUNTS',type:'secret_text'},
  {name:'ADMIN_TOKEN',type:'secret_text'}
 ]}});
 const form=JSON.parse(await opts.body.get('settings').text());
 assert.equal(form.bindings.find(x=>x.name==='WHOP_ACCOUNTS').type,'inherit');
 captured={text:form.bindings.find(x=>x.name==='SHOPIFY_STORES').text};
 return Response.json({success:true});
};
let result=await updateCredential(env,patch({
 plan_ABC123:'12345678901234'}),fetcher);
assert.equal(result.status,200);
const fields=JSON.parse(captured.text);
assert.equal(fields.store_01.variant_mapping.plan_ABC123,'12345678901234');
assert.equal(fields.store_01.client_secret,'private');
assert.doesNotMatch(JSON.stringify(result),/api-secret|private|12345678901234/);
for(const bad of [{bad:'123'}, {'plan_ABC123':'gid://shopify/ProductVariant/1'},
 {'plan_ABC123':12}, ['one'], null]){
 const denied=await updateCredential(env,patch(bad),fetcher);
 assert.equal(denied.status,400);
}
console.log('PASS: shipping/tax/discount allocations exact cents; safe JSON Whop-to-Shopify variant mapping');
