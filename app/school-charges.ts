import {paise,sessionMonths,type Person,type State} from './ledger';

export type SchoolCharge={id:string,category:'Admission'|'Examination'|'Development'|'ID card',period:string,amount:number};

/** Scheduled school charges use integer paise, just like monthly fees. */
export function validateSchoolCharges(raw:unknown,session:string):SchoolCharge[]{
 if(!Array.isArray(raw)||raw.length>36)throw Error('Use at most 36 scheduled school charges.');
 const seen=new Set<string>(),periods=new Set<string>();let admissions=0;
 return raw.map(c=>{
  if(!c||typeof c.id!=='string'||!c.id||c.id.length>100||seen.has(c.id)||!['Admission','Examination','Development','ID card'].includes(c.category)||!(sessionMonths(session).includes(c.period)||(c.category==='Admission'&&c.period==='Session'))||!Number.isSafeInteger(c.amount)||c.amount<=0||c.amount>1e11)throw Error('Invalid scheduled school charge. Check its category, month and amount.');
  const key=c.category+':'+c.period;if(periods.has(key)||c.category==='Admission'&&++admissions>1)throw Error('A fee category cannot repeat in the same month, and Admission can be charged only once.');
  seen.add(c.id);periods.add(key);return {id:c.id,category:c.category,period:c.period,amount:c.amount};
 });
}

export function schoolChargesFromForm(json:unknown,old:Person|undefined,session:string,state:State){
 if(json===undefined)return validateSchoolCharges(old?.schoolCharges||[],session);
 let parsed;try{parsed=JSON.parse(String(json));}catch{throw Error('Unable to read scheduled school charges.');}
 if(!Array.isArray(parsed))throw Error('Invalid scheduled school charges.');
 const charges=validateSchoolCharges(parsed.map(c=>({...c,amount:paise(c.amount)})),session);
 // A schedule change must not silently reallocate an existing student's receipts.
 if(old&&state.tx.some(t=>t.kind==='fee'&&t.person===old.id)&&JSON.stringify(charges)!==JSON.stringify(old.schoolCharges||[]))throw Error('Scheduled charges cannot change after fee payments exist. Keep the saved schedule and contact the administrator for a reviewed correction.');
 return charges;
}
