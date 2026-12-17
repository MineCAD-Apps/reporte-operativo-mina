import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {officialWeeksForMonth,mergeOfficialWeeks,selectOperationWeek,officialWeeklyTable} from '../operation-weekly-official.mjs';
const data=JSON.parse(await readFile(new URL('../comparativas-semanales-oficiales.json',import.meta.url)));
const near=(a,b)=>assert(Math.abs(a-b)<1e-9,`${a} != ${b}`);
test('103 filas originales, 12 cierres, minas y calendarios independientes',()=>{
  assert.equal(data.weeks.length,12);assert.equal(data.weeks.flatMap(w=>w.entries).length,103);
  assert.equal(data.weeks.filter(w=>w.mine==='santa-maria').length,5);
  assert.equal(data.weeks.filter(w=>w.mine==='unificacion').length,7);
  assert(data.weeks.every(w=>w.entries.every(e=>['M','T'].includes(e.material)&&e.unit==='m')));
  const santa=officialWeeksForMonth(data,'santa-maria','2026-12','2026-12-17');
  assert.deepEqual(santa.map(w=>[w.start,w.end]),[['2026-11-25','2026-12-01'],['2026-12-02','2026-12-08']]);
  assert.equal(officialWeeksForMonth(data,'unificacion','2026-12','2026-12-17').length,1);
});
test('totales reconciliados al Excel: plan, real, cero y material se conservan',()=>{
  const expected=[['santa-maria','2026-11-25',36,19.77],['santa-maria','2026-12-02',36,22.29],['unificacion','2026-12-01',42,27.8],['unificacion','2026-11-17',36,37.35]];
  for(const [mine,start,plan,real] of expected){
    const w=data.weeks.find(w=>w.mine===mine&&w.start===start),table=officialWeeklyTable(w);
    near(table.totals[0].plan,plan);near(table.totals[0].real,real);
    near(table.totals[0].compliance,real/plan*100);near(table.totals[0].adherence,Math.min(100,real/plan*100));
  }
  const first=officialWeeklyTable(data.weeks.find(w=>w.mine==='unificacion'));
  assert.equal(first.rows.find(r=>r.plan===0).real,5.06);assert.equal(first.rows.find(r=>r.plan===0).compliance,null);
  assert.equal(first.rows.find(r=>r.name==='Sill-UH-1772-150').real,0);
});
test('prioridad oficial por fecha y periodo; mantiene semana en curso publicada',()=>{
  const official=officialWeeksForMonth(data,'santa-maria','2026-12','2026-12-17');
  const published=[{key:'2026-12-02|2026-12-08',start:'2026-12-02',end:'2026-12-08',entries:[{quantity:999,real:999}]},{key:'2026-12-09|2026-12-15',start:'2026-12-09',end:'2026-12-15',entries:[]}];
  const result=mergeOfficialWeeks(published,official);
  assert.equal(result.filter(w=>w.key===published[0].key).length,1);
  assert.equal(selectOperationWeek(result,'2026-12-03').official,true);
  near(officialWeeklyTable(selectOperationWeek(result,'2026-12-03')).totals[0].real,22.29);
  assert.equal(selectOperationWeek(result,'2026-12-10').key,published[1].key);
  assert.equal(selectOperationWeek(result,'2026-12-10').official,undefined);
});
test('no inventa cierres futuros, datos ausentes ni unidades a partir de M/T',()=>{
  assert.equal(officialWeeksForMonth(data,'santa-maria','2026-12','2026-12-08').some(w=>w.end==='2026-12-08'),false);
  assert.equal(officialWeeksForMonth(data,'otra-mina','2026-12','2026-12-17').length,0);
  assert.equal(selectOperationWeek([],'2026-12-17'),null);
  const invalid=structuredClone(data);invalid.weeks[0].entries[0].real=null;
  assert.throws(()=>officialWeeksForMonth(invalid,'santa-maria','2026-11','2026-12-17'),/inválido/);
});
