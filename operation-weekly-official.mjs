// Official weekly closures are whole-week values, never daily estimates.
export function officialWeeksForMonth(data,mine,month,today){
  if(!Array.isArray(data?.weeks))throw Error('El acumulado oficial no contiene semanas válidas.');
  const first=month+'-01',[year,number]=month.split('-').map(Number),last=new Date(Date.UTC(year,number,0)).toISOString().slice(0,10);
  return data.weeks.filter(w=>w.mine===mine&&w.closed===true&&w.end<today&&w.start<=last&&w.end>=first).map(week=>{
    if(!Array.isArray(week.entries)||!week.entries.length)throw Error('Cierre oficial sin obras: '+week.key);
    for(const row of week.entries)for(const field of ['quantity','real'])if(typeof row[field]!=='number'||!Number.isFinite(row[field])||row[field]<0)throw Error('Valor oficial inválido: '+week.key+' · '+row.name);
    return {...week,official:true};
  });
}
export function mergeOfficialWeeks(published,official){
  // Historical periods follow the official mine calendar. A later published
  // week stays available for the provisional follow-up after the last closure.
  const last=official.reduce((value,w)=>w.end>value?w.end:value,''),first=official.reduce((value,w)=>!value||w.start<value?w.start:value,'');
  return [...official,...published.filter(w=>!official.some(o=>o.key===w.key)&&!(last&&w.end>=first&&w.end<=last))].sort((a,b)=>a.start.localeCompare(b.start)||Number(!!b.official)-Number(!!a.official));
}
export function selectOperationWeek(weeks,selectedDate){
  return weeks.find(w=>w.official&&w.start<=selectedDate&&w.end>=selectedDate)||weeks.find(w=>w.start<=selectedDate&&w.end>=selectedDate)||null;
}
export function officialWeeklyTable(week){
  const rows=week.entries.map(entry=>{
    const plan=entry.quantity,real=entry.real,compliance=plan>0?real/plan*100:null;
    return {...entry,plan,real,material:entry.material||'—',difference:real-plan,compliance,adherence:compliance===null?null:Math.min(100,compliance),unplanned:plan===0&&real>0};
  });
  const totals=[...new Set(rows.map(r=>r.unit))].map(unit=>{
    const selected=rows.filter(r=>r.unit===unit),plan=selected.reduce((s,r)=>s+r.plan,0),real=selected.reduce((s,r)=>s+r.real,0),compliance=plan>0?real/plan*100:null;
    return {unit,plan,real,difference:real-plan,compliance,adherence:compliance===null?null:Math.min(100,compliance)};
  });
  return {rows,totals,unmatched:[],ambiguous:[],effective:week.end,hasReports:true,official:true};
}
