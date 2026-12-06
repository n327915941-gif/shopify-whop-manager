// RFC 4226 / RFC 6238 primitives. No authentication route is enabled by this module.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function encodeBase32(bytes){
 let acc=0,bits=0,out='';
 for(const byte of bytes){acc=(acc<<8)|byte;bits+=8;while(bits>=5){bits-=5;out+=alphabet[(acc>>>bits)&31];}}
 if(bits)out+=alphabet[(acc<<(5-bits))&31];
 return out;
}
export function decodeBase32(value){
 if(typeof value!=='string'||! /^[A-Z2-7]+$/.test(value))throw Error('Invalid Base32');
 let acc=0,bits=0;const out=[];
 for(const ch of value){acc=(acc<<5)|alphabet.indexOf(ch);bits+=5;if(bits>=8){bits-=8;out.push((acc>>>bits)&255);}}
 const bytes=Uint8Array.from(out);
 if(encodeBase32(bytes)!==value)throw Error('Noncanonical Base32');
 return bytes;
}
export function newTotpSecret(){return encodeBase32(crypto.getRandomValues(new Uint8Array(20)));}
export async function hotp(secret,counter,digits=6){
 if(!Number.isSafeInteger(counter)||counter<0||![6,8].includes(digits))throw Error('Invalid HOTP parameters');
 const msg=new ArrayBuffer(8);new DataView(msg).setBigUint64(0,BigInt(counter));
 const key=await crypto.subtle.importKey('raw',decodeBase32(secret),{name:'HMAC',hash:'SHA-1'},false,['sign']);
 const digest=new Uint8Array(await crypto.subtle.sign('HMAC',key,msg));
 const offset=digest[19]&15;
 const value=new DataView(digest.buffer).getUint32(offset)&0x7fffffff;
 return String(value%10**digits).padStart(digits,'0');
}
export async function matchTotp(secret,code,epochSeconds=Math.floor(Date.now()/1000)){
 if(typeof code!=='string'||!/^\d{6}$/.test(code)||!Number.isSafeInteger(epochSeconds)||epochSeconds<0)return null;
 const step=Math.floor(epochSeconds/30);let match=null;
 for(const counter of [step-1,step,step+1]){
  if(counter<0)continue;
  const expected=await hotp(secret,counter);let diff=0;
  for(let i=0;i<6;i++)diff|=expected.charCodeAt(i)^code.charCodeAt(i);
  if(diff===0)match=counter;
 }
 // Caller MUST atomically consume this counter in persistent storage before issuing a session.
 return match;
}
export function totpUri(secret,account='Administrator',issuer='Whop Shopify Manager'){
 if(decodeBase32(secret).length!==20)throw Error('Invalid enrollment secret');
 return 'otpauth://totp/'+encodeURIComponent(issuer)+':'+encodeURIComponent(account)+'?'+new URLSearchParams({secret,issuer,algorithm:'SHA1',digits:'6',period:'30'});
}
