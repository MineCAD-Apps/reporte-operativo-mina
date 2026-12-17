import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {selectSantaInputs} from '../santa-maria-inputs.mjs';
import {calculateMonthly,monthPeriod} from '../insumos-kpi.mjs';
const ledger=JSON.parse(await readFile(new URL('../consumos-santa-maria-diciembre-2026.json',import.meta.url)));
const period=monthPeriod('2026-12','2026-12-17','2026-12-17');
const base={mine:'Santa Maria',period,consumptionLedger:ledger,inputs:[['DIESEL',99999,'L'],['BROCA',999,'pza'],['BARRA',999,'pza']].map(([insumo,cantidad,unidad])=>({fecha:'2026-12-10',insumo,cantidad,unidad})),shipments:[{fecha:'2026-12-10',tonelaje:100}],drilling:[{fecha:'2026-12-10',barrenosDados:100}]};
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('175 salidas, 24330.5 L y control diario: no suma entradas ni importes',()=>{
  const r=selectSantaInputs(ledger,'Santa Maria',period);
  assert.equal(r.diesel.rows.length,175);near(r.diesel.liters,24330.5);
  assert.equal(r.diesel.daily.length,17);near(r.diesel.daily.at(-1).litros,400);
  assert.equal(r.steel.brocas,41);assert.equal(r.steel.barras,8);
  assert.notEqual(r.diesel.liters,34300);
});
test('prioridad por categoría y cobertura sin doble conteo; KPI relacionados',()=>{
  const r=calculateMonthly(base);
  near(r.totals.DIESEL,24330.5);assert.equal(r.totals.BROCA,41);assert.equal(r.totals.BARRA,8);
  near(r.rates.diesel,243.305);near(r.rates.brocas,170/41);near(r.rates.barras,170/8);
  const later=calculateMonthly({...base,period:monthPeriod('2026-12','2026-12-18','2026-12-18'),inputs:[...base.inputs,...[['DIESEL',20,'L'],['BROCA',1,'pza'],['BARRA',1,'pza']].map(([insumo,cantidad,unidad])=>({fecha:'2026-12-18',insumo,cantidad,unidad}))]});
  near(later.totals.DIESEL,24350.5);assert.equal(later.totals.BROCA,42);assert.equal(later.totals.BARRA,9);
  assert.equal(calculateMonthly({...base,source:'live'}).totals.DIESEL,99999);
});
test('corte anterior usa diésel diario y no reparte ni anticipa el acero acumulado',()=>{
  const r=calculateMonthly({...base,period:monthPeriod('2026-12','2026-12-16','2026-12-17'),inputs:[]});
  near(r.totals.DIESEL,23930.5);assert.equal(r.totals.BROCA,null);assert.equal(r.rates.brocas,null);
  assert.equal(r.supplemental.steel,null);assert.equal(r.supplemental.pendingSteel.brocas,41);
  assert(r.problems.some(p=>p.includes('No hay desglose diario')));
  assert.equal(selectSantaInputs(ledger,'Unificación/Hallazgo',period),null);
  assert.equal(selectSantaInputs(ledger,'Santa Maria',monthPeriod('2026-11','2026-11-30','2026-12-17')),null);
});
test('faltantes posteriores bloquean cierre; no requiere consultar la base para sumar el archivo',()=>{
  const r=calculateMonthly({...base,period:monthPeriod('2026-12','2026-12-31','2027-01-01')});
  assert.equal(r.canClose,false);assert(r.problems.some(p=>p.startsWith('Diésel:')));assert(r.problems.some(p=>p.startsWith('Acero:')));
  const offline=calculateMonthly({...base,inputs:[],inputsOk:false});near(offline.totals.DIESEL,24330.5);assert.equal(offline.totals.BROCA,41);
});
test('identifica movimientos físicos por fila; rechaza duplicados y litros inválidos',()=>{
  const duplicate=structuredClone(ledger);duplicate.diesel.registros.push(duplicate.diesel.registros[0]);
  assert.throws(()=>selectSantaInputs(duplicate,'Santa Maria',period),/duplicado/);
  const negative=structuredClone(ledger);negative.diesel.registros[0].litros=-1;
  assert.throws(()=>selectSantaInputs(negative,'Santa Maria',period),/inválido/);
});
