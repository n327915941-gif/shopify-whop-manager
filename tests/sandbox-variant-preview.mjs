import assert from 'node:assert/strict';
import {previewSandboxVariant,verifySandboxVariantResponse} from '../sandbox-variant-preview.js';

const quoteHash='a'.repeat(64);
const intentId='ci_'+quoteHash.slice(0,56);
const storeId='shop01';
const store={enabled:true,whop_profile:'sandbox01'};
const profile={enabled:true,sandbox:true,account_id:'biz_Test',product_id:'prod_Test'};
const record={v:2,state:'quoted',store:storeId,profile:store.whop_profile,
  quote_hash:quoteHash,subtotal_cents:5999,shipping_cents:500,
  tax_cents:0,discount_cents:0,duty_cents:0,total_cents:6499,
  currency:'USD',items:[{variantId:'123',quantity:1}],
  expires_at:Math.floor(Date.now()/1000)+900};
const run=(overrides={})=>previewSandboxVariant({
  storeId,store,profile,intentId,record,...overrides
});
const ok=run();
assert.equal(ok.ok,true);
assert.equal(ok.request_not_sent,true);
assert.equal(ok.amount_cents,6499);
assert.equal(ok.payload.initial_price,64.99);
assert.equal(ok.payload.metadata.shopify_intent_id,intentId);
assert.equal(ok.payload.account_id,profile.account_id);
assert.equal(ok.safe_to_charge,false);
assert.equal(ok.payload.stock,1);
assert.equal(ok.payload.unlimited_stock,false);
assert.equal(ok.shopify_order_created,false);
assert.equal(run({record:{...record,state:'checkout_preparing'}}).ok,false);
assert.equal(run({record:{...record,total_cents:6498}}).ok,false);
const noDuty={...record};delete noDuty.duty_cents;
assert.equal(run({record:noDuty}).ok,true,
  'v2 Shopify persisted intents omit duty_cents after verified zero-duty quote');
assert.equal(run({record:{...noDuty,duty_cents:5}}).ok,false);
assert.equal(run({record:{...noDuty,duty_cents:null}}).ok,false);
assert.equal(run({record:{...noDuty,duty_cents:-1}}).ok,false);
assert.equal(run({record:{...record,expires_at:0}}).ok,false);
assert.equal(run({profile:{...profile,sandbox:false}}).ok,false);
assert.equal(run({store:{...store,whop_profile:'other'}}).ok,false);
assert.equal(run({intentId:'ci_'+('b'.repeat(56))}).ok,false);
console.log('PASS: sandbox variant read-only preview rejects locked, expired, mismatched and live identities');

const variant={
 id:'plan_Test123',account:{id:profile.account_id},product:{id:profile.product_id},
 billing_type:'one_time',release_method:'buy_now',currency:'usd',
 initial_price:64.99,initial_price_due:{amount:'64.99',currency:'usd'},
 renewal_price:0,visibility:'hidden',stock:1,unlimited_stock:false,
 allow_multiple_quantity:false,metadata:{...ok.payload.metadata}
};
const verified=verifySandboxVariantResponse(variant,ok);
assert.equal(verified.ok,true);
assert.equal(verified.safe_to_charge,false);
assert.equal(verifySandboxVariantResponse({...variant,account:{id:'biz_Other'}},ok).ok,false);
assert.equal(verifySandboxVariantResponse({...variant,initial_price:64.98},ok).ok,false);
assert.equal(verifySandboxVariantResponse({...variant,metadata:{}},ok).ok,false);
assert.equal(verifySandboxVariantResponse({...variant,visibility:'visible'},ok).ok,false);
assert.equal(verifySandboxVariantResponse({...variant,initial_price_due:{amount:'65.00'}},ok).ok,false);
console.log('PASS: variant response verification checks account, product, metadata, amount and billing');
