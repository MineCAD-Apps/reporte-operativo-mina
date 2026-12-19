export function renderSourceState(result) {
  const $ = id => document.getElementById(id);
  const labels = {unconfigured: 'Sin datos conectados', ready: 'Fuente consultada', stale: 'Última versión disponible · sin actualizar', error: 'No se pudo consultar la fuente'};
  $('sourceState').textContent = labels[result.state];
  $('sourceDetail').textContent = result.state === 'unconfigured'
    ? 'La fuente de esta sección está pendiente de conexión.'
    : result.state === 'ready' ? 'Se muestra la versión publicada de esta fuente.' : `${result.message} ${result.data ? 'Se conserva la última consulta válida de esta sesión.' : 'No hay datos disponibles en esta sesión.'}`;
  $('sourceDates').textContent = result.data ? `Corte de datos: ${new Date(result.data.dataThrough).toLocaleString('es-MX')} · Publicación: ${new Date(result.data.generatedAt).toLocaleString('es-MX')} · Versión: ${result.data.version}` : '';
  document.querySelector('.source-status').dataset.state = result.state;
}
