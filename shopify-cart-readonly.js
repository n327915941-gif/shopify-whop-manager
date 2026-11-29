// Shared read-only Shopify cart parsing and product price snapshot.
// No payment, order creation, or environment release decisions.
export function v26ParseCart(raw) {
  if (typeof raw !== 'string' || raw.length > 30000 || !/^[A-Za-z0-9+/_=-]+$/.test(raw))
    throw Error('Valid encoded cart required');
  const normalized = raw.replace(/-/g,'+').replace(/_/g,'/');
  const bytes = Uint8Array.from(atob(normalized.padEnd(Math.ceil(normalized.length/4)*4,'=')),c=>c.charCodeAt(0));
  const cart = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if (!cart || !Array.isArray(cart.items) || !cart.items.length || cart.items.length>20)
    throw Error('Cart must contain 1-20 items');
  if (String(cart.currency).toUpperCase()!=='USD') throw Error('USD cart required');
  const items=cart.items.map(x=>{
    const variantId=String(x.variant_id||'');
    const qty=Number(x.quantity);
    if (!/^\d{1,20}$/.test(variantId)||!Number.isSafeInteger(qty)||qty<1||qty>99)
      throw Error('Invalid cart variant/quantity');
    return {variantId,quantity:qty};
  });
  const claimedSubtotal=Number(cart.totalCents);
  return {items,claimedSubtotal:Number.isSafeInteger(claimedSubtotal)&&claimedSubtotal>0?claimedSubtotal:null};
}
export async function v26CartSnapshot(store,cart,{readPrimaryOrigin=false}={}) {
  const auth=await fetch('https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',client_id:store.client_id,client_secret:store.client_secret})
  });
  if (!auth.ok) throw Error('Shopify authentication failed');
  const token=(await auth.json()).access_token;
  if (typeof token!=='string'||!token) throw Error('No access token');
  const ids=cart.items.map(x=>'gid://shopify/ProductVariant/'+x.variantId);
  const query='query($ids:[ID!]!){shop{currencyCode} nodes(ids:$ids){... on ProductVariant{id title price image{url} product{title status featuredImage{url}}}}}';
  const response=await fetch('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
    body:JSON.stringify({query,variables:{ids}})
  });
  if (!response.ok) throw Error('Shopify variant lookup failed');
  const j=await response.json();
  if (j.errors?.length||j.data?.shop?.currencyCode!=='USD'||!Array.isArray(j.data?.nodes))
    throw Error('Shopify cart validation failed');
  const rows=cart.items.map((x,i)=>{
    const n=j.data.nodes[i];
    if(!n||n.id!==ids[i]||n.product?.status!=='ACTIVE'||!/^\d{1,12}(?:\.\d{1,2})?$/.test(String(n.price)))
      throw Error('Cart product missing, inactive or unpriced');
    const [whole,decimal='']=String(n.price).split('.');
    const cents=Number(whole)*100+Number(decimal.padEnd(2,'0'));
    if(!Number.isSafeInteger(cents)) throw Error('Amount outside safe range');
    return {variantId:x.variantId,title:n.product.title,variant:n.title,quantity:x.quantity,cents,image:n.image?.url||n.product.featuredImage?.url||''};
  });
  const total=rows.reduce((sum,x)=>sum+x.cents*x.quantity,0);
  if(!Number.isSafeInteger(total)||total<=0)throw Error('Invalid subtotal');
  const snapshot={items:rows,total,store:store.domain,claimedSubtotal:cart.claimedSubtotal};
  // Optional authoritative domain lookup for the signed checkout renderer only.
  // A lookup failure must not disrupt existing myshopify.com checkout.
  if(readPrimaryOrigin){
    try{
      const domainResponse=await fetch('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
        method:'POST',redirect:'manual',signal:AbortSignal.timeout(4000),
        headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
        body:JSON.stringify({query:'query CheckoutPrimaryDomain { shop { myshopifyDomain primaryDomain { host url } } }'})
      });
      if(domainResponse.ok){
        const result=await domainResponse.json(),shop=result.data?.shop;
        if(!result.errors?.length&&shop?.myshopifyDomain===store.domain&&shop.primaryDomain?.url){
          const u=new URL(shop.primaryDomain.url);
          if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.pathname==='/'&&!u.search&&!u.hash&&u.hostname===shop.primaryDomain.host&&/^[a-z0-9]+(?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i.test(u.hostname))
            snapshot.primaryOrigin=u.origin;
        }
      }
    }catch{/* fail closed to the canonical Shopify origin */}
  }
  return snapshot;
}
