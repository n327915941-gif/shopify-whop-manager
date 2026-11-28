// Identity lookup is read-only unless an explicitly confirmed save requests token creation.
export async function discoverShopifyStore(body,requestFetch=fetch,{internalToken=false,createToken=false}={}){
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
    const result={ok:true,shop:{name:shop.name.slice(0,160),domain},storefront_status:'manual_required'};
    let selectedToken=null;
    let canCreate=false;
    const compatibleToken=n=>{const scopes=new Set((Array.isArray(n?.accessScopes)?n.accessScopes:[]).map(x=>x?.handle));return typeof n?.accessToken==='string'&&n.accessToken.length>0&&n.accessToken.length<=500&&scopes.has('unauthenticated_write_checkouts')&&scopes.has('unauthenticated_read_product_listings');};
    try{
      const listing=await requestFetch('https://'+domain+'/admin/api/2026-10/graphql.json',{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
        headers:{'Content-Type':'application/json','X-Shopify-Access-Token':d.access_token},
        body:JSON.stringify({query:'query ManagerStorefrontTokens { shop { storefrontAccessTokens(first:100) { nodes { accessToken accessScopes { handle } } pageInfo { hasNextPage } } } }'})});
      if(listing.ok){
        const parsed=await listing.json(),connection=parsed?.data?.shop?.storefrontAccessTokens;
        if(!parsed.errors?.length&&connection?.pageInfo?.hasNextPage===false&&Array.isArray(connection.nodes)){
          const compatible=connection.nodes.filter(compatibleToken);
          canCreate=connection.nodes.length===0;
          if(canCreate)result.storefront_status='creation_available';
          if(compatible.length===1){selectedToken=compatible[0].accessToken;result.storefront_status='available';}
          else if(compatible.length>1)result.storefront_status='multiple_tokens';
        }
      }
    }catch{/* identity succeeded; token lookup is optional and never leaks provider data */}
    if(internalToken&&createToken&&canCreate&&!selectedToken){
      try {
        const created=await requestFetch('https://'+domain+'/admin/api/2026-10/graphql.json',{
          method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
          headers:{'Content-Type':'application/json','X-Shopify-Access-Token':d.access_token},
          body:JSON.stringify({query:'mutation ManagerCreateStorefrontToken($input: StorefrontAccessTokenInput!) { storefrontAccessTokenCreate(input:$input) { storefrontAccessToken { accessToken accessScopes { handle } } userErrors { field message } } }',variables:{input:{title:'Storefront Manager'}}})});
        result.provider_http_status=created.status;
        const data=created.ok?await created.json():null,payload=data?.data?.storefrontAccessTokenCreate;
        if(!data?.errors?.length&&Array.isArray(payload?.userErrors)&&!payload.userErrors.length&&compatibleToken(payload.storefrontAccessToken)){
          selectedToken=payload.storefrontAccessToken.accessToken;result.storefront_status='created';
        }else result.storefront_status='creation_failed';
      }catch{result.storefront_status='creation_unknown';}
    }
    // The administrator-facing response contains status only. The selected token
    // can be used inside an explicitly confirmed new-store save, never as an API response.
    return {status:200,result,...(internalToken&&selectedToken?{internal_storefront_token:selectedToken}:{})};
  }catch{return fail(0);}
}
