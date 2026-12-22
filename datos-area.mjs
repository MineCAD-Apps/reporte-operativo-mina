import {fuentes} from './fuentes-config.mjs?v=84';
import {validateMaintenance} from './mantenimiento-model.mjs';
import {maintenanceConnection} from './mantenimiento-conexion.mjs';
import {maintenanceClient} from './mantenimiento-client.mjs';
const snapshots = new Map();
const validDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const validDate = value => typeof value === 'string' && validDay(value.slice(0, 10)) &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && !Number.isNaN(Date.parse(value));

export function validateSnapshot(payload, source) {
  if (!payload || payload.schemaVersion !== 1 || payload.source !== source ||
      typeof payload.version !== 'string' || !payload.version.trim() ||
      !validDate(payload.generatedAt) || !validDate(payload.dataThrough) ||
      Date.parse(payload.dataThrough) > Date.parse(payload.generatedAt) ||
      !Array.isArray(payload.records)) throw Error('El archivo no tiene el formato o las fechas esperadas.');
  if (!payload.indicators || typeof payload.indicators !== 'object' || Array.isArray(payload.indicators)) throw Error('Falta la sección de indicadores del archivo.');
  for (const value of Object.values(payload.indicators)) {
    if (value !== null && (typeof value !== 'number' || !Number.isFinite(value))) throw Error('Hay indicadores con valores inválidos.');
  }
  if (payload.records.some(row => !row || typeof row !== 'object' || Array.isArray(row))) throw Error('Hay registros inválidos.');
  if (source === 'mantenimiento') validateMaintenance(payload.records);
  const keys = new Set();
  for (const row of payload.records) {
    if (source === 'equipos') {
      if (!['equipoId', 'codigo', 'nombre'].every(k => typeof row[k] === 'string' && row[k].trim())) throw Error('Hay equipos sin identificador, código o nombre.');
      if (keys.has(row.equipoId)) throw Error('Hay identificadores de equipo duplicados.');
      keys.add(row.equipoId);
    }
    if (source === 'costos') {
      if (!['costoId', 'concepto', 'unidad', 'moneda'].every(k => typeof row[k] === 'string' && row[k].trim()) ||
          typeof row.importe !== 'number' || !Number.isFinite(row.importe) || row.importe < 0 ||
          !validDay(row.vigenteDesde) || (row.vigenteHasta && (!validDay(row.vigenteHasta) || Date.parse(row.vigenteHasta) < Date.parse(row.vigenteDesde)))) throw Error('Hay costos con concepto, unidad, moneda, importe o vigencia inválidos.');
      const key = `${row.costoId}|${row.vigenteDesde}`;
      if (keys.has(key)) throw Error('Hay tarifas duplicadas para la misma vigencia.');
      keys.add(key);
    }
  }
  return payload;
}

export async function loadSnapshot(source, {fetcher = fetch, config = fuentes, connection = maintenanceConnection} = {}) {
  const url = config[source]?.url;
  const bridge = !url && ['equipos','mantenimiento','costos'].includes(source) && !!connection.apiUrl;
  if (!url && !bridge) return {state: 'unconfigured', data: null};
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    let payload;
    if (bridge) payload = await maintenanceClient().call('loadMaintenanceSnapshot', source);
    else {
      const response = await fetcher(url, {cache: 'no-store', credentials: 'same-origin', signal: controller.signal});
      if (!response.ok) throw Error(`No se pudo consultar la fuente (HTTP ${response.status}).`);
      payload = await response.json();
    }
    const data = validateSnapshot(payload, source);
    snapshots.set(source, data);
    if (data.publicationPending) return {state:'stale',data,message:'Hay cambios guardados pendientes de publicación en esta fuente.'};
    return {state: 'ready', data};
  } catch (error) {
    const cached = snapshots.get(source);
    return {state: cached ? 'stale' : 'error', data: cached || null,
      message: error.name === 'AbortError' ? 'La consulta tardó demasiado.' : error.message};
  } finally { clearTimeout(timer); }
}
