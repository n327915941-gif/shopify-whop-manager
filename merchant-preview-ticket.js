const enc=new TextEncoder();
const rootReady=env=>typeof env.ADMIN_TOKEN==='string'&&env.ADMIN_TOKEN.length>=32;
const identifier=value=>/^[A-Za-z0-9_-]{1,64}$/.test(String(value||''));
const domain=value=>/^[a-z0-9-]+\.myshopify\.com$/.test(String(value||''));
async function key(env,usages){
  return crypto.subtle.importKey('raw',enc.encode(env.ADMIN_TOKEN),{name:'HMAC',hash:'SHA-256'},false,usages);
}
const message=(id,shop,exp,nonce)=>enc.encode('merchant-read-only-cart-preview-v1:'+id+':'+shop+':'+exp+':'+nonce);
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
export async function issueMerchantPreviewTicket(env,id,shop,now=Math.floor(Date.now()/1000)){
  if(!rootReady(env)||!identifier(id)||!domain(shop))throw Error('PREVIEW_TICKET_UNAVAILABLE');
  const exp=String(now+900),nonce=hex(crypto.getRandomValues(new Uint8Array(16)));
  const sig=hex(await crypto.subtle.sign('HMAC',await key(env,['sign']),message(id,shop,exp,nonce)));
  return 'mp1.'+exp+'.'+nonce+'.'+sig;
}
export async function verifyMerchantPreviewTicket(env,id,shop,ticket,now=Math.floor(Date.now()/1000)){
  if(!rootReady(env)||!identifier(id)||!domain(shop)||typeof ticket!=='string')return false;
  const m=/^mp1\.(\d{1,12})\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(ticket);
  if(!m||Number(m[1])<=now||Number(m[1])>now+900)return false;
  return crypto.subtle.verify('HMAC',await key(env,['verify']),Uint8Array.from(m[3].match(/../g),x=>parseInt(x,16)),message(id,shop,m[1],m[2]));
}
