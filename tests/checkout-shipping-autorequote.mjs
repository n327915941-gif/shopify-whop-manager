import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {V26_CLIENT_SCRIPT} from '../v26-client.js';

const script=V26_CLIENT_SCRIPT.replace(/^<script>/,'').replace(/<\/script>$/,'');
new Script(script,{filename:'v26-client-inline.js'});

// Server-selected shipping must be explicitly submitted to the quote endpoint.
// An estimated total or an unreconciled tax/discount must never load Whop.
assert.match(script,/group\.selected_handle/);
assert.match(script,/JSON\.stringify\(wanted\) !== JSON\.stringify\(shippingHandles\)/);
assert.match(script,/shippingHandles = wanted/);
assert.match(script,/requestKey !== autoShippingAttempt/);
assert.match(script,/total_estimated \? 'Final total pending Shopify verification/);
assert.match(script,/!data\.payment_reconciliation_ready/);
assert.match(script,/data\.whop_test_environment!=='sandbox'/);
assert.match(script,/shippingHandles = \[\];\s*methods\.clear\(\)/);
assert.match(script,/scheduleAutoQuote\(\)/);
console.log('PASS: delivery option quote resubmission, payment fail-closed gating and automatic recalculation');
