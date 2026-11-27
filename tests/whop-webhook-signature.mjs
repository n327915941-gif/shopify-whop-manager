import assert from 'node:assert/strict';
import {verifyWhopWebhookSignature} from '../whop-webhook-signature.js';

const secret='whsec_test_literal_do_not_use',id='msg_test_01',now=1730000000;
const timestamp=String(now);
const raw=new TextEncoder().encode('{"type":"payment.succeeded","data":{"id":"pay_TEST"}}');
const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),
  {name:'HMAC',hash:'SHA-256'},false,['sign']);
const prefix=new TextEncoder().encode(id+'.'+timestamp+'.');
const signed=new Uint8Array(prefix.length+raw.length);
signed.set(prefix);signed.set(raw,prefix.length);
const mac=new Uint8Array(await crypto.subtle.sign('HMAC',key,signed));
const signature='v1,'+Buffer.from(mac).toString('base64');
const inspect=(changes={})=>verifyWhopWebhookSignature({
  id,timestamp,signature,raw,secret,nowSeconds:now,...changes
});
assert.equal((await inspect()).ok,true);
assert.equal((await inspect({signature:'v2,AA== '+signature})).ok,true);
assert.equal((await inspect({secret:'wrong'})).ok,false);
assert.equal((await inspect({raw:new TextEncoder().encode('changed')})).ok,false);
assert.equal((await inspect({timestamp:String(now-301)})).ok,false);
assert.equal((await inspect({timestamp:String(now+301)})).ok,false);
assert.equal((await inspect({id:'wrong'})).ok,false);
assert.equal((await inspect({signature:'v1,malformed'})).ok,false);
assert.equal((await inspect({timestamp:'not-an-epoch'})).ok,false);
assert.equal((await inspect({raw:new Uint8Array()})).ok,false);
assert.equal((await inspect({raw:new Uint8Array(1048577)})).ok,false);
console.log('PASS Whop webhook verified HMAC and fail-closed tamper, timestamp and size guards');
