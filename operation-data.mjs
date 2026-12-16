export const operationKey=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase();
export const day=value=>Date.parse(value+'T00:00:00Z')/86400000;
export const date=value=>new Date(value*86400000).toISOString().slice(0,10);
export function operationActualQueries(mine,start,end){
  if(!Number.isFinite(day(start))||!Number.isFinite(day(end))||start>end)return [];
  const queries=[];for(let first=day(start);first<=day(end);first+=366)queries.push({id:'actual-'+first,action:'avance_topografico',params:{mina:mine,desde:date(first),hasta:date(Math.min(day(end),first+365))}});return queries;
}
export function matchOperationActual(tasks,rows,cutoff,density,baseline=null){
  const works=new Map(tasks.map(task=>[task.id,{task,quantity:0,records:[],measured:false}])),unmatched=[],ambiguous=[],boundary=[],seen=new Set();
  for(const row of rows||[]){
    const identity=row.idMedicion||row.idRegistro||JSON.stringify(row);if(seen.has(identity))continue;seen.add(identity);
    const official=row.fuente==='TOPOGRAFIA',end=official?(row.periodoFin||row.fechaFin||row.fecha):row.fecha,inicio=official?(row.periodoInicio||row.fecha):row.fecha;
    // Closed survey periods are counted only after the complete measured interval.
    if(!end||end>cutoff||baseline&&end<baseline)continue;
    if(official&&baseline&&inicio<baseline){boundary.push(row);continue;}
    const id=row.idActividad||row.idObra||row.codigoObra;
    const found=id?tasks.filter(t=>String(t.id)===String(id)):tasks.filter(t=>operationKey(t.name)===operationKey(row.obra));
    if(found.length!==1){(found.length?ambiguous:unmatched).push(row);continue;}
    const task=found[0],entry=works.get(task.id);let quantity=null;
    if(task.unit==='m'&&Number.isFinite(Number(row.metrosLineales)))quantity=Number(row.metrosLineales);
    else if(['t','ton','toneladas'].includes(task.unit)&&operationKey(row.tipoTrabajo)==='tumbe'&&operationKey(row.material)==='mineral'&&density>0&&Number.isFinite(Number(row.m3)))quantity=Number(row.m3)*density;
    if(quantity===null||quantity<0)continue;
    entry.quantity+=quantity;entry.measured=true;entry.records.push({start:inicio||end,end,quantity,provisional:row.fuente!=='TOPOGRAFIA'});
  }
  return {works,unmatched,ambiguous,boundary,quantities:Object.fromEntries([...works].filter(([,w])=>w.measured).map(([id,w])=>[id,w.quantity]))};
}
export function operationPlanned(task,cutoff){return (task.events||[]).filter(event=>event.day<=day(cutoff)).reduce((total,event)=>total+event.metres,0);}
export function operationEquipment(equipment,movements,cutoff){
  const latest=new Map();
  for(const row of equipment||[])if(row.fecha<=cutoff&&(!latest.has(row.equipo)||latest.get(row.equipo).fecha<=row.fecha))latest.set(row.equipo,row);
  return [...latest.values()].map(row=>{const movement=(movements||[]).filter(m=>m.equipo===row.equipo&&m.fecha<=cutoff).sort((a,b)=>String(b.fecha).localeCompare(a.fecha))[0];return {equipment:row.equipo,state:row.estadoTecnico||row.estado||'Sin estado',available:operationKey(row.estadoTecnico||row.estado)==='disponible',reason:row.motivoNoOperacion||row.motivo||row.comentarios||'',location:row.ubicacion||row.lugar||movement?.procedencia||'',date:row.ubicacion||row.lugar?row.fecha:movement?.fecha||row.fecha};});
}
