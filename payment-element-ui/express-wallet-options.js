// SDK 1.9.0 ExpressCheckoutElement accepts auto/never filters.
 // Never infer a wallet opt-in from a platform default.
export function officialExpressWalletOptions(methods){
  if(!Array.isArray(methods)||methods.length<1||methods.length>2||
    new Set(methods).size!==methods.length||methods.some(m=>m!=='apple_pay'&&m!=='google_pay'))return null;
  return {applePay:methods.includes('apple_pay')?'auto':'never',
    googlePay:methods.includes('google_pay')?'auto':'never',payPal:'never'};
}
