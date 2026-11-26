import test from 'node:test';
import assert from 'node:assert/strict';
import {signCheckoutReference,verifyCheckoutReference} from '../v34-checkout-correlation.js';

const secret='test-only-secret-never-deployed-'.repeat(3);
const now=1800000000000;
const claim=()=>({
  v:1,checkout_id:'co_123456789',store_id:'store_01',
  whop_profile:'whop_01',plan_id:'plan_ABC123',
  cart_digest:'abc123def456',currency:'USD',total_cents:4399,
  issued_at:now,expires_at:now+600000
});
test('valid server-signed checkout reference can be verified against Whop profile',async()=>{
  const token=await signCheckoutReference(secret,claim());
  const result=await verifyCheckoutReference(secret,token,{now:now+1000,expectedProfile:'whop_01'});
  assert.equal(result.verified,true);
  assert.equal(result.claims.total_cents,4399);
  assert.equal(result.order_creation_allowed,false);
  assert.equal(token.includes('test-only-secret'),false);
});
test('cannot forge total amount or store by modifying payload',async()=>{
  const token=await signCheckoutReference(secret,claim());
  const [encoded,signature]=token.split('.');
  const parsed=JSON.parse(Buffer.from(encoded,'base64url').toString('utf8'));
  parsed.total_cents=1;
  parsed.store_id='store_02';
  const forged=Buffer.from(JSON.stringify(parsed)).toString('base64url')+'.'+signature;
  assert.equal((await verifyCheckoutReference(secret,forged,{now})).verified,false);
});
test('expired reference cannot be reused',async()=>{
  const token=await signCheckoutReference(secret,claim());
  const result=await verifyCheckoutReference(secret,token,{now:now+600001});
  assert.equal(result.reason,'expired_reference');
});
test('cross-account replay is rejected',async()=>{
  const token=await signCheckoutReference(secret,claim());
  const result=await verifyCheckoutReference(secret,token,{now,expectedProfile:'whop_02'});
  assert.equal(result.reason,'profile_mismatch');
});
test('different signing secret invalidates proof',async()=>{
  const token=await signCheckoutReference(secret,claim());
  const result=await verifyCheckoutReference('a'.repeat(48),token,{now});
  assert.equal(result.reason,'invalid_signature');
});
test('invalid claims do not get signed',async()=>{
  for(const mutate of [
    c=>c.total_cents=0,c=>c.currency='EUR',c=>c.plan_id='bad',
    c=>c.expires_at=c.issued_at+30*60*1000,c=>c.store_id='',
    c=>c.cart_digest='<script>'
  ]){
    const c=claim();mutate(c);
    await assert.rejects(signCheckoutReference(secret,c),/Invalid verified checkout claims/);
  }
});
test('rejects missing, garbled and oversized tokens',async()=>{
  for(const token of [undefined,null,'','','a.b.c','!@#','A'.repeat(3101)]){
    const r=await verifyCheckoutReference(secret,token,{now});
    assert.equal(r.verified,false);
  }
});
test('proof never contains address, customer name or email',async()=>{
  const token=await signCheckoutReference(secret,claim());
  const raw=Buffer.from(token.split('.')[0],'base64url').toString('utf8');
  assert.equal(raw.includes('address'),false);
  assert.equal(raw.includes('email'),false);
  assert.equal(raw.includes('customer'),false);
});
