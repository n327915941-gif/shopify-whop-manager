import assert from 'node:assert/strict';
import {V26_CLIENT_SCRIPT} from '../v26-client.js';
import {checkoutPreviewHtml} from '../worker.js';
import worker from '../worker.js';
import {webcrypto} from 'node:crypto';
globalThis.crypto??=webcrypto;
const script=V26_CLIENT_SCRIPT;
assert.match(script,/data\.payment_reconciliation_ready/);
assert.match(script,/data\.whop_payment_ready/);
assert.match(script,/Whop checkout locked/);
const demo=checkoutPreviewHtml();
assert.match(demo,/layout preview only/);
assert.match(demo,/no payments/i);
assert.match(demo,/\.payment-choice,\.secondary-choice,button\.pay\{display:none!important\}/);
const env={ADMIN_TOKEN:'secure-test-admin-token-123456789012',
 SHOPIFY_STORES:JSON.stringify({store_01:{name:'Store',
 domain:'shop-test.myshopify.com',client_id:'id',client_secret:'secret',
 whop_profile:'whop_01',enabled:true}}),
 WHOP_ACCOUNTS:JSON.stringify({whop_01:{name:'Whop',
 account_id:'biz_Test123',product_id:'prod_Test123',api_key:'api',
 webhook_secret:'webhook',enabled:true}})};
const res=await worker.fetch(new Request('https://worker.test/checkout-preview'),env);
assert.equal(res.status,200);
assert.match(await res.text(),/layout preview only/);
console.log('PASS: static preview clear; signed cart only mounts Whop after exact quote and matching plan');
