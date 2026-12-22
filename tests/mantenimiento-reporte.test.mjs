import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {mechanicalAvailability} from '../mantenimiento-disponibilidad.mjs';
import {validateSnapshot} from '../datos-area.mjs';
import {buildFleet,equipmentCategoryPriority} from '../mantenimiento-model.mjs';
const report=JSON.parse(await fs.readFile(new URL('../data/mantenimiento-reporte-2026-12-20.json',import.meta.url),'utf8'));
validateSnapshot(report,'mantenimiento');
const fleet=buildFleet(report.catalog,report.records),rows=mechanicalAvailability(fleet,report,'2026-12','2026-12-21');
const find=id=>rows.find(r=>r.equipoId===id);
assert.equal(rows.filter(r=>r.days).length,24);assert.equal(rows.reduce((s,r)=>s+r.days,0),480);
assert.equal(find('EQ-SM-ST-12-HALF').percent,90);assert.equal(find('EQ-SM-ST-12').percent,0);
assert.equal(find('EQ-SM-ST-11').percent,65);assert.equal(find('EQ-UH-ST-07').percent,30);
assert.equal(find('EQ-UH-ST-04').percent,null);assert.equal(find('EQ-UH-ST-04').counts.R,20);
assert.equal(find('EQ-UH-COMPRESOR-C600').percent,100);assert.equal(find('EQ-SM-COMPRESOR-HP915').percent,100);
assert.equal(report.reconciliation.length,3);assert.equal(find('EQ-UH-CAMION-25').percent,0);
assert.equal(fleet.find(r=>r.equipoId==='EQ-SM-ST-21').location,'taller-central');
assert.equal(fleet.find(r=>r.equipoId==='EQ-UH-ST-07').state,'available','Undated spare-parts note does not override the last dated D');
assert.equal(fleet.find(r=>r.equipoId==='EQ-SM-ST-06').state,'unknown');
assert.equal(fleet.filter(r=>r.locationConfirmed).length,33);
assert.equal(fleet.find(r=>r.equipoId==='EQ-SM-ST-12-HALF').location,'santa-maria');
assert.equal(fleet.find(r=>r.equipoId==='EQ-UH-ST-05').location,'unificacion');
assert.equal(fleet.find(r=>r.equipoId==='EQ-SIN-MINA-ST-EJC-210').locationConfirmed,false);
for(const id of ['EQ-SM-STOPEMATE','EQ-SM-TERMITA']){
 assert.equal(fleet.find(r=>r.equipoId===id).locationConfirmed,true);
 assert.equal(fleet.find(r=>r.equipoId===id).location,'santa-maria');
}
for(const data of [fleet,rows])for(const mine of new Set(data.map(r=>r.mina))){
 const priorities=data.filter(r=>r.mina===mine).map(equipmentCategoryPriority);
 assert.deepEqual(priorities,priorities.slice().sort((a,b)=>a-b));
}
assert.ok(report.records.every(r=>r.horometro==null&&r.servicios.length===0));
assert.ok(mechanicalAvailability(fleet,report,'2027-01','2027-01-15').every(r=>!r.days&&r.percent===null));
console.log('PASS: 24 calendars/480 states, distinct Scoop 12s, rehabilitation without false zero availability, three reconciliations, workshop location, undated notes and no invented hours/services.');
