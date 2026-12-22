import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {allocateWeeks, explosiveKg, calculateMonthly, monthPeriod, monthlyReportHtml} from '../insumos-kpi.mjs';
const updatedArchive = JSON.parse(await readFile(new URL('../consumos-unificacion.json', import.meta.url)));
const archive={...updatedArchive,semanas:updatedArchive.semanas.filter(w=>w.hasta<='2026-12-13')};
const mine = archive.mina;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);
const december = monthPeriod('2026-12', '2026-12-31', '2026-12-16');
const fixtures = {
  mine, period: monthPeriod('2026-11', '2026-11-30', '2026-12-16'),
  inputs: [['DIESEL',1000,'L'],['EXPLOSIVO',200,'kg'],['BROCA',4,'pza'],['BARRA',2,'pza']]
    .map(([insumo,cantidad,unidad]) => ({mina:mine,fecha:'2026-11-10',insumo,cantidad,unidad})),
  shipments: [{mina:mine,fecha:'2026-11-10',tonelaje:100}],
  drilling: [{mina:mine,fecha:'2026-11-10',barrenosDados:100}], archive
};
test('25 está en kg y las dos presentaciones 1x39 suman con el mismo peso', () => {
  near(explosiveKg(archive.semanas.at(-1)),129.516);
  near(archive.semanas.reduce((sum,row)=>sum+explosiveKg(row),0),4452.210);
});
test('prorrateo conserva litros, kg y piezas entre noviembre y diciembre', () => {
  const nov=allocateWeeks(archive,mine,fixtures.period), dec=allocateWeeks(archive,mine,december);
  near(nov.totals.DIESEL,14052.42857142857); near(dec.totals.DIESEL,7594.571428571429);
  near(nov.totals.EXPLOSIVO,3484.108285714286); near(dec.totals.EXPLOSIVO,968.1017142857143);
  near(nov.totals.BROCA+dec.totals.BROCA,32); near(nov.totals.BARRA+dec.totals.BARRA,6);
  near(nov.totals.DIESEL+dec.totals.DIESEL,21647);
  near(nov.totals.EXPLOSIVO+dec.totals.EXPLOSIVO,4452.210);
  assert.equal(nov.coveredDays,22); assert.equal(dec.coveredDays,13);
  assert.equal(allocateWeeks(archive,'Santa Maria',december).coveredDays,0);
});
test('corte mensual desde día 1, con límite en hoy y calendario bisiesto', () => {
  assert.equal(december.cutoff,'2026-12-16'); assert.equal(december.days,16);
  assert.equal(monthPeriod('2028-02','2028-02-29','2028-03-01').end,'2028-02-29');
  assert.equal(monthPeriod('2027-01','2027-01-31','2026-12-16').days,0);
});
test('mide acero por consumo mensual sin ajuste por vida remanente y usa dados', () => {
  const data = calculateMonthly({...fixtures,drilling:[{fecha:'2026-11-10',barrenosDados:100,barrenosPegados:60,metrosLineales:900}]});
  assert.equal(data.meters,170); assert.equal(data.rates.brocas,42.5); assert.equal(data.rates.barras,85);
  assert.equal(data.rates.diesel,10); assert.equal(data.rates.explosive,2); assert.equal(data.canClose,true);
  const changed=calculateMonthly({...fixtures,inputs:fixtures.inputs.map(row=>({...row,cantidad:row.insumo==='BROCA'?8:row.cantidad}))});
  assert.equal(changed.rates.brocas,21.25);
});
test('fuentes alternativas no duplican consumo ni llenan datos faltantes', () => {
  const live=calculateMonthly(fixtures); assert.equal(live.totals.DIESEL,1000); assert.equal(live.source,'live');
  const partial=calculateMonthly({...fixtures,inputs:fixtures.inputs.slice(0,1)});
  assert.equal(partial.totals.EXPLOSIVO,null); assert.equal(partial.canClose,false);
  const weekly=calculateMonthly({...fixtures,source:'weekly'}); assert.equal(weekly.source,'weekly'); assert.equal(weekly.canClose,false);
  const fallback=calculateMonthly({...fixtures,inputs:[]}); assert.equal(fallback.source,'weekly');
  const failed=calculateMonthly({...fixtures,inputs:[],inputsOk:false}); assert.equal(failed.source,'live'); assert.equal(failed.totals.DIESEL,null);
});
test('ausencia, cero y unidades incorrectas no producen rendimientos falsos', () => {
  const missing=calculateMonthly({...fixtures,drilling:[{fecha:'2026-11-10',barrenosDados:null}]});
  assert.equal(missing.meters,null); assert.equal(missing.canClose,false);
  const zeros=calculateMonthly({...fixtures,inputs:fixtures.inputs.map(row=>({...row,cantidad:0}))});
  assert.equal(zeros.rates.diesel,0); assert.equal(zeros.rates.brocas,null);
  const zeroTons=calculateMonthly({...fixtures,shipments:[{fecha:'2026-11-10',tonelaje:0}]});
  assert.equal(zeroTons.rates.diesel,null); assert.equal(zeroTons.canClose,false);
  const invalid=calculateMonthly({...fixtures,inputs:[...fixtures.inputs,{fecha:'2026-11-10',insumo:'EXPLOSIVO',cantidad:1,unidad:'saco'}]});
  assert.equal(invalid.totals.EXPLOSIVO,null);
});
test('mes abierto, corte parcial y cobertura incompleta impiden reporte cerrado', () => {
  assert.equal(calculateMonthly({...fixtures,period:monthPeriod('2026-11','2026-11-20','2026-12-16')}).canClose,false);
  assert.equal(calculateMonthly({...fixtures,period:monthPeriod('2026-11','2026-11-30','2026-11-30')}).canClose,false);
  assert.throws(()=>monthlyReportHtml(calculateMonthly(fixtures)),/validado/);
  const result=calculateMonthly(fixtures);
  const html=monthlyReportHtml({...result,validatedAt:'2026-12-16T12:00:00Z'});
  assert.match(html,/42.5/); assert.match(html,/valores fijos/); assert.doesNotMatch(html,/<script/);
  assert.throws(()=>monthlyReportHtml({...result,canClose:false,validatedAt:'now'}),/completo/);
});

test('actualización al 20 conserva consumos previos, agrega una semana y mantiene la unidad pendiente sin inventar kg',()=>{const result=allocateWeeks(updatedArchive,mine,monthPeriod('2026-12','2026-12-20','2026-12-21'));near(result.totals.DIESEL,12044.571428571428);near(result.totals.BROCA,17);near(result.totals.BARRA,5.714285714285714);assert.equal(result.coveredDays,20);assert.equal(result.totals.EXPLOSIVO,null);assert.equal(result.detail.at(-1).explosive,null);});
