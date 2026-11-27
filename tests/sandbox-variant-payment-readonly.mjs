import assert from 'node:assert/strict';
import {inspectSandboxVariantPayment} from '../sandbox-variant-payment-readonly.js';
const hash='a'.repeat(64),intentId='ci_'+hash.slice(0,56);
const record={state:'variant_created',variant_id:'plan_Test',store:'store',
  quote_hash:hash,total_cents:6499};
const profile={account_id:'biz_Test',product_id:'prod_Test'};
const metadata={shopify_intent_id:intentId,shopify_store_id:'store',
  shopify_quote_digest:hash,shopify_total_cents:'6499',shopify_currency:'USD'};
const payment={id:'pay_Test',status:'paid',substatus:'succeeded',
  account_id:profile.account_id,product_id:profile.product_id,
  variant_id:'plan_Test',total:{amount:'64.99',currency:'usd'},
  refunded_amount:{amount:'0.00',currency:'usd'},
  tax_refunded_amount:{amount:'0.00',currency:'usd'},metadata};
const examine=p=>inspectSandboxVariantPayment({payment:p,record,profile,intentId,storeId:'store'});
const ok=examine(payment);
assert.equal(ok.ok,true);
assert.equal(ok.safe_to_create_order,false);
assert.equal(ok.shopify_order_created,false);
assert.equal(examine({...payment,metadata:{}}).ok,false);
assert.equal(examine({...payment,variant_id:'plan_Other'}).ok,false);
assert.equal(examine({...payment,total:{amount:'65.00',currency:'usd'}}).ok,false);
assert.equal(examine({...payment,refunded_amount:null}).ok,false);
assert.equal(examine({...payment,status:'pending'}).ok,false);
console.log('PASS: Sandbox payment evidence checks paid, amount, account, variant, refunds and intent metadata');
