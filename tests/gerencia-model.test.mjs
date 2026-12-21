import assert from 'node:assert/strict';
import {reportCoverage,executiveMine,combineMines,mineAlerts,shipmentTrend} from '../gerencia-model.mjs';
const period={from:'2026-12-01',to:'2026-12-03',month:'2026-12',monthStart:'2026-12-01',monthEnd:'2026-12-31',cutoff:'2026-12-03'};
const args={mine:{key:'santa-maria',name:'Santa María',value:'Santa Maria'},period,plan:{tonPlantaPlan:310,metrosLinealesPlan:62,tonTumbePlan:310},days:['2026-12-01','2026-12-02'],shipments:[{fecha:'2026-12-01',tonelaje:10},{fecha:'2026-12-02',tonelaje:10}],production:[{fecha:'2026-12-02',metrosLineales:3,m3:0,tipoTrabajo:'CUELE',material:'MINERAL'}],productionMeta:{totalOficiales:0,totalProvisionales:1,periodosPendientes:[{}]},equipment:[{horasOperadas:10,estado:'DISPONIBLE'},{horasOperadas:0,estado:'FUERA DE SERVICIO'}],movements:[{tonelajeEstimado:0}],catalogs:[{tipoCatalogo:'MATERIAL',nombre:'MINERAL',mina:'Santa Maria',valor:2.8}],stock:{fecha:'2026-10-14',stockPatioTon:392},today:'2026-12-04'};
const incomplete=executiveMine(args);assert.equal(incomplete.shipped,20);assert.equal(incomplete.planned,30);assert.equal(incomplete.forecast,310);assert.equal(incomplete.coverage.lag,1);assert.equal(incomplete.availability,50);assert.equal(incomplete.productivity,null);assert.equal(incomplete.productionState,'Provisional');assert.equal(incomplete.oldStock,true);assert.ok(mineAlerts(incomplete).some(a=>a.text.includes('stock')));
const full=executiveMine({...args,days:[...args.days,'2026-12-03'],productionMeta:{totalOficiales:1,totalProvisionales:0,periodosPendientes:[]}});assert.ok(full.forecast>0);assert.equal(full.productionState,'Medido');
assert.equal(executiveMine({...args,production:[]}).linear,null);assert.equal(executiveMine({...args,shipments:[]}).shipped,null);assert.equal(executiveMine({...args,plan:null}).planned,null);
const other={...full,key:'unificacion',name:'Unificación'};assert.equal(combineMines([full,other]).shipped,40);assert.equal(combineMines([full,{...other,coverage:{...other.coverage,last:'2026-12-02'}}]).shipped,null);assert.equal(combineMines([full,{...other,stale:true}]).linear,null);
assert.equal(reportCoverage(['2026-12-01','2026-12-01'],'2026-12-01','2026-12-03').count,1);assert.equal(reportCoverage([], '2027-01-01','2026-12-20').expected,0);
console.log('PASS: cuts, calendar-day trends with incomplete reports, separate record availability, unquantified productivity, provisional/absent production, old stock and comparable-only consolidation.');

assert.equal(shipmentTrend(100,'2026-12-10','2026-12','2026-12-31').forecast,310);
assert.equal(shipmentTrend(0,'2026-12-10','2026-12','2026-12-31').forecast,0);
assert.equal(shipmentTrend(null,'2026-12-10','2026-12','2026-12-31').forecast,null);
assert.equal(shipmentTrend(100,null,'2026-12','2026-12-31').forecast,null);
assert.equal(shipmentTrend(280,'2028-02-28','2028-02','2028-02-29').forecast,290);
const gaps=executiveMine({...args,days:['2026-12-01','2026-12-03'],today:'2027-01-20'});assert.equal(gaps.forecast,20/3*31,'Partial historical query uses calendar days to last report, including missing interior days');
assert.equal(combineMines([full,other]).forecast,full.forecast*2);assert.equal(combineMines([full,{...other,coverage:{...other.coverage,last:'2026-12-02'}}]).forecast,null);
assert.equal(shipmentTrend(310,'2026-12-31','2026-12','2026-12-31').forecast,310);
