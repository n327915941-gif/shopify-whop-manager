import test from 'node:test';
import assert from 'node:assert/strict';
import {V26_CLIENT_SCRIPT} from '../v26-client.js';

test('official Whop embed uses documented loader and plan data attribute',()=>{
  assert.match(V26_CLIENT_SCRIPT,/https:\/\/js\.whop\.com\/static\/checkout\/loader\.js/);
  assert.match(V26_CLIENT_SCRIPT,/data-whop-checkout-plan-id/);
  assert.match(V26_CLIENT_SCRIPT,/data-whop-checkout-theme/);
});
test('only verified, non-estimated quotes can mount official embed',()=>{
  assert.match(V26_CLIENT_SCRIPT,/!data\.ready \|\| data\.total_estimated/);
  assert.match(V26_CLIENT_SCRIPT,/whop_test_plan_id/);
});
test('provides explicit loader error and iframe detection diagnostics',()=>{
  assert.match(V26_CLIENT_SCRIPT,/script\.addEventListener\('error'/);
  assert.match(V26_CLIENT_SCRIPT,/script\.addEventListener\('load'/);
  assert.match(V26_CLIENT_SCRIPT,/MutationObserver\(checkRendered\)/);
  assert.match(V26_CLIENT_SCRIPT,/checkout frame was not detected/);
});
test('invalidated quote removes Whop embed and related observers',()=>{
  assert.match(V26_CLIENT_SCRIPT,/function invalidateQuote\(\)/);
  assert.match(V26_CLIENT_SCRIPT,/stopWhopWatch\(\);/);
  assert.match(V26_CLIENT_SCRIPT,/clearWhop\(\);/);
});
test('real money warning remains and automatic Shopify order creation is not claimed',()=>{
  assert.match(V26_CLIENT_SCRIPT,/payment may charge real money/);
  assert.match(V26_CLIENT_SCRIPT,/automatic Shopify order sync is disabled/);
});
