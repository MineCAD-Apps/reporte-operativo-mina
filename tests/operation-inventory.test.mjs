import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {selectInventory,inventoryQuantities,inventoryQuantityLabel,inventorySacks,inventoryCord} from '../operation-inventory.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../data/inventario-unificacion-2026-12-16-v3.json',import.meta.url)));
test('las unidades confirmadas se muestran en el cierre vigente y sus históricos',()=>{
 const latest=JSON.parse(fs.readFileSync(new URL('../data/inventario-unificacion-2026-12-22-v2.json',import.meta.url)));
 assert.equal(selectInventory(latest.cuts,'unificacion','2026-12-21').asOf,'2026-12-20');
 for(const cut of latest.cuts){
  for(const row of cut.items.filter(item=>/^(LP|MS) #/.test(item.name)||item.name==='Cañuela'))assert.equal(inventoryQuantityLabel(row),row.notation+' piezas');
  const cord=cut.items.find(item=>item.name==='Cordón'),[rolls,looseMeters]=cord.notation.split('-').map(Number);
  assert.deepEqual(inventoryCord(cord),{rolls,looseMeters,metersPerRoll:500});
 }
 assert.equal(inventoryQuantityLabel(latest.cuts[0].items.find(item=>item.name==='Cordón')),'2 rollos de 500 m · 141 m sueltos');
 assert.equal(inventoryQuantityLabel({unit:'Piezas',notation:'0'}),'0 piezas');
 assert.equal(inventoryCord({unit:'Rollos de 500 m y metros sueltos',rolls:2,looseMeters:null,metersPerRoll:500}),null);
 assert.equal(latest.cuts[0].items.find(item=>item.name==='Termolita').unit,null);
});
test('el corte fotografiado solo se usa en Unificación desde su fecha',()=>{
 assert.equal(selectInventory(data.cuts,'santa-maria','2026-12-18'),null);
 assert.equal(selectInventory(data.cuts,'unificacion','2026-12-15'),null);
 assert.equal(selectInventory(data.cuts,'unificacion','2026-12-18').asOf,'2026-12-16');
});
test('preserva anotaciones originales y mantiene cajas abiertas separadas',()=>{
 const cut=data.cuts[0];assert.equal(cut.shift,3);assert.equal(cut.items.find(row=>row.name==='Cordón').notation,'2-367');
 assert.equal(cut.items.find(row=>row.name==='Emulex 1 (1 × 8)').notation,'14-58');
 assert.equal(cut.items.filter(row=>row.name==='Cordón').length,1);
 assert.equal(cut.items.length,27);assert(cut.items.filter(row=>row.group==='Artificios').every(row=>row.unit===null));
 assert.deepEqual(cut.openBoxes.map(row=>row.pieces),[210,25,56]);
});

test('los otros Emulex separan cajas y piezas; Mexamón convierte sacos a kg con peso confirmado',()=>{
 for(const [notation,closedBoxes,loosePieces] of [['10-35',10,35],['17-23',17,23]]){
  const row=data.cuts[0].items.find(item=>item.notation===notation);assert.deepEqual(inventoryQuantities(row),{closedBoxes,loosePieces});assert.equal(inventoryQuantityLabel(row),closedBoxes+' cajas cerradas · '+loosePieces+' piezas sueltas');
 }
 const row=data.cuts[0].items.find(item=>item.name==='Mexamón');assert.deepEqual(inventorySacks(row),{sacks:68,kgPerSack:25,kilograms:1700});assert.equal(inventoryQuantityLabel(row),'68 sacos · 1,700 kg');
 assert.equal(inventorySacks({sacks:68}),null);assert.equal(inventorySacks({sacks:68,kgPerSack:0}),null);assert.deepEqual(inventorySacks({sacks:0,kgPerSack:25}),{sacks:0,kgPerSack:25,kilograms:0});
});

test('14-58 separa 14 cajas cerradas y 58 piezas sueltas sin convertir otras unidades',()=>{
 const item=data.cuts[0].items.find(row=>row.notation==='14-58');
 assert.deepEqual(inventoryQuantities(item),{closedBoxes:14,loosePieces:58});
 assert.equal(inventoryQuantityLabel(item),'14 cajas cerradas · 58 piezas sueltas');
 const cord=data.cuts[0].items.find(row=>row.name==='Cordón');assert.equal(inventoryQuantityLabel(cord),'2-367');assert.deepEqual(inventoryQuantities(cord),{closedBoxes:null,loosePieces:null});
 assert.equal(inventoryQuantityLabel({notation:'0-0',closedBoxes:0,loosePieces:0}),'0 cajas cerradas · 0 piezas sueltas');
});
