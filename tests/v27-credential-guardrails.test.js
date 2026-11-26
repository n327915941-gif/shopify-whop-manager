import test from 'node:test';
import assert from 'node:assert/strict';
import {updateCredential} from '../v27-secrets.js';

function fixture() {
  const whops={whop_01:{name:'Test',account_id:'biz_abc123',product_id:'prod_abc123',api_key:'whop_key_example',webhook_secret:'webhook_example',enabled:true}};
  const stores={store_01:{name:'Test Store',domain:'test-shop.myshopify.com',client_id:'client_example',client_secret:'secret_example',whop_profile:'whop_01',enabled:true}};
  return {
    SHOPIFY_STORES:JSON.stringify(stores),
    WHOP_ACCOUNTS:JSON.stringify(whops),
    CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),
    CLOUDFLARE_MANAGEMENT_TOKEN:'t'.repeat(40)
  };
}
const body=(kind,id,patch)=>({kind,id,confirm:id,patch});
const neverFetch=()=>{throw Error('Unexpected outbound request');};

test('rejects prototype-chain account identifiers without making a request',async()=>{
  for(const id of ['__proto__','constructor','prototype']){
    const result=await updateCredential(fixture(),body('shopify',id,{name:'bad'}),neverFetch);
    assert.equal(result.status,400);
  }
});

test('fails closed on malformed stored JSON',async()=>{
  const env=fixture();
  env.SHOPIFY_STORES='not json';
  const result=await updateCredential(env,body('shopify','store_01',{name:'New'}),neverFetch);
  assert.equal(result.status,503);
});

test('rejects invalid existing profile objects',async()=>{
  const env=fixture();
  env.SHOPIFY_STORES=JSON.stringify({store_01:null});
  const result=await updateCredential(env,body('shopify','store_01',{name:'New'}),neverFetch);
  assert.equal(result.status,400);
});

test('updates only selected profile and preserves unrelated credentials',async()=>{
  const env=fixture();
  const old=JSON.parse(env.SHOPIFY_STORES);
  old.store_02={...old.store_01,domain:'other-shop.myshopify.com',client_secret:'preserve_secret'};
  env.SHOPIFY_STORES=JSON.stringify(old);
  let calls=0;
  const fakeFetch=async(url,options)=>{
    calls++;
    assert.match(url,/workers\/scripts\/whop-to-shopify\/secrets$/);
    const payload=JSON.parse(options.body);
    assert.equal(payload.name,'SHOPIFY_STORES');
    const updated=JSON.parse(payload.text);
    assert.equal(updated.store_01.name,'Renamed');
    assert.equal(updated.store_01.client_secret,'secret_example');
    assert.deepEqual(updated.store_02,old.store_02);
    return {ok:true,json:async()=>({success:true})};
  };
  const result=await updateCredential(env,body('shopify','store_01',{name:'Renamed'}),fakeFetch);
  assert.equal(result.status,200);
  assert.equal(calls,1);
  assert.equal(JSON.stringify(result.result).includes('secret_example'),false);
});

test('rejects configuration edits without independent Cloudflare authority',async()=>{
  const env=fixture();
  delete env.CLOUDFLARE_MANAGEMENT_TOKEN;
  const result=await updateCredential(env,body('whop','whop_01',{name:'Updated'}),neverFetch);
  assert.equal(result.status,503);
});
