import test from 'node:test';
import assert from 'node:assert/strict';
import {recordVerifiedEvent,reservePaymentClaim} from '../v29-event-inbox.js';

class FakeD1 {
  constructor(){this.events=new Map();this.payments=new Map();this.fail=false;}
  prepare(sql){
    return {bind:(...args)=>({
      run:async()=>{
        if(this.fail)throw Error('Database offline');
        if(sql.startsWith('INSERT INTO webhook_inbox')){
          const [profile,id,type,hash,seen]=args,key=profile+'|'+id;
          if(this.events.has(key))return {success:true,meta:{changes:0}};
          this.events.set(key,{event_type:type,body_sha256:hash,first_seen_ms:seen,status:'received'});
          return {success:true,meta:{changes:1}};
        }
        if(sql.startsWith('INSERT INTO payment_claims')){
          const [profile,id]=args,key=profile+'|'+id;
          if(this.payments.has(key))return {success:true,meta:{changes:0}};
          this.payments.set(key,true);
          return {success:true,meta:{changes:1}};
        }
        throw Error('Unexpected SQL statement');
      },
      first:async()=>{
        if(this.fail)throw Error('Database offline');
        if(sql.startsWith('SELECT event_type'))return this.events.get(args[0]+'|'+args[1])??null;
        throw Error('Unexpected SELECT');
      }
    })};
  }
}
const bytes=s=>new TextEncoder().encode(s);
const event=(raw='{"type":"payment.succeeded"}')=>({
  profile:'whop_demo',eventId:'msg_demo_1',
  eventType:'payment.succeeded',rawBytes:bytes(raw),receivedAt:1800000000000
});
test('persists a verified event and detects repeat delivery',async()=>{
  const db=new FakeD1(),input=event();
  const first=await recordVerifiedEvent(db,input);
  const second=await recordVerifiedEvent(db,input);
  assert.equal(first.persisted,true);
  assert.equal(first.duplicate,false);
  assert.equal(second.duplicate,true);
  assert.equal(db.events.size,1);
  assert.equal(first.order_sync,false);
  assert.equal([...db.events.values()][0].body_sha256.length,64);
});
test('isolates duplicate IDs across Whop profiles',async()=>{
  const db=new FakeD1();
  await recordVerifiedEvent(db,event());
  const next=await recordVerifiedEvent(db,{...event(),profile:'whop_other'});
  assert.equal(next.duplicate,false);
  assert.equal(db.events.size,2);
});
test('same webhook event ID with different content fails closed',async()=>{
  const db=new FakeD1();
  await recordVerifiedEvent(db,event());
  await assert.rejects(
    recordVerifiedEvent(db,event('{"type":"payment.succeeded","altered":true}')),
    /reused with different payload/
  );
  assert.equal(db.events.size,1);
});
test('database errors propagate for upstream retry',async()=>{
  const db=new FakeD1();db.fail=true;
  await assert.rejects(recordVerifiedEvent(db,event()),/Database offline/);
});
test('invalid input never reaches the database',async()=>{
  const db=new FakeD1();
  for(const input of [{...event(),eventId:'/'},{...event(),rawBytes:bytes('')},{...event(),eventType:'<script>'}]){
    await assert.rejects(recordVerifiedEvent(db,input),/Invalid/);
  }
  assert.equal(db.events.size,0);
});
test('payment claim primitive is atomic and does not create orders',async()=>{
  const db=new FakeD1();
  const input={profile:'whop_demo',paymentId:'pay_demo_1',eventId:'msg_demo_1'};
  const first=await reservePaymentClaim(db,input);
  const second=await reservePaymentClaim(db,input);
  assert.equal(first.reserved,true);
  assert.equal(second.reserved,false);
  assert.equal(first.order_creation_allowed,false);
  assert.equal(db.payments.size,1);
});
