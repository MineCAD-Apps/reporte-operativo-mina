import {normalize, locationKey, isDay, equipmentCategoryPriority, compareEquipment} from './mantenimiento-model.mjs';

export const timeCategories = [
  ['HORAS_OPERADAS', 'Horas trabajadas', 'worked'],
  ['HORAS_TIEMPO_MUERTO', 'Horas tiempo muerto', 'idle'],
  ['HORAS_FUERA_SERVICIO', 'Horas fuera de servicio', 'down'],
  ['HORAS_MANTENIMIENTO_PREVENTIVO', 'Horas mantenimiento preventivo', 'preventive']
];
function equipmentKey(value) {
  const raw=String(value||'');if(/^(ST|SCOOPTRAM)\b/i.test(raw)&&(/½|0[.,]5\s*YD|1\s*\/\s*2/i.test(raw)||/^ST\s*\.5$/i.test(raw)))return 'ST 12 HALF';
  const name=normalize(value), match=name.match(/^(ST|SCOOPTRAM|CAMION|CBP)\s*0*(\d+)(?:\s|$)/);
  return match ? `${['ST','SCOOPTRAM'].includes(match[1])?'ST':'CAMION'} ${Number(match[2])}` : name;
}
const hours=value=>value!==''&&value!=null&&typeof value!=='boolean'&&Number.isFinite(Number(value))&&Number(value)>=0?Number(value):null;
const date=value=>typeof value==='object'&&value?.$date?value.$date.slice(0,10):typeof value==='string'?value.slice(0,10):'';

export function monthlyEquipmentTimes(fleet, snapshot, month, today) {
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!isDay(today))throw Error('Mes inválido.');
  const end=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).toISOString().slice(0,10);
  const rows=fleet.map(e=>({...e, hours:[null,null,null,null], records:0, cutoff:null, base:0, conflict:false}));
  const lookup=new Map();
  for(const row of rows) for(const name of [row.nombre,row.codigo]){
    if(!name)continue;const key=`${locationKey(row.mina)}|${equipmentKey(name)}`;
    if(!lookup.has(key))lookup.set(key,row);else if(lookup.get(key)!==row)lookup.set(key,null);
  }
  const cutoffs=snapshot?.dataThrough||{};
  for(const row of rows){
    const reported=Object.entries(cutoffs).find(([mine])=>locationKey(mine)===locationKey(row.mina))?.[1];
    row.cutoff=[end,today,isDay(reported)?reported:today].sort()[0];
    row.base=row.cutoff.slice(0,7)<month?0:Number(row.cutoff.slice(8))*24;
  }
  const values=snapshot?.tables?.ESTADO_EQUIPOS?.values||[], headers=values[0]||[];
  const col=name=>headers.indexOf(name), seen=new Map();let unmatched=0;
  for(const entry of values.slice(1)){
    const day=date(entry[col('FECHA')]);if(!isDay(day)||!day.startsWith(month)||day>today)continue;
    const row=lookup.get(`${locationKey(entry[col('MINA')])}|${equipmentKey(entry[col('EQUIPO')])}`);
    if(!row){unmatched++;continue;}if(day>row.cutoff)continue;
    const nums=timeCategories.map(([key])=>hours(entry[col(key)]));
    if(nums.every(n=>n===null))continue;
    const id=entry[col('ID_REPORTE')], period=entry[col('PERIODO')]||'';
    if(id){const key=JSON.stringify([row.equipoId,day,id,period]);
      if(seen.has(key)){if(JSON.stringify(seen.get(key))!==JSON.stringify(nums))row.conflict=true;continue;}
      seen.set(key,nums);
    }
    row.records++;
    nums.forEach((n,i)=>{if(n!==null)row.hours[i]=(row.hours[i]??0)+n;});
  }
  for(const row of rows){row.total=row.hours.reduce((sum,n)=>sum+(n??0),0);row.conflict ||= row.total>row.base;
    row.percentages=row.hours.map(n=>n===null||!row.base||row.conflict?null:n/row.base*100);
    row.unclassified=row.conflict?null:Math.max(0,row.base-row.total);
  }
  rows.sort((a,b)=>equipmentCategoryPriority(a)-equipmentCategoryPriority(b)||(b.hours[0]??-1)-(a.hours[0]??-1)||compareEquipment(a,b));
  return {rows,unmatched};
}
