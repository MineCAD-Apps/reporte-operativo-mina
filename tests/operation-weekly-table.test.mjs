import assert from 'node:assert/strict';
import {weeklyOperationTable} from '../operation-weekly-table.mjs';
const values=[1.5,2.54,8.39,1.26,1.67,0,0,4.41];
const week={start:'2026-11-25',end:'2026-12-01',entries:values.map((_,i)=>({id:String(i),name:'Frente '+i,unit:'m',quantity:4.5,material:'M'})).concat([{id:'D',name:'Desbordes zona 5020',unit:'m',quantity:null,material:'T'}])};
const reports=values.map((quantity,i)=>({fecha:'2026-12-01',obra:'Frente '+i,material:'MINERAL',metrosLineales:quantity}));
let result=weeklyOperationTable(week,reports,'2026-12-01',{reportedDays:['2026-12-01']});
assert.equal(result.rows.length,9);assert.equal(result.rows[2].adherence,100);assert(Math.abs(result.rows[2].compliance-186.44444444444446)<1e-8);
assert.equal(result.totals[0].plan,36);assert(Math.abs(result.totals[0].real-19.77)<1e-8);assert.equal(result.totals[0].compliance.toFixed(2),'54.92');assert.equal(result.totals[0].adherence.toFixed(2),'54.92');assert.equal(result.rows[8].real,null);
result=weeklyOperationTable(week,reports,'2026-11-30',{reportedDays:['2026-11-30']});assert.equal(result.totals[0].real,0,'Reports after the selected cutoff must not count');
result=weeklyOperationTable(week,[],'2026-12-01');assert.equal(result.totals[0].real,null,'Missing reports must not be presented as measured zero');
result=weeklyOperationTable(week,[...reports,{fecha:'2026-12-01',obra:'Desbordes zona 5020',tipoTrabajo:'DESBORDE',material:'TEPETATE',metrosLineales:20}],'2026-12-01');assert(Math.abs(result.totals[0].real-19.77)<1e-8,'Desbordes are excluded');
const mixed={...week,entries:[...week.entries,{id:'T',name:'Rebaje',unit:'t',quantity:100,material:'M'}]};
result=weeklyOperationTable(mixed,[...reports,{fecha:'2026-12-01',obra:'Rebaje',tipoTrabajo:'TUMBE',material:'MINERAL',m3:50}],'2026-12-01',{density:2.5});assert.equal(result.totals.length,2);assert.equal(result.totals.find(t=>t.unit==='t').real,125);assert.equal(result.totals.find(t=>t.unit==='t').adherence,100);
const duplicate={...week,entries:[{id:'A',name:'Frente',quantity:10},{id:'B',name:'Frente',quantity:10}]};result=weeklyOperationTable(duplicate,[{fecha:'2026-12-01',obra:'Frente',metrosLineales:4}],'2026-12-01');assert.equal(result.ambiguous.length,1);assert(result.rows.every(row=>row.real===null));
assert.equal(weeklyOperationTable({start:week.start,end:week.end,entries:[{id:'H',name:'Frente 1910-530 Pte',quantity:4.5}]},[{fecha:'2026-12-01',obra:'FRENTE 1910 – 530 PTE',metrosLineales:1.5}],'2026-12-01').rows[0].real,1.5,'Equivalent hyphen spacing must match without fuzzy names');
console.log('PASS: tabla del ejemplo, apego global acordado, corte diario, desbordes, unidades y coincidencias ambiguas.');

const namedWeek={start:week.start,end:week.end,entries:[
 {id:'E',name:'Frente 1898-272 Ote',quantity:4.5},
 {id:'W',name:'Frente 1898-272 Pte',quantity:4.5},
 {id:'N',name:'Frente 1930-435',quantity:4.5}
]};
const namedReports=[
 {fecha:week.end,obra:'FTE 1898 - 272 OTE',metrosLineales:1.5},
 {fecha:week.end,obra:'FTE. 1898-272 PTE',metrosLineales:2},
 {fecha:week.end,obra:'FTE 1930-430',metrosLineales:3}
];
result=weeklyOperationTable(namedWeek,namedReports,week.end,{mine:'santa-maria'});
assert.deepEqual(result.rows.map(r=>r.real),[1.5,2,3]);assert.equal(result.unmatched.length,0);
assert.equal(result.totals[0].real,6.5);
result=weeklyOperationTable(namedWeek,namedReports,week.end,{mine:'unificacion'});
assert.equal(result.rows[2].real,0);assert.equal(result.unmatched.length,1,'The numeric alias is restricted to Santa Maria');
result=weeklyOperationTable({...namedWeek,entries:[...namedWeek.entries,{id:'X',name:'Frente 1930-430',quantity:5}]},namedReports,week.end,{mine:'santa-maria'});
assert.equal(result.rows[2].real,0);assert.equal(result.rows[3].real,3,'Exact 430 takes priority over the confirmed alias');
result=weeklyOperationTable({...namedWeek,entries:[namedWeek.entries[0],{id:'dup',name:'FTE 1898-272 Ote',quantity:5}]},[namedReports[0]],week.end,{mine:'santa-maria'});
assert.equal(result.ambiguous.length,1);assert(result.rows.every(r=>r.real===null),'Equivalent duplicate plan names must remain ambiguous');
result=weeklyOperationTable(namedWeek,[{fecha:week.end,obra:'FTE 1898-273 OTE',metrosLineales:1.5}],week.end,{mine:'santa-maria'});
assert.equal(result.unmatched.length,1,'Other coordinate differences must not match approximately');
console.log('PASS: abreviaturas FTE, Ote/Pte, alias Santa Maria 430/435 y prioridad de coincidencias exactas.');

const unificationPairs=[
 ['Rampa Negativa General','RMP.(-) GENERAL'],
 ['Rampa Positiva-UH-1770-145','RMP. (+) UH-1770-145'],
 ['Rampa By-Pass-UH-1780-320','FRENTE BY PASS 250'],
 ['By-Pass 326 (Hallazgo)','BY-PASS-UH-1845-326'],
 ['C/pozo-UH-1772-118','C/P VENT. UH-1772-118']
];
for(const reverse of [false,true]){
 const pairs=unificationPairs.map(p=>reverse?[...p].reverse():p);
 const w={start:week.start,end:week.end,entries:pairs.map(([name],i)=>({id:'U'+i,name,quantity:10}))};
 const rs=pairs.map(([,obra],i)=>({fecha:week.end,obra,metrosLineales:i+1}));
 result=weeklyOperationTable(w,rs,week.end,{mine:'unificacion'});
 assert.equal(result.rows.length,5);assert.equal(result.unmatched.length,0);assert.deepEqual(result.rows.map(r=>r.real),[1,2,3,4,5]);assert.equal(result.totals[0].real,15);
 result=weeklyOperationTable(w,rs,week.end,{mine:'santa-maria'});assert.equal(result.unmatched.length,5,'Unification aliases never apply to Santa Maria');
}
console.log('PASS: cinco equivalencias Unificacion, ambos sentidos, sin duplicar ni mezclar minas.');
