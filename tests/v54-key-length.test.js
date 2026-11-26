import test from 'node:test';
import assert from 'node:assert/strict';
import {v41SnapshotKey,v41SealSnapshot} from '../v41-shopify-snapshot.js';
import {v51ReservationKey} from '../v51-payment-reservation.js';
import {createStandaloneHandler} from '../sandbox/shopify-encrypted-snapshot-test-worker.js';
test('Shopify Admin MetafieldsSetInput key upper bound 64 is preserved by encrypted snapshot key',async()=>{
 const checkout='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
 const key=await v41SnapshotKey(checkout);
 assert.equal(key.length,64);
 assert.match(key,/^c_[0-9a-f]{62}$/);
 assert.equal(key,await v41SnapshotKey(checkout));
 const alt=await v41SnapshotKey('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
 assert.notEqual(alt,key);
});
test('Shopify payment lock key also respects maximum 64 characters',async()=>{
 const key=await v51ReservationKey('pay_ValidPayment123');
 assert.equal(key.length,64);
 assert.match(key,/^p_[a-f0-9]{62}$/);
});
test('encrypted synthetic snapshot has valid Shopify metafield key and encrypted body',async()=>{
 const checkout='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
 const record=await v41SealSnapshot({
  secret:'v54-test-encryption-secret-12345678901234567890',
  shopId:'gid://shopify/Shop/123',
  now:1800000000000,
  snapshot:{checkout_id:checkout,store_id:'synthetic_checkout_test',
   issued_at:1800000000000,expires_at:1800000900000,
   reference:'synthetic test only',quote:{total_cents:100,currency:'USD'},
   cart:{items:[{variantId:'123',quantity:1}]},
   form:{email:'fake@example.invalid',lastName:'Fake',
   address1:'123 Test Street',city:'Test City',zip:'90001'}}
 });
 assert.equal(record.key.length,64);
 assert.equal(record.value.includes('fake@example.invalid'),false);
});
test('isolated V54 Worker still has no live order route or Whop access',async()=>{
 const r=await createStandaloneHandler(
   new Request('https://isolated.example.workers.dev/health'),{
   SHOPIFY_TEST_DOMAIN:'staging.myshopify.com',SHOPIFY_TEST_CLIENT_ID:'id',
   SHOPIFY_TEST_CLIENT_SECRET:'secret',
   SHOPIFY_TEST_ADMIN_TOKEN:'t'.repeat(40),SHOPIFY_TEST_ALLOW_WRITE:'false'});
 const j=await r.json();
 assert.equal(j.shopify_order_creation,false);
 assert.equal(j.no_whop_access,true);
 assert.equal(j.write_probe_enabled,false);
});
