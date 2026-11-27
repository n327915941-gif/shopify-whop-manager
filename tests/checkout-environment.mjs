import assert from 'node:assert/strict';
import {checkoutEnvironment,whopApiBase,checkoutReleaseState,usdPresentmentCents} from '../checkout-environment.js';
const store={enabled:true,whop_embed_test_enabled:true};
const sandbox={enabled:true,sandbox:true},production={enabled:true,sandbox:false};
assert.equal(checkoutEnvironment(sandbox),'sandbox');
assert.equal(checkoutEnvironment(production),'production');
for(const invalid of [{},{sandbox:'false'},{sandbox:null},null]){
 assert.equal(checkoutEnvironment(invalid),'unclassified');
 assert.throws(()=>whopApiBase(invalid,'production'),/ENVIRONMENT_MISMATCH/);
 assert.equal(checkoutReleaseState(invalid,store).sandbox_ready,false);
}
assert.equal(whopApiBase(sandbox,'sandbox'),'https://sandbox-api.whop.com/api/v1');
assert.equal(whopApiBase(production,'production'),'https://api.whop.com/api/v1');
assert.throws(()=>whopApiBase(production,'sandbox'),/ENVIRONMENT_MISMATCH/);
assert.throws(()=>whopApiBase(sandbox,'production'),/ENVIRONMENT_MISMATCH/);
assert.equal(checkoutReleaseState(sandbox,store).sandbox_ready,true);
assert.equal(checkoutReleaseState(production,store).sandbox_ready,false);
assert.equal(checkoutReleaseState(sandbox,{...store,enabled:false}).sandbox_ready,false);
assert.equal(checkoutReleaseState({...sandbox,enabled:false},store).sandbox_ready,false);
for(const profile of [sandbox,production,{}]){
 assert.equal(checkoutReleaseState(profile,{...store,production_checkout_enabled:true}).production_checkout_enabled,false);
}
assert.equal(usdPresentmentCents({amount:'243.98',currency:'usd'}),24398);
assert.equal(usdPresentmentCents({amount:'0',currency:'USD'}),0);
for(const amount of ['1.999','-1','1e2','NaN','']){
 assert.equal(usdPresentmentCents({amount,currency:'USD'}),null);
}
assert.equal(usdPresentmentCents({amount:'243.98',currency:'EUR'}),null);
console.log('PASS shared checkout environment policy: strict mode, exact cents, no cross-environment endpoints or production activation');
