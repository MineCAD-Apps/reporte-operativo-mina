import {areas} from './areas-config.mjs';
import {loadSnapshot} from './datos-area.mjs?v=84';
import {renderSourceState} from './fuentes-ui.mjs';
const $ = id => document.getElementById(id);
const key = new URLSearchParams(location.search).get('area');
const area = Object.hasOwn(areas, key) ? areas[key] : null;
function element(tag, text, className) {
  const el = document.createElement(tag); el.textContent = text;
  if (className) el.className = className;
  return el;
}
if (!area) {
  $('areaTitle').textContent = 'Área no encontrada';
  document.querySelector('main').replaceChildren(element('p', 'Selecciona un área desde el menú principal.'));
} else {
  $('areaTitle').textContent = area.name;
  $('areaDescription').textContent = area.description;
  $('areaIcon').src = 'iconos/' + key + '.svg';
  document.title = area.name + ' · MineCAD';
  const maintenance = key === 'mantenimiento' ? (await import('./mantenimiento.mjs?v=84')).mountMaintenance({onUpdate:refresh}) : null;
  const sharedMaintenance=!!maintenance&&new URLSearchParams(location.search).get('fuente')==='compartida';
  if(maintenance){const link=element('a',sharedMaintenance?'Ver reporte recibido':'Abrir captura compartida','maintenance-source-link');link.href='area.html?area=mantenimiento'+(sharedMaintenance?'':'&fuente=compartida');$('refreshData').before(link);}
  const safety = key === 'seguridad-medio-ambiente' ? (await import('./seguridad-area.mjs')).mountSafetyArea() : null;
  for (const item of area.metrics) {
    const card = element('article', '', 'metric-card');
    const value = element('strong', '—'); value.id = 'metric-' + item.id;
    card.append(element('span', item.label), value); $('areaMetrics').append(card);
  }
  for (const [title, description, state] of area.processes) {
    const card = element('article', '', 'process-card');
    card.append(element('h3', title), element('p', description), element('small', state || 'En preparación'));
    $('areaProcesses').append(card);
  }
  for (const [catalog, title, description] of area.links) {
    const link = element('a', '', 'catalog-card'); link.href = 'catalogos-compartidos.html?catalogo=' + catalog;
    link.append(element('h3', title), element('p', description), element('span', 'Consultar catálogo →'));
    $('areaCatalogs').append(link);
  }
  async function refresh() {
    $('refreshData').disabled = true;
    $('sourceState').textContent = 'Consultando fuente…';
    try {
      const result = safety ? await safety.refresh() : await loadSnapshot(key,sharedMaintenance?{config:{mantenimiento:{url:null}}}:{});
      renderSourceState(result);
      if (maintenance) await maintenance.refresh(result);
      $('metricsNote').textContent = result.data ? 'Según el corte publicado de la fuente' : 'Se mostrarán al conectar la fuente';
      for (const metric of area.metrics) {
        const value = result.data?.indicators[metric.id];
        $('metric-' + metric.id).textContent = value == null ? '—' : value.toLocaleString('es-MX', {maximumFractionDigits: 2}) + (metric.unit ? ' ' + metric.unit : '');
      }
    } finally { $('refreshData').disabled = false; }
  }
  $('refreshData').addEventListener('click', refresh);
  refresh();
}
