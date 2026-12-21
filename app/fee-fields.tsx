'use client';
import {useState} from 'react';
import {componentDue,feeSchedule,feesUnderReview,paise,sessionMonths,type Person,type State} from './ledger';

function amount(value:string){try{return paise(value)}catch{return 0}}
function monthLabel(period:string){return new Date(period+'-01T12:00:00').toLocaleDateString('en-IN',{month:'short',year:'numeric'})}

function SchoolChargeFields({person,session,state}:{person?:Person,session:string,state:State}){
 const [charges,setCharges]=useState((person?.schoolCharges||[]).map(c=>({...c,amount:String(c.amount/100)})));
 const periods=sessionMonths(session),locked=!!person&&state.tx.some(t=>t.kind==='fee'&&t.person===person.id);
 function nursery(){setCharges([{id:crypto.randomUUID(),category:'Admission',period:periods[0],amount:'500'},{id:crypto.randomUUID(),category:'Development',period:periods[3],amount:'300'},...[5,7,11].map(i=>({id:crypto.randomUUID(),category:'Examination' as const,period:periods[i],amount:'350'}))] as typeof charges);}
 return <fieldset className="transportFields"><legend>Additional school fees</legend><input type="hidden" name="schoolChargesJSON" value={JSON.stringify(charges)}/><p className="hint">Separate scheduled charges, in addition to the monthly school fee. Admission applies only to new admissions. Saved schedules lock after the first fee payment.</p>{!locked&&<div className="offlineTools"><button type="button" onClick={nursery}>Use Nursery fee schedule</button><button type="button" onClick={()=>setCharges(old=>[...old,{id:crypto.randomUUID(),category:'Examination',period:periods[0],amount:'350'}])}>Add charge</button></div>}{charges.length>0&&<p className="hint">Check the admission month and remove Admission for an existing student.</p>}{charges.map((c,i)=><div className="scheduledCharge" key={c.id}><label>Category<select disabled={locked} value={c.category} onChange={e=>setCharges(old=>old.map((v,j)=>j===i?{...v,category:e.target.value as typeof c.category}:v))}>{['Admission','Examination','Development','ID card'].map(x=><option key={x}>{x}</option>)}</select></label><label>Due period<select disabled={locked} value={c.period} onChange={e=>setCharges(old=>old.map((v,j)=>j===i?{...v,period:e.target.value}:v))}>{c.category==='Admission'&&<option value="Session">Session · month not recorded</option>}{periods.map(x=><option key={x} value={x}>{monthLabel(x)}</option>)}</select></label><label>Amount<input type="number" min="0.01" step="0.01" value={c.amount} disabled={locked} required onChange={e=>setCharges(old=>old.map((v,j)=>j===i?{...v,amount:e.target.value}:v))}/></label>{!locked&&<button type="button" aria-label={'Remove '+c.category+' charge '+(i+1)} onClick={()=>setCharges(old=>old.filter((_,j)=>i!==j))}>Remove</button>}</div>)}<strong className="transportTotal">Additional school fees: {state.currency} {charges.reduce((n,c)=>n+amount(c.amount),0)/100}</strong></fieldset>;
}

export function TransportFields({person,session,state}:{person?:Person,session:string,state:State}){
 const [academic,setAcademic]=useState(person?.session||session),[enabled,setEnabled]=useState(person?.transport?.enabled||false),[selected,setSelected]=useState<string[]>(person?.transport?.charges.map(c=>c.period)||[]),[rate,setRate]=useState(String((person?.transport?.charges.at(-1)?.amount||80000)/100)),[changed,setChanged]=useState(false);
 const periods=sessionMonths(academic),current=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'}).slice(0,7);
 const [effective,setEffective]=useState(person?.transport?periods.find(p=>p>=current)||periods.at(-1)!:periods[0]);
 const funded=new Set(person?feeSchedule(state,person,'transport').filter(c=>c.paid>0).map(c=>c.period):[]);
 const locked=(period:string)=>!!person?.transport&&(period<current||funded.has(period));
 const charges=periods.filter(period=>locked(period)?person?.transport?.charges.some(c=>c.period===period):enabled&&selected.includes(period)).map(period=>{const old=person?.transport?.charges.find(c=>c.period===period);return {period,amount:String((locked(period)?old!.amount:old&&(!changed||period<effective)?old.amount:amount(rate))/100)}});
 return <><label>Academic session<input name="session" value={academic} required pattern="\d{4}[–-]\d{4}" onChange={e=>setAcademic(e.target.value)}/></label><label>School fees start month<select name="schoolStartMonth" defaultValue={person?.schoolStartMonth||periods[0]}>{periods.map(p=><option key={p} value={p}>{monthLabel(p)}</option>)}</select></label><p className="hint">Monthly school fees are charged from this month through March. Admission and other scheduled fees have their own due months.</p><fieldset className="transportFields"><legend>School transport fee</legend><label className="checkbox"><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/>Uses school transport</label><input type="hidden" name="transportJSON" value={JSON.stringify({enabled,charges})}/>{(enabled||person?.transport?.charges.length)&&<><div className="formGrid"><label>Monthly transport amount<input type="number" min="0.01" step="0.01" value={rate} required={enabled} disabled={!enabled} onChange={e=>{setRate(e.target.value);setChanged(true)}}/></label><label>New rate effective from<select value={effective} disabled={!enabled} onChange={e=>{setEffective(e.target.value);setChanged(true)}}>{periods.filter(p=>!locked(p)).map(p=><option key={p} value={p}>{monthLabel(p)}</option>)}</select></label></div><p className="hint">Select chargeable months. Unselected months are free. Elapsed and paid months retain their saved amounts. Stopping transport removes future unpaid charges only.</p><div className="transportMonths">{periods.map(period=>{const c=charges.find(c=>c.period===period);return <label key={period} className={'transportMonth '+(locked(period)?'lockedMonth':'')}><input type="checkbox" checked={!!c} disabled={!enabled||locked(period)} onChange={e=>setSelected(old=>e.target.checked?[...old,period]:old.filter(p=>p!==period))}/><span>{monthLabel(period)}<small>{c?`${state.currency} ${Number(c.amount).toLocaleString('en-IN')}`:'No charge'}{locked(period)?' · locked':''}</small></span></label>})}</div><strong className="transportTotal">Transport payable: {state.currency} {charges.reduce((n,c)=>n+amount(c.amount),0)/100}</strong></>}</fieldset><SchoolChargeFields person={person} session={academic} state={state}/></>;
}

export function StudentFeeFields({state,person,money}:{state:State,person?:string,money:(n:number)=>string}){
 const [id,setId]=useState(person||''),[total,setTotal]=useState(''),[transport,setTransport]=useState('0'),[specific,setSpecific]=useState(false),[selected,setSelected]=useState<Record<string,string>>({});
 const student=state.students.find(p=>p.id===id),hasTransport=!!student?.transport?.charges.length;
 const transportValue=hasTransport?amount(transport):0,tuition=amount(total)-transportValue;
 const rows=student?(['tuition','transport'] as const).flatMap(c=>feeSchedule(state,student,c).filter(x=>x.due>0)):[];
 const targets=rows.filter(r=>amount(selected[r.component+':'+r.period]||'0')>0).map(r=>({component:r.component,period:r.period,amount:selected[r.component+':'+r.period]}));
 const [feeClass,setFeeClass]=useState(()=>state.students.find(p=>p.id===person)?.group||'');
 const [studentQuery,setStudentQuery]=useState('');
 const eligibleStudents=state.students.filter(p=>!feesUnderReview(p));
 const classes=[...new Set(eligibleStudents.map(p=>p.group).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 const query=studentQuery.trim().toLowerCase();
 const feeStudents=eligibleStudents.filter(p=>(!feeClass||p.group===feeClass)&&(!query||p.id===id||p.name.toLowerCase().includes(query)||p.code.toLowerCase().includes(query)));
 function chooseStudent(nextId:string){
   setId(nextId);
   setTransport('0');
   setSelected({});
   setSpecific(false);
 }
 return <>
 <div className="formGrid">
   <label>Class<select value={feeClass} onChange={e=>{
     const nextClass=e.target.value;
     setFeeClass(nextClass);
     setStudentQuery('');
     if(nextClass&&student?.group!==nextClass)chooseStudent('');
   }}><option value="">All classes</option>{classes.map(group=><option key={group}>{group}</option>)}</select></label>
   <label>Search student<input type="search" placeholder="Name or admission number" value={studentQuery} onChange={e=>setStudentQuery(e.target.value)}/></label>
 </div>
 <label>Student<select name="person" value={id} required onChange={e=>chooseStudent(e.target.value)}>
   <option value="">{feeStudents.length?'Select student':'No matching students'}</option>
   {feeStudents.map(p=><option key={p.id} value={p.id}>{p.name} · {p.code}</option>)}
 </select></label>{student&&<div className="feeDueSummary"><span>School fees due <strong>{money(componentDue(state,student,'tuition'))}</strong></span><span>Transport due <strong>{money(componentDue(state,student,'transport'))}</strong></span><small>Last confirmed dues. Pending device entries are also checked when saving.</small></div>}<div className="formGrid"><label>Total received<input name="amount" type="number" min="0.01" step="0.01" required value={total} onChange={e=>setTotal(e.target.value)}/></label><label>Transport portion<input name="transportAmount" type="number" min="0" max={total||undefined} step="0.01" required value={hasTransport?transport:'0'} readOnly={!hasTransport} onChange={e=>setTransport(e.target.value)}/></label></div><input type="hidden" name="tuitionAmount" value={String(tuition/100)}/><label className="checkbox"><input type="checkbox" checked={specific} onChange={e=>setSpecific(e.target.checked)}/>Choose specific months or fee categories</label>{specific&&<><input type="hidden" name="feeTargetsJSON" value={JSON.stringify(targets)}/><p className="hint">Enter the amount received against each instalment. The selected amounts must match the total and transport portion. Other unpaid charges remain due.</p>{rows.map(r=><label key={r.component+r.period}>{r.component==='transport'?'Transport':'School fees'} · {r.period} · Due {money(r.due)}<input type="number" min="0" max={r.due/100} step="0.01" value={selected[r.component+':'+r.period]||''} onChange={e=>setSelected(old=>({...old,[r.component+':'+r.period]:e.target.value}))}/></label>)}</>}<div className="info">Allocation: school fees {money(tuition)} + transport {money(transportValue)} = {money(amount(total))}. Each portion pays its oldest unpaid instalment unless specific months or categories are selected. {hasTransport?'Enter the transport portion, including zero for school-fee-only payments.':'No transport fee is assigned to this student.'}</div></>;
}
