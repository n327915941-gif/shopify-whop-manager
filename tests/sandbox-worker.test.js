import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../sandbox/sandbox-worker.js';
const env={WHOP_SANDBOX_API_KEY:'sandbox_only_secret',
 WHOP_SANDBOX_COMPANY_ID:'biz_test123',
 SANDBOX_CHECK_TOKEN:'x'.repeat(40)};
const req=(path,token=null)=>new Request('https://example.workers.dev'+path,{
 headers:token?{'X-Sandbox-Check-Token':token}:{}
});
test('public health shows only boolean secret configuration',async()=>{
 const r=await worker.fetch(req('/health'),env),body=await r.json();
 assert.equal(body.mode,'sandbox');
 assert.equal(body.api_key_configured,true);
 assert.equal(body.order_sync,false);
 assert.equal(JSON.stringify(body).includes('sandbox_only_secret'),false);
});
test('unconfigured or incorrect secret prevents Whop API request',async()=>{
 for(const [environment,token] of [[env,null],[env,'wrong'],[{...env,SANDBOX_CHECK_TOKEN:''},'x'.repeat(40)]]){
   const r=await worker.fetch(req('/api-check',token),environment);
   assert.equal(r.status,401);
 }
});
test('missing company id fails closed',async()=>{
 const r=await worker.fetch(req('/api-check',env.SANDBOX_CHECK_TOKEN),
 {...env,WHOP_SANDBOX_COMPANY_ID:'invalid'});
 assert.equal(r.status,503);
});
test('other paths do not expose secrets or payment data',async()=>{
 const r=await worker.fetch(req('/payments'),env);
 assert.equal(r.status,404);
});
test('no non-GET mutations supported',async()=>{
 const r=await worker.fetch(new Request('https://example.workers.dev/api-check',
 {method:'POST'}),env);
 assert.equal(r.status,405);
});
