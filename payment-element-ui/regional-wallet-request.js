// Staged regional wallet adapter. A returned candidate is NOT a payment request.
const walletTypes=['apple_pay','google_pay'];
function regionOf(a){
  const region={country:String(a?.country||'').trim().toUpperCase(),city:String(a?.city||'').trim(),
    state:String(a?.state||'').trim().toUpperCase(),postal_code:String(a?.postal_code||'').trim()};
  if(region.country!=='US'||!region.city||region.city.length>100||!/^[A-Z]{2}$/.test(region.state)||
    !/^\d{5}(?:-\d{4})?$/.test(region.postal_code))throw Error('WALLET_REGION_INVALID');
  return region;
}
function checkedEstimate(q,wanted){
  if(q?.ok!==true||q.currency!=='USD'||q.total_estimated!==true||
    q.payment_reconciliation_ready!==false||q.payment_enabled!==false||
    !Number.isSafeInteger(q.total_cents)||q.total_cents<1||!Array.isArray(q.shipping_options)||
    q.shipping_options.length<1||q.shipping_options.length>50)throw Error('WALLET_ESTIMATE_INVALID');
  const options=q.shipping_options.map(o=>{
    if(typeof o?.id!=='string'||!o.id||o.id.length>512||typeof o.label!=='string'||!o.label||
      !Number.isSafeInteger(o.amount)||o.amount<0)throw Error('WALLET_OPTION_INVALID');
    return {id:o.id,label:o.label,amount:o.amount};
  });
  if(new Set(options.map(o=>o.id)).size!==options.length||
    q.selected_shipping_option!==(wanted||options[0].id)||!options.some(o=>o.id===q.selected_shipping_option))
    throw Error('WALLET_SELECTION_INVALID');
  return {amount:q.total_cents,shippingOptions:options,selected:q.selected_shipping_option};
}
export async function prepareRegionalWalletRequest({create,accountId,initialAmount,methods,quoteRegion,timeoutMs=20000}){
  if(typeof create!=='function'||typeof quoteRegion!=='function'||!/^biz_[A-Za-z0-9]+$/.test(accountId||'')||
    !Number.isSafeInteger(initialAmount)||initialAmount<1||!Array.isArray(methods)||!methods.length||
    methods.some(m=>!walletTypes.includes(m))||new Set(methods).size!==methods.length||
    !Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>20000)throw Error('WALLET_REGIONAL_OPTIONS_INVALID');
  const request=create({accountId,currency:'usd',amount:initialAmount,requestShipping:true,
    requestPayerEmail:true,requestPayerPhone:true,
    paymentMethodConfiguration:{enabled:['card',...methods],disabled:[],include_platform_defaults:false}});
  if(typeof request.onShippingAddressChange!=='function'||typeof request.onShippingOptionChange!=='function')
    throw Error('WALLET_SHIPPING_CALLBACKS_UNAVAILABLE');
  let active=true,busy=false,revision=0,region=null,accepted=null,controller=null;
  const revoke=()=>{revision++;accepted=null;controller?.abort();};
  const answer=async(ev,kind)=>{
    const previous=accepted;
    revoke();const seq=revision;
    const reject=()=>({errors:[{code:kind==='address'?'shipping_address_unserviceable':'shipping_option_invalid',
      message:'Unable to verify delivery for this selection. Choose another address or delivery method.'}]});
    let response=reject(),timer;
    try{
      if(!active||!busy)throw Error('WALLET_SESSION_INACTIVE');
      let wanted;
      if(kind==='address'){
        region=null;
        region=regionOf(ev.address);
        // Preserve the selection if offered at the new address; otherwise refuse until reselected.
        wanted=previous?.selected;
      }else{
        wanted=ev.option?.id;
        if(!region||typeof wanted!=='string'||!wanted)throw Error('WALLET_SELECTION_INVALID');
      }
      const snapshot={...region};
      const ac=new AbortController();controller=ac;
      const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{ac.abort();reject(Error('WALLET_QUOTE_TIMEOUT'));},timeoutMs);});
      const raw=await Promise.race([quoteRegion({...snapshot,shipping_option:wanted||''},ac.signal),timeout]);
      if(!active||!busy||seq!==revision||ac.signal.aborted)throw Error('WALLET_ESTIMATE_STALE');
      const estimate=checkedEstimate(raw,wanted);
      accepted={...estimate,region:snapshot};
      response={amount:estimate.amount,shippingOptions:estimate.shippingOptions};
    }catch{}finally{clearTimeout(timer);}
    // Exactly one reply even if the estimate fails or the quote is superseded.
    ev.updateWith(response);
  };
  const unsub=[];
  try{
    unsub.push(request.onShippingAddressChange(ev=>answer(ev,'address')));
    unsub.push(request.onShippingOptionChange(ev=>answer(ev,'option')));
    const availability=await request.canMakePayment({types:methods});
    const available=methods.filter(m=>availability?.[m==='apple_pay'?'applePay':'googlePay']===true);
    return {available,art:availability?.wallets||{},invalidate(){active=false;revoke();for(const fn of unsub)fn?.();},
      async collect(type){
        if(!active||busy||!available.includes(type))throw Error('WALLET_NOT_AVAILABLE');
        revoke();region=null;busy=true;
        try{
          const result=await request.show(type);
          const verified=accepted;
          if(!active||!verified||result?.type!==type||!/^ctok_[A-Za-z0-9]{1,160}$/.test(result.ctok||'')||
            result.shipping?.option?.id!==verified.selected)throw Error('WALLET_CANDIDATE_UNVERIFIED');
          const full=result.shipping?.address,finalRegion=regionOf(full);
          if(finalRegion.country!==verified.region.country||finalRegion.state!==verified.region.state||
            finalRegion.city.toLowerCase()!==verified.region.city.toLowerCase()||
            finalRegion.postal_code.slice(0,5)!==verified.region.postal_code.slice(0,5)||
            typeof full?.line1!=='string'||!full.line1.trim()||
            typeof result.payer?.email!=='string'||!result.payer.email.includes('@'))
            throw Error('WALLET_FINAL_ADDRESS_CHANGED');
          active=false;
          // Full address must be independently repriced before any token is passed
          // to the existing signed payment executor. No charge happens here.
          return {confirmation_token:result.ctok,wallet_type:type,authorized_estimate_cents:verified.amount,
            shipping_option:verified.selected,shipping:full,billing:result.billing,payer:result.payer,
            requires_final_quote:true};
        }finally{busy=false;revoke();if(!active)for(const fn of unsub)fn?.();}
      }};
  }catch(error){active=false;revoke();for(const fn of unsub)fn?.();throw error;}
}
