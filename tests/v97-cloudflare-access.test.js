import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {verifyAccessJWT,v97Handler} from '../sandbox/v97-cloudflare-access-entrypoint.js';
const domain='https://shopteam.cloudflareaccess.com';
const aud='9'.repeat(64),kid='test-key';
const env={ACCESS_TEAM_DOMAIN:domain,ACCESS_POLICY_AUD:aud,
 SHOPIFY_TEST_DOMAIN:'jxm0cd-e8.myshopify.com',
 SHOPIFY_TEST_CLIENT_ID:'synthetic-client',
 SHOPIFY_TEST_CLIENT_SECRET:'synthetic-secret',
 SHOPIFY_TEST_ALLOW_WRITE:'false'};
const keypair=await webcrypto.subtle.generateKey(
 {name:'RSASSA-PKCS1-v1_5',modulusLength:2048,
  publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},
 true,['sign','verify']);
const jwk=await webcrypto.subtle.exportKey('jwk',keypair.publicKey);
jwk.kid=kid;jwk.alg='RS256';jwk.use='sig';
const jwksFetch=async url=>{
 assert.equal(url,domain+'/cdn-cgi/access/certs');
 return {ok:true,json:async()=>({keys:[jwk]})};
};
const base64url=buf=>Buffer.from(buf).toString('base64url');
async function jwt(change={}){
 const now=Math.floor(Date.now()/1000);
 const header=base64url(JSON.stringify({alg:'RS256',kid}));
 const payload=base64url(JSON.stringify({
 iss:domain,aud,nbf:now-30,exp:now+3600,...change}));
 const sig=await webcrypto.subtle.sign('RSASSA-PKCS1-v1_5',keypair.privateKey,
  new TextEncoder().encode(header+'.'+payload));
 return header+'.'+payload+'.'+base64url(sig);
}
const req=(path,token,method='GET')=>new Request('https://isolated.example.workers.dev'+path,{
 method,headers:token?{'Cf-Access-Jwt-Assertion':token}:{}
});
test('V97 no cloudflare Access token denies page and API without Shopify calls',async()=>{
 let called=false;
 const upstream=async()=>{called=true;};
 for(const path of ['/health','/schema-panel','/order-readback-schema-panel']){
  const r=await v97Handler(req(path),env,upstream,jwksFetch);
  assert.equal(r.status,401);
 }
 const api=await v97Handler(req('/order-readback-schema-check',null,'POST'),
  env,upstream,jwksFetch);
 assert.equal(api.status,401);assert.equal(called,false);
});
test('V97 valid signed token opens panel with no manual password field',async()=>{
 const tok=await jwt();
 const r=await v97Handler(req('/order-readback-schema-panel',tok),
  env,async()=>{throw Error('no shopify call');},jwksFetch);
 assert.equal(r.status,200);
 const html=await r.text();
 assert.doesNotMatch(html,/type="password"/);
 assert.doesNotMatch(html,/Bearer\s*\+/);
 assert.match(html,/Cloudflare Access/);
 assert.match(html,/order-readback-schema-check/);
});
test('V97 rejects invalid issuer, audience and expired JWT',async()=>{
 for(const change of [
  {iss:'https://other.cloudflareaccess.com'},
  {aud:'8'.repeat(64)},
  {exp:Math.floor(Date.now()/1000)-1},
  {nbf:Math.floor(Date.now()/1000)+300},
  {exp:Math.floor(Date.now()/1000)+3000000}
 ]){
  const value=await jwt(change);
  assert.equal(await verifyAccessJWT(req('/health',value),env,jwksFetch),false);
 }
});
test('V97 rejects forged signature even with valid claims',async()=>{
 const token=await jwt(),parts=token.split('.');
 parts[2]=parts[2].slice(0,-3)+'AAA';
 assert.equal(await verifyAccessJWT(req('/health',parts.join('.')),env,jwksFetch),false);
});
test('V97 unconfigured Access fails closed',async()=>{
 const token=await jwt();
 assert.equal(await verifyAccessJWT(req('/health',token),{
  ...env,ACCESS_POLICY_AUD:''},jwksFetch),false);
});
test('V97 valid Access JWT unlocks schema introspection with no admin token',async()=>{
 const tok=await jwt();
 const calls=[];
 const shopify=async(url,opts)=>{
  calls.push({url,opts});
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'synthetic-private-token'})};
  const data={currentAppInstallation:{accessScopes:[{handle:'read_orders'}]}};
  const body=JSON.parse(opts.body);
  assert.ok(body.query.startsWith('query('));
  data.order={fields:['id','displayFinancialStatus','currencyCode',
   'currentTotalPriceSet','test','transactions','transactionsCount',
   'metafield'].map(name=>({name,args:name==='transactions'?
    [{name:'first'}]:name==='metafield'?
     [{name:'namespace'},{name:'key'}]:[]}))};
  data.transaction={fields:['id','gateway','kind','status','test','amountSet']
   .map(name=>({name}))};
  return {ok:true,json:async()=>({data})};
 };
 const r=await v97Handler(req('/order-readback-schema-check',tok,'POST'),
  env,shopify,jwksFetch);
 const body=await r.json();
 assert.equal(r.status,200);
 assert.equal(body.all_readback_fields_verified,true);
 assert.equal(body.order_creation_allowed,false);
 assert.equal(calls.length,2);
});
test('V97 legacy writes still forbidden even after Access sign-in',async()=>{
 const tok=await jwt();
 const r=await v97Handler(req('/snapshot-test',tok,'POST'),env,
  async()=>{throw Error('must not reach Shopify');},jwksFetch);
 assert.equal(r.status,404);
});
