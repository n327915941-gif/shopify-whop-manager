import assert from 'node:assert/strict';
import {inspectPaymentElementConfirmation as inspect} from '../payment-element-confirmation-gate.js';
const hash='a'.repeat(64);
const intent={v:2,store:'store_01',state:'variant_created',quote_hash:hash,
  currency:'USD',total_cents:7199};
const args={intent,token:'ctok_ExampleToken123',accountId:'biz_Example',
  storeId:'store_01',quoteProofVerified:true,amountCents:7199};
const ok=inspect(args);
assert.equal(ok.ok,true);
assert.equal(ok.payment_attempted,false);
assert.equal(ok.shopify_order_created,false);
assert.equal(ok.automatic_retry_allowed,false);
assert.equal(ok.compare_digest_required,true);
assert.equal(ok.proposed_state,'payment_confirmation_preparing');
assert.equal(ok.unknown_outcome_state,'payment_confirmation_unknown');
assert.equal(JSON.stringify(ok).includes('ctok_ExampleToken123'),false,
  'never return a confirmation token in diagnostics');
for(const change of [
  {token:'ctok_../../wrong'},
  {token:'pay_Test'},
  {accountId:'biz_wrong with space'},
  {storeId:'other'},
  {quoteProofVerified:false},
  {amountCents:7200},
  {intent:{...intent,currency:'eur'}},
  {intent:{...intent,total_cents:7198}},
  {intent:{...intent,state:'quoted'}},
  {intent:{...intent,state:'payment_confirmation_preparing'}},
  {intent:{...intent,state:'payment_confirmation_unknown'}},
  {intent:{...intent,state:'variant_payment_verified'}},
  {intent:{...intent,state:'order_created'}},
]){
  const result=inspect({...args,...change});
  assert.equal(result.ok,false,JSON.stringify(change));
  assert.equal(result.payment_attempted,false);
  assert.equal(result.automatic_retry_allowed,false);
}
console.log('PASS PaymentElement ctok validation is read-only, one-time, fail-closed, and redacted');
