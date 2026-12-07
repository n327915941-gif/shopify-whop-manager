import assert from 'node:assert/strict';
import {updateCredential,deleteCredentialProfile,credentialRecordRevision} from '../v27-secrets.js';
import { DatabaseSync } from 'node:sqlite';
import { initializeCredentialSnapshot, readCredentialSnapshot, writeCredentialSnapshot, credentialEnvironment, persistCredentialInventory } from '../credential-storage.js';

const db = new DatabaseSync(':memory:');
const binding = {async batch(statements) {
  db.exec('BEGIN');
  try{const result=[];for(const s of statements)result.push(await s.run());db.exec('COMMIT');return result;}
  catch(e){db.exec('ROLLBACK');throw e;}
},prepare(sql) {
  const wrap = args => ({
    async first() { return db.prepare(sql).get(...args) ?? null; },
    async run() { return {meta:{changes:Number(db.prepare(sql).run(...args).changes)}}; }
  });
  return {...wrap([]),bind:(...args)=>wrap(args)};
}};
const original={shopify:{store_a:{enabled:true,whop:'whop_a',secret:'fixture-shopify'}},whop:{whop_a:{enabled:true,secret:'fixture-whop'}}};
const env={MANAGER_DB:binding,MANAGER_CREDENTIAL_KEY:'ab'.repeat(32),SHOPIFY_STORES:JSON.stringify(original.shopify),WHOP_ACCOUNTS:JSON.stringify(original.whop)};
try {
  assert.equal(await credentialEnvironment(env),env);
  const noKey={...env,MANAGER_CREDENTIAL_KEY:''};
  const platform=await initializeCredentialSnapshot(noKey);
  assert.deepEqual(platform.snapshot.value,original);
  assert.equal(db.prepare('SELECT nonce FROM manager_credentials').get().nonce,'platform-managed-v1');
  assert.equal((await writeCredentialSnapshot(noKey,1,original)).ok,true);
  db.prepare('DELETE FROM manager_credentials').run();
  const first=await initializeCredentialSnapshot(env);
  assert.equal(first.created,true);
  assert.deepEqual(first.snapshot.value,original);
  const raw=db.prepare('SELECT * FROM manager_credentials').get();
  assert.equal(raw.nonce.length,24);
  assert.ok(!raw.ciphertext.includes('fixture'));
  assert.ok(!raw.ciphertext.includes(Buffer.from('fixture-whop').toString('hex')));
  await assert.rejects(readCredentialSnapshot({...env,MANAGER_CREDENTIAL_KEY:'cd'.repeat(32)}));
  await assert.rejects(writeCredentialSnapshot(noKey,1,original));
  assert.equal(db.prepare('SELECT nonce FROM manager_credentials').get().nonce.length,24);
  const active=await credentialEnvironment({...env,MANAGER_STORAGE_MODE:'d1'});
  const next={...original.shopify,store_b:{enabled:false}};
  assert.equal((await persistCredentialInventory(active,'shopify',next)).ok,true);
  assert.equal((await persistCredentialInventory(active,'whop',{})).status,409);
  const current=await credentialEnvironment({...env,MANAGER_STORAGE_MODE:'d1'});
  assert.equal((await persistCredentialInventory(current,'shopify',{store_b:{enabled:true}})).ok,true);
  const snapshot=await readCredentialSnapshot(env);
  assert.deepEqual(snapshot.value,{shopify:{store_b:{enabled:true}},whop:original.whop});
  assert.equal((await initializeCredentialSnapshot(env)).created,false);
  assert.deepEqual(await readCredentialSnapshot(env),snapshot);
  const results=await Promise.all([writeCredentialSnapshot(env,snapshot.revision,snapshot.value),writeCredentialSnapshot(env,snapshot.revision,snapshot.value)]);
  assert.equal(results.filter(x=>x.ok).length,1);
  db.prepare('UPDATE manager_credentials SET revision=revision+1').run();
  await assert.rejects(readCredentialSnapshot(env));
  db.prepare('DELETE FROM manager_credentials').run();
  const store={domain:'example.myshopify.com',client_id:'fixture-id',client_secret:'fixture-secret',enabled:false,whop_profile:'whop_a',enable_order_import:true,enable_webhook_order_sync:true};
  const whop={account_id:'biz_Test',product_id:'prod_Test',api_key:'fixture-key',webhook_secret:'fixture-hook',sandbox:false,enabled:false};
  const associationEnv={...env,ADMIN_TOKEN:'fixture-admin',MANAGER_STORAGE_MODE:'d1',SHOPIFY_STORES:JSON.stringify({store_a:store}),WHOP_ACCOUNTS:JSON.stringify({whop_a:{...whop,enabled:true},whop_b:whop})};
  await initializeCredentialSnapshot(associationEnv);
  const initial=await readCredentialSnapshot(associationEnv);
  const mixed=structuredClone(initial.value);
  mixed.whop.retired={...whop,sandbox:true};
  mixed.shopify.old_store={...store,domain:'other.myshopify.com',whop_profile:'retired',enabled:true};
  await writeCredentialSnapshot(associationEnv,initial.revision,mixed);
  const oldRow=db.prepare('SELECT revision,nonce,ciphertext FROM manager_credentials').get();
  const legacy={...associationEnv,WORKER_BASE_URL:'https://583358.xyz'};
  const migratedEnv=await credentialEnvironment(legacy);
  assert.equal(JSON.parse(migratedEnv.WHOP_ACCOUNTS).retired,undefined);
  const cleaned=JSON.parse(migratedEnv.SHOPIFY_STORES);
  assert.equal(cleaned.old_store.enabled,false);
  assert.equal(cleaned.old_store.whop_profile,'');
  assert.deepEqual(cleaned.store_a,store);
  assert.deepEqual(db.prepare('SELECT revision,nonce,ciphertext FROM manager_retired_snapshot').get(),oldRow);
  assert.equal((await credentialEnvironment(legacy)).MANAGER_CREDENTIAL_REVISION,migratedEnv.MANAGER_CREDENTIAL_REVISION);
  const before=await credentialEnvironment(associationEnv);
  const noNetwork=async()=>{throw Error('Unexpected external request');};
  const result=await updateCredential(before,{kind:'shopify',id:'store_a',confirm:'store_a',patch:{whop_profile:'whop_b'}},noNetwork);
  assert.equal(result.ok,true);
  assert.equal(result.result.enabled_whop_id,'whop_b');
  assert.equal(typeof result.result.enabled_whop_revision,'string');
  const associated=(await readCredentialSnapshot(associationEnv)).value;
  assert.equal(associated.shopify.store_a.enabled,true);
  assert.equal(associated.whop.whop_b.enabled,true);
  assert.equal(associated.whop.whop_a.enabled,true);
  assert.equal(associated.shopify.store_a.enable_order_import,false);
  assert.equal(associated.shopify.store_a.enable_webhook_order_sync,false);
  assert.equal((await updateCredential(before,{kind:'shopify',id:'store_a',confirm:'store_a',patch:{whop_profile:'whop_b'}},noNetwork)).status,409);
  const after=await credentialEnvironment(associationEnv);
  assert.equal((await deleteCredentialProfile(after,{kind:'whop',id:'whop_b',confirm:'whop_b',acknowledge:'DELETE whop_b'},noNetwork)).status,409);
  assert.equal((await updateCredential(after,{kind:'shopify',id:'store_a',confirm:'store_a',patch:{whop_profile:''}},noNetwork)).ok,true);
  const unbound=(await readCredentialSnapshot(associationEnv)).value;
  assert.equal(unbound.shopify.store_a.enabled,false);
  assert.equal(unbound.whop.whop_b.enabled,true);
  assert.equal(unbound.whop.whop_a.enabled,true);
  console.log('PASS atomic account activation, stale write rejection, association deletion guard and unbind');
  // Exercise full inventory create/edit/delete and migration idempotence without external writes.
  const migrated=await readCredentialSnapshot(associationEnv);
  const legacyChanged={...associationEnv,SHOPIFY_STORES:'{}',WHOP_ACCOUNTS:'{}'};
  assert.equal((await initializeCredentialSnapshot(legacyChanged)).created,false);
  assert.deepEqual(await readCredentialSnapshot(associationEnv),migrated);
  for(const kind of ['shopify','whop']){
    const id=kind==='shopify'?'store_fixture':'whop_fixture';
    const fixture=kind==='shopify'?{...store,domain:'fixture-other.myshopify.com',whop_profile:'',enabled:false,enable_order_import:false,enable_webhook_order_sync:false}:{...whop,api_key:'fixture-other-key',webhook_secret:'fixture-other-hook',enabled:false};
    let runtime=await credentialEnvironment(associationEnv);
    const inventory=JSON.parse(runtime[kind==='shopify'?'SHOPIFY_STORES':'WHOP_ACCOUNTS']);
    assert.equal((await persistCredentialInventory(runtime,kind,{...inventory,[id]:fixture})).ok,true);
    runtime=await credentialEnvironment(associationEnv);
    const created=JSON.parse(runtime[kind==='shopify'?'SHOPIFY_STORES':'WHOP_ACCOUNTS']);
    assert.deepEqual(created[id],fixture);
    assert.equal((await updateCredential(runtime,{kind,id,confirm:id,patch:{note:'fixture edited'}},noNetwork)).ok,true);
    runtime=await credentialEnvironment(associationEnv);
    assert.equal(JSON.parse(runtime[kind==='shopify'?'SHOPIFY_STORES':'WHOP_ACCOUNTS'])[id].note,'fixture edited');
    assert.equal((await deleteCredentialProfile(runtime,{kind,id,confirm:id,acknowledge:'DELETE '+id},noNetwork)).result.success,true);
    const final=await readCredentialSnapshot(associationEnv);
    assert.equal(Object.hasOwn(final.value[kind],id),false);
    assert.deepEqual(final.value[kind==='shopify'?'whop':'shopify'],migrated.value[kind==='shopify'?'whop':'shopify']);
  }
  // Branding updates must not mutate other account data or require provider calls.
  const logoBefore=await readCredentialSnapshot(associationEnv);
  const logoEnv=await credentialEnvironment(associationEnv);
  const revision=await credentialRecordRevision(logoEnv,'shopify','store_a',logoBefore.value.shopify.store_a);
  const request=value=>({kind:'shopify',id:'store_a',confirm:'store_a',expected_revision:revision,patch:{checkout_logo:value}});
  for(const value of ['http://example.com/logo.png','https://user:pass@example.com/logo.png','https://127.0.0.1/logo.png','https://example.com/a#fragment','data:image/svg+xml;base64,AAAA','data:image/png;base64,AAAA','x'.repeat(100001)]){
    assert.equal((await updateCredential(logoEnv,request(value),noNetwork)).status,400);
  }
  assert.equal((await updateCredential(logoEnv,{...request('https://example.com/logo.avif'),expected_revision:'stale'},noNetwork)).status,409);
  const url='https://example.com/logo.avif';
  const logoSaved=await updateCredential(logoEnv,request(url),noNetwork);
  assert.equal(logoSaved.ok,true);
  const refreshed=await readCredentialSnapshot(associationEnv);
  assert.deepEqual(refreshed.value,{...logoBefore.value,shopify:{...logoBefore.value.shopify,store_a:{...logoBefore.value.shopify.store_a,checkout_logo:url}}});
  const logoCurrent=await credentialEnvironment(associationEnv);
  const currentRev=await credentialRecordRevision(logoCurrent,'shopify','store_a',refreshed.value.shopify.store_a);
  const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ1sAAAAASUVORK5CYII=';
  const pngSaved=await updateCredential(logoCurrent,{...request(png),expected_revision:currentRev},noNetwork);
  assert.equal(pngSaved.ok,true);
  const pngState=await readCredentialSnapshot(associationEnv);
  assert.equal(pngState.value.shopify.store_a.checkout_logo,png);
  const pngEnv=await credentialEnvironment(associationEnv);
  const pngRev=await credentialRecordRevision(pngEnv,'shopify','store_a',pngState.value.shopify.store_a);
  assert.equal((await updateCredential(pngEnv,{...request(''),expected_revision:pngRev},noNetwork)).ok,true);
  assert.deepEqual((await readCredentialSnapshot(associationEnv)).value,logoBefore.value);
  console.log('PASS per-store branding URL and PNG persistence, invalid inputs, stale revision and deletion');
  const encrypted=db.prepare('SELECT nonce,ciphertext FROM manager_credentials').get();
  assert.equal(encrypted.nonce.length,24);
  assert.ok(!encrypted.ciphertext.includes('fixture-secret'));
  console.log('PASS migration idempotence and encrypted inventory lifecycle');
  console.log('PASS D1 credential storage SQLite regression');
} finally { db.close(); }
