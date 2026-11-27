import assert from 'node:assert/strict';
import {inspectCheckoutVariantPayment} from '../checkout-variant-payment-evidence.js';
import {buildCheckoutOrderPayload} from '../checkout-order-payload.js';
import {previewProductionCheckoutIntent} from '../checkout-intents.js';
import {previewProductionVariant,previewSandboxVariant,verifySandboxVariantResponse} from '../sandbox-variant-preview.js';
const digest='b'.repeat(64),intentId='ci_'+digest.slice(0,56),storeId='store_fixture',paymentId='pay_Fixture';
const profile={enabled:true,sandbox:false,account_id:'biz_Fixture',product_id:'prod_Fixture'};
const metadata={shopify_intent_id:intentId,shopify_store_id:storeId,shopify_quote_digest:digest,shopify_total_cents:'12500',shopify_currency:'USD',shopify_checkout_environment:'production'};
const record={environment:'production',account_id:profile.account_id,product_id:profile.product_id,state:'variant_payment_verified',store:storeId,quote_hash:digest,variant_id:'plan_Fixture',variant_amount_cents:12500,total_cents:12500,payment_id:paymentId,payment_amount_cents:12500,payment_variant_id:'plan_Fixture',line_price_snapshot:{items:[{variantId:'123',quantity:2,unit_price_cents:5000}]},selected_shipping:[{title:'Standard',price_cents:1500}]};
const variant={id:'plan_Fixture',account:{id:profile.account_id},product:{id:profile.product_id},billing_type:'one_time',currency:'usd',initial_price:'125.00',metadata};
const payment={id:paymentId,status:'paid',substatus:'succeeded',paid_at:'2026-11-27T00:00:00Z',account_id:profile.account_id,product_id:profile.product_id,variant_id:variant.id,presentment_total:{amount:'125.00',currency:'USD'},presentment_refunded_amount:{amount:'0.00',currency:'USD'},metadata};
const inspect=(patch={})=>inspectCheckoutVariantPayment({environment:'production',profile,record,variant,payment,intentId,storeId,paymentId,...patch});
const evidence=inspect();
assert.equal(evidence.ok,true);
assert.equal(evidence.safe_to_create_order,false);
assert.equal(evidence.shopify_order_created,false);
for(const patch of [
 {profile:{...profile,sandbox:true}},
 {profile:{...profile,enabled:false}},
 {record:{...record,environment:'sandbox'}},
 {record:{...record,environment:undefined}},
 {record:{...record,account_id:'biz_Other'}},
 {record:{...record,payment_id:'pay_Other'}},
 {variant:{...variant,metadata:{...metadata,shopify_checkout_environment:undefined}}},
 {variant:{...variant,test:true}},
 {payment:{...payment,sandbox:true}},
 {payment:{...payment,status:'pending'}},
 {payment:{...payment,presentment_total:{amount:'124.99',currency:'USD'}}},
 {payment:{...payment,presentment_refunded_amount:null}},
 {payment:{...payment,metadata:{...metadata,shopify_checkout_environment:'sandbox'}}},
 {environment:'sandbox'}
])assert.equal(inspect(patch).ok,false);
const order=buildCheckoutOrderPayload({environment:'production',record,customer:{email:'fixture@example.com'},address:{city:'Fixture'},billing:{city:'Fixture'},verifiedTax:[{title:'Tax',rate:0.1,amount_cents:1000}],verifiedDiscount:null,intentId,paymentId});
assert.equal(order.test,false);
assert.equal(order.transactions[0].test,false);
assert.equal(order.transactions[0].amountSet.shopMoney.amount,'125.00');
assert.equal(order.metafields[0].value,paymentId);
console.log('PASS isolated production receipt-to-order payload: explicit environment and merchant, exact amount, rejected sandbox or mismatched evidence; no network writes');

const env={ADMIN_TOKEN:'fixture-long-key-for-encrypted-order-staging'};
const store={enabled:true,whop_profile:'production_fixture'};
const args={storeId,store,profile,
  cart:{items:[{variantId:'123',quantity:2}]},
  form:{email:'buyer@example.com',lastName:'Fixture',address1:'123 Example Road',city:'Austin',provinceCode:'TX',zip:'78701',shippingHandles:['standard']},
  quote:{ready:true,payment_reconciliation_ready:true,total_estimated:false,shipping_complete:true,quote_blockers:[],currency:'USD',
    subtotal_cents:10000,shipping_cents:1500,tax_cents:1000,discount_cents:0,total_cents:12500,duty_cents:0,
    line_price_snapshot:{source:'shopify_storefront_cart_line_cost',subtotal_cents:10000,items:[{variantId:'123',quantity:2,unit_price_cents:5000,subtotal_cents:10000}]},
    tax_line_snapshot:{source:'shopify_admin_draft_calculate',lines:[{title:'Tax',rate:'0.1',amount_cents:1000}]},
    shipping_groups:[{selected_handle:'standard',options:[{handle:'standard',title:'Standard',price_cents:1500}]}]}};
const staged=await previewProductionCheckoutIntent(env,args);
assert.equal(staged.ok,true);assert.equal(staged.record.environment,'production');
assert.equal(staged.record.account_id,profile.account_id);
assert.equal(staged.record.product_id,profile.product_id);
assert.equal(staged.record.total_cents,12500);
assert.equal(staged.payment_attempted,false);assert.equal(staged.shopify_order_created,false);
assert.doesNotMatch(JSON.stringify(staged),/buyer@example.com|123 Example Road/);
const same=await previewProductionCheckoutIntent(env,args);
assert.equal(same.intent_id,staged.intent_id,'stable id for identical quote');
const other=await previewProductionCheckoutIntent(env,{...args,profile:{...profile,account_id:'biz_Other'}});
assert.notEqual(other.intent_id,staged.intent_id,'account is included in the Production quote identity');
assert.equal((await previewProductionCheckoutIntent(env,{...args,profile:{...profile,sandbox:true}})).ok,false);
assert.equal((await previewProductionCheckoutIntent(env,{...args,quote:{...args.quote,tax_line_snapshot:null}})).ok,false);
assert.equal((await previewProductionCheckoutIntent(env,{...args,quote:{...args.quote,total_cents:12499}})).ok,false);
const planArgs={storeId,store,profile,intentId:staged.intent_id,record:staged.record};
const plan=previewProductionVariant(planArgs);
assert.equal(plan.ok,true);assert.equal(plan.payload.initial_price,125);
assert.equal(plan.payload.metadata.shopify_checkout_environment,'production');
assert.equal(plan.payload.metadata.shopify_intent_id,staged.intent_id);
assert.equal(plan.safe_to_charge,false);
assert.equal(previewSandboxVariant({...planArgs,profile:{...profile,sandbox:true}}).ok,false);
assert.equal(previewProductionVariant({...planArgs,record:{...staged.record,environment:'sandbox'}}).ok,false);
const planRead={id:'plan_Fixture',account:{id:profile.account_id},product:{id:profile.product_id},billing_type:'one_time',release_method:'buy_now',currency:'usd',visibility:'hidden',stock:1,unlimited_stock:false,allow_multiple_quantity:false,initial_price:125,initial_price_due:{amount:'125.00'},renewal_price:0,metadata:plan.payload.metadata};
assert.equal(verifySandboxVariantResponse(planRead,plan).ok,true);
assert.equal(verifySandboxVariantResponse({...planRead,sandbox:true},plan).ok,false);
assert.equal(verifySandboxVariantResponse({...planRead,metadata:{...planRead.metadata,shopify_checkout_environment:'sandbox'}},plan).ok,false);
console.log('PASS Production intent and dynamic variant staging: exact financial details, environment-bound identity, no provider or ledger writes');
