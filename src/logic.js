export const RESERVE=5; // XLM seed covering base reserve for extra signers+data; returned via account merge on release/refund
export function lockState({balance,target,deadline,now=Date.now(),released=false,refunded=false}){
  if(released)return'released'; if(refunded)return'refunded';
  const usable=Math.max(0,balance-0.1);
  if(usable>=target)return'ready';
  if(now>deadline)return'expired';
  return'funding';
}
export function refundPlan(contributions,balance){
  // contributions: [{from,amount}] aggregated; pay back proportionally from usable balance
  const total=contributions.reduce((s,c)=>s+c.amount,0);
  const usable=Math.max(0,balance-0.1);
  if(!total||usable<=0)return[];
  const pay=Math.min(total,usable);
  return contributions.map(c=>({to:c.from,amount:+(pay*c.amount/total).toFixed(7)})).filter(p=>p.amount>0);
}
export function aggregate(payments,lockAccount){
  const m=new Map();
  for(const p of payments){ if(p.to!==lockAccount||p.asset_type!=='native')continue;
    m.set(p.from,(m.get(p.from)||0)+parseFloat(p.amount)); }
  return[...m].map(([from,amount])=>({from,amount:+amount.toFixed(7)}));
}
export const short=a=>a?a.slice(0,6)+'…'+a.slice(-4):'';
export const fmt=n=>Number(n).toLocaleString('en-NG',{maximumFractionDigits:2});
export function friendlyError(err){
  const codes=err?.response?.data?.extras?.result_codes;
  const all=[codes?.transaction,...(codes?.operations||[])].filter(Boolean);
  const map={tx_bad_auth:'Signature missing or not authorised — please try again.',tx_bad_seq:'Account sequence changed — please try again.',tx_insufficient_balance:'Not enough test XLM in the wallet for this step.',op_underfunded:'Not enough test XLM in the wallet for this step.',op_low_reserve:'Amount is below the Stellar account reserve.',op_already_exists:'That lock account already exists — please try again.',op_no_destination:'Destination account does not exist on testnet yet.',tx_too_late:'Transaction expired — please try again.'};
  for(const c of all) if(map[c]) return map[c];
  if(all.length) return 'Stellar rejected this: '+all.join(', ')+'. Please check the details and try again.';
  if(/friendbot/i.test(err?.message||'')) return 'Testnet funding (Friendbot) failed — check connection and try again.';
  return err?.message||'Something went wrong — please try again.';
}
export function truncateBytes(str,max=64){const enc=new TextEncoder();let out='';for(const ch of String(str)){if(enc.encode(out+ch).length>max)break;out+=ch}return out}
