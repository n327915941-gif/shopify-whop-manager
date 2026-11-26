import test from 'node:test';
import assert from 'node:assert/strict';
import {createStandaloneHandler} from '../sandbox/shopify-admin-schema-check-worker.js';
const url='https://isolated.example.workers.dev/order-readback-schema-panel';
test('V94 one-click read-only panel is served with strict response headers',async()=>{
 const r=await createStandaloneHandler(new Request(url),{});
 assert.equal(r.status,200);
 assert.match(r.headers.get('Content-Type'),/text\/html/);
 assert.equal(r.headers.get('Cache-Control'),'no-store');
 assert.match(r.headers.get('Content-Security-Policy'),/connect-src 'self'/);
 assert.match(r.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);
 const html=await r.text();
 assert.match(html,/order-readback-schema-check/);
 assert.match(html,/type="password"/);
 assert.match(html,/input.value=''/);
 assert.match(html,/只读检查/);
 assert.doesNotMatch(html,/localStorage\s*\./);
 assert.doesNotMatch(html,/sessionStorage\s*\./);
 assert.doesNotMatch(html,/orderCreate\s*\(/);
});
test('V94 POST to panel is not allowed and cannot issue test order',async()=>{
 const r=await createStandaloneHandler(new Request(url,{method:'POST'}),{});
 assert.equal(r.status,404);
});
test('V94 readback API rejects calls without correct administrator token',async()=>{
 const r=await createStandaloneHandler(new Request(
 'https://isolated.example.workers.dev/order-readback-schema-check',
 {method:'POST',headers:{Authorization:'Bearer arbitrary'}}),{});
 assert.equal(r.status,401);
});
