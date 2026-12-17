export function selectSantaInputs(ledger,mine,period){
  if(!ledger||ledger.mina!==mine)return null;
  const out={source:ledger.fuente,diesel:null,steel:null,pendingSteel:null};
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
  const steel=ledger.acero;
  if(steel&&steel.desde<=period.cutoff&&steel.fechaCorte>=period.start){
    if(!Number.isInteger(steel.brocas)||!Number.isInteger(steel.barras)||Math.min(steel.brocas,steel.barras)<0)throw Error('Acumulado de acero inválido.');
    if(period.cutoff>=steel.fechaCorte&&period.start<=steel.desde)out.steel={...steel};
    else out.pendingSteel={...steel};
  }
  return out.diesel||out.steel||out.pendingSteel?out:null;
}
