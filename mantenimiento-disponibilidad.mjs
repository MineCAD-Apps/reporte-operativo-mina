import {locationKey,isDay,equipmentCategoryPriority,compareEquipment} from './mantenimiento-model.mjs';
export const availabilityCategories=[['D','Disponible','available'],['FS','Fuera de servicio','down'],['R','Rehabilitación','rehab'],['B','Baja','retired']];
export function mechanicalAvailability(fleet,report,month,today){
 const cutoff=[report?.dataThrough?.slice(0,10)||'',today].sort()[0],byId=new Map((report?.availability||[]).map(r=>[r.equipoId,r]));
 return fleet.map(equipment=>{
  const source=byId.get(equipment.equipoId),days=(source?.days||[]).filter(d=>isDay(d.fecha)&&d.fecha.startsWith(month)&&d.fecha<=cutoff);
  const counts={D:0,FS:0,R:0,B:0};for(const day of days){const key=day.codigo==='BA'?'B':day.codigo;if(Object.hasOwn(counts,key))counts[key]++;}
  const base=counts.D+counts.FS,percent=base?counts.D/base*100:null;
  return {...equipment,counts,days:days.length,percent,cutoff:days.at(-1)?.fecha||null,discrepancy:!!source?.discrepancy,mineKey:locationKey(equipment.mina)};
 }).sort((a,b)=>equipmentCategoryPriority(a)-equipmentCategoryPriority(b)||b.counts.D-a.counts.D||compareEquipment(a,b));
}
export function renderMechanicalAvailability(chart,note,legend,fleet,report,month,today){
 const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e;};
 chart.replaceChildren();legend.replaceChildren();
 for(const [,label,cls]of availabilityCategories){const item=el('span',label);item.prepend(el('i','',cls));legend.append(item);}
 const rows=mechanicalAvailability(fleet,report,month,today),dated=rows.filter(r=>r.days);
 note.textContent=dated.length?`Reporte de Mantenimiento · corte ${dated.map(r=>r.cutoff).sort().at(-1)}. Disponibilidad = días D / (D + FS). Rehabilitación y baja se muestran aparte. Disponible no significa horas trabajadas.`:'Este reporte no contiene estados diarios para el mes seleccionado. Consulta Utilización horaria para las horas registradas.';
 for(const [key,title]of [['santa-maria','Santa María'],['unificacion','Unificación/Hallazgo']]){
  const group=el('section','','equipment-time-group');group.dataset.mine=key;group.append(el('h3',title));const body=el('div','','equipment-time-rows');group.append(body);chart.append(group);
  for(const row of rows.filter(r=>r.mineKey===key)){
   const item=el('article','','equipment-time-row mechanical-row');item.dataset.equipmentId=row.equipoId;
   const name=el('strong',row.nombre,'equipment-time-heading');name.title=row.nombre;
   const bar=el('div','','equipment-time-bar');bar.setAttribute('role','img');const labels=[];
   for(const [code,label,cls]of availabilityCategories){const n=row.counts[code];labels.push(`${label}: ${n} días`);if(n){const span=el('span','',cls);span.style.width=n/row.days*100+'%';span.title=label+': '+n+' días';bar.append(span);}}
   if(!row.days){bar.classList.add('unclassified');bar.title='Sin calendario diario en este reporte';}
   bar.setAttribute('aria-label',row.nombre+'. '+(row.days?labels.join('. ')+'. Corte '+row.cutoff:'Sin calendario diario en este reporte'));
   const pct=el('span',row.percent===null?'—':row.percent.toLocaleString('es-MX',{maximumFractionDigits:0})+'%','mechanical-percent');pct.title=row.percent===null?'Sin base D + FS':`${row.counts.D} días disponibles / ${row.counts.D+row.counts.FS} días D + FS`;
   item.append(name,bar,pct);body.append(item);
  }
 }
 if((report?.reconciliation||[]).length){const details=el('details','','availability-reconciliation');details.append(el('summary','Conciliación con el Excel de Mantenimiento'));for(const r of report.reconciliation)details.append(el('p',`${r.equipo}: Excel ${r.porcentajeReportado??'sin porcentaje'}%; calendario diario ${r.porcentajeCalculado??'sin base'}%. Se usan los estados diarios (fila ${r.fila}).`));chart.append(details);}
}
