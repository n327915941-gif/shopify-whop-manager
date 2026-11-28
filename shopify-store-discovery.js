// Identity lookup is read-only unless an explicitly confirmed save requests token creation.
export async function discoverShopifyStore(body,requestFetch=fetch,{internalToken=false,createToken=false}={}){
  const domain=String(body?.domain||'').trim().toLowerCase();
  const clientId=typeof body?.client_id==='string'?body.client_id.trim():'';
  const secret=typeof body?.client_secret==='string'?body.client_secret.trim():'';
  if(!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.myshopify\.com$/.test(domain)||!clientId||!secret||clientId.length>500||secret.length>500)
    return {status:400,result:{error:'Invalid Shopify domain or credentials'}};
  let stage='token';
  const fail=(http,status=502,reason='provider_http_error')=>({status,result:{error:'Shopify identity lookup failed',stage,reason,provider_http_status:http||null}});
  const read=async(url,options)=>{
    // Fixed Shopify origin, never follow redirects with credentials.
    for(let attempt=0;attempt<2;attempt++){
      try{
        const response=await requestFetch(url,{...options,redirect:'manual',signal:AbortSignal.timeout(15000),headers:{Accept:'application/json',...options.headers}});
        if(attempt===0&&[502,503,504].includes(response.status))continue;
        return response;
      }catch(error){if(attempt===1)throw error;}
    }
  };
  try{
    const r=await read('https://'+domain+'/admin/oauth/access_token',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),headers:{'Content-Type':'application/json'},
      body:JSON.stringify({grant_type:'client_credentials',client_id:clientId,client_secret:secret})});
    if(!r.ok)return fail(r.status,[401,403,429].includes(r.status)?r.status:502);
    const d=await r.json();
    if(typeof d.access_token!=='string'||!d.access_token)return fail(r.status,502,'access_token_missing');
    stage='shop';
    const g=await read('https://'+domain+'/admin/api/2026-10/graphql.json',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
      headers:{'Content-Type':'application/json','X-Shopify-Access-Token':d.access_token},
      body:JSON.stringify({query:'query ManagerShopIdentity { shop { name myshopifyDomain } currentAppInstallation { id accessScopes { handle } } }'})});
    if(!g.ok)return fail(g.status,[401,403,429].includes(g.status)?g.status:502);
    const j=await g.json(),shop=j?.data?.shop;
    if(j.errors?.length||shop?.myshopifyDomain!==domain||typeof shop.name!=='string'||!shop.name.trim())return fail(g.status,502,'shop_identity_unverified');
    const result={ok:true,shop:{name:shop.name.slice(0,160),domain},storefront_status:'manual_required'};
    const required=['unauthenticated_read_product_listings','unauthenticated_write_checkouts'];
    const granted=j.data?.currentAppInstallation?.accessScopes;
    if(Array.isArray(granted)){
      result.missing_storefront_scopes=required.filter(scope=>!granted.some(x=>x?.handle===scope));
      if(result.missing_storefront_scopes.length){result.storefront_status='missing_scopes';return {status:200,result};}
    }else result.scope_check='unknown';
    let selectedToken=null;
    let canCreate=false;
    let candidates=[];
    const compatibleToken=n=>{const scopes=new Set((Array.isArray(n?.accessScopes)?n.accessScopes:[]).map(x=>x?.handle));return typeof n?.accessToken==='string'&&n.accessToken.length>0&&n.accessToken.length<=500&&scopes.has('unauthenticated_write_checkouts')&&scopes.has('unauthenticated_read_product_listings');};
    try{
      const listing=await read('https://'+domain+'/admin/api/2026-10/graphql.json',{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
        headers:{'Content-Type':'application/json','X-Shopify-Access-Token':d.access_token},
        body:JSON.stringify({query:'query ManagerStorefrontTokens { shop { storefrontAccessTokens(first:100) { nodes { accessToken accessScopes { handle } } pageInfo { hasNextPage } } } }'})});
      result.provider_http_status=listing.status;
      result.stage='storefront_inventory';
      if(listing.ok){
        const parsed=await listing.json(),connection=parsed?.data?.shop?.storefrontAccessTokens;
        if(!parsed.errors?.length&&connection?.pageInfo?.hasNextPage===false&&Array.isArray(connection.nodes)){
          const compatible=connection.nodes.filter(compatibleToken);
          candidates=compatible;
          // A complete inventory without a compatible token permits a new token only
          // when Shopify confirms both required scopes. Never delete older tokens.
          canCreate=connection.nodes.length===0||(!compatible.length&&Array.isArray(granted)&&required.every(scope=>granted.some(x=>x?.handle===scope)));
          if(connection.nodes.length&&!compatible.length)result.storefront_status='no_compatible_token';
          if(canCreate)result.storefront_status='creation_available';
          if(compatible.length===1){selectedToken=compatible[0].accessToken;result.storefront_status='available';}
          else if(compatible.length>1)result.storefront_status='multiple_tokens';
        }
      }else result.storefront_status='inventory_http_error';
    }catch(error){result.storefront_status='inventory_request_failed';result.reason=['TimeoutError','AbortError'].includes(error?.name)?'timeout':'network_or_response_error';}
    if(internalToken&&createToken&&candidates.length){
      selectedToken=null;
      let rejected=0;
      for(const candidate of candidates.slice(0,10)){
        const verified=await verifyStorefrontToken(domain,candidate.accessToken,requestFetch);
        if(verified.verified){selectedToken=candidate.accessToken;result.storefront_status='available';break;}
        if([401,403].includes(verified.provider_http_status))rejected++;
        else {result.storefront_status='verification_inconclusive';break;}
      }
      if(!selectedToken&&rejected===candidates.length&&Array.isArray(granted)&&required.every(scope=>granted.some(x=>x?.handle===scope)))canCreate=true;
    }
    if(internalToken&&createToken&&canCreate&&!selectedToken){
      result.stage='storefront_create';
      try {
        const created=await requestFetch('https://'+domain+'/admin/api/2026-10/graphql.json',{
          method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{Accept:'application/json','Content-Type':'application/json','X-Shopify-Access-Token':d.access_token},
          body:JSON.stringify({query:'mutation ManagerCreateStorefrontToken($input: StorefrontAccessTokenInput!) { storefrontAccessTokenCreate(input:$input) { storefrontAccessToken { accessToken accessScopes { handle } } userErrors { field message } } }',variables:{input:{title:'Storefront Manager'}}})});
        result.provider_http_status=created.status;
        const data=created.ok?await created.json():null,payload=data?.data?.storefrontAccessTokenCreate;
        if(!data?.errors?.length&&Array.isArray(payload?.userErrors)&&!payload.userErrors.length&&compatibleToken(payload.storefrontAccessToken)){
          const verified=await verifyStorefrontToken(domain,payload.storefrontAccessToken.accessToken,requestFetch);
          if(verified.verified){selectedToken=payload.storefrontAccessToken.accessToken;result.storefront_status='created';}
          else{result.storefront_status='created_unverified';result.provider_http_status=verified.provider_http_status;result.reason=verified.reason;}
        }else result.storefront_status='creation_failed';
      }catch{result.storefront_status='creation_unknown';}
    }
    // The administrator-facing response contains status only. The selected token
    // can be used inside an explicitly confirmed new-store save, never as an API response.
    return {status:200,result,...(internalToken&&selectedToken?{internal_storefront_token:selectedToken}:{})};
  }catch(error){return fail(0,502,['TimeoutError','AbortError'].includes(error?.name)?'timeout':'network_or_response_error');}
}

// Shared read-only Storefront probe. Never forward credentials across redirects.
export async function verifyStorefrontToken(domain,token,requestFetch=fetch){
  const base={verified:false,stage:'storefront_verify',provider_http_status:null};
  if(typeof domain!=='string'||!(/^[a-z0-9-]+[.]myshopify[.]com$/.test(domain))||typeof token!=='string'||!token.trim())return {...base,reason:'invalid_probe_input'};
  for(let attempt=0;attempt<2;attempt++){
    let status=null;
    try{
      const res=await requestFetch('https://'+domain+'/api/2026-10/graphql.json',{
        method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
        headers:{Accept:'application/json','Content-Type':'application/json','X-Shopify-Storefront-Access-Token':token},
        body:JSON.stringify({query:'query OnboardingStorefrontProbe { shop { name } products(first:1){nodes{id}} }'})
      });
      status=res.status;
      const out={...base,provider_http_status:status};
      if(attempt===0&&[502,503,504].includes(status))continue;
      if(status>=300&&status<400)return {...out,reason:'storefront_redirect'};
      if(!res.ok)return {...out,reason:[401,403].includes(status)?'storefront_access_denied':status===429?'storefront_rate_limited':'provider_http_error'};
      const type=res.headers.get('content-type')||'';
      if(type.includes('text/html'))return {...out,reason:'storefront_html_response'};
      let data;try{data=await res.json();}catch{return {...out,reason:'storefront_invalid_json'};}
      if(data?.errors?.length)return {...out,reason:'storefront_graphql_error'};
      if(typeof data?.data?.shop?.name!=='string'||!data.data.shop.name.trim()||!Array.isArray(data?.data?.products?.nodes))return {...out,reason:'storefront_unexpected_response'};
      return {...out,verified:true,reason:null};
    }catch(error){
      if(attempt===0)continue;
      return {...base,provider_http_status:status,reason:['TimeoutError','AbortError'].includes(error?.name)?'timeout':'network_or_response_error'};
    }
  }
  return {...base,reason:'network_or_response_error'};
}

 // Explicit diagnostic only: create an empty isolated API cart, not a buyer cart or order.
export async function verifyStorefrontCart(domain,token,requestFetch=fetch){
   const base={verified:false,stage:'storefront_cart_verify',provider_http_status:null};
   if(!/^[a-z0-9-]+[.]myshopify[.]com$/.test(domain||'')||typeof token!=='string'||!token.trim())return {...base,reason:'invalid_probe_input'};
   try{
     const res=await requestFetch('https://'+domain+'/api/2026-10/graphql.json',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{Accept:'application/json','Content-Type':'application/json','X-Shopify-Storefront-Access-Token':token},body:JSON.stringify({query:'mutation OnboardingCartProbe { cartCreate(input:{}) { cart { id totalQuantity cost { totalAmount { amount currencyCode } } } userErrors { code } } }'})});
     const out={...base,provider_http_status:res.status};
     if(!res.ok)return {...out,reason:[401,403].includes(res.status)?'storefront_access_denied':'provider_http_error'};
     const data=await res.json(),p=data?.data?.cartCreate;
     if(data?.errors?.length||p?.userErrors?.length||typeof p?.cart?.id!=='string'||p.cart.totalQuantity!==0||!p.cart.cost?.totalAmount)return {...out,reason:'cart_probe_unverified'};
     return {...out,verified:true,reason:null};
   }catch{return {...base,reason:'cart_probe_unconfirmed'};}
 }
