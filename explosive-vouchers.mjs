export function selectExplosiveVouchers(ledger,mine,period){
  if(!ledger||ledger.mina!==mine||ledger.desde>period.cutoff||ledger.hasta<period.start)return null;
  const seen=new Set();
  for(const row of ledger.registros){
    if(seen.has(row.folio))throw Error('Folio de explosivo duplicado: '+row.folio);
    seen.add(row.folio);
    if(row.fecha<ledger.desde||row.fecha>ledger.hasta||row.mina!==mine)throw Error('Vale fuera de la cobertura declarada: '+row.folio);
    const parts=['mexamonKg','emulex1x8Kg','emulex1x39Kg','emulexC1x39Kg'].map(key=>row[key]);
    if(parts.some(value=>typeof value!=='number'||!Number.isFinite(value)||value<0)||typeof row.kg!=='number'||Math.abs(parts.reduce((a,b)=>a+b,0)-row.kg)>1e-8)throw Error('Kilos inválidos en el vale '+row.folio);
  }
  const rows=ledger.registros.filter(row=>row.fecha>=period.start&&row.fecha<=period.cutoff);
  return {rows,kg:rows.reduce((sum,row)=>sum+row.kg,0),from:[ledger.desde,period.start].sort().at(-1),
    to:[ledger.hasta,period.cutoff].sort()[0],source:ledger.fuente,notes:ledger.notas||[]};
}
