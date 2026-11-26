import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import worker from '../worker.js';
globalThis.crypto??=webcrypto;
const secret='ws_testSigningSecretSynthetic123456';
const store={name:'Test',domain:'store-test.myshopify.com',
 client_id:'shopifyTest',client_secret:'shopifySecret',
 whop_profile:'whop_01',enabled:true,
 enable_order_import:true,enable_webhook_order_sync:true};
const whop={name:'Whop',account_id:'biz_Tester123',product_id:'prod_Tester123',
 api_key:'whopTestKey',webhook_secret:secret,enabled:true};
const initial={
 SHOPIFY_STORES:JSON.stringify({store_01:store}),
 WHOP_ACCOUNTS:JSON.stringify({whop_01:whop}),
 WHOP_AUTO_ORDER_SYNC_ENABLED:'true'
};
const sign=async(body)=>{
 const id='msg_fake123';
 const ts=String(Math.floor(Date.now()/1000));
 const key=await crypto.subtle.importKey('raw',
   new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},
   false,['sign']);
 const bytes=await crypto.subtle.sign('HMAC',key,
   new TextEncoder().encode(id+'.'+ts+'.'+body));
 return new Request('https://worker.test/webhook/whop_01',{
  method:'POST',headers:{'webhook-id':id,'webhook-timestamp':ts,
  'webhook-signature':'v1,'+Buffer.from(bytes).toString('base64')},
  body
 });
};
const event=JSON.stringify({id:'msg_fake123',type:'payment.succeeded',
  account_id:'biz_Tester123',data:{id:'pay_TestPayment111'}});
let sent=[];
const queue={send:async x=>sent.push(x)};
let r=await worker.fetch(await sign(event),initial);
assert.equal(r.status,503);
assert.equal((await r.json()).error,'order_queue_not_configured');
r=await worker.fetch(await sign(event),{...initial,WHOP_ORDER_QUEUE:queue});
assert.equal(r.status,200);
let j=await r.json();
assert.equal(j.order_sync,'queued');
assert.equal(j.order_created,false);
assert.equal(sent.length,1);
assert.deepEqual(Object.keys(sent[0]).sort(),
 ['account_id','kind','message_id','payment_id','profile','store_id']);
assert.equal(sent[0].payment_id,'pay_TestPayment111');
r=await worker.fetch(await sign(event),{
 ...initial,WHOP_AUTO_ORDER_SYNC_ENABLED:'false',WHOP_ORDER_QUEUE:queue
});
assert.equal(r.status,200);
assert.equal((await r.json()).order_sync,'webhook_order_sync_disabled');
assert.equal(sent.length,1);
r=await worker.fetch(new Request('https://worker.test/webhook/whop_01',{
 method:'POST',body:event,headers:{
 'webhook-id':'msg_fake123','webhook-timestamp':String(Math.floor(Date.now()/1000)),
 'webhook-signature':'v1,invalid'}}),{...initial,WHOP_ORDER_QUEUE:queue});
assert.equal(r.status,401);assert.equal(sent.length,1);
const ack=[];
await worker.queue({messages:[{body:{...sent[0],store_id:'wrong'},
  ack:()=>ack.push('blocked')}]},{...initial,WHOP_ORDER_QUEUE:queue});
assert.deepEqual(ack,['blocked']);
console.log('PASS: signed Whop event queued, missing queue is 503, disabled sync is safe, invalid signature denied');
