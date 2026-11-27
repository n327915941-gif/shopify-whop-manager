// Display-only card artwork. Never affects a payment method, quote or token.
export const CARD_NETWORK_NAMES=Object.freeze({
  visa:'Visa',jcb:'JCB',mastercard:'Mastercard',amex:'American Express',
  discover:'Discover',diners:'Diners Club',unionpay:'UnionPay',elo:'Elo',maestro:'Maestro'
});
const order=Object.keys(CARD_NETWORK_NAMES);
export function normalizeCardNetworkArt(networks){
  if(!Array.isArray(networks))return [];
  const found=new Map();
  for(const n of networks){
    if(!n||!Object.hasOwn(CARD_NETWORK_NAMES,n.brand))continue;
    const official='https://content.whop.com/payment_methods/'+n.brand+'/icons/square_light.svg';
    if(n.icons?.square?.light?.svg!==official)continue;
    found.set(n.brand,{brand:n.brand,name:CARD_NETWORK_NAMES[n.brand],src:official});
  }
  return order.filter(b=>found.has(b)).map(b=>found.get(b));
}
export function splitCardNetworkArt(networks,limit=4){
  const list=normalizeCardNetworkArt(networks);
  return {visible:list.slice(0,limit),overflow:list.slice(limit)};
}
