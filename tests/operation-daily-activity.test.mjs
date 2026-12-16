import assert from 'node:assert/strict';
import {dailyOperationActivity} from '../operation-daily-activity.mjs';
const cutoff='2026-12-15',r={fecha:cutoff,obra:'FTE 1898-272 OTE',metrosLineales:1.5,material:'MINERAL'};
let items=dailyOperationActivity([r,{...r,obra:'Frente 1898 - 272 Ote',metrosLineales:2},{...r,fecha:'2026-12-14'},r,{...r,obra:'Desbordes',tipoTrabajo:'DESBORDE'},{fecha:cutoff,obra:'Rebaje',tipoTrabajo:'TUMBE',material:'MINERAL',m3:10}],cutoff,'santa-maria',2.5);
assert.equal(items.length,2);assert.equal(items[0].metres,3.5);assert.equal(items[1].tonnes,25);assert.equal(items[1].text,'25 t de tumbe');
items=dailyOperationActivity([{...r,obra:'FTE 1930-430'}],cutoff,'santa-maria');assert(items[0].matchKeys.includes('frente 1930-435'));
assert.equal(dailyOperationActivity([r],'2026-12-14','santa-maria').length,0);
console.log('PASS: avance del día seleccionado, equivalencias, duplicados, desbordes y tumbe mineral.');

assert(!dailyOperationActivity([{...r,obra:'FTE 1930-430'}],cutoff,'unificacion')[0].matchKeys.includes('frente 1930-435'));
