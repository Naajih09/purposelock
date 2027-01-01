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
