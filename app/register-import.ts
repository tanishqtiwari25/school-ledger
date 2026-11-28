/** Source transcription is evidence, not a financial transaction. */
export type RegisterEntry={label:string,amount:number|null,dateText:string,status:'confirmed'|'read'|'unclear',note:string};
export type RegisterImport={row:number,source:string,notes:string,entries:RegisterEntry[]};

export function validateRegisterImport(raw:unknown):RegisterImport|undefined{
 if(raw===undefined)return undefined;
 const r=raw as RegisterImport;
 const text=(v:unknown,max=2000)=>typeof v==='string'&&v.length<=max;
 if(!r||!Number.isSafeInteger(r.row)||r.row<1||r.row>100000||!text(r.source)||!text(r.notes,10000)||!Array.isArray(r.entries)||r.entries.length>100)throw Error('Invalid source register record.');
 for(const e of r.entries)if(!e||!text(e.label,200)||!e.label.trim()||!text(e.dateText,200)||!text(e.note)||!['confirmed','read','unclear'].includes(e.status)||(e.amount!==null&&(!Number.isSafeInteger(e.amount)||e.amount<=0||e.amount>1e11)))throw Error('Invalid source register entry.');
 return structuredClone(r);
}
