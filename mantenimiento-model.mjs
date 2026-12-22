export const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
export const isDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
export const todayLocal = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;

export function equipmentState(value) {
  const key = normalize(value);
  if (key === 'DISPONIBLE') return 'available';
  if (['FUERA DE SERVICIO', 'EN MANTENIMIENTO', 'MANTENIMIENTO', 'DESCOMPUESTO', 'NO DISPONIBLE'].includes(key)) return 'unavailable';
  return 'unknown';
}

export function locationKey(value) {
  const key = normalize(value);
  if (['STA', 'SANTA MARIA', 'MINA SANTA MARIA'].includes(key)) return 'santa-maria';
  if (['U H', 'UH', 'UNIFICACION', 'MINA UNIFICACION', 'UNIFICACION HALLAZGO'].includes(key)) return 'unificacion';
  if (['TALLER CENTRAL', 'TALLERCENTRAL'].includes(key)) return 'taller-central';
  return null;
}

export function equipmentIcon(value) {
  const key = normalize(value);
  if (/SCOOP|LHD/.test(key)) return 'equipo-scoop';
  if (/CAMION|DUMPER/.test(key)) return 'equipo-camion';
  if (/COMPRESOR/.test(key)) return 'equipo-compresor';
  if (/GENERADOR|GENERADORA|GENSET/.test(key)) return 'equipo-generador';
  return 'equipo-general';
}

export function equipmentCategoryPriority(equipment) {
  const family=normalize(equipment.familia || equipment.tipo || equipment.nombre || equipment.codigo);
  if (/GENERADOR|GENERADORA|GENSET/.test(family)) return 0;
  if (/COMPRESOR/.test(family)) return 1;
  if (/SCOOP|LHD|^ST\s*\d/.test(family)) return 2;
  if (/CAMION|DUMPER|^CBP\s*\d/.test(family)) return 3;
  return 4;
}

const equipmentNames=new Intl.Collator('es',{numeric:true,sensitivity:'base'});
export function compareEquipment(a,b) {
  return equipmentCategoryPriority(a)-equipmentCategoryPriority(b) ||
    equipmentNames.compare(a.nombre || a.codigo || '',b.nombre || b.codigo || '') ||
    String(a.equipoId || '').localeCompare(String(b.equipoId || ''));
}

export function validateMaintenance(records) {
  const ids = new Set();
  const numeric = value => value == null || (typeof value === 'number' && Number.isFinite(value) && value >= 0);
  for (const row of records) {
    if (typeof row.equipoId !== 'string' || !row.equipoId.trim() || ids.has(row.equipoId)) throw Error('Hay fichas de mantenimiento sin identificador único de equipo.');
    ids.add(row.equipoId);
    if (!numeric(row.horometro) || (row.fechaHorometro != null && !isDay(row.fechaHorometro))) throw Error('Hay lecturas de horómetro inválidas.');
    for (const key of ['historial', 'servicios']) if (row[key] != null && !Array.isArray(row[key])) throw Error('El historial o programa de servicios no tiene el formato esperado.');
    for (const entry of row.historial || []) {
      if (!entry || !isDay(entry.fecha) || !numeric(entry.horometro)) throw Error('Hay fechas o lecturas inválidas en el historial.');
    }
    for (const service of row.servicios || []) {
      if (!service || typeof service.nombre !== 'string' || !service.nombre.trim() || !numeric(service.horometroProgramado) || !numeric(service.horometroRealizado) ||
          ['fechaProgramada','fechaRealizada'].some(key => service[key] != null && !isDay(service[key]))) throw Error('Hay datos inválidos en el programa preventivo.');
    }
  }
}

export function localEquipment(catalog) {
  return Object.entries(catalog.minas || {}).flatMap(([mina, data]) => (data.equipos || []).map(row => ({
    equipoId: `referencia:${normalize(mina)}:${normalize(row.nombre)}`, codigo: row.nombre, nombre: row.nombre, familia: row.tipo, mina
  })));
}

export function buildFleet(equipment, maintenance) {
  const details = new Map(maintenance.map(row => [row.equipoId, row]));
  return equipment.map(master => {
    const detail = details.get(master.equipoId) || {};
    const explicitLocation = detail.ubicacionActual || master.ubicacionActual;
    return {...master, ...detail, nombre: master.nombre, codigo: master.codigo, familia: master.familia || master.tipo,
      mina: master.mina, location: locationKey(explicitLocation || master.mina), locationConfirmed: !!explicitLocation,
      state: equipmentState(detail.estadoTecnico || detail.estado), motivo: detail.motivoNoOperacion || detail.motivo || '',
      historial: detail.historial || [], servicios: detail.servicios || []};
  }).sort(compareEquipment);
}

export function dailyHistory(history, month) {
  const map = new Map();
  for (const entry of history) {
    if (!isDay(entry.fecha) || !entry.fecha.startsWith(month)) continue;
    const previous = map.get(entry.fecha) || {states:new Set(), entries:[]};
    if(entry.estadoTecnico || entry.estado) previous.states.add(equipmentState(entry.estadoTecnico || entry.estado));
    previous.entries.push(entry); map.set(entry.fecha, previous);
  }
  return new Map([...map].map(([day, info]) => [day, {...info,
    state: info.states.has('available') && info.states.has('unavailable') ? 'mixed' : info.states.has('unknown') || !info.states.size ? 'unknown' : [...info.states][0]}]));
}

export function serviceStatus(service, horometro, today = todayLocal()) {
  if (service.fechaRealizada) return {key:'done', label:'Realizado'};
  const dueDate = service.fechaProgramada;
  const dueHours = service.horometroProgramado;
  if ((dueDate && dueDate < today) || (dueHours != null && horometro != null && horometro > dueHours)) return {key:'overdue', label:'Vencido'};
  if (dueDate === today || (dueHours != null && horometro != null && horometro === dueHours)) return {key:'due', label:'Por realizar'};
  if (!dueDate && dueHours == null) return {key:'unknown', label:'Sin programación'};
  if (!dueDate && horometro == null) return {key:'unknown', label:'Sin lectura para evaluar'};
  return {key:'planned', label:'Programado'};
}
