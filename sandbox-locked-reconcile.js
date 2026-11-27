// Read-only reconciliation of a locked, per-cart Sandbox checkout claim.
// Never creates a checkout, unlocks a Shopify intent, or marks an order paid.

// Independent read-only check: an inaccessible checkout-configurations endpoint
// must not be confused with an invalid Sandbox key or missing plan read scope.
// This probe never creates a variant and never implies the locked claim is safe.
async function inspectSandboxVariants(profile,fetcher){
  const result={endpoint:'v1/variants',read_only:true,
    account_verified:false,product_verified:false,checkout_creation_verified:false};
  try{
    const url=new URL('https://sandbox-api.whop.com/api/v1/variants');
    url.searchParams.set('account_id',profile.account_id);
    url.searchParams.set('first','50');
    const response=await fetcher(url.toString(),{
      method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json',
        'Api-Version-Date':'2026-11-25'}
    });
    result.http_status=response.status;
    if(!response.ok){
      result.conclusion=response.status===401?'SANDBOX_KEY_UNAUTHORIZED':
        response.status===403?'VARIANT_READ_ACCESS_DENIED':
        response.status===400||response.status===422?'VARIANT_QUERY_REJECTED':
        'VARIANT_READ_UNAVAILABLE';
      return result;
    }
    const body=await response.json();
    if(!Array.isArray(body?.data)){
      result.conclusion='VARIANT_RESPONSE_UNEXPECTED';
      return result;
    }
    // A valid scoped response verifies read access, not necessarily ownership:
    // an empty list cannot prove product/account ownership.
    result.variant_read_succeeded=true;
    result.account_read_scope_available=true;
    result.account_verified=body.data.some(v=>v?.account?.id===profile.account_id);
    result.product_verified=body.data.some(v=>
      v?.account?.id===profile.account_id && v?.product?.id===profile.product_id);
    result.has_more_pages=body.page_info?.has_next_page===true;
    result.conclusion=result.product_verified?'ACCOUNT_AND_PRODUCT_SEEN_IN_VARIANTS':
      result.has_more_pages?'PRODUCT_NOT_SEEN_ON_FIRST_PAGE':
      body.data.length===0?'EMPTY_ACCOUNT_VARIANT_LIST':
      'PRODUCT_NOT_FOUND_IN_VARIANT_LIST';
    return result;
  }catch(error){
    result.conclusion=error?.name==='TimeoutError'?'VARIANT_READ_TIMEOUT':
      'VARIANT_READ_FAILED';
    return result;
  }
}
const QUERY='query($key:String!){shop{metafield(namespace:"whop_checkout",key:$key){value}}}';
export async function inspectLockedSandboxCheckout({storeId,store,profile,intentId},fetcher=fetch){
  if(!/^ci_[a-f0-9]{56}$/.test(String(intentId))||
     !store?.enabled||!profile?.enabled||profile.sandbox!==true||
     store.whop_profile===undefined)
    return {ok:false,status:400,reason:'SANDBOX_IDENTITY_REQUIRED'};
  try{
    const auth=await fetcher('https://'+store.domain+'/admin/oauth/access_token',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({grant_type:'client_credentials',
        client_id:store.client_id,client_secret:store.client_secret})
    });
    if(!auth.ok)return {ok:false,status:502,reason:'SHOPIFY_ADMIN_AUTH_FAILED'};
    const token=(await auth.json()).access_token;
    if(!token)return {ok:false,status:502,reason:'SHOPIFY_ADMIN_TOKEN_MISSING'};
    const shopRes=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
      body:JSON.stringify({query:QUERY,variables:{key:intentId}})
    });
    if(!shopRes.ok)return {ok:false,status:502,reason:'SHOPIFY_LEDGER_READ_FAILED'};
    const shopPayload=await shopRes.json();
    if(shopPayload.errors?.length)return {ok:false,status:502,reason:'SHOPIFY_LEDGER_GRAPHQL_ERROR'};
    const raw=shopPayload.data?.shop?.metafield?.value;
    if(!raw)return {ok:false,status:404,reason:'SHOPIFY_INTENT_NOT_FOUND'};
    const record=JSON.parse(raw);
    if(record.store!==storeId||record.profile!==store.whop_profile||
       !intentId.endsWith(String(record.quote_hash||'').slice(0,56)))
      return {ok:false,status:409,reason:'INTENT_STORE_BINDING_MISMATCH'};
    const state=String(record.state||'unknown');
    const requestUrl=new URL('https://sandbox-api.whop.com/api/v1/checkout_configurations');
    requestUrl.searchParams.set('account_id',profile.account_id);
    requestUrl.searchParams.set('first','50');
    const list=await fetcher(requestUrl.toString(),{
      method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json',
        'Api-Version-Date':'2026-11-25'}
    });
    if(!list.ok){
      // Keep diagnostics specific without returning provider bodies, request
      // headers, API keys, customer details, or untrusted error messages.
      let providerCode=null;
      try{
        const rawError=await list.text();
        if(rawError.length<=4096){
          const parsed=JSON.parse(rawError);
          const candidate=String(parsed?.error?.code??parsed?.code??
            parsed?.error?.type??parsed?.type??'').toLowerCase();
          if(/^[a-z][a-z0-9_-]{1,64}$/.test(candidate))
            providerCode=candidate;
        }
      }catch{}
      const reason=list.status===401?'WHOP_SANDBOX_API_KEY_UNAUTHORIZED':
        list.status===403?'WHOP_SANDBOX_CHECKOUT_LIST_ACCESS_DENIED':
        list.status===400||list.status===422?
          'WHOP_SANDBOX_CHECKOUT_LIST_REQUEST_REJECTED':
        list.status===404?'WHOP_SANDBOX_CHECKOUT_LIST_ENDPOINT_UNAVAILABLE':
        list.status===429?'WHOP_SANDBOX_RATE_LIMITED':
        'WHOP_SANDBOX_CHECKOUT_LIST_HTTP_'+list.status;
      const variants_read_diagnostic=await inspectSandboxVariants(profile,fetcher);
      return {ok:false,status:[400,401,403,404,422,429].includes(list.status)?
        list.status:502,reason,provider_status:list.status,
        provider_error_code:providerCode,diagnostic_stage:'whop_checkout_list',
        variants_read_diagnostic,
        request_environment:'sandbox',request_api:'v1/checkout_configurations',
        suspected_causes:list.status===401?
          ['invalid_or_expired_sandbox_key','wrong_api_environment']:
          list.status===403?
          ['missing_checkout_list_permission','account_not_accessible',
            'endpoint_access_restricted']:
          [400,422].includes(list.status)?
          ['unsupported_query_parameters','api_version_mismatch']:
          list.status===404?['endpoint_not_supported_or_not_found']:
          list.status===429?['provider_rate_limit']:['provider_error'],
        intent_id:intentId,state,shopify_amount_cents:record.total_cents,
        read_only:true,no_checkout_create_attempted:true,
        safe_to_retry:false,shopify_order_created:false,payment_attempted:false};
    }
    const payload=await list.json();
    if(!Array.isArray(payload.data))return {ok:false,status:502,
      reason:'WHOP_LIST_RESPONSE_UNEXPECTED',read_only:true};
    const exact=payload.data.filter(row=>
      row?.account_id===profile.account_id &&
      row?.metadata?.shopify_intent_id===intentId &&
      row?.metadata?.shopify_store_id===storeId &&
      row?.metadata?.shopify_quote_digest===record.quote_hash &&
      row?.metadata?.shopify_total_cents===String(record.total_cents) &&
      row?.metadata?.shopify_currency==='USD'
    );
    const verified=exact.filter(row=>
      /^ch_[A-Za-z0-9]+$/.test(String(row?.id||'')) &&
      /^plan_[A-Za-z0-9]+$/.test(String(row?.variant?.id||'')) &&
      row.mode==='payment' &&
      String(row.currency??row.variant?.currency).toUpperCase()==='USD' &&
      Number.isFinite(row.variant?.initial_price) &&
      Math.round(row.variant.initial_price*100)===record.total_cents
    );
    return {ok:true,status:200,read_only:true,intent_id:intentId,
      shopify_state:state,shopify_amount_cents:record.total_cents,
      matched_configurations:exact.length,verified_configurations:verified.length,
      configurations:verified.slice(0,5).map(r=>({
        checkout_id:r.id,variant_id:r.variant.id,amount_cents:record.total_cents
      })),
      has_more_pages:payload.page_info?.has_next_page===true,
      conclusion:verified.length===1&&!payload.page_info?.has_next_page?
        'EXACT_SANDBOX_CONFIGURATION_FOUND_MANUAL_RECONCILIATION_REQUIRED':
        exact.length>1?'MULTIPLE_CONFIGURATIONS_MANUAL_REVIEW':
        payload.page_info?.has_next_page?'INCOMPLETE_PAGINATED_SEARCH':
        'NO_MATCH_ON_FIRST_PAGE_NOT_PROOF_OF_ABSENCE',
      safe_to_retry:false,shopify_order_created:false,payment_attempted:false};
  }catch(e){return {ok:false,status:503,read_only:true,
    reason:'LOCKED_CHECKOUT_READONLY_DIAGNOSTIC_FAILED',
    error_kind:e?.name==='TimeoutError'?'timeout':'provider_or_ledger_unavailable',
    safe_to_retry:false};}
}
