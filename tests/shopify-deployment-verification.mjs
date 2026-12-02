import assert from 'node:assert/strict';
import {webcrypto,createHash} from 'node:crypto';
import {sealGitHubSecret,shopifyVerification} from '../shopify-deployment-verification.js';
globalThis.crypto??=webcrypto;
const pk=Buffer.from('8f40c5adb68f25624ae5b214ea767a6ec94d829d3d7b5e1ad1ba6f3e2138285f','hex').toString('base64');
const ephemeral=Uint8Array.from(Buffer.from('202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f','hex'));
const expected='358072d6365880d1aeea329adf9121383851ed21a28e3b75e965d0d2cd166254c14ed194047afbcead68a2c59e6e572ef637bfeeb9bc5543a12fba04ef675d7b4aece65b';
assert.equal(Buffer.from(await sealGitHubSecret('shopify-test-fixture',pk,ephemeral),'base64').toString('hex'),expected);
const app='fixture-shopify-app-id-12345678',id='store_test',credential='fixture-service-account-secret-123456';
const hash=s=>createHash('sha256').update(s).digest('hex').toUpperCase();
const env={ADMIN_TOKEN:'fixture-admin-authentication-secret-123456',GITHUB_DEPLOY_TOKEN:'fixture-github-secret-123456',['SHOPIFY_DEPLOY_'+hash(app)]:credential};
let request,secretName,mode='verify',deleted=false,conclusion='success';
const requestFetch=async(url,opts)=>{
  assert.match(url,/^https:\/\/api\.github\.com\/repos\/n327915941-gif\/shopify-whop-manager\//);
  assert.equal(opts.redirect,'manual');
  assert.equal(opts.cache,'no-store');
  assert.equal(opts.headers.Authorization,'Bearer '+env.GITHUB_DEPLOY_TOKEN);
  if(url.endsWith('/shopify-isolated-verify.yml'))return Response.json({state:'active'});
  if(url.endsWith('/public-key'))return Response.json({key:pk,key_id:'fixture-key'});
  if(opts.method==='PUT'){const data=JSON.parse(opts.body);assert.equal(data.key_id,'fixture-key');assert.ok(!opts.body.includes(credential));assert.ok(Buffer.from(data.encrypted_value,'base64').length>48);secretName=url.split('/').pop();return new Response(null,{status:201});}
  if(url.endsWith('/dispatches')){const payload=JSON.parse(opts.body);assert.equal(payload.ref,'main');assert.equal(payload.inputs.client_id,app);request=payload.inputs.request_id;mode=payload.inputs.mode;assert.equal(secretName,'SHOPIFY_VERIFY_'+hash(app+':'+request));assert.ok(!opts.body.includes(credential));return new Response(null,{status:204});}
  if(url.includes('/runs?'))assert.ok(url.endsWith('/runs?per_page=100'));
  if(url.includes('/runs?'))return Response.json({workflow_runs:[{display_title:'Shopify '+mode+' '+request,event:'workflow_dispatch',head_branch:'main',status:'completed',conclusion,id:123}]});
  if(opts.method==='DELETE'){assert.ok(url.endsWith('/'+secretName));deleted=true;return new Response(null,{status:204});}
  throw Error('Unexpected provider request');
};
const check=body=>shopifyVerification({env,store:{client_id:app},id,body,requestFetch});
assert.equal((await check({action:'start',confirm:'other'})).status,400);
const started=await check({action:'start',confirm:id});
assert.equal(started.status,200);assert.equal(started.result.secret_written,true);
assert.equal(started.result.authorization_verified,false);assert.equal(started.result.publication_verified,false);
assert.ok(!JSON.stringify(started).includes(credential));
assert.equal((await check({action:'status',confirm:id,request_id:request,ticket:'0'.repeat(64)})).status,403);
const status=await check({action:'status',confirm:id,request_id:request,ticket:started.result.ticket});
assert.equal(status.result.state,'read_verified');assert.equal(status.result.publication_verified,false);assert.ok(deleted);
conclusion='failure';assert.equal((await check({action:'status',confirm:id,request_id:request,ticket:started.result.ticket})).result.authorization_verified,false);
console.log('PASS native libsodium fixture, encrypted transfer, target binding, signed status, cleanup, no false release verification');

conclusion='success';
const published=await check({action:'start',confirm:id,mode:'publish'});
assert.equal(published.result.publication_verified,false);
assert.equal((await check({action:'status',confirm:id,request_id:request,ticket:published.result.ticket})).status,403);
const release=await check({action:'status',confirm:id,request_id:request,ticket:published.result.ticket,mode:'publish'});
assert.equal(release.result.state,'published');assert.equal(release.result.publication_verified,true);
