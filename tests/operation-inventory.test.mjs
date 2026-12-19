import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {selectInventory} from '../operation-inventory.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../data/inventario-unificacion-2026-12-16.json',import.meta.url)));
test('el corte fotografiado solo se usa en Unificación desde su fecha',()=>{
 assert.equal(selectInventory(data.cuts,'santa-maria','2026-12-18'),null);
 assert.equal(selectInventory(data.cuts,'unificacion','2026-12-15'),null);
 assert.equal(selectInventory(data.cuts,'unificacion','2026-12-18').asOf,'2026-12-16');
});
test('preserva anotaciones originales y mantiene cajas abiertas separadas',()=>{
 const cut=data.cuts[0];assert.equal(cut.shift,3);assert.equal(cut.items.find(row=>row.name==='Cordón').notation,'2-367');
 assert.equal(cut.items.find(row=>row.name==='Emulex 1 (1 × 8)').notation,'14-58');
 assert.equal(cut.items.filter(row=>row.name==='Cordón').length,1);
 assert.equal(cut.items.length,27);assert(cut.items.every(row=>row.unit===null));
 assert.deepEqual(cut.openBoxes.map(row=>row.pieces),[210,25,56]);
});
