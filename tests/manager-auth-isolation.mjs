import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,pbkdf2Sync} from 'node:crypto';
import {managerAuth,verifyManagerSession} from '../manager-auth.js';
const password='synthetic-test-password';
const root='test-only-not-a-real-secret-'.repeat(2);
const salt='0123456789abcdef'.repeat(2);
const hash=pbkdf2Sync(createHmac('sha256',root).update('manager-password-v2:'+password).digest(),Buffer.from(salt,'hex'),100000,32,'sha256').toString('hex');
const env={ADMIN_TOKEN:root,ADMIN_PASSWORD_VERIFIER:'v2:'+salt+':'+hash,ADDRESS_LOOKUP_LIMITER:{limit:async()=>({success:true})}};
const noNetwork=()=>{throw Error('Unexpected network call');};
const request=(body={password},headers={},method='POST')=>new Request('https://test.invalid/admin/auth/login',{method,headers:{'Content-Type':'application/json',...headers},...(method==='POST'?{body:JSON.stringify(body)}:{})});
const call=(e=env,req=request())=>managerAuth(req,e,'login',noNetwork);
test('valid login issues verified session; different instance rejects it',async()=>{const r=await call();assert.equal(r.status,200);const {session_token:t}=await r.json();assert.equal(await verifyManagerSession(env,t),true);assert.equal(await verifyManagerSession({...env,ADMIN_TOKEN:root+'different'},t),false);assert.equal(await verifyManagerSession(env,t+'0'),false);});
for(const [name,e,req,status] of [
 ['wrong password',env,request({password:'wrong-password'}),401],
 ['missing root',{},request(),503],
 ['missing verifier',{...env,ADMIN_PASSWORD_VERIFIER:undefined},request(),401],
 ['missing limiter',{...env,ADDRESS_LOOKUP_LIMITER:undefined},request(),503],
 ['rate limit denied',{...env,ADDRESS_LOOKUP_LIMITER:{limit:async()=>({success:false})}},request(),429],
 ['limiter throws',{...env,ADDRESS_LOOKUP_LIMITER:{limit:async()=>{throw Error('mock failure');}}},request(),503],
 ['cross-origin',env,request({password},{Origin:'https://other.invalid'}),403],
 ['wrong method',env,request({}, {},'GET'),405],
 ['wrong content type',env,request({password},{'Content-Type':'text/plain'}),415],
 ['invalid request body',env,request([]),400],
])test(name,async()=>{const r=await call(e,req);assert.equal(r.status,status);assert.equal((await r.json()).session_token,undefined);});
