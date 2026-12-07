import assert from 'node:assert/strict';
import {webcrypto,createHash} from 'node:crypto';
import {sealGitHubSecret,shopifyVerification} from '../shopify-deployment-verification.js';
globalThis.crypto??=webcrypto;
const pk=Buffer.from('8f40c5adb68f25624ae5b214ea767a6ec94d829d3d7b5e1ad1ba6f3e2138285f','hex').toString('base64');
const ephemeral=Uint8Array.from(Buffer.from('202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f','hex'));
const expected='358072d6365880d1aeea329adf9121383851ed21a28e3b75e965d0d2cd166254c14ed194047afbcead68a2c59e6e572ef637bfeeb9bc5543a12fba04ef675d7b4aece65b';
assert.equal(Buffer.from(await sealGitHubSecret('shopify-test-fixture',pk,ephemeral),'base64').toString('hex'),expected);

const repository='n327915941-gif/shopify-whop-manager';
const app='fixture-shopify-app-id-12345678',id='store_test';
const env={GITHUB_REPOSITORY:repository,ADMIN_TOKEN:'fixture-admin-authentication-secret-123456',GITHUB_DEPLOY_TOKEN:'fixture-github-secret-123456'};
env['SHOPIFY_DEPLOY_'+createHash('sha256').update(app).digest('hex').toUpperCase()]='fixture-deploy-token';
let calls=[];
let request,mode,dispatchStatus=204;
const requestFetch=async(url,options)=>{
 assert.ok(url.startsWith('https://api.github.com/repos/'+repository+'/'));
 assert.equal(options.redirect,'manual');
 assert.equal(options.cache,'no-store');
 calls.push({url,method:options.method});
 const json=(data,status=200)=>new Response(JSON.stringify(data),{status});
 if(url.endsWith('/public-key'))return json({key:pk,key_id:'fixture-key'});
 if(url.endsWith('/dispatches')){const p=JSON.parse(options.body);request=p.inputs.request_id;mode=p.inputs.mode;assert.equal(p.inputs.client_id,app);return new Response(null,{status:dispatchStatus});}
 if(url.includes('/runs?')){assert.ok(url.endsWith('/runs?per_page=100'));return json({workflow_runs:[{display_title:'Shopify '+mode+' '+request,event:'workflow_dispatch',head_branch:'deploy/legacy-manager-backup',status:'completed',conclusion:'success',id:123}]});}
 if(options.method==='PUT'){assert.ok(JSON.parse(options.body).encrypted_value);assert.doesNotMatch(options.body,/fixture-deploy-token/);return new Response(null,{status:201});}
 if(options.method==='DELETE')return new Response(null,{status:204});
 return json({state:'active'});
};
const run=(body,overrides={})=>shopifyVerification({env,store:{client_id:app},id,body:{confirm:id,...body},requestFetch,...overrides});
for(const repo of ['', 'propensityvchristie6027-ux/shopify-whop-manager','other/manager'])assert.equal((await run({action:'start'},{env:{...env,GITHUB_REPOSITORY:repo}})).status,503);
assert.equal((await run({action:'start'},{store:{client_id:'d5953d88bbd19de108cdc22d1ca37810'}})).status,400);
assert.equal((await run({action:'start',confirm:'wrong'})).status,400);
assert.equal(calls.length,0);
for(const mode of ['verify','publish']){
 const started=await run({action:'start',mode});assert.equal(started.status,200);assert.equal(started.result.authorization_verified,false);
 const body={action:'status',mode,request_id:started.result.request_id,ticket:started.result.ticket};
 const before=calls.length;assert.equal((await run({...body,ticket:'0'.repeat(64)})).status,403);assert.equal(calls.length,before);
 const done=await run(body);assert.equal(done.result.authorization_verified,true);assert.equal(done.result.publication_verified,mode==='publish');assert.equal(done.result.cleanup_confirmed,true);
}
dispatchStatus=403;const rejected=await run({action:'start'});assert.equal(rejected.result.cleanup_confirmed,true);assert.equal(calls.at(-1).method,'DELETE');
console.log('PASS sealed fixture, independent destination, signed polling and rejected dispatch cleanup');
// Regression checks must cover the latest PR revision.
