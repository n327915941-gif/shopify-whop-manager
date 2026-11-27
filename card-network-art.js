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

export function selectCardNetworkArt(catalog){
  // The SDK's observed response is a card payment_method_type resource.
  // Never traverse unrelated fields or treat a general brand list as proof of a charge.
  if(catalog?.type!=='card')return [];
  return normalizeCardNetworkArt(catalog.card?.networks);
}
export const CARD_NETWORK_ART_CLIENT=String.raw`
  const CARD_NETWORK_NAMES=Object.freeze(${JSON.stringify(CARD_NETWORK_NAMES)});
  const order=Object.keys(CARD_NETWORK_NAMES);
  const normalizeCardNetworkArt=${normalizeCardNetworkArt.toString()};
  const selectCardNetworkArt=${selectCardNetworkArt.toString()};
  async function showOfficialCardNetworkArt(header,surface){
    const frame=surface?.querySelector('iframe');
    if(!frame)return;
    const row=header.querySelector('.official-network-strip');
    if(!row)return;
    let account,production=false;
    try{
      const url=new URL(frame.src);
      if(url.origin!=='https://whop-payment-element-preview.n327915941.workers.dev')return;
      account=url.searchParams.get('account');
      production=url.searchParams.get('production_preview')==='1'||url.searchParams.get('production_payment')==='1';
      if(!/^biz_[A-Za-z0-9]{3,160}$/.test(account||''))return;
    }catch{return;}
    const makeIcon=art=>{
      const img=document.createElement('img');
      img.src=art.src;img.alt=art.name;img.title=art.name;
      img.width=36;img.height=24;img.decoding='async';
      img.referrerPolicy='no-referrer';
      img.className='official-network-icon';
      return img;
    };
    try{
      // Public catalog endpoint confirmed in the actual Sandbox SDK browser trace.
      const url=new URL(production?'https://api.whop.com/api/v1/payment_method_types/card':'https://sandbox-api.whop.com/api/v1/payment_method_types/card');
      url.searchParams.set('account_id',account);
      const response=await fetch(url,{method:'GET',credentials:'omit',redirect:'error',
        referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
      if(!response.ok)return;
      const catalog=await response.json();
      const art=selectCardNetworkArt(catalog);
      if(!art.length)return;
      row.replaceChildren(...art.slice(0,4).map(makeIcon));
      row.dataset.networkCount=String(art.length);
      row.dataset.artSource=production?'whop_production_catalog':'whop_sandbox_catalog';
      if(art.length<=4)return;
      const wrapper=document.createElement('span');wrapper.className='official-network-more-wrap';
      const more=document.createElement('button');more.type='button';
      more.className='official-network-more';more.textContent='+'+(art.length-4);
      more.setAttribute('aria-label','Show '+(art.length-4)+' more card brands');
      more.setAttribute('aria-expanded','false');more.setAttribute('aria-controls','whop-network-overflow');
      const pop=document.createElement('span');pop.id='whop-network-overflow';
      pop.className='official-network-overflow';pop.hidden=true;
      pop.setAttribute('role','group');pop.setAttribute('aria-label','Additional card brands');
      pop.append(...art.slice(4).map(makeIcon));
      let pinned=false;
      const show=visible=>{pop.hidden=!visible;more.setAttribute('aria-expanded',String(visible));};
      more.addEventListener('click',()=>{pinned=!pinned;show(pinned);});
      wrapper.addEventListener('pointerenter',()=>show(true));
      wrapper.addEventListener('pointerleave',()=>{if(!pinned)show(false);});
      more.addEventListener('focus',()=>show(true));
      wrapper.addEventListener('focusout',()=>{if(!pinned)show(false);});
      document.addEventListener('pointerdown',e=>{if(!wrapper.contains(e.target)){pinned=false;show(false);}});
      wrapper.addEventListener('keydown',e=>{if(e.key==='Escape'){pinned=false;show(false);e.stopPropagation();}});
      wrapper.append(more,pop);row.append(wrapper);
    }catch{
      // A catalog/network failure cannot block genuine hosted fields or payment.
      // Keep a plain Credit card heading rather than advertise unverified brands.
    }
  }
`;
