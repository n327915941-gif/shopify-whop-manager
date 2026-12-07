import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {Script} from 'node:vm';
import {updateCredential,deleteCredentialProfile} from '../v27-secrets.js';
import {enhanceAdminHtml} from '../admin-v27.js';
import worker from '../worker.js';
globalThis.crypto??=webcrypto;
const env={
 ADMIN_TOKEN:'verified-admin-token-1234567890123456789',
 CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),
 CLOUDFLARE_MANAGEMENT_TOKEN:'x'.repeat(50),
 SHOPIFY_STORES:JSON.stringify({store_01:{
  name:'Existing Store',domain:'existing.myshopify.com',client_id:'oldClient',
  client_secret:'oldSecret',whop_profile:'whop_01',enabled:true}}),
 WHOP_ACCOUNTS:JSON.stringify({whop_01:{
  name:'Existing Whop',account_id:'biz_Existing',product_id:'prod_Existing',
  api_key:'secretOldKey',webhook_secret:'secretOldWebhook',enabled:true}})
};
let saved;
let preservedBindings=[];
const mock=async(_url,options)=>{
 if(options.method==='GET')return Response.json({success:true,result:{bindings:[
  {name:'SHOPIFY_STORES',type:'plain_text',text:env.SHOPIFY_STORES},
  {name:'WHOP_ACCOUNTS',type:'secret_text'},
  {name:'ADMIN_TOKEN',type:'secret_text'},
  {name:'CLOUDFLARE_MANAGEMENT_TOKEN',type:'secret_text'},
  {name:'CLOUDFLARE_ACCOUNT_ID',type:'secret_text'}
 ]}});
 if(options.method==='PATCH'){
  const settings=JSON.parse(await options.body.get('settings').text());
  preservedBindings=settings.bindings;
  assert.equal(settings.bindings.length,5);
  assert.equal(settings.bindings.find(x=>x.name==='WHOP_ACCOUNTS').type,'inherit');
  assert.equal(settings.bindings.find(x=>x.name==='ADMIN_TOKEN').type,'inherit');
  const shopify=settings.bindings.find(x=>x.name==='SHOPIFY_STORES');
  assert.equal(shopify.type,'plain_text');
  saved=JSON.parse(shopify.text);
  return Response.json({success:true,result:{bindings:settings.bindings}});
 }
 const content=JSON.parse(options.body);
 saved=JSON.parse(content.text);
 return Response.json({success:true});
};
const add=async(kind,id,patch,create=true)=>updateCredential(env,{
 kind,id,confirm:id,create,patch
},mock);
let r=await add('whop','whop_production_02',{
 name:'Whop Production',note:'Testing Shopify A',account_id:'biz_New',
 product_id:'prod_New',api_key:'newSecretKey',webhook_secret:'newSecretHook',
 sandbox:false,enabled:false
});
assert.equal(r.status,200);
assert.equal(saved.whop_01.api_key,'secretOldKey');
assert.equal(saved.whop_production_02.note,'Testing Shopify A');
assert.equal(saved.whop_production_02.sandbox,false);
assert.equal(saved.whop_production_02.enabled,false);
r=await add('whop','whop_01',{name:'Would Overwrite',enabled:false,
 sandbox:true,account_id:'biz_Other',product_id:'prod_Other',
 api_key:'bad',webhook_secret:'bad'});
assert.equal(r.status,409);
r=await add('shopify','store_02',{name:'Store B',note:'Test merchant',enabled:false,
 domain:'test-two.myshopify.com',client_id:'clientB',client_secret:'secretB',
 whop_profile:'whop_01'});
assert.equal(r.status,200);
assert.equal(saved.store_01.client_secret,'oldSecret');
assert.equal(saved.store_02.note,'Test merchant');
assert.equal(preservedBindings.length,5);
r=await add('shopify','store_03',{name:'Broken',enabled:true,
 domain:'bad.myshopify.com',client_id:'clientB',client_secret:'secretB',
 whop_profile:'whop_01'});
assert.equal(r.status,200);
assert.equal(saved.store_03.enabled,true);
r=await add('shopify','store_03',{name:'Broken',enabled:false,
 domain:'bad.myshopify.com',client_id:'clientB',client_secret:'secretB',
 whop_profile:'missing'});
assert.equal(r.status,400);
const denied=await updateCredential(env,{
 kind:'shopify',id:'store_01',confirm:'store_01',patch:{whop_profile:'whop_01'}
},async()=>Response.json({success:false,errors:[{code:10000,message:'sensitive credentials here'}]},{status:401}));
const stale=await updateCredential(env,{
 kind:'shopify',id:'store_01',confirm:'store_01',patch:{whop_profile:'whop_01'}
},async(_url,options)=> {
 if(options.method==='GET')return Response.json({success:true,result:{bindings:[
  {name:'SHOPIFY_STORES',type:'plain_text',text:'{"store_01":{"name":"Someone else changed"}}'},
  {name:'WHOP_ACCOUNTS',type:'secret_text'}
 ]}});
 throw Error('Must not PATCH stale Shopify config');
});
assert.equal(stale.status,409);
const typeMismatch=await updateCredential(env,{
 kind:'shopify',id:'store_01',confirm:'store_01',patch:{whop_profile:'whop_01'}
},async(_url,options)=> {
 if(options.method==='GET')return Response.json({success:true,result:{bindings:[
  {name:'SHOPIFY_STORES',type:'secret_text'},
  {name:'WHOP_ACCOUNTS',type:'secret_text'}
 ]}});
 throw Error('Must not PATCH wrong binding type');
});
assert.equal(typeMismatch.status,409);
assert.equal(denied.status,502);
assert.equal(denied.result.reason,'CLOUDFLARE_TOKEN_AUTH_FAILED');
assert.equal(denied.result.cloudflare_http_status,401);
assert.deepEqual(denied.result.cloudflare_error_codes,[10000]);
assert.doesNotMatch(JSON.stringify(denied.result),/sensitive credentials/);
const config=await worker.fetch(new Request('https://worker.test/admin/config',{
 headers:{Authorization:'Bearer '+env.ADMIN_TOKEN}}),env);
assert.equal(config.status,200);
const d=await config.json();
assert.equal(d.whops[0].account_id,'biz_Existing');
assert.equal(d.stores[0].domain,'existing.myshopify.com');
const inv=await worker.fetch(new Request('https://worker.test/admin/credentials/inventory',{
 headers:{Authorization:'Bearer '+env.ADMIN_TOKEN}}),env);
assert.equal(inv.status,200);
const info=await inv.json();
assert.equal(info.whops[0].fields.account_id.value,'biz_Existing');
assert.equal(info.credential_values_exposed,false);
assert.doesNotMatch(JSON.stringify(info),/secretOldKey|oldSecret/);
const deleted=await deleteCredentialProfile({
 ...env,WHOP_ACCOUNTS:JSON.stringify({...JSON.parse(env.WHOP_ACCOUNTS),
  whop_test:{name:'Disposable',enabled:false,account_id:'biz_Disposable',
   product_id:'prod_Disposable',api_key:'test',webhook_secret:'test'}})
},{kind:'whop',id:'whop_test',confirm:'whop_test',acknowledge:'DELETE whop_test'},mock);
assert.equal(deleted.status,200);
assert.equal(saved.whop_test,undefined);
assert.ok(saved.whop_01);
const enabledUnbound=await deleteCredentialProfile({
 ...env,WHOP_ACCOUNTS:JSON.stringify({...JSON.parse(env.WHOP_ACCOUNTS),
  whop_test:{name:'Disposable',enabled:true,account_id:'biz_Disposable',
   product_id:'prod_Disposable',api_key:'test',webhook_secret:'test'}})
},{kind:'whop',id:'whop_test',confirm:'whop_test',acknowledge:'DELETE whop_test'},mock);
assert.equal(enabledUnbound.status,200);
assert.equal(saved.whop_test,undefined);
assert.ok(saved.whop_01);
const liveRemoval=await deleteCredentialProfile(env,
 {kind:'whop',id:'whop_01',confirm:'whop_01',acknowledge:'DELETE whop_01'},mock);
assert.equal(liveRemoval.status,409);
const boundRemoval=await deleteCredentialProfile({
 ...env,WHOP_ACCOUNTS:JSON.stringify({whop_01:{
  ...JSON.parse(env.WHOP_ACCOUNTS).whop_01,enabled:false}})
},{kind:'whop',id:'whop_01',confirm:'whop_01',acknowledge:'DELETE whop_01'},mock);
assert.equal(boundRemoval.status,409);
const badConfirmation=await deleteCredentialProfile(env,
 {kind:'whop',id:'whop_01',confirm:'whop_01',acknowledge:'wrong'},mock);
assert.equal(badConfirmation.status,400);
const enhanced=enhanceAdminHtml('<html><head></head><body><main></main></body></html>');
const js=enhanced.match(/<script id="v27-admin">([\s\S]*?)<\/script>/)?.[1];
assert.ok(js);
new Script(js);
assert.match(js,/v108AccountRegistry/);
assert.match(js,/CLOUDFLARE_TOKEN_AUTH_FAILED/);
assert.match(enhanced,/#v108AccountRegistry \.v27row\{display:grid/);
assert.match(enhanced,/#v108AccountRegistry #v108Inputs\{display:grid/);
assert.match(enhanced,/@media\(max-width:700px\)/);
assert.match(js,/v109credentialWorkspace/);
assert.match(js,/v110columns/);
assert.match(js,/v113-three-column/);
assert.match(js,/v113LayoutBuild/);
assert.match(js,/v110Shopify/);
assert.match(js,/v110Whop/);
assert.match(js,/v110Associations/);
assert.ok(js.includes('patch:{whop_profile:next}'));
assert.ok(enhanced.includes('#v108AccountRegistry .v110columns{display:grid'));
assert.match(js,/选择现有账户/);
assert.ok(js.includes('/admin/credentials/delete'));
assert.match(js,/create:true,patch/);
assert.match(js,/修改备注/);
assert.match(js,/Whop 官方 Account ID/);
assert.ok(js.includes("const webhookLabel=root.querySelector('input[data-field=\"webhook_secret\"]').closest('label');"));
assert.ok(js.includes('关联账户检查'));
assert.ok(js.includes('Shopify 店铺启用状态'));
assert.ok(js.includes('关联 Whop 账户启用状态'));
assert.ok(!js.includes("association.textContent='配置 Whop 关联'"));
r=await add('whop','whop_enabled_new',{name:'Enabled Whop',account_id:'biz_NewEnabled',product_id:'prod_NewEnabled',api_key:'newKey',webhook_secret:'newHook',sandbox:false,enabled:true});
assert.equal(r.status,200);
assert.equal(saved.whop_enabled_new.enabled,true);
r=await add('shopify','store_unbound',{name:'Unbound',domain:'unbound.myshopify.com',client_id:'client',client_secret:'secret',whop_profile:'',enabled:true});
assert.equal(r.status,400);
await import('./shared-whop-account-profiles.mjs');
console.log('PASS: multi-account create, notes, binding, secret isolation and admin UI');
