import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {sealCheckoutCustomer} from '../checkout-customer.js';
import {createSandboxShopifyTestOrder as run} from '../sandbox-shopify-order-execute.js';
globalThis.crypto??=webcrypto;
const hash='a'.repeat(64),intentId='ci_'+hash.slice(0,56),paymentId='pay_Test',storeId='store_01';
const env={ADMIN_TOKEN:'long-test-admin-token-123456789012345',WHOP_SANDBOX_ORDER_WRITE_ENABLED:'true'};
const store={enabled:true,whop_embed_test_enabled:true,whop_sandbox_order_write_enabled:true,whop_profile:'sandbox',domain:'example.myshopify.com',client_id:'id',client_secret:'secret'};
const profile={enabled:true,sandbox:true,account_id:'biz_Test',product_id:'prod_Test',api_key:'test'};
const customer={email:'buyer@example.com',firstName:'Buyer',lastName:'Test',address1:'100 Example Road',city:'Columbus',provinceCode:'OH',zip:'43215'};
const record={v:2,store:storeId,profile:'sandbox',quote_hash:hash,state:'variant_payment_verified',
  currency:'USD',subtotal_cents:5699,shipping_cents:1500,tax_cents:0,discount_cents:0,total_cents:7199,
  items:[{variantId:'123',quantity:1}],selected_shipping:[{title:'Express',price_cents:1500}],
  line_price_snapshot:{source:'shopify_storefront_cart_line_cost',subtotal_cents:5699,
    items:[{variantId:'123',quantity:1,unit_price_cents:5699,subtotal_cents:5699}]},
  variant_id:'plan_Test',variant_amount_cents:7199,payment_id:paymentId,payment_variant_id:'plan_Test',
  payment_amount_cents:7199,sealed_customer:await sealCheckoutCustomer(env,hash,customer)};
const metadata={shopify_intent_id:intentId,shopify_store_id:storeId,shopify_quote_digest:hash,
  shopify_total_cents:'7199',shopify_currency:'USD'};
const variant={id:'plan_Test',account:{id:'biz_Test'},product:{id:'prod_Test'},billing_type:'one_time',currency:'usd',initial_price:71.99,metadata};
const payment={id:paymentId,account_id:'biz_Test',product_id:'prod_Test',variant_id:'plan_Test',status:'paid',substatus:'succeeded',paid_at:'2026-11-27T00:00:00Z',
  presentment_total:{amount:'71.99',currency:'usd'},presentment_refunded_amount:{amount:'0.00',currency:'usd'},refunded_at:null,auto_refunded:false};
const orderId='gid://shopify/Order/123';
function fixture({recordOverride={},badReadback=false,badTaxReadback=false,badItemsReadback=false,failCreate=false,casConflict=false,expectedBilling=null}={}){
  let ledger={...record,...recordOverride},digest='d0',writes=0,creates=0,calls=0;
  const fetcher=async(url,opt={})=>{
    calls++;
    if(url.endsWith('/oauth/access_token'))return Response.json({access_token:'token'});
    if(url.endsWith('/variants/plan_Test'))return Response.json({...variant,initial_price:ledger.total_cents/100,metadata:{...metadata,shopify_total_cents:String(ledger.total_cents)}});
    if(url.endsWith('/payments/pay_Test'))return Response.json({...payment,presentment_total:{amount:(ledger.total_cents/100).toFixed(2),currency:'usd'}});
    if(!url.endsWith('/graphql.json'))throw Error('unexpected');
    const {query,variables}=JSON.parse(opt.body);
    if(query.includes('shop{id currencyCode'))return Response.json({data:{shop:{id:'gid://shopify/Shop/1',currencyCode:'USD',metafield:{value:JSON.stringify(ledger),compareDigest:digest}}}});
    if(query.includes('metafieldsSet')){
      if(casConflict)return Response.json({data:{metafieldsSet:{metafields:[],userErrors:[{code:'STALE_OBJECT'}]}}});
      assert.equal(variables.m[0].compareDigest,digest);
      ledger=JSON.parse(variables.m[0].value);writes++;digest='d'+writes;
      return Response.json({data:{metafieldsSet:{metafields:[{id:'gid://shopify/Metafield/1',compareDigest:digest}],userErrors:[]}}});
    }
    if(query.includes('orderCreate')){
      creates++;
      assert.equal(ledger.state,'order_create_preparing');
      assert.equal(variables.order.test,true);
      assert.equal(variables.options.inventoryBehaviour,'BYPASS');
      assert.equal(variables.options.sendReceipt,false);
      assert.equal(variables.order.transactions[0].amountSet.shopMoney.amount,(ledger.total_cents/100).toFixed(2));
      assert.equal(variables.order.shippingLines[0].priceSet.shopMoney.amount,'15.00');
      if(ledger.tax_cents)assert.deepEqual(variables.order.taxLines,[{title:'Ohio sales tax',rate:'0.05',priceSet:{shopMoney:{amount:'1.00',currencyCode:'USD'}}}]);
      if(ledger.discount_cents)assert.deepEqual(variables.order.discountCode,{itemFixedDiscountCode:{
        code:'SAVE5',amountSet:{shopMoney:{amount:'5.00',currencyCode:'USD'}}}});
      assert.deepEqual(variables.order.lineItems.map(x=>({variantId:x.variantId,quantity:x.quantity,amount:x.priceSet.shopMoney.amount})),
        ledger.line_price_snapshot.items.map(x=>({variantId:'gid://shopify/ProductVariant/'+x.variantId,quantity:x.quantity,amount:(x.unit_price_cents/100).toFixed(2)})));
      if(expectedBilling){
        assert.equal(variables.order.billingAddress.address1,expectedBilling);
        assert.equal(variables.order.shippingAddress.address1,'100 Example Road');
        assert.notEqual(variables.order.billingAddress.address1,variables.order.shippingAddress.address1);
      }
      if(failCreate)return new Response('',{status:500});
      return Response.json({data:{orderCreate:{order:{id:orderId},userErrors:[]}}});
    }
    if(query.includes('order(id:'))return Response.json({data:{order:{id:orderId,test:true,displayFinancialStatus:'PAID',
      totalPriceSet:{shopMoney:{amount:badReadback?'999.99':(ledger.total_cents/100).toFixed(2),currencyCode:'USD'}},
      totalTaxSet:{shopMoney:{amount:badTaxReadback?'9.99':(ledger.tax_cents/100).toFixed(2),currencyCode:'USD'}},
      totalDiscountsSet:{shopMoney:{amount:(ledger.discount_cents/100).toFixed(2),currencyCode:'USD'}},
      totalShippingPriceSet:{shopMoney:{amount:(ledger.shipping_cents/100).toFixed(2),currencyCode:'USD'}},
      lineItems:{nodes:ledger.line_price_snapshot.items.map((x,i)=>({variant:{id:'gid://shopify/ProductVariant/'+x.variantId},quantity:badItemsReadback&&i===0?x.quantity+1:x.quantity,
        originalUnitPriceSet:{shopMoney:{amount:(x.unit_price_cents/100).toFixed(2),currencyCode:'USD'}}}))},
      metafield:{value:paymentId}}}});
    throw Error('unexpected query');
  };
  return {fetcher,stats:()=>({ledger,writes,creates,calls})};
}
const args={env,storeId,store,profile,intentId,paymentId};
const ok=fixture();
assert.equal((await run(args,ok.fetcher)).ok,true);
assert.equal(ok.stats().ledger.state,'order_created');
assert.equal(ok.stats().creates,1);
assert.equal(ok.stats().writes,2);
assert.equal((await run(args,ok.fetcher)).reused,true);
assert.equal(ok.stats().creates,1);
for(const settings of [{badReadback:true},{badTaxReadback:true},{badItemsReadback:true},{failCreate:true},{casConflict:true}]){
  const f=fixture(settings);
  assert.equal((await run(args,f.fetcher)).ok,false);
  const before=f.stats().creates;
  if(!settings.casConflict)assert.equal(f.stats().ledger.state,'order_create_preparing');
  assert.equal((await run(args,f.fetcher)).ok,false);
  assert.equal(f.stats().creates,before);
}
const taxed=fixture({recordOverride:{tax_cents:100}});
assert.equal((await run(args,taxed.fetcher)).ok,false);
assert.equal(taxed.stats().creates,0);
const verifiedTax=fixture({recordOverride:{tax_cents:100,total_cents:7299,
  variant_amount_cents:7299,payment_amount_cents:7299,
  tax_line_snapshot:{source:'shopify_admin_draft_calculate',lines:[
    {title:'Ohio sales tax',rate:'0.05',amount_cents:100}]}}});
assert.equal((await run(args,verifiedTax.fetcher)).ok,true);
assert.equal(verifiedTax.stats().creates,1);
const invalidTax=fixture({recordOverride:{tax_cents:100,total_cents:7299,
  variant_amount_cents:7299,payment_amount_cents:7299,
  tax_line_snapshot:{source:'shopify_admin_draft_calculate',lines:[
    {title:'Ohio sales tax',rate:'0.05',amount_cents:99}]}}});
assert.equal((await run(args,invalidTax.fetcher)).ok,false);
assert.equal(invalidTax.stats().creates,0);
const discountRecord={discount_cents:500,total_cents:6699,
  variant_amount_cents:6699,payment_amount_cents:6699};
const fixed=fixture({recordOverride:{...discountRecord,discount_snapshot:{
  source:'shopify_storefront_cart_code_allocation',type:'one_fixed_item_discount',
  code:'SAVE5',amount_cents:500,variant_id:'123'}}});
assert.equal((await run(args,fixed.fetcher)).ok,true);
assert.equal(fixed.stats().creates,1);
const unsupported=fixture({recordOverride:discountRecord});
assert.equal((await run(args,unsupported.fetcher)).ok,false);
assert.equal(unsupported.stats().creates,0);
const both=fixture({recordOverride:{discount_cents:500,tax_cents:100,total_cents:6799,
  variant_amount_cents:6799,payment_amount_cents:6799,
  tax_line_snapshot:{source:'shopify_admin_draft_calculate',lines:[
    {title:'Ohio sales tax',rate:'0.05',amount_cents:100}]},
  discount_snapshot:{source:'shopify_storefront_cart_code_allocation',type:'one_fixed_item_discount',
    code:'SAVE5',amount_cents:500,variant_id:'123'}}});
assert.equal((await run(args,both.fetcher)).ok,true);
assert.equal(both.stats().creates,1);
const multiItems=[{variantId:'123',quantity:2},{variantId:'456',quantity:1}];
const multi=fixture({recordOverride:{items:multiItems,subtotal_cents:13898,total_cents:15398,
  variant_amount_cents:15398,payment_amount_cents:15398,
  line_price_snapshot:{source:'shopify_storefront_cart_line_cost',subtotal_cents:13898,items:[
    {variantId:'123',quantity:2,unit_price_cents:5699,subtotal_cents:11398},
    {variantId:'456',quantity:1,unit_price_cents:2500,subtotal_cents:2500}]}}});
assert.equal((await run(args,multi.fetcher)).ok,true);
assert.equal(multi.stats().creates,1);
assert.equal((await run(args,multi.fetcher)).reused,true);
assert.equal(multi.stats().creates,1);
const alternate=fixture({expectedBilling:'200 Billing Road',recordOverride:{
  sealed_customer:await sealCheckoutCustomer(env,hash,{...customer,billingSameAsShipping:false,
    billingName:'Sandbox Payer',billingAddress1:'200 Billing Road',billingAddress2:'',
    billingCity:'Cleveland',billingProvinceCode:'OH',billingZip:'44101'})}});
assert.equal((await run(args,alternate.fetcher)).ok,true);
assert.equal(alternate.stats().creates,1);
const disabled=fixture();
assert.equal((await run({...args,env:{}},disabled.fetcher)).ok,false);
assert.equal(disabled.stats().calls,0);
console.log('PASS Sandbox Shopify test order: fresh receipt, exact total, CAS, one create, independent readback, fail closed');

 // A merchant changing account bindings must not turn a test order into a live order.
 for(const mode of [false,undefined]){
   const isolated=fixture();
   const result=await run({...args,profile:{...profile,sandbox:mode}},isolated.fetcher);
   assert.equal(result.ok,false);
   assert.equal(result.shopify_order_created,false);
   assert.equal(isolated.stats().calls,0);
 }
 console.log('PASS sandbox order writer fails closed for production or ambiguous account mode');
