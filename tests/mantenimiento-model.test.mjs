import test from 'node:test';
import assert from 'node:assert/strict';
import {buildFleet, localEquipment, locationKey, equipmentIcon, dailyHistory, serviceStatus, validateMaintenance} from '../mantenimiento-model.mjs';

test('abreviaturas de MINA confirmadas; ubicación explícita y taller conservan precedencia',()=>{
  for(const value of ['STA.','STA','sta.'])assert.equal(locationKey(value),'santa-maria');
  for(const value of ['U.H','U.H.','UH','u.h'])assert.equal(locationKey(value),'unificacion');
  assert.equal(locationKey('Sin código conocido'),null);
  const fleet=buildFleet([{equipoId:'A',nombre:'A',mina:'Santa Maria',ubicacionActual:'STA.'},{equipoId:'B',nombre:'B',mina:'Unificación/Hallazgo',ubicacionActual:'U.H'}],[{equipoId:'A',ubicacionActual:'Taller Central'}]);
  assert.equal(fleet[0].location,'taller-central');assert.equal(fleet[0].locationConfirmed,true);
  assert.equal(fleet[1].location,'unificacion');assert.equal(fleet[1].locationConfirmed,true);
});

test('traslado al taller conserva identidad y mina de origen; un paro no implica traslado', () => {
  const equipment=[{equipoId:'E1',codigo:'ST1',nombre:'Scoop',mina:'Santa Maria',familia:'Scooptram'}, {equipoId:'E2',codigo:'ST2',nombre:'Scoop 2',mina:'Unificación/Hallazgo'}];
  const fleet=buildFleet(equipment,[{equipoId:'E1',ubicacionActual:'Taller Central',estadoTecnico:'FUERA DE SERVICIO',motivoNoOperacion:'Transmisión'}, {equipoId:'E2',estadoTecnico:'EN MANTENIMIENTO'}]);
  assert.equal(fleet[0].location,'taller-central');assert.equal(fleet[0].mina,'Santa Maria');assert.equal(fleet[0].nombre,'Scoop');assert.equal(fleet[0].state,'unavailable');
  assert.equal(fleet[1].location,'unificacion');assert.equal(fleet[1].locationConfirmed,false);
  assert.equal(buildFleet(equipment,[])[0].state,'unknown');
  assert.equal(locationKey('Patio no identificado'),null);
  assert.equal(buildFleet(equipment,[{equipoId:'E1',ubicacionActual:'Ubicación sin reconocer'}])[0].location,null);
});

test('historial cuenta días explícitos, conserva días mixtos y no propaga estados', () => {
  const days=dailyHistory([{fecha:'2026-12-01',estado:'DISPONIBLE'},{fecha:'2026-12-02',estado:'FUERA DE SERVICIO'},{fecha:'2026-12-03',estado:'DISPONIBLE'},{fecha:'2026-12-03',estado:'FUERA DE SERVICIO'},{fecha:'2026-11-30',estado:'DISPONIBLE'}],'2026-12');
  assert.equal(days.size,3);assert.equal(days.get('2026-12-03').state,'mixed');assert.equal(days.has('2026-12-04'),false);
});

test('preventivos por fecha u horas distinguen realizado, vencido y lectura ausente o cero', () => {
  const today='2026-12-18';
  assert.equal(serviceStatus({fechaRealizada:'2026-12-10',fechaProgramada:'2026-12-09'},100,today).key,'done');
  assert.equal(serviceStatus({fechaProgramada:'2026-12-17',horometroProgramado:200},100,today).key,'overdue');
  assert.equal(serviceStatus({fechaProgramada:'2026-12-25',horometroProgramado:90},100,today).key,'overdue');
  assert.equal(serviceStatus({horometroProgramado:100},null,today).key,'unknown');
  assert.equal(serviceStatus({horometroProgramado:0},0,today).key,'due');
  assert.equal(serviceStatus({fechaProgramada:today},null,today).key,'due');
  assert.equal(serviceStatus({fechaProgramada:'2026-12-25'},null,today).key,'planned');
});

test('valida historial, servicios y lecturas antes de aceptar una publicación', () => {
  assert.throws(()=>validateMaintenance([{equipoId:'E1',horometro:-1}]));
  assert.throws(()=>validateMaintenance([{equipoId:'E1',historial:[{fecha:'2026-02-31'}]}]));
  assert.throws(()=>validateMaintenance([{equipoId:'E1',servicios:[{nombre:'Servicio',fechaProgramada:'no es fecha'}]}]));
  assert.throws(()=>validateMaintenance([{equipoId:'E1'},{equipoId:'E1'}]));
  assert.doesNotThrow(()=>validateMaintenance([{equipoId:'E1',horometro:0,historial:[],servicios:[{nombre:'Servicio',horometroProgramado:0}]}]));
});

test('catálogo local es referencia sin estado inventado y hay íconos por familia', () => {
  const equipment=localEquipment({minas:{'Santa Maria':{equipos:[{nombre:'Scoop 1',tipo:'Scooptram'}]}}});
  assert.equal(equipment[0].estado,undefined);assert.equal(equipment[0].ubicacionActual,undefined);
  assert.equal(equipmentIcon('SCOOPTRAM'),'equipo-scoop');assert.equal(equipmentIcon('CAMIÓN'),'equipo-camion');
  assert.equal(equipmentIcon('Compresor'),'equipo-compresor');assert.equal(equipmentIcon('Planta generadora diésel'),'equipo-generador');
});
