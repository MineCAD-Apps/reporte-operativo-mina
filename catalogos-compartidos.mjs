import {loadSnapshot} from './datos-area.mjs';
import {renderSourceState} from './fuentes-ui.mjs';
const $ = id => document.getElementById(id);
const config = {
  equipos: {
    title: 'Catálogo maestro de equipos', description: 'Una sola identificación de equipos para Mantenimiento y Operación Mina.',
    columns: [['equipoId', 'Identificador'], ['codigo', 'Código'], ['nombre', 'Equipo'], ['familia', 'Familia'], ['mina', 'Mina'], ['centroCostoId', 'Centro de costo']]
  },
  costos: {
    title: 'Catálogo común de costos', description: 'Conceptos y tarifas compartidos entre áreas, con unidad, moneda y vigencia. Las tarifas históricas se conservan para consultar periodos anteriores.',
    columns: [['costoId', 'Identificador'], ['concepto', 'Concepto'], ['unidad', 'Unidad'], ['moneda', 'Moneda'], ['importe', 'Importe'], ['vigenteDesde', 'Vigente desde'], ['vigenteHasta', 'Vigente hasta']]
  }
};
const selected = new URLSearchParams(location.search).get('catalogo') || 'equipos';
const catalog = Object.hasOwn(config, selected) ? config[selected] : null;
let result = {state:'unconfigured', data:null};
const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-MX');
function renderRecords() {
  const query = normalize($('catalogSearch').value);
  const records = result.data?.records || [];
  const filtered = records.filter(row => catalog.columns.some(([key]) => normalize(row[key]).includes(query)));
  $('catalogBody').replaceChildren();
  for (const row of filtered) {
    const tr = document.createElement('tr');
    for (const [key] of catalog.columns) {
      const td = document.createElement('td');
      td.textContent = row[key] == null || row[key] === '' ? '—' : typeof row[key] === 'number' ? row[key].toLocaleString('es-MX', {maximumFractionDigits:2}) : String(row[key]);
      tr.append(td);
    }
    $('catalogBody').append(tr);
  }
  if (!filtered.length) {
    const tr = document.createElement('tr'), td = document.createElement('td'); td.colSpan = catalog.columns.length; td.className = 'empty-cell';
    td.textContent = !result.data ? 'Sin datos conectados para mostrar.' : !records.length ? 'La fuente publicada no contiene registros.' : 'No hay coincidencias con la búsqueda.';
    tr.append(td); $('catalogBody').append(tr);
  }
  $('recordsCount').textContent = result.data ? `${filtered.length} de ${records.length} registros publicados` : 'Pendiente de conexión';
}
if (!catalog) {
  $('catalogTitle').textContent = 'Catálogo no encontrado';
  $('catalogDescription').textContent = 'Selecciona Equipos o Costos.';
  for (const el of document.querySelectorAll('.source-status,.catalog-tools,.table-wrap')) el.hidden = true;
} else {
  document.title = `${catalog.title} · MineCAD`;
  $('catalogTitle').textContent = catalog.title;
  $('catalogCaption').textContent = catalog.title;
  $('catalogDescription').textContent = catalog.description;
  document.querySelector(`[data-catalog="${selected}"]`).setAttribute('aria-current', 'page');
  for (const [, label] of catalog.columns) {
    const th = document.createElement('th'); th.scope = 'col'; th.textContent = label; $('catalogHead').append(th);
  }
  async function refresh() {
    $('refreshData').disabled = true;
    $('sourceState').textContent = 'Consultando fuente…';
    try {
      result = await loadSnapshot(selected); renderSourceState(result); renderRecords();
    } finally { $('refreshData').disabled = false; }
  }
  $('catalogSearch').addEventListener('input', renderRecords);
  $('refreshData').addEventListener('click', refresh);
  refresh();
}
