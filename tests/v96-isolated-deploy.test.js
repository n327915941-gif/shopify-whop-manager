import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {v95Handler} from '../sandbox/v95-readonly-entrypoint.js';
const config=JSON.parse(readFileSync(new URL('../sandbox/wrangler.v95.jsonc',import.meta.url),'utf8'));
const deployment=readFileSync(new URL('../.github/workflows/v96-isolated-deploy.yml',import.meta.url),'utf8');
test('V96 deploys only isolated entrypoint on workers.dev',()=>{
 assert.equal(config.name,'shopify-whop-schema-readonly-v95');
 assert.equal(config.main,'v97-cloudflare-access-entrypoint.js');
 assert.equal(config.workers_dev,true);
 assert.equal(config.vars.SHOPIFY_TEST_DOMAIN,'jxm0cd-e8.myshopify.com');
 assert.equal(config.vars.SHOPIFY_TEST_ALLOW_WRITE,'false');
 assert.equal(config.routes,undefined);
 assert.equal(config.route,undefined);
});
test('V96 deployment requires manual acknowledgement and environment protection',()=>{
 assert.match(deployment,/workflow_dispatch:/);
 assert.match(deployment,/DEPLOY_ISOLATED_READONLY/);
 assert.match(deployment,/environment: shopify-isolated-readonly/);
 assert.match(deployment,/deploy --config sandbox\/wrangler\.v95\.jsonc/);
 assert.doesNotMatch(deployment,/\bpush:/);
 assert.doesNotMatch(deployment,/worker\.js(?:\s|$)/);
});
test('V96 deployed entrypoint denies existing production and write routes',async()=>{
 const origin='https://isolated.example.workers.dev';
 const env={SHOPIFY_TEST_DOMAIN:'jxm0cd-e8.myshopify.com',
  SHOPIFY_TEST_ALLOW_WRITE:'true'};
 const routes=['/init-checkout','/webhook','/snapshot-test','/probe-leftovers','/inspect'];
 for(const route of routes){
  const response=await v95Handler(new Request(origin+route,{method:'POST'}),env);
  assert.equal(response.status,404);
 }
});
