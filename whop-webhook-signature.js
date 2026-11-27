// Whop webhook HMAC guard. Pure verification, no writes or external I/O.
// Uses the exact raw UTF-8 bytes supplied by Whop (never re-stringify JSON).
export async function verifyWhopWebhookSignature({
  id,timestamp,signature,raw,secret,nowSeconds=Math.floor(Date.now()/1000)
}){
  const fail=reason=>({ok:false,reason});
  if(typeof id!=='string'||id.length<1||id.length>200||
     !/^[\x21-\x7e]+$/.test(id))
    return fail('invalid_webhook_id');
  if(typeof timestamp!=='string'||!/^\d{1,12}$/.test(timestamp))
    return fail('invalid_webhook_timestamp');
  const ts=Number(timestamp);
  if(!Number.isSafeInteger(ts)||Math.abs(nowSeconds-ts)>300)
    return fail('expired_webhook_timestamp');
  if(!(raw instanceof Uint8Array)||raw.length<1||raw.length>1048576)
    return fail('invalid_webhook_payload_length');
  if(typeof secret!=='string'||secret.length<1||
     typeof signature!=='string'||signature.length<4||signature.length>4096)
    return fail('missing_webhook_signature');
  const prefix=new TextEncoder().encode(id+'.'+timestamp+'.');
  const signed=new Uint8Array(prefix.length+raw.length);
  signed.set(prefix);
  signed.set(raw,prefix.length);
  let key;
  try{
    key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),
      {name:'HMAC',hash:'SHA-256'},false,['verify']);
  }catch{return fail('webhook_crypto_unavailable');}
  for(const part of signature.trim().split(/\s+/)){
    const match=/^v1,([A-Za-z0-9+/]{43}=)$/.exec(part);
    if(!match)continue;
    try{
      const bytes=Uint8Array.from(atob(match[1]),ch=>ch.charCodeAt(0));
      if(bytes.length===32&&await crypto.subtle.verify(
        'HMAC',key,bytes,signed))
        return {ok:true,reason:'verified'};
    }catch{}
  }
  return fail('invalid_webhook_signature');
}
