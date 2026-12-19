import test from 'node:test';
import assert from 'node:assert/strict';
import {monthlyEquipmentTimes,timeCategories} from '../mantenimiento-tiempos-model.mjs';
const fleet=[{equipoId:'sm',nombre:'ST 06',mina:'Santa Maria',ubicacionActual:'Taller Central'},{equipoId:'uh',nombre:'ST 06',mina:'Unificación/Hallazgo'},{equipoId:'new',nombre:'Sin reportes',mina:'Santa Maria'}];
const headers=['ID_REPORTE','FECHA','MINA','PERIODO','EQUIPO',...timeCategories.map(c=>c[0])];
const snapshot=rows=>({dataThrough:{'Santa Maria':'2026-12-16','Unificación/Hallazgo':'2026-12-16'},tables:{ESTADO_EQUIPOS:{values:[headers,...rows]}}});
const report=(id,mine,h,date='2026-12-01',name='ST 06')=>[id,{$date:date+'T06:00:00.000Z'},mine,'Día completo',name,...h];
test('acumula el mes, distingue minas y mantiene el origen al pasar a Taller Central',()=>{
 const rows=[report('a','Santa Maria',[6,2,1,1]),report('b','Santa Maria',[4,0,0,0]),report('c','Unificación/Hallazgo',[12,'','','']),report('old','Santa Maria',[24,0,0,0],'2026-11-30'),report('future','Santa Maria',[24,0,0,0],'2026-12-17')];
 const result=monthlyEquipmentTimes(fleet,snapshot(rows),'2026-12','2026-12-18');
 assert.deepEqual(result.rows.map(r=>r.equipoId),['uh','sm','new']);
 const sm=result.rows[1];assert.deepEqual(sm.hours,[10,2,1,1]);assert.equal(sm.base,384);assert.equal(sm.unclassified,370);assert.equal(sm.percentages[0],10/384*100);
 assert.deepEqual(result.rows[0].hours,[12,null,null,null]);assert.deepEqual(result.rows[2].hours,[null,null,null,null]);
});
test('cero explícito, ausencia de horas y duplicados se distinguen',()=>{
 const first=report('a','Santa Maria',[0,'','','']);
 const result=monthlyEquipmentTimes(fleet,snapshot([first,first]),'2026-12','2026-12-18');
 assert.equal(result.rows[0].records,1);assert.deepEqual(result.rows[0].hours,[0,null,null,null]);
 const conflict=monthlyEquipmentTimes(fleet,snapshot([first,report('a','Santa Maria',[1,'','',''])]),'2026-12','2026-12-18');
 assert.equal(conflict.rows.find(r=>r.equipoId==='sm').conflict,true);
});
test('rechaza porcentajes imposibles, reconoce alias de equipo y cuenta registros no vinculados',()=>{
 const result=monthlyEquipmentTimes(fleet,snapshot([report('a','Santa Maria',[400,0,0,0],'2026-12-01','Scooptram 06'),report('b','Santa Maria',[1,0,0,0],'2026-12-01','Otro')]),'2026-12','2026-12-18');
 assert.equal(result.unmatched,1);assert.equal(result.rows[0].conflict,true);assert.deepEqual(result.rows[0].percentages,[null,null,null,null]);
});
test('mes sin corte disponible y febrero bisiesto no generan horas ficticias',()=>{
 const result=monthlyEquipmentTimes(fleet,snapshot([]),'2027-01','2026-12-18');assert(result.rows.every(r=>r.base===0&&r.hours.every(h=>h===null)));
 const feb=monthlyEquipmentTimes(fleet,{tables:{}},'2024-02','2026-12-18');assert.equal(feb.rows[0].base,29*24);
});
