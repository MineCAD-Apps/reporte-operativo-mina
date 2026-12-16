import assert from 'node:assert/strict';
import {dailyOperationActivity,planOperationLabels} from '../operation-daily-activity.mjs';
const cutoff='2026-12-15',r={fecha:cutoff,obra:'FTE 1898-272 OTE',metrosLineales:1.5,material:'MINERAL'};
let items=dailyOperationActivity([r,{...r,obra:'Frente 1898 - 272 Ote',metrosLineales:2},{...r,fecha:'2026-12-14'},r,{...r,obra:'Desbordes',tipoTrabajo:'DESBORDE'},{fecha:cutoff,obra:'Rebaje',tipoTrabajo:'TUMBE',material:'MINERAL',m3:10}],cutoff,'santa-maria',2.5);
assert.equal(items.length,2);assert.equal(items[0].metres,3.5);assert.equal(items[1].tonnes,25);assert.equal(items[1].text,'25 t de tumbe');
items=dailyOperationActivity([{...r,obra:'FTE 1930-430'}],cutoff,'santa-maria');assert(items[0].matchKeys.includes('frente 1930-435'));
assert.equal(dailyOperationActivity([r],'2026-12-14','santa-maria').length,0);
console.log('PASS: avance del día seleccionado, equivalencias, duplicados, desbordes y tumbe mineral.');

assert(!dailyOperationActivity([{...r,obra:'FTE 1930-430'}],cutoff,'unificacion')[0].matchKeys.includes('frente 1930-435'));

const pairs=[
 ['Rampa Negativa General','RMP.(-) GENERAL'],
 ['Rampa Positiva-UH-1770-145','RMP. (+) UH-1770-145'],
 ['Rampa By-Pass-UH-1780-320','FRENTE BY PASS 250'],
 ['By-Pass 326 (Hallazgo)','BY-PASS-UH-1845-326'],
 ['C/pozo-UH-1772-118','C/P VENT. UH-1772-118']
];
for(const [plan,obra] of pairs){
 items=dailyOperationActivity([{...r,obra}],cutoff,'unificacion');
 assert(items[0].matchKeys.includes(plan.toLowerCase()),plan+' is passed to the viewer as a design-line match');
 items=dailyOperationActivity([{...r,obra},{...r,obra:plan,metrosLineales:2}],cutoff,'unificacion');assert.equal(items.length,1);assert.equal(items[0].metres,3.5);
}
console.log('PASS: las cinco equivalencias tambien localizan las etiquetas del visor y agrupan el avance diario.');

const labels=planOperationLabels([{name:'Rampa Negativa General',quantity:10},{name:'Sin avance',quantity:5}],dailyOperationActivity([{...r,obra:'RMP.(-) GENERAL'}],cutoff,'unificacion'),'unificacion');
assert.equal(labels.length,2);assert.equal(labels[0].name,'Rampa Negativa General');assert.equal(labels[0].hasAdvance,true);assert.equal(labels[0].text,'1.5 m');assert.equal(labels[1].hasAdvance,false);assert.equal(labels[1].text,'');
assert.equal(planOperationLabels([{name:'Sin avance',quantity:5}],[],'unificacion').length,1,'Planned labels remain even without reports');
console.log('PASS: todas las obras del plan conservan etiqueta y solo las que tienen avance llevan cantidad.');
