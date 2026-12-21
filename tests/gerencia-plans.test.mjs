import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {validatePlans,planAtCut} from '../gerencia-plans.mjs';
import {executiveMine} from '../gerencia-model.mjs';
const data=validatePlans(JSON.parse(await fs.readFile(new URL('../data/gerencia-planes-r5.json',import.meta.url),'utf8')));
const period={month:'2026-12',monthStart:'2026-12-01',monthEnd:'2026-12-31',cutoff:'2026-12-19'};
for(const key of ['santa-maria','unificacion']){
 const plan=data.mines[key],month=plan.months['2026-12'],cut=planAtCut(data,key,period);
 assert.equal(cut.plan.revision,5);assert.equal(cut.available,true);
 assert.equal(planAtCut(data,key,{...period,cutoff:period.monthEnd}).linear,month.days.reduce((s,d)=>s+d.meters,0));
 assert.ok(Math.abs(cut.linear-month.total.meters*19/31)>.1,'The actual Gantt calendar replaces uniform allocation');
 assert.equal(month.days[5].meters,0,'Sunday has no six-day-calendar advance');
 const prev=planAtCut(data,key,{...period,cutoff:'2026-12-05'}),sunday=planAtCut(data,key,{...period,cutoff:'2026-12-06'});
 assert.equal(prev.linear,sunday.linear);assert.equal(prev.patio,sunday.patio);
 const m=executiveMine({mine:{key,name:key},period,plan:{tonPlantaPlan:31000,metrosLinealesPlan:99999,tonTumbePlan:88888},gantt:cut,today:'2026-12-20'});
 assert.equal(m.target,31000,'Shipment targets must not be replaced by patio tonnes');assert.equal(m.planned,19000);
 assert.equal(m.linearPlan,cut.linear);assert.equal(m.tumblePlan,cut.tumble);assert.equal(m.gantt.patio,cut.patio);
 const unavailable=planAtCut(data,key,{...period,month:'2030-01',monthStart:'2030-01-01',cutoff:'2030-01-10'});
 assert.equal(unavailable.available,false);
 assert.equal(executiveMine({mine:{key},period,plan:{metrosLinealesPlan:99999},gantt:unavailable,today:'2026-12-20'}).linearPlan,null,'Never fall back to an unrelated monthly production target');
}
for(const mutate of [d=>d.mines.unificacion.revision++,d=>d.mines['santa-maria'].id='other',d=>d.mines.unificacion.months['2026-12'].days.pop(),d=>d.mines.unificacion.months['2026-12'].days[0].meters++]){const invalid=structuredClone(data);mutate(invalid);assert.throws(()=>validatePlans(invalid));}
assert.equal(planAtCut(null,'santa-maria',period).available,false);
console.log('PASS: fixed scenario IDs/revisions, both mines, Gantt calendar rather than linear proration, Sundays, monthly consistency, separate shipment targets, unavailable horizons and rejected inconsistent data.');
