import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {selectExplosiveVouchers} from '../explosive-vouchers.mjs';
import {calculateMonthly,monthPeriod} from '../insumos-kpi.mjs';
const ledger=JSON.parse(await readFile(new URL('../consumo-explosivos-santa-maria.json',import.meta.url)));
const period=monthPeriod('2026-12','2026-12-15','2026-12-17');
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const base={mine:'Santa Maria',period,explosiveLedger:ledger,shipments:[{fecha:'2026-12-10',tonelaje:100}],drilling:[{fecha:'2026-12-10',barrenosDados:10}],inputs:[['DIESEL',20,'L'],['EXPLOSIVO',99999,'kg'],['BROCA',2,'pza'],['BARRA',1,'pza']].map(([insumo,cantidad,unidad])=>({fecha:'2026-12-10',insumo,cantidad,unidad}))};
test('27 folios únicos y suma de kg reportados, sin convertir piezas de nuevo',()=>{
  const selected=selectExplosiveVouchers(ledger,'Santa Maria',period);
  assert.equal(selected.rows.length,27);near(selected.kg,1014.9943604);
  for(const [key,expected] of [['mexamonKg',900],['emulex1x8Kg',66.428226],['emulex1x39Kg',10.714284],['emulexC1x39Kg',37.8518504]])near(selected.rows.reduce((s,r)=>s+r[key],0),expected);
  near(selected.rows[0].emulex1x8Kg,3.57141);
  assert.notEqual(selected.rows[0].emulex1x8Kg,selected.rows[0].emulex1x8Piezas*.11);
  assert.equal(selected.rows.find(r=>r.folio==='480').fecha,'2026-12-07');
  assert.equal(selected.rows.find(r=>r.folio==='476').emulexC1x39Kg,8);
  assert.equal(selected.rows.find(r=>r.folio==='482').obra,'');
});
test('sustituye solo EXPLOSIVO dentro de cobertura, mantiene otros insumos y kg/t',()=>{
  const result=calculateMonthly(base);
  near(result.totals.EXPLOSIVO,1014.9943604);near(result.rates.explosive,10.149943604);
  assert.equal(result.totals.DIESEL,20);assert.equal(result.totals.BROCA,2);assert.equal(result.totals.BARRA,1);
  const later=calculateMonthly({...base,period:monthPeriod('2026-12','2026-12-16','2026-12-17'),inputs:[...base.inputs,{fecha:'2026-12-16',insumo:'EXPLOSIVO',cantidad:12,unidad:'kg'}]});
  near(later.totals.EXPLOSIVO,1026.9943604);
  assert.equal(calculateMonthly({...base,source:'live'}).totals.EXPLOSIVO,99999);
});
test('respeta corte, mina y mes; no extrapola vales ni inventa cierre completo',()=>{
  const early=selectExplosiveVouchers(ledger,'Santa Maria',monthPeriod('2026-12','2026-12-07','2026-12-17'));
  assert.equal(early.rows.length,14);assert(early.rows.every(r=>r.fecha<='2026-12-07'));
  assert.equal(selectExplosiveVouchers(ledger,'Unificación/Hallazgo',period),null);
  assert.equal(selectExplosiveVouchers(ledger,'Santa Maria',monthPeriod('2026-11','2026-11-30','2026-12-17')),null);
  const ended=calculateMonthly({...base,period:monthPeriod('2026-12','2026-12-31','2027-01-01')});
  assert.equal(ended.canClose,false);assert(ended.problems.some(p=>p.includes('faltan consumos posteriores')));
  const failed=calculateMonthly({...base,inputs:[],inputsOk:false});near(failed.totals.EXPLOSIVO,1014.9943604);assert.equal(failed.totals.DIESEL,null);
});
test('rechaza folios duplicados, kilos inconsistentes y cantidades fuera de cobertura',()=>{
  const duplicate=structuredClone(ledger);duplicate.registros.push(duplicate.registros[0]);
  assert.throws(()=>selectExplosiveVouchers(duplicate,'Santa Maria',period),/duplicado/);
  const invalid=structuredClone(ledger);invalid.registros[0].kg=0;
  assert.throws(()=>selectExplosiveVouchers(invalid,'Santa Maria',period),/inválidos/);
  const outside=structuredClone(ledger);outside.registros[0].fecha='2026-11-30';
  assert.throws(()=>selectExplosiveVouchers(outside,'Santa Maria',period),/cobertura/);
});
