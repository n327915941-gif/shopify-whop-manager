import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {V26_CLIENT_SCRIPT} from '../v26-client.js';

const getScript=()=>V26_CLIENT_SCRIPT.replace(/^<script>/,'').replace(/<\/script>$/,'');
test('V40 opt-in Elements metadata script parses',()=>{
 assert.doesNotThrow(()=>new vm.Script(getScript()));
});
test('Elements metadata is the authenticated signed Shopify quote reference',()=>{
 const js=getScript();
 assert.match(js,/metadata:\{shopify_checkout_reference:reference\}/);
 assert.match(js,/data\.checkout_reference/);
 assert.match(js,/data\.whop_elements_metadata_test_enabled===true/);
 assert.match(js,/checkout\.create\('checkout'\)\.mount\(node\)/);
});
test('explicit metadata trial refuses missing or invalid reference, not fallback to unsafely uncorrelated charge',()=>{
 const js=getScript();
 assert.match(js,/if\(elementsRequested && !elementsTrial\)/);
 const gate=js.indexOf('if(elementsRequested && !elementsTrial)');
 const creation=js.indexOf("const node=document.createElement('div');",gate);
 assert.ok(creation>gate);
 assert.match(js.slice(gate,creation),/return;/);
 assert.match(js,/signed Shopify quote unavailable or invalid/);
});
test('legacy checkout remains default when Elements metadata test is disabled',()=>{
 const js=getScript();
 assert.match(js,/if\(elementsTrial\) \{/);
 assert.match(js,/https:\/\/js\.whop\.com\/static\/checkout\/loader\.js/);
 assert.match(js,/https:\/\/cdn\.whop\.com\/elements\/amber\/elements\.js/);
 assert.match(js,/WHOP LIVE TEST: payment may charge real money/);
});
test('recalculating address cleans up previous Elements status and SDK script',()=>{
 const js=getScript();
 assert.match(js,/q\('\.v40-elements-test-status'\)\?\.remove\(\)/);
 assert.match(js,/clearWhop\(\)/);
 assert.match(js,/quoteSequence\+\+/);
});
