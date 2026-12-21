const expected={'santa-maria':'94e81823-ade1-47cb-a8ca-09595fcdcac7',unificacion:'eed79026-818c-4e1f-844c-7df5f8a26969'};
export function validatePlans(data){
 if(data?.schemaVersion!==1)throw Error('Formato de planes vinculado no válido.');
 for(const [mine,id]of Object.entries(expected)){
  const p=data.mines?.[mine];if(p?.id!==id||p.revision!==5||p.updatedAt!=='2026-12-15T03:02:01.328Z'||!p.months)throw Error('La revisión del plan vinculado no coincide: '+mine);
  for(const [month,row]of Object.entries(p.months)){
   const days=new Date(Number(month.slice(0,4)),Number(month.slice(5)),0).getDate();
   if(!/^\d{4}-\d{2}$/.test(month)||row.days?.length!==days)throw Error('Calendario vinculado incompleto.');
   for(const key of ['meters','tumbeTons','tons']){
    const values=[row.total?.[key],...row.days.map(d=>d[key])];
    if(values.some(v=>v!==null&&(typeof v!=='number'||!Number.isFinite(v)||v<0)))throw Error('Meta vinculada no válida.');
    if(row.total[key]!==null&&(row.days.some(d=>d[key]===null)||Math.abs(row.days.reduce((s,d)=>s+d[key],0)-row.total[key])>.0001))throw Error('Las metas diarias no coinciden con el mes.');
   }
  }
 }
 return data;
}
let pending;
export async function loadLinkedPlans(){
 if(!pending)pending=fetch(new URL('./data/gerencia-planes-r5.json',import.meta.url),{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('No se pudo cargar el plan vinculado.');return r.json();}).then(validatePlans).catch(error=>{pending=null;throw error;});
 return pending;
}
export function planAtCut(data,mine,period){
 const p=data?.mines?.[mine],row=p?.months?.[period.month];
 if(!p||!row)return {available:false,reason:p?'Periodo fuera del horizonte del plan vinculado.':'Plan vinculado sin cargar.',plan:p||null};
 const count=period.cutoff<period.monthStart?0:Number(period.cutoff.slice(-2)),sum=key=>row.days.slice(0,count).every(d=>d[key]!==null)?row.days.slice(0,count).reduce((s,d)=>s+d[key],0):null;
 return {available:true,plan:p,monthly:row.total,linear:sum('meters'),tumble:sum('tumbeTons'),patio:sum('tons')};
}
