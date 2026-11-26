import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createSandboxHandler} from '../sandbox/sandbox-worker.js';
const request=(path)=>new Request('https://sandbox.example.workers.dev'+path);
test('public build check reports only build and flags, never credentials',async()=>{
 const env={WHOP_SANDBOX_API_KEY:'never-reveal-key',SANDBOX_CHECK_TOKEN:'x'.repeat(48)};
 const r=await createSandboxHandler()(request('/build-check'),env);
 assert.equal(r.status,200);
 const body=await r.json();
 assert.equal(body.build,'v26-signed-metadata-diagnostics');
 assert.equal(body.checkout_metadata_key,'sandbox_checkout_reference');
 assert.equal(body.order_creation_allowed,false);
 assert.equal(body.database_required,false);
 assert.equal(JSON.stringify(body).includes('never-reveal-key'),false);
 assert.equal(JSON.stringify(body).includes(env.SANDBOX_CHECK_TOKEN),false);
});
test('embed page visibly reports build and refuses mismatched backend',async()=>{
 const r=await createSandboxHandler()(request('/embed'),{});
 const html=await r.text();
 assert.match(html,/测试版本：v26-signed-metadata-diagnostics/);
 assert.match(html,/r.build!=='v26-signed-metadata-diagnostics'/);
 assert.match(html,/sandbox_checkout_reference:r.sandbox_checkout_reference/);
 assert.match(html,/environment:'sandbox'/);
 const js=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(js);assert.doesNotThrow(()=>new vm.Script(js));
});
test('build check is available without creating payment or modifying production',async()=>{
 const r=await createSandboxHandler()(request('/build-check'),{});
 const b=await r.json();
 assert.equal(b.payment_capture_from_worker,false);
 assert.equal(b.production_worker_untouched,true);
});
