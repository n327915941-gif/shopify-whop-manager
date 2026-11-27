import assert from 'node:assert/strict';
import {inspectBillingAcceptance as inspect} from './billing-acceptance.js';
const a={name:'QA Recipient',line1:'100 Test Avenue',line2:'',city:'Test City',state:'CA',postal_code:'90001',country:'US'};
const b={...a,name:'QA Billing',state:'NY',postal_code:'10001'};
const sample={kind:'production-billing-acceptance-v1',request_id:'12345678-1234-1234-1234-123456789abc',email:'qa@example.com',shipping_address:a,billing_address:a,billingSameAsShipping:true};
for(const [change,expected] of [
 [{},true],
 [{billingSameAsShipping:false,billing_address:b},true],
 [{billingSameAsShipping:false,billing_address:{...b,postal_code:'10002'}},true],
 [{billingSameAsShipping:false,billing_address:{...b,postal_code:''}},false],
 [{billing_address:b},false],
 [{email:'invalid'},false],
 [{shipping_address:{...a,country:'XX'}},false],
 [{billing_address:{...a,line1:''}},false]
]){
 const result=inspect({...sample,...change});
 assert.equal(result.local_validation_passed,expected);
 assert.equal(result.provider_submission_attempted,false);
 assert.equal(result.token_created,false);
 assert.equal(result.payment_attempted,false);
 assert.doesNotMatch(JSON.stringify(result),/QA Recipient|Test Avenue|qa@example.com/);
}
assert.equal(inspect({...sample,request_id:'bad'}),null);
assert.equal(inspect({...sample,kind:'shopify-whop-confirmation-token-v1'}),null);
console.log('PASS Production preview address transport validation; no SDK submission or payment');
