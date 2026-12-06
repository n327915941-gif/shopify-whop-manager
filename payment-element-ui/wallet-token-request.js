// Token-only alternative to Checkout/ExpressCheckoutElement.
// The caller owns the verified quote, shipping details and final server CAS.
export async function prepareWalletTokenRequest({create,accountId,amountCents,intentId,methods}){
  if(typeof create!=='function'||!/^biz_[A-Za-z0-9]+$/.test(accountId||'')||
    !/^ci_[a-f0-9]{56}$/.test(intentId||'')||!Number.isSafeInteger(amountCents)||amountCents<1||
    !Array.isArray(methods)||!methods.length||methods.some(m=>m!=='apple_pay'&&m!=='google_pay'))
    throw Error('WALLET_QUOTE_INVALID');
  const types=[...new Set(methods)];
  const request=create({accountId,currency:'usd',amount:amountCents,
    paymentMethodConfiguration:{enabled:['card',...types],disabled:[],include_platform_defaults:false},
    requestShipping:false,requestPayerEmail:true});
  const availability=await request.canMakePayment({types});
  const available=types.filter(m=>availability?.[m==='apple_pay'?'applePay':'googlePay']===true);
  let active=true,busy=false;
  return {available,art:availability?.wallets||{},invalidate(){active=false;},
    // Invoke directly inside the buyer's click, without awaiting other work.
    // show only obtains a token; never calls the charge API.
    async tokenize(type,email){
      if(!active||busy||!available.includes(type))throw Error('WALLET_NOT_AVAILABLE');
      busy=true;
      try{
        const result=await request.show(type,email?{email}:undefined);
        if(!active||result?.type!==type||!/^ctok_[A-Za-z0-9]{1,160}$/.test(result.ctok||''))
          throw Error('WALLET_TOKEN_INVALID_OR_STALE');
        active=false;
        return {intent_id:intentId,amount_cents:amountCents,confirmation_token:result.ctok};
      }finally{busy=false;}
    }};
}
