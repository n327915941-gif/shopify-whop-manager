// Separate from merchant inventory. Always encrypt authentication secrets.
const enc=new TextEncoder(),dec=new TextDecoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const bytes=s=>{if(typeof s!=='string'||! /^(?:[0-9a-f]{2})+$/.test(s))throw Error('Invalid ciphertext');return Uint8Array.from(s.match(/../g),x=>parseInt(x,16));};
async function key(env){
 if(typeof env.ADMIN_TOKEN!=='string'||env.ADMIN_TOKEN.length<32)throw Error('Security key unavailable');
 const root=await crypto.subtle.importKey('raw',enc.encode(env.ADMIN_TOKEN),'HKDF',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode('manager-totp-storage-v1'),info:enc.encode('AES-GCM')},root,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
const aad=revision=>enc.encode('manager-totp-state:'+revision);
export async function initTotpStorage(env){
 if(!env.MANAGER_DB)throw Error('Security database unavailable');
 await env.MANAGER_DB.prepare('CREATE TABLE IF NOT EXISTS manager_totp_state (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, nonce TEXT NOT NULL, ciphertext TEXT NOT NULL)').run();
}
export async function readTotpState(env){
 await initTotpStorage(env);
 const row=await env.MANAGER_DB.prepare('SELECT revision,nonce,ciphertext FROM manager_totp_state WHERE id=1').first();
 if(!row)return {revision:0,value:{enabled:false}};
 if(!Number.isSafeInteger(row.revision)||row.revision<1)throw Error('Invalid security revision');
 const value=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(row.nonce),additionalData:aad(row.revision)},await key(env),bytes(row.ciphertext))));
 if(typeof value?.enabled!=='boolean')throw Error('Invalid security state');
 return {revision:row.revision,value};
}
export async function writeTotpState(env,expected,value){
 if(!Number.isSafeInteger(expected)||expected<0||expected>=Number.MAX_SAFE_INTEGER||typeof value?.enabled!=='boolean')throw Error('Invalid security update');
 await initTotpStorage(env);
 const revision=expected+1,iv=crypto.getRandomValues(new Uint8Array(12));
 const ciphertext=hex(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(revision)},await key(env),enc.encode(JSON.stringify(value))));
 const statement=expected===0?env.MANAGER_DB.prepare('INSERT INTO manager_totp_state (id,revision,nonce,ciphertext) VALUES (1,?,?,?) ON CONFLICT(id) DO NOTHING').bind(revision,hex(iv),ciphertext):env.MANAGER_DB.prepare('UPDATE manager_totp_state SET revision=?,nonce=?,ciphertext=? WHERE id=1 AND revision=?').bind(revision,hex(iv),ciphertext,expected);
 const result=await statement.run();
 return result.meta.changes===1;
}
// Consume a validated counter against the exact snapshot used to validate it.
// Concurrent changes require a fresh authentication attempt, never a session.
export async function consumeTotpCounter(env,snapshot,counter){
 if(!snapshot.value.enabled||!Number.isSafeInteger(counter)||counter<0||counter<=(snapshot.value.lastCounter??-1))return false;
 return writeTotpState(env,snapshot.revision,{...snapshot.value,lastCounter:counter});
}
