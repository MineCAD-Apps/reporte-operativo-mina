export function selectSantaInputs(ledger,mine,period){
  if(!ledger||ledger.mina!==mine)return null;
  const out={source:ledger.fuente,diesel:null,steel:null};
  const diesel=ledger.diesel;
  if(diesel&&diesel.desde<=period.cutoff&&diesel.hasta>=period.start){
    const seen=new Set();
    for(const row of diesel.registros){
      if(seen.has(row.id))throw Error('Movimiento de diésel duplicado: '+row.id);
      seen.add(row.id);
      if(typeof row.litros!=='number'||!Number.isFinite(row.litros)||row.litros<0||row.fecha<diesel.desde||row.fecha>diesel.hasta)throw Error('Movimiento de diésel inválido: '+row.id);
    }
    const rows=diesel.registros.filter(r=>r.fecha>=period.start&&r.fecha<=period.cutoff);
    const daily=new Map();for(const row of rows)daily.set(row.fecha,(daily.get(row.fecha)||0)+row.litros);
    out.diesel={rows,liters:rows.reduce((s,r)=>s+r.litros,0),from:[period.start,diesel.desde].sort().at(-1),to:[period.cutoff,diesel.hasta].sort()[0],daily:[...daily].map(([fecha,litros])=>({fecha,litros}))};
  }
  out.steel=allocateWeeklySteel(ledger.acero,period);
  return out.diesel||out.steel?out:null;
}

const day=date=>Date.parse(date+'T00:00:00Z')/86400000;
const days=(from,to)=>Math.max(0,day(to)-day(from)+1);
export function allocateWeeklySteel(steel,period){
  if(!steel?.semanas)return null;
  const seen=new Set(),details=[],coverage=new Set();
  let brocas=0,barras=0;
  for(const week of steel.semanas){
    if(seen.has(week.hoja))throw Error('Periodo de acero duplicado: '+week.hoja);
    seen.add(week.hoja);
    if(!Number.isInteger(week.brocas)||!Number.isInteger(week.barras)||Math.min(week.brocas,week.barras)<0||!Number.isFinite(day(week.desde))||!Number.isFinite(day(week.hasta))||week.hasta<week.desde)throw Error('Periodo de acero inválido: '+week.hoja);
    const from=[week.desde,period.start].sort().at(-1),to=[week.hasta,period.cutoff].sort()[0],overlap=days(from,to);
    if(!overlap)continue;
    for(let d=day(from);d<=day(to);d++){if(coverage.has(d))throw Error('Periodos de acero solapados.');coverage.add(d);}
    const totalDays=days(week.desde,week.hasta),fraction=overlap/totalDays;
    const allocatedBrocas=week.brocas*fraction,allocatedBarras=week.barras*fraction;
    brocas+=allocatedBrocas;barras+=allocatedBarras;
    details.push({from,to,days:overlap,totalDays,fraction,brocas:allocatedBrocas,barras:allocatedBarras,sourceBrocas:week.brocas,sourceBarras:week.barras,sheet:week.hoja});
  }
  if(!details.length)return null;
  return {desde:details[0].from,fechaCorte:details.at(-1).to,brocas,barras,details,coveredDays:coverage.size,source:steel.fuente,prorated:true};
}
