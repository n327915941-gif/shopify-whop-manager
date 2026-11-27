import assert from 'node:assert/strict';
import {sealCheckoutCustomer} from '../checkout-customer.js';
import {prepareSandboxPaidOrderEvidence as prepare} from '../sandbox-paid-order-evidence.js';

const env={ADMIN_TOKEN:'unit-test-secret-longer-than-twenty-four-chars'};
const hash='a'.repeat(64),intentId='ci_'+hash.slice(0,56);
const customer={email:'private-checkout@example.com',firstName:'Example',
  lastName:'Customer',address1:'123 Internal Test Street',address2:'',
  city:'Albuquerque',provinceCode:'NM',zip:'87101',phone:'5551111111'};
const envelope=await sealCheckoutCustomer(env,hash,customer);
const record={
  v:2,store:'store_01',profile:'sandbox',state:'variant_payment_verified',
  quote_hash:hash,currency:'USD',subtotal_cents:5699,
  shipping_cents:1500,tax_cents:0,discount_cents:0,total_cents:7199,
  items:[{variantId:'12345',quantity:1}],
  line_price_snapshot:{source:'shopify_storefront_cart_line_cost',
    subtotal_cents:5699,items:[{variantId:'12345',quantity:1,
      unit_price_cents:5699,subtotal_cents:5699}]},
  selected_shipping:[{title:'Express',price_cents:1500}],
  sealed_customer:envelope,variant_id:'plan_Test',
  variant_amount_cents:7199,payment_id:'pay_Test',
  payment_amount_cents:7199,payment_variant_id:'plan_Test'
};
const receiptEvidence={ok:true,amount_cents:7199,payment_id:'pay_Test',
  intent_id:intentId,variant_id:'plan_Test'};
const check=(r=record,p=receiptEvidence,e=env)=>
  prepare(e,{record:r,receiptEvidence:p,storeId:'store_01',
    profile:'sandbox'});
const result=await check();
assert.equal(result.ok,false);
assert.equal(result.customer_decrypted_and_validated,true);
assert.equal(result.item_price_evidence_verified,true);
assert.equal(result.shipping_breakdown_verified,true);
assert.equal(result.payment_receipt_verified,true);
assert.equal(result.total_equation_verified,true);
assert.equal(result.financial_preview.total_cents,7199);
assert.equal(result.financial_preview.shipping_lines[0].amount_cents,1500);
assert.equal(result.financial_preview.item_prices[0].unit_price_cents,5699);
assert.equal(result.order_creation_allowed,false);
assert.equal(result.automatic_order_sync,false);
assert.equal(result.pii_included,false);
const serialized=JSON.stringify(result);
for(const secret of ['private-checkout@example.com','123 Internal Test Street',
  '5551111111','Customer','87101','aes-gcm','ciphertext'])
  assert.equal(serialized.includes(secret),false);
const separateCustomer={...customer,billingSameAsShipping:false,
  billingName:'Separate Payer',billingAddress1:'900 Account Street',
  billingAddress2:'Suite 8',billingCity:'Santa Fe',
  billingProvinceCode:'NM',billingZip:'87501'};
const separateEnvelope=await sealCheckoutCustomer(env,hash,separateCustomer);
const separateResult=await check({...record,sealed_customer:separateEnvelope});
assert.equal(separateResult.customer_decrypted_and_validated,true);
assert.equal(separateResult.billing_address_decrypted_and_validated,true);
assert.equal(separateResult.billing_same_as_shipping,false);
assert.equal(separateResult.order_creation_allowed,false);
assert.equal(separateResult.pii_included,false);
for(const secret of ['Separate Payer','900 Account Street','87501'])
  assert.equal(JSON.stringify(separateResult).includes(secret),false);
assert.equal(result.billing_same_as_shipping,true);
const wrongKey=await check(record,receiptEvidence,{
  ADMIN_TOKEN:'a-different-test-secret-that-is-long-enough'
});
assert.equal(wrongKey.reason,'ENCRYPTED_CUSTOMER_CANNOT_BE_AUTHENTICATED');
assert.equal(wrongKey.order_creation_allowed,false);
const noPrices=await check({...record,line_price_snapshot:undefined});
assert.equal(noPrices.item_price_evidence_verified,false);
assert.equal(noPrices.financial_preview,null);
assert.equal(noPrices.blockers.includes('VERIFIED_UNIT_PRICE_SNAPSHOT_REQUIRED'),true);
const mispriced=await check({...record,
  line_price_snapshot:{...record.line_price_snapshot,
    items:[{variantId:'12345',quantity:1,unit_price_cents:5698,subtotal_cents:5699}]}
});
assert.equal(mispriced.item_price_evidence_verified,false);
const badPay=await check(record,{...receiptEvidence,payment_id:'pay_Other'});
assert.equal(badPay.payment_receipt_verified,false);
assert.equal(badPay.blockers.includes('PAYMENT_RECEIPT_IDENTITY_NOT_VERIFIED'),true);
const tax=await check({...record,tax_cents:100,total_cents:7299,
  payment_amount_cents:7299});
assert.equal(tax.zero_tax_verified,false);
assert.equal(tax.blockers.includes('VERIFIED_TAX_RATE_LINE_BREAKDOWN_REQUIRED'),true);
const stale=await check({...record,state:'variant_created'});
assert.equal(stale.reason,'PAID_ORDER_EVIDENCE_IDENTITY_NOT_VERIFIED');
console.log('PASS encrypted buyer + Shopify item/shipping evidence preview stays redacted and never creates orders');
