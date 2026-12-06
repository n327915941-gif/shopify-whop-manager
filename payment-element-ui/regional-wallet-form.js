// Map only actual wallet-provided contact data. Never invent a billing address.
function field(value,max,required=false){
  if(value==null&&!required)return '';
  if(typeof value!=='string')throw Error('WALLET_CONTACT_INVALID');
  const s=value.trim();
  if(s.length>max||(required&&!s))throw Error('WALLET_CONTACT_INVALID');
  return s;
}
function address(value){
  const country=field(value?.country,2,true).toUpperCase();
  const state=field(value?.state,2,true).toUpperCase(),zip=field(value?.postal_code,15,true);
  if(country!=='US'||!/^[A-Z]{2}$/.test(state)||!/^\d{5}(?:-\d{4})?$/.test(zip))
    throw Error('WALLET_CONTACT_REGION_INVALID');
  return {name:field(value.name||value.recipient,200,true),line1:field(value.line1,150,true),
    line2:field(value.line2,150),city:field(value.city,100,true),state,zip};
}
export function walletCandidateForm(candidate){
  if(candidate?.requires_final_quote!==true||!['apple_pay','google_pay'].includes(candidate.wallet_type)||
    !Number.isSafeInteger(candidate.authorized_estimate_cents)||candidate.authorized_estimate_cents<1||
    !/^ctok_[A-Za-z0-9]{1,160}$/.test(candidate.confirmation_token||''))
    throw Error('WALLET_CANDIDATE_INVALID');
  const ship=address(candidate.shipping),bill=address(candidate.billing?.address);
  const email=field(candidate.payer?.email,200,true).toLowerCase();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))throw Error('WALLET_EMAIL_INVALID');
  const names=ship.name.split(/\s+/),lastName=names.pop(),firstName=names.join(' ');
  if(firstName.length>100||lastName.length>100)throw Error('WALLET_CONTACT_INVALID');
  const same=Object.keys(ship).every(k=>ship[k]===bill[k]);
  return {email,firstName,lastName,address1:ship.line1,address2:ship.line2,city:ship.city,
    provinceCode:ship.state,zip:ship.zip,phone:field(candidate.shipping.phone||candidate.payer?.phone,25),
    billingSameAsShipping:same,...(!same?{billingName:bill.name,billingAddress1:bill.line1,
      billingAddress2:bill.line2,billingCity:bill.city,billingProvinceCode:bill.state,billingZip:bill.zip}:{}),
    shippingHandles:[field(candidate.shipping_option,512,true)],discountCode:'',
    wallet_final_quote:true,wallet_type:candidate.wallet_type,wallet_amount_cents:candidate.authorized_estimate_cents};
}
