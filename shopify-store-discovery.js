// Read-only Shopify identity lookup. Never return or store access tokens.
export async function discoverShopifyStore(body,requestFetch=fetch){
  const domain=String(body?.domain||'').trim().toLowerCase();
  const clientId=typeof body?.client_id==='string'?body.client_id.trim():'';
  const secret=typeof body?.client_secret==='string'?body.client_secret.trim():'';
  if(!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.myshopify\.com$/.test(domain)||!clientId||!secret||clientId.length>500||secret.length>500)
    return {status:400,result:{error:'Invalid Shopify domain or credentials'}};
  let stage='token';
  const fail=(http,status=502)=>({status,result:{error:'Shopify identity lookup failed',stage,provider_http_status:http||null}});
  try{
    const r=await requestFetch('https://'+domain+'/admin/oauth/access_token',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),headers:{'Content-Type':'application/json'},
      body:JSON.stringify({grant_type:'client_credentials',client_id:clientId,client_secret:secret})});
    if(!r.ok)return fail(r.status,[401,403,429].includes(r.status)?r.status:502);
    const d=await r.json();
    if(typeof d.access_token!=='string'||!d.access_token)return fail(0);
    stage='shop';
    const g=await requestFetch('https://'+domain+'/admin/api/2026-10/graphql.json',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
      headers:{'Content-Type':'application/json','X-Shopify-Access-Token':d.access_token},
      body:JSON.stringify({query:'query ManagerShopIdentity { shop { name myshopifyDomain } }'})});
    if(!g.ok)return fail(g.status,[401,403,429].includes(g.status)?g.status:502);
    const j=await g.json(),shop=j?.data?.shop;
    if(j.errors?.length||shop?.myshopifyDomain!==domain||typeof shop.name!=='string'||!shop.name.trim())return fail(0);
    return {status:200,result:{ok:true,shop:{name:shop.name.slice(0,160),domain}}};
  }catch{return fail(0);}
}
