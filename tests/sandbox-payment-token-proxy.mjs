import assert from 'node:assert/strict';
import worker from '../worker.js';

const request=new Request('https://worker.test/proxy/sandbox-payment-token',{method:'POST'});
const response=await worker.fetch(request,{WHOP_SANDBOX_TOKEN_PAYMENTS_ENABLED:'true'});
assert.equal(response.status,410);
console.log('PASS retired token endpoint rejects obsolete opt-in');
