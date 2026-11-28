import {feeSchedule,paise,type FeeTarget,type Person,type State,type Tx} from './ledger';

export function paymentTargets(s:State,p:Person,json:unknown,allocation:{tuition:number,transport:number}):FeeTarget[]|undefined{
 if(json===undefined||json==='')return;
 let rows;try{rows=JSON.parse(String(json))}catch{throw Error('Invalid instalment allocation.');}
 if(!Array.isArray(rows)||!rows.length||rows.length>100)throw Error('Select at least one unpaid instalment.');
 const seen=new Set<string>();const targets=rows.map(r=>{
  if(!r||!['tuition','transport'].includes(r.component)||typeof r.period!=='string')throw Error('Invalid fee instalment.');
  const key=r.component+':'+r.period,amount=paise(r.amount);if(seen.has(key)||amount<=0)throw Error('Select each instalment once with a positive amount.');seen.add(key);
  const charge=feeSchedule(s,p,r.component).find(c=>c.period===r.period);if(!charge||amount>charge.due)throw Error('An instalment allocation exceeds its remaining due.');
  return {component:r.component,period:r.period,amount} as FeeTarget;
 });
 for(const c of ['tuition','transport'] as const)if(targets.filter(t=>t.component===c).reduce((n,t)=>n+t.amount,0)!==allocation[c])throw Error('Selected instalments must match the school and transport portions exactly.');
 return targets;
}

/** Refund exactly the original selected charges, without reopening an unrelated fee. */
export function refundTargets(s:State,original:Tx,allocation:{tuition:number,transport:number}):FeeTarget[]|undefined{
 if(!original.feeTargets)return;
 const refunds=s.tx.filter(t=>t.reverses===original.id).flatMap(t=>t.feeTargets||[]),result:FeeTarget[]=[];
 for(const component of ['tuition','transport'] as const){let left=-allocation[component];
  for(const t of [...original.feeTargets].reverse().filter(t=>t.component===component)){
   const remaining=t.amount+refunds.filter(r=>r.component===component&&r.period===t.period).reduce((n,r)=>n+r.amount,0),used=Math.min(left,remaining);
   if(used>0)result.push({...t,amount:-used});left-=used;
  }
  if(left>0)throw Error('Refund exceeds the remaining selected instalments.');
 }
 return result;
}
