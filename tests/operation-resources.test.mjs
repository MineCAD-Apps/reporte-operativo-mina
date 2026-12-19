import test from 'node:test';
import assert from 'node:assert/strict';
import {operationResources} from '../operation-resources.mjs';
const snapshot=extra=>({period:{from:'2026-12-01',cutoff:'2026-12-18'},...extra});
test('Stope-mate suma el rango una sola vez, conserva ceros y no convierte ausencia en cero',()=>{
 const result=operationResources(snapshot({stope:[{fecha:'2026-12-01',metrosTurno:5,metrosDia:5,horasTrabajadas:0},{fecha:'2026-12-18',metrosDia:7,horasTrabajadas:4},{fecha:'2026-12-19',metrosTurno:99,horasTrabajadas:99}]}));
 assert.equal(result.metres.value,12);assert.equal(result.hours.value,4);assert.equal(result.hours.partial,false);
 const absent=operationResources(snapshot({stope:[{fecha:'2026-12-18',metrosDia:0}]}));assert.equal(absent.metres.value,0);assert.equal(absent.hours.value,null);assert.equal(absent.state,'Sin registro');
});
test('estado explícito de Stope-mate y stock con fecha respetan el corte',()=>{
 const result=operationResources(snapshot({equipment:[{equipo:'Scooptram',fecha:'2026-12-18',estado:'Disponible'},{equipo:'Stope-mate',fecha:'2026-12-17',estadoTecnico:'Fuera de servicio'},{equipo:'StopeMate',fecha:'2026-12-19',estadoTecnico:'Disponible'}],stock:{fecha:'2026-10-14',stockPatioTon:0}}));
 assert.equal(result.state,'Fuera de servicio');assert.equal(result.stateDate,'2026-12-17');assert.equal(result.stock,0);assert.equal(result.stockDate,'2026-10-14');
 assert.equal(operationResources(snapshot({stock:{fecha:'2026-12-19',stockPatioTon:20}})).stock,null);
});
test('no reutiliza datos al limpiar una mina y señala acumulados parciales',()=>{
 const cleared=operationResources(null);assert.equal(cleared.stock,null);assert.equal(cleared.metres.value,null);assert.equal(cleared.hours.value,null);
 const result=operationResources(snapshot({stale:true,stope:[{fecha:'2026-12-17',metrosDia:3,horasTrabajadas:2},{fecha:'2026-12-18',metrosDia:4}]}));assert.equal(result.hours.value,2);assert.equal(result.hours.partial,true);assert.equal(result.stale,true);
});
