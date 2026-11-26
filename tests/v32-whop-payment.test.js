import test from 'node:test';
import assert from 'node:assert/strict';
import {signedEventPaymentId,verifyWhopPaymentEvent} from '../v32-whop-payment.js';

const profile={account_id:'biz_test123',api_key:'secret_never_expose'};
const event=(id='pay_test123',type='payment.succeeded')=>({type,data:{id}});
const mock=(data,opts={})=>{
  let calls=0;
  return {get calls(){return calls;},fetch:async(url,request)=>{
    calls++;
    assert.equal(request.method,'GET');
    assert.equal(url,'https://api.whop.com/api/v1/payments/pay_test123');
    assert.equal(request.headers.Authorization,'Bearer secret_never_expose');
    if(opts.throwError)throw Error('offline');
    if(opts.httpError)return {ok:false,status:403};
    return {ok:true,json:async()=>data};
  }};
};
const valid=()=>({id:'pay_test123',company:{id:'biz_test123'},status:'paid',substatus:'succeeded'});
test('extracts only valid payment ID from success event',()=>{
  assert.equal(signedEventPaymentId(event()),'pay_test123');
  assert.equal(signedEventPaymentId(event('pay_test123','payment.failed')),null);
  assert.equal(signedEventPaymentId({type:'payment.succeeded',data:{payment_id:'pay_test123'}}),null);
  assert.equal(signedEventPaymentId(event('bad/id')),null);
  assert.equal(signedEventPaymentId(null),null);
});
test('Whop API corroborates paid status and account but never authorizes Shopify order',async()=>{
  const m=mock(valid());
  const r=await verifyWhopPaymentEvent(event(),profile,m.fetch);
  assert.equal(r.verified,true);
  assert.equal(r.final_amount_verified,false);
  assert.equal(r.order_creation_allowed,false);
  assert.equal(r.automatic_order_sync,false);
  assert.equal(m.calls,1);
  assert.equal(JSON.stringify(r).includes('secret_never_expose'),false);
});
for(const [title,record,reason] of [
  ['wrong payment', {...valid(),id:'pay_other'},'payment_identity_mismatch'],
  ['wrong account', {...valid(),company:{id:'biz_other'}},'payment_account_unverified'],
  ['no returned owner', {...valid(),company:null},'payment_account_unverified'],
  ['failed payment', {...valid(),status:'failed'},'payment_not_succeeded'],
  ['pending payment', {...valid(),substatus:'pending'},'payment_not_succeeded'],
]){
  test('rejects '+title,async()=>{
    const r=await verifyWhopPaymentEvent(event(),profile,mock(record).fetch);
    assert.equal(r.verified,false);
    assert.equal(r.reason,reason);
  });
}
test('invalid event fails without API request',async()=>{
  let called=false;
  const r=await verifyWhopPaymentEvent(event('invalid'),profile,async()=>{called=true;});
  assert.equal(r.verified,false);
  assert.equal(called,false);
});
test('API failures fail closed',async()=>{
  for(const opts of [{httpError:true},{throwError:true}]){
    const r=await verifyWhopPaymentEvent(event(),profile,mock(valid(),opts).fetch);
    assert.equal(r.verified,false);
  }
});
test('wrong profile is rejected before network access',async()=>{
  const r=await verifyWhopPaymentEvent(event(),{account_id:'invalid',api_key:'abc'},async()=>{throw Error('must not fetch');});
  assert.equal(r.reason,'invalid_whop_profile');
});
