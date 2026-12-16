import assert from 'node:assert/strict';
import {dailyOperationActivity} from '../operation-daily-activity.mjs';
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
