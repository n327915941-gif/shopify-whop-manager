import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {shopifyVerification} from '../shopify-deployment-verification.js';
const read = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
const worker=read('worker.js'),admin=read('admin-v27.js'),publication=read('shopify-deployment-verification.js');
const start=worker.indexOf('function paymentComponentOrigin(value){');
const end=worker.indexOf('\n\n',start);
assert.ok(start>=0&&end>start,'Expected origin helper');
const origin=runInNewContext(worker.slice(start,end)+'\npaymentComponentOrigin',{URL});
for(const value of ['https://preview.example','https://preview.example/','https://another-preview.example'])test('explicit HTTPS origin: '+value,()=>assert.equal(origin(value),new URL(value).origin));
for(const value of [undefined,null,'',42,'http://preview.example','https://preview.example/path','https://preview.example/?q=1','https://preview.example/#x','https://user:password@preview.example','https://preview.example:8443','https://localhost'])test('reject missing or invalid origin: '+String(value),()=>assert.throws(()=>origin(value),/ORIGIN/));
for(const [name,source] of Object.entries({worker,admin,publication}))test(name+' contains no original-instance literal',()=>assert.doesNotMatch(name==='worker'?source.replace("repository.toLowerCase()==='n327915941-gif/shopify-whop-manager'",'DENIED_LEGACY_REPOSITORY'):name==='publication'?source.replace('const originalApp="d5953d88bbd19de108cdc22d1ca37810";','DENIED_LEGACY_APP'):source,/n327915941|d5953d88bbd19de108cdc22d1ca37810/i));
test('admin CSP and preview gates remain closed',()=>{assert.ok(worker.includes('"frame-src \'none\'; " +'));assert.ok(admin.includes('const migrationPreviewOrigin=null;'));assert.ok(admin.includes('migrationPreviewOrigin!==null&&url.origin===migrationPreviewOrigin'));assert.ok(admin.includes('migrationPreviewOrigin===null||dest.origin!==migrationPreviewOrigin'));assert.doesNotMatch(admin,/whopCardPreviewButton|v141paymentElementPreview|v100sandboxLab/);assert.ok(admin.includes('/admin/payment-element-preview-link?mode=production_preview&store_id='));});
test('repository diagnostic requires independent configuration and performs read-only checks',async()=>{
 const start=worker.indexOf("if(u.pathname==='/admin/shopify-deployment-authorization'");
 const end=worker.indexOf("if(u.pathname==='/admin/association-selfcheck'",start);
 assert.ok(start>=0&&end>start);
 const route=worker.slice(start,end);
 const calls=[];let failure=null;
 const run=runInNewContext('(async (env)=>{'+route+'})',{
 u:new URL('https://manager.example/admin/shopify-deployment-authorization?id=store_test'),
 req:{method:'GET'},authorized:async()=>true,own:(o,k)=>Object.hasOwn(o,k),
 c:{stores:{store_test:{}}},reply:(body,status=200)=>({body,status}),AbortSignal,
 fetch:async(url,options)=>{calls.push({url,options});return failure&&url.endsWith('/actions/secrets/public-key')?{ok:false,status:403,headers:new Headers(failure.headers),json:async()=>({message:failure.message})}:{ok:true,status:200,body:null,headers:new Headers()};}
 });
 for(const env of [{},{GITHUB_DEPLOY_TOKEN:'test'},{GITHUB_DEPLOY_TOKEN:'test',GITHUB_REPOSITORY:'n327915941-gif/shopify-whop-manager'},{GITHUB_DEPLOY_TOKEN:'test',GITHUB_REPOSITORY:'../bad'}]){
   assert.equal((await run(env)).status,503);
 }
 assert.equal(calls.length,0);
 const result=await run({GITHUB_DEPLOY_TOKEN:'test',GITHUB_REPOSITORY:'independent-owner/manager'});
 assert.equal(result.body.ok,true);
 assert.equal(result.body.read_only,true);
 assert.equal(result.body.write_permissions_verified,false);
 assert.equal(result.body.publication_available,false);
 assert.equal(calls.length,3);
 for(const call of calls){
   assert.ok(call.url.startsWith('https://api.github.com/repos/independent-owner/manager/'));
   assert.equal(call.options.method??'GET','GET');
   assert.equal(call.options.redirect,'manual');
 }
 for(const [message,headers,reason] of [
 ['Resource not accessible by personal access token',{'x-accepted-github-permissions':'secrets=read'},'GITHUB_TOKEN_PERMISSION_INSUFFICIENT'],
 ['API rate limit exceeded',{'x-ratelimit-remaining':'0'},'GITHUB_RATE_LIMIT'],
 ['Forbidden',{'x-github-sso':'required; url=https://example.invalid/private'},'GITHUB_SSO_REQUIRED']
 ]){
 failure={message,headers};
 const result=await run({GITHUB_DEPLOY_TOKEN:'test',GITHUB_REPOSITORY:'independent-owner/manager'});
 assert.equal(result.body.ok,false);
 assert.equal(result.body.secrets_public_key_read.reason,reason);
 assert.equal(result.body.secrets_public_key_read.required_permissions,headers['x-accepted-github-permissions']||null);
 assert.doesNotMatch(JSON.stringify(result.body),/example.invalid\/private/);
 }
});
test('publication refuses requests without contacting a repository',async()=>{let calls=0;for(const input of [{},{body:{action:'start',mode:'publish'}},{body:{action:'status'}}]){const r=await shopifyVerification({...input,requestFetch:()=>{calls++;throw Error('Unexpected network request');}});assert.equal(r.status,503);assert.equal(r.result.authorization_verified,false);assert.equal(r.result.publication_verified,false);assert.equal(r.result.secret_written,false);}assert.equal(calls,0);});
