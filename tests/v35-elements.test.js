import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {V26_CLIENT_SCRIPT} from '../v26-client.js';
import {signCheckoutReference} from '../v34-checkout-correlation.js';

test('checkout browser script parses as JavaScript',()=>{
  const js=V26_CLIENT_SCRIPT.replace(/^<script>/,'').replace(/<\/script>$/,'');
  assert.doesNotThrow(()=>new vm.Script(js));
});
test('Whop Elements branch requires server opt-in and signed token shape',()=>{
  assert.match(V26_CLIENT_SCRIPT,/data\.whop_elements_metadata_test_enabled===true/);
  assert.match(V26_CLIENT_SCRIPT,/data\.checkout_reference/);
  assert.match(V26_CLIENT_SCRIPT,/reference\.length<3100/);
});
test('uses official plain JS Elements checkout with custom metadata',()=>{
  assert.match(V26_CLIENT_SCRIPT,/https:\/\/cdn\.whop\.com\/elements\/amber\/elements\.js/);
  assert.match(V26_CLIENT_SCRIPT,/factory\(\)\.checkout\.create/);
  assert.match(V26_CLIENT_SCRIPT,/metadata:\{shopify_checkout_reference:reference\}/);
  assert.match(V26_CLIENT_SCRIPT,/checkout\.create\('checkout'\)\.mount\(node\)/);
});
test('legacy embed stays available and no automatic Shopify write introduced',()=>{
  assert.match(V26_CLIENT_SCRIPT,/https:\/\/js\.whop\.com\/static\/checkout\/loader\.js/);
  assert.match(V26_CLIENT_SCRIPT,/if\(!elementsTrial\)/);
  assert.match(V26_CLIENT_SCRIPT,/No Shopify order is created by this test/);
});
test('new Elements trial always follows verified Shopify quote and Whop plan gate',()=>{
  assert.match(V26_CLIENT_SCRIPT,/!data\.ready \|\| data\.total_estimated/);
  assert.match(V26_CLIENT_SCRIPT,/whop_test_plan_id/);
});
test('signed reference does not contain customer data',async()=>{
  const token=await signCheckoutReference('k'.repeat(50),{
    v:1,checkout_id:'co_example',store_id:'store_01',whop_profile:'whop_01',
    plan_id:'plan_example',cart_digest:'abc123def456',currency:'USD',
    total_cents:1234,issued_at:1800000000000,expires_at:1800000600000
  });
  const decoded=Buffer.from(token.split('.')[0],'base64url').toString('utf8');
  for(const word of ['email','address','phone','customer_name'])
    assert.ok(!decoded.includes(word));
});
