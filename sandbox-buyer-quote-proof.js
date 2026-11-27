// Short-lived signed evidence that the buyer just re-ran the authoritative
// Shopify quote for this exact store/cart/customer/total hash.
// A stored per-cart Plan may outlive the original 15-minute quote, but cannot
// be mounted without a fresh independently verified Shopify quote.
const valid=(storeId,digest)=>/^[A-Za-z0-9_-]{1,64}$/.test(String(storeId||''))&&
  /^[a-f0-9]{64}$/.test(String(digest||''));
const keyFor=async env=>{
  if(typeof env?.ADMIN_TOKEN!=='string'||env.ADMIN_TOKEN.length<24)
    throw Error('QUOTE_PROOF_SECRET_MISSING');
  return crypto.subtle.importKey('raw',new TextEncoder().encode(env.ADMIN_TOKEN),
    {name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
};
const message=(storeId,digest,seconds)=>
  new TextEncoder().encode('sandbox-buyer-quote-v1:'+storeId+':'+digest+':'+seconds);
export async function issueSandboxBuyerQuoteProof(env,storeId,digest,
  seconds=Math.floor(Date.now()/1000)){
  if(!valid(storeId,digest)||!Number.isSafeInteger(seconds)||seconds<=0)
    throw Error('QUOTE_PROOF_INPUT_INVALID');
  const signature=await crypto.subtle.sign('HMAC',await keyFor(env),
    message(storeId,digest,seconds));
  const hex=[...new Uint8Array(signature)]
    .map(n=>n.toString(16).padStart(2,'0')).join('');
  return String(seconds)+'.'+hex;
}
export async function verifySandboxBuyerQuoteProof(env,storeId,digest,proof,
  nowSeconds=Math.floor(Date.now()/1000)){
  if(!valid(storeId,digest)||typeof proof!=='string'||
     !/^\d{10,12}\.[a-f0-9]{64}$/.test(proof))return false;
  const [stamp,hex]=proof.split('.');
  const seconds=Number(stamp);
  if(!Number.isSafeInteger(seconds)||Math.abs(nowSeconds-seconds)>300)return false;
  try{
    const signature=Uint8Array.from(hex.match(/../g),x=>parseInt(x,16));
    return crypto.subtle.verify('HMAC',await keyFor(env),signature,
      message(storeId,digest,seconds));
  }catch{return false;}
}
