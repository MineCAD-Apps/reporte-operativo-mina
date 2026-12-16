import assert from 'node:assert/strict';
import {dashboardPeriod,dashboardQueries,dashboardResults,DASHBOARD_MINES} from '../dashboard-data.mjs';
const period=dashboardPeriod('2026-11-01','2026-12-16','2026-12-16');
assert.deepEqual(period,{from:'2026-11-01',to:'2026-12-16',month:'2026-12',monthStart:'2026-12-01',monthEnd:'2026-12-31',cutoff:'2026-12-16'});
const queries=dashboardQueries(period);
assert.equal(queries.length,33);assert.equal(new Set(queries.map(q=>q.id)).size,queries.length);
for(const action of ['seguridad','personal','catalogos'])assert.equal(queries.filter(q=>q.action===action).length,1);
for(const mine of DASHBOARD_MINES){
 const byId=new Map(queries.filter(q=>q.id.startsWith(mine.key+':')).map(q=>[q.id.split(':')[1],q]));
 assert([...byId.values()].every(q=>q.params.mina===mine.value));
 assert.deepEqual(byId.get('production').params,{mina:mine.value,desde:'2026-11-01',hasta:'2026-12-16'});
 assert.deepEqual(byId.get('monthProduction').params,{mina:mine.value,desde:'2026-12-01',hasta:'2026-12-16'});
 assert.deepEqual(byId.get('inputs').params,{mina:mine.value,desde:'2026-12-01',hasta:'2026-12-16'});
 assert.deepEqual(byId.get('monthDrilling').params,{mina:mine.value,desde:'2026-12-01',hasta:'2026-12-16'});
 assert.deepEqual(byId.get('plan').params,{mina:mine.value,mes:'2026-12'});
}
assert.equal(dashboardPeriod('2028-02-01','2028-02-29','2028-02-20').monthEnd,'2028-02-29');
const future=dashboardQueries(dashboardPeriod('2027-01-01','2027-01-31','2026-12-16'));
assert.equal(future.length,23);assert(future.every(q=>!q.params.desde||!q.params.hasta||q.params.desde<=q.params.hasta));
const result=dashboardResults(queries,[...queries].reverse().map(q=>({id:q.id,ok:true,result:{ok:true,datos:q.id}})));
assert.equal(result.errors.size,0);assert.equal(result.results.get('unificacion:plan').datos,'unificacion:plan');
const missing=dashboardResults(queries,[{id:'safety',ok:true,result:{ok:true,datos:{}}},{id:'people',ok:false,error:'Sin conexión'}]);
assert(!missing.errors.has('safety'));assert.equal(missing.errors.get('people'),'Sin conexión');assert.equal(missing.errors.size,32);
assert.throws(()=>dashboardResults(queries,null),/incompleta/);
console.log('PASS: consultas por mina, fechas operativas/mensuales, globales únicos y errores identificados.');
