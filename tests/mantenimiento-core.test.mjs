import test from 'node:test';
import assert from 'node:assert/strict';
import {validateMaintenanceCommand as validate,applyMaintenanceCommand as apply} from '../mantenimiento-core.mjs';
const today='2026-12-18',audit={id:'action-1',actor:'authorized@example.com',recordedAt:'2026-12-18T18:00:00Z'};
const state=extra=>validate({tipo:'estado',equipoId:'EQ-1',fecha:today,estadoTecnico:'FUERA DE SERVICIO',ubicacionActual:'Taller Central',motivoNoOperacion:'Transmisión',horometro:100,...extra},today);

test('registro requiere motivo al detener, ubicación válida e identidad definitiva; conserva cero',()=>{
  assert.throws(()=>state({motivoNoOperacion:''}));assert.throws(()=>state({ubicacionActual:'Otra'}));assert.throws(()=>state({equipoId:'referencia:equipo'}));assert.throws(()=>state({fecha:'2026-12-19'}));
  assert.equal(state({horometro:0}).horometro,0);assert.equal(state({estadoTecnico:'DISPONIBLE',motivoNoOperacion:'viejo'}).motivoNoOperacion,'');
});

test('histórico anterior no sustituye estado/ubicación actuales ni permite retroceso de medidor',()=>{
  const current=apply([],state({fecha:'2026-12-17'}),audit);
  const older=apply(current,state({fecha:'2026-12-16',horometro:90,ubicacionActual:'Santa María',estadoTecnico:'DISPONIBLE'}),{...audit,id:'action-2'});
  assert.equal(older[0].ubicacionActual,'Taller Central');assert.equal(older[0].horometro,100);assert.equal(older[0].historial.length,2);
  assert.throws(()=>apply(current,state({horometro:95}),audit));assert.throws(()=>apply(current,state({fecha:'2026-12-16',horometro:101}),audit));
  assert.equal(current[0].historial.length,1,'Inputs are not mutated');
});

test('programación acepta fecha u horas; realización no libera el equipo y no se duplica',()=>{
  assert.throws(()=>validate({tipo:'programar-servicio',equipoId:'EQ-1',nombre:'Servicio'},today));
  const command=validate({tipo:'programar-servicio',equipoId:'EQ-1',nombre:'Servicio de 250 h',horometroProgramado:250},today);
  let records=apply(apply([],state(),audit),command,{...audit,id:'service-1'});
  records=apply(records,validate({tipo:'realizar-servicio',equipoId:'EQ-1',servicioId:'service-1',fechaRealizada:today,horometroRealizado:105},today),{...audit,id:'close-1'});
  assert.equal(records[0].servicios[0].fechaRealizada,today);assert.equal(records[0].estadoTecnico,'FUERA DE SERVICIO');assert.equal(records[0].horometro,105);
  assert.throws(()=>apply(records,validate({tipo:'realizar-servicio',equipoId:'EQ-1',servicioId:'service-1',fechaRealizada:today},today),audit));
});
