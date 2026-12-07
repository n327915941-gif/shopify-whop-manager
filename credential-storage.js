// Dedicated account configuration only. No payment or order records.
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', {fatal:true});
const schema = 'CREATE TABLE IF NOT EXISTS manager_credentials (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, nonce TEXT NOT NULL, ciphertext TEXT NOT NULL)';
const hex = bytes => Array.from(bytes, b=>b.toString(16).padStart(2,'0')).join('');
function unhex(s) {
  if(typeof s!=='string'||s.length%2||!/^[0-9a-f]+$/i.test(s)) throw new Error('Invalid encrypted configuration');
  return Uint8Array.from(s.match(/../g), x=>parseInt(x,16));
}
function validate(value) {
  if(!value||typeof value!=='object'||Array.isArray(value)) throw new Error('Invalid account configuration');
  for(const kind of ['shopify','whop']) {
    const records=value[kind];
    if(!records||typeof records!=='object'||Array.isArray(records)) throw new Error('Invalid account inventory');
    for(const [id,record] of Object.entries(records)) {
      if(!/^[A-Za-z0-9_-]{1,64}$/.test(id)||['__proto__','constructor','prototype'].includes(id)||!record||typeof record!=='object'||Array.isArray(record)) throw new Error('Invalid account record');
    }
  }
  return value;
}
// Optional application encryption; otherwise rely on D1 encryption at rest.
async function key(env) {
  const raw=env.MANAGER_CREDENTIAL_KEY;
  if(typeof raw!=='string'||!/^[0-9a-f]{64}$/i.test(raw)) throw new Error('Manager encryption key unavailable');
  return crypto.subtle.importKey('raw',unhex(raw),'AES-GCM',false,['encrypt','decrypt']);
}
const aad = revision => encoder.encode('manager-credentials-v1:'+revision);
async function seal(env,value,revision) {
  validate(value);
  if(!env.MANAGER_CREDENTIAL_KEY) return ['platform-managed-v1',JSON.stringify(value)];
  const nonce=crypto.getRandomValues(new Uint8Array(12));
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce,additionalData:aad(revision)},await key(env),encoder.encode(JSON.stringify(value)));
  return [hex(nonce),hex(new Uint8Array(encrypted))];
}
async function open(env,row) {
  const revision=row.revision;
  if(!Number.isSafeInteger(revision)||revision<1) throw new Error('Invalid account revision');
  if(row.nonce==='platform-managed-v1') return {revision,value:validate(JSON.parse(row.ciphertext))};
  const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:unhex(row.nonce),additionalData:aad(revision)},await key(env),unhex(row.ciphertext));
  return {revision,value:validate(JSON.parse(decoder.decode(clear)))};
}
export async function readCredentialSnapshot(env) {
  if(!env.MANAGER_DB) throw new Error('Manager database unavailable');
  const row=await env.MANAGER_DB.prepare('SELECT revision, nonce, ciphertext FROM manager_credentials WHERE id=1').first();
  return row?open(env,row):null;
}
// Explicit migration only; never replace an existing snapshot.
export async function initializeCredentialSnapshot(env) {
  if(env.MANAGER_CREDENTIAL_KEY) await key(env);
  const value=validate({shopify:JSON.parse(env.SHOPIFY_STORES),whop:JSON.parse(env.WHOP_ACCOUNTS)});
  const [nonce,ciphertext]=await seal(env,value,1);
  await env.MANAGER_DB.prepare(schema).run();
  const result=await env.MANAGER_DB.prepare('INSERT INTO manager_credentials (id,revision,nonce,ciphertext) VALUES (1,1,?,?) ON CONFLICT(id) DO NOTHING').bind(nonce,ciphertext).run();
  return {created:result.meta.changes===1,snapshot:await readCredentialSnapshot(env)};
}
// Compare-and-swap protects both inventories and their associations together.
export async function writeCredentialSnapshot(env,expectedRevision,value) {
  if(!Number.isSafeInteger(expectedRevision)||expectedRevision<1||expectedRevision>=Number.MAX_SAFE_INTEGER) throw new Error('Invalid expected revision');
  const current=await readCredentialSnapshot(env);
  if(!current||current.revision!==expectedRevision) return {ok:false,revision:expectedRevision};
  const revision=expectedRevision+1;
  const [nonce,ciphertext]=await seal(env,value,revision);
  const result=await env.MANAGER_DB.prepare('UPDATE manager_credentials SET revision=?,nonce=?,ciphertext=? WHERE id=1 AND revision=?').bind(revision,nonce,ciphertext,expectedRevision).run();
  return {ok:result.meta.changes===1,revision};
}

// Archive the original encrypted row before retiring explicitly tagged sandbox accounts.
// A revision guard on both statements prevents stale inventory writes during rollout.
async function retireSandboxAccounts(env,snapshot) {
  const retired=new Set(Object.entries(snapshot.value.whop).filter(([,w])=>w.sandbox===true).map(([id])=>id));
  if(!retired.size)return snapshot;
  const value=structuredClone(snapshot.value);
  for(const id of retired)delete value.whop[id];
  for(const store of Object.values(value.shopify)){
    if(!retired.has(store.whop_profile))continue;
    Object.assign(store,{whop_profile:'',enabled:false,enable_order_import:false,enable_webhook_order_sync:false,whop_embed_test_enabled:false});
    delete store.whop_embed_test_plan_id;
    delete store.whop_token_payment_enabled;
    delete store.whop_sandbox_order_write_enabled;
  }
  const revision=snapshot.revision+1;
  const [nonce,ciphertext]=await seal(env,value,revision);
  const db=env.MANAGER_DB;
  const results=await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS manager_retired_snapshot (revision INTEGER PRIMARY KEY, nonce TEXT NOT NULL, ciphertext TEXT NOT NULL)'),
    db.prepare('INSERT INTO manager_retired_snapshot SELECT revision,nonce,ciphertext FROM manager_credentials WHERE id=1 AND revision=?').bind(snapshot.revision),
    db.prepare('UPDATE manager_credentials SET revision=?,nonce=?,ciphertext=? WHERE id=1 AND revision=?').bind(revision,nonce,ciphertext,snapshot.revision)
  ]);
  if(results[2].meta.changes===1)return {revision,value};
  const current=await readCredentialSnapshot(env);
  if(!current||Object.values(current.value.whop).some(w=>w.sandbox===true))throw Error('Account migration changed concurrently; retry');
  return current;
}

// Activation is explicit. Before activation the legacy environment remains authoritative.
export async function credentialEnvironment(env) {
  if(env.MANAGER_STORAGE_MODE!=='d1') return env;
  let snapshot=await readCredentialSnapshot(env);
  if(!snapshot) throw new Error('Manager migration not initialized');
  if(env.WORKER_BASE_URL==='https://583358.xyz')snapshot=await retireSandboxAccounts(env,snapshot);
  return Object.assign(Object.create(env),{
    SHOPIFY_STORES:JSON.stringify(snapshot.value.shopify),
    WHOP_ACCOUNTS:JSON.stringify(snapshot.value.whop),
    MANAGER_CREDENTIAL_REVISION:snapshot.revision
  });
}
export async function persistCredentialInventory(env,kind,next) {
  if(!['shopify','whop'].includes(kind)) throw new Error('Invalid inventory kind');
  const revision=env.MANAGER_CREDENTIAL_REVISION;
  const value={shopify:JSON.parse(env.SHOPIFY_STORES),whop:JSON.parse(env.WHOP_ACCOUNTS)};
  value[kind]=next;
  const saved=await writeCredentialSnapshot(env,revision,value);
  return saved.ok?{ok:true,status:200,result:{success:true,storage:'d1',revision:saved.revision}}:
    {ok:false,status:409,result:{error:'Account configuration changed; refresh and retry'}};
}
