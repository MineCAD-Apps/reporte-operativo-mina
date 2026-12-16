import {calculateMonthly, monthlyReportHtml} from './insumos-kpi.mjs?v=51';
const archivePromise = fetch('./consumos-unificacion.json?v=51').then(response => {
  if (!response.ok) throw Error('No se pudo leer el archivo semanal.');
  return response.json();
}).then(data => ({data}), error => ({error: error.message}));
export const loadWeeklyArchive = () => archivePromise;
export function createInputsPanel(root) {
  const $ = id => root.querySelector('[data-field="' + id + '"]');
  const formatted = (value, decimals=1) => Number(value).toLocaleString('es-MX',{maximumFractionDigits:decimals,minimumFractionDigits:decimals});
  const monthLabel = month => new Date(month+'-02T12:00:00').toLocaleDateString('es-MX',{month:'long',year:'numeric'});
  const shortDate = date => new Date(date+'T12:00:00').toLocaleDateString('es-MX',{day:'2-digit',month:'short'});
  let context = null, current = null;
function invalidateInputs(message) {
  context = null; current = null;
  $('inputsCloseConfirm').checked = false;
  $('inputsCloseConfirm').disabled = true;
  $('inputsMonthlyReport').disabled = true;
  $('inputsStatus').textContent = 'Sin actualizar';
  $('inputsMonth').textContent = 'Desde inicio del mes seleccionado hasta el corte de «Hasta».';
  $('inputsWeeklyDetail').hidden = true;
  $('inputsReportNote').textContent = 'Disponible al terminar el mes, consultar hasta el último día y validar los datos completos. Se descarga un reporte con valores fijos para imprimir o guardar PDF.';
  $('inputsNote').textContent = message;
  ['kpiDieselRate','kpiExplosiveRate','kpiBrocaRate','kpiBarraRate','kpiBrocas','kpiBarras',
   'kpiDieselTotal','kpiExplosiveTotal','kpiShipmentForInputs','kpiDrilledMeters','kpiDrilledHoles'].forEach(id => $(id).textContent = '—');
  $('inputsCoverage').textContent = '—';
  $('inputsWeekBody').innerHTML = '';
}
function renderMonthlyInputs() {
  if (!context) return;
  const {archiveResult, ...data} = context;
  const selection = $('inputsSource').value;
  if (selection === 'weekly' && archiveResult.error) {
    invalidateInputs(archiveResult.error + ' Actualiza el tablero para volver a consultar.');
    return;
  }
  try {
    current = calculateMonthly({...data, archive: archiveResult.data, source: selection});
  } catch (error) { invalidateInputs(error.message); return; }
  const result = current, period = result.period;
  const show = (id, value, unit, decimals = 3) => $(id).textContent = value === null ? '—' : `${formatted(value, decimals)}${unit ? ' ' + unit : ''}`;
  show('kpiDieselRate', result.rates.diesel, 'L/t');
  show('kpiExplosiveRate', result.rates.explosive, 'kg/t');
  show('kpiBrocaRate', result.rates.brocas, 'm/broca', 1);
  show('kpiBarraRate', result.rates.barras, 'm/barra', 1);
  show('kpiBrocas', result.totals.BROCA, 'pzas', 3);
  show('kpiBarras', result.totals.BARRA, 'pzas', 3);
  show('kpiDieselTotal', result.totals.DIESEL, 'L');
  show('kpiExplosiveTotal', result.totals.EXPLOSIVO, 'kg');
  show('kpiShipmentForInputs', result.tons, 't', 1);
  show('kpiDrilledMeters', result.meters, 'm', 1);
  show('kpiDrilledHoles', result.holes, '', 0);
  $('inputsMonth').textContent = `${result.mine} · ${monthLabel(period.month)} · ${shortDate(period.start)} a ${shortDate(period.cutoff)}`;
  $('inputsStatus').textContent = period.days === 0 ? 'Mes futuro · sin acumulado' : !period.ended ? 'Acumulado provisional' : result.canClose ? 'Mes terminado · validar cierre' : 'Mes terminado · datos pendientes';
  $('inputsCoverage').textContent = result.source === 'weekly'
    ? `Archivo semanal · ${result.coveredDays} de ${period.days} días cubiertos · consumos y piezas prorrateados por días.`
    : 'Registro MineCAD · valida que estén capturados todos los consumos, embarques y barrenos hasta el corte.';
  const notes = [...result.problems];
  if (archiveResult.error && selection === 'auto') notes.push('Archivo semanal no disponible; se utiliza únicamente el registro MineCAD.');
  notes.push('Metros barrenados = barrenos dados × 1.70 m. Acero: consumos desde inicio de mes, sin ajuste por piezas a medio usar.');
  $('inputsNote').textContent = notes.join(' ');
  $('inputsCloseConfirm').checked = false;
  $('inputsCloseConfirm').disabled = !result.canClose;
  $('inputsMonthlyReport').disabled = true;
  $('inputsWeeklyDetail').hidden = result.source !== 'weekly';
  $('inputsWeekBody').innerHTML = result.detail.map(row => `<tr><td>${shortDate(row.from)} a ${shortDate(row.to)}</td><td>${row.days}</td><td>${formatted(row.diesel,3)}</td><td>${formatted(row.explosive,3)}</td><td>${formatted(row.brocas,3)}</td><td>${formatted(row.barras,3)}</td></tr>`).join('');
}
function exportMonthlyInputs() {
  if (!current?.canClose || !$('inputsCloseConfirm').checked) return;
  const snapshot = structuredClone({...current, validatedAt: new Date().toISOString()});
  const blob = new Blob([monthlyReportHtml(snapshot)], {type:'text/html;charset=utf-8'});
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url;
  const mine = snapshot.mine.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-');
  link.download = `MineCAD-KPI-${mine}-${snapshot.period.month}.html`;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $('inputsReportNote').textContent = 'Reporte generado con valores fijos. Guarda el archivo descargado como respaldo del cierre; incluye la opción de imprimir o guardar PDF.';
}

  $('inputsSource').addEventListener('change',renderMonthlyInputs);
  $('inputsCloseConfirm').addEventListener('change',()=>{$('inputsMonthlyReport').disabled=!current?.canClose||!$('inputsCloseConfirm').checked;});
  $('inputsMonthlyReport').addEventListener('click',exportMonthlyInputs);
  return {invalidate:invalidateInputs,update(value){context=value;renderMonthlyInputs();}};
}
