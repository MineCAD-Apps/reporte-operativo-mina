import test from 'node:test';
import assert from 'node:assert/strict';
import {validateSnapshot, loadSnapshot} from '../datos-area.mjs';

const snapshot = (source, extra = {}) => ({schemaVersion:1, source, version:'2026-12-18-1', generatedAt:'2026-12-18T18:00:00Z', dataThrough:'2026-12-18T17:00:00Z', records:[], indicators:{}, ...extra});

test('sin URL no consulta fuentes ni inventa registros', async () => {
  const result = await loadSnapshot('mantenimiento', {config:{}, connection:{apiUrl:null}, fetcher:() => {throw Error('No debe consultar');}});
  assert.deepEqual(result, {state:'unconfigured', data:null});
});

test('rechaza fuentes equivocadas, cortes posteriores y valores de indicadores inválidos', () => {
  assert.throws(() => validateSnapshot(snapshot('planta'), 'personal'));
  assert.throws(() => validateSnapshot(snapshot('planta', {dataThrough:'2026-12-19T00:00:00Z'}), 'planta'));
  assert.throws(() => validateSnapshot(snapshot('planta', {indicators:{toneladasMolidas:'100'}}), 'planta'));
  assert.equal(validateSnapshot(snapshot('planta', {indicators:{toneladasMolidas:0, recuperacion:null}}), 'planta').indicators.toneladasMolidas, 0);
});

test('equipos requieren identidad única y costos tienen moneda, unidad e historial de vigencia', () => {
  const equipo = {equipoId:'EQ-1', codigo:'ST-1', nombre:'Scooptram'};
  assert.throws(() => validateSnapshot(snapshot('equipos', {records:[equipo,equipo]}), 'equipos'));
  const tarifa = {costoId:'C-1', concepto:'Diésel', unidad:'L', moneda:'MXN', importe:25, vigenteDesde:'2026-01-01', vigenteHasta:'2026-06-30'};
  const nueva = {...tarifa, importe:26, vigenteDesde:'2026-07-01', vigenteHasta:null};
  assert.equal(validateSnapshot(snapshot('costos', {records:[tarifa,nueva]}), 'costos').records.length, 2);
  assert.throws(() => validateSnapshot(snapshot('costos', {records:[{...tarifa, moneda:''}]}), 'costos'));
  assert.throws(() => validateSnapshot(snapshot('costos', {records:[{...tarifa, vigenteHasta:'2025-01-01'}]}), 'costos'));
});

test('un fallo o JSON inválido conserva la última consulta válida y no mezcla áreas', async () => {
  const config = {mantenimiento:{url:'/private/mantenimiento.json'}, laboratorio:{url:'/private/laboratorio.json'}};
  const original = snapshot('mantenimiento', {indicators:{ordenesAbiertas:3}});
  let options;
  const ready = await loadSnapshot('mantenimiento', {config, fetcher:async (url, opts) => {options=opts;return {ok:true, json:async()=>original};}});
  assert.equal(ready.state, 'ready');
  assert.equal(options.cache, 'no-store');
  assert.equal(options.credentials, 'same-origin');
  const stale = await loadSnapshot('mantenimiento', {config, fetcher:async()=>({ok:true,json:async()=>snapshot('personal')})});
  assert.equal(stale.state, 'stale'); assert.equal(stale.data.indicators.ordenesAbiertas, 3);
  const failed = await loadSnapshot('laboratorio', {config, fetcher:async()=>({ok:false,status:403})});
  assert.equal(failed.state, 'error'); assert.equal(failed.data, null);
});
