import {calculateMonthly, monthlyReportHtml} from './insumos-kpi.mjs?v=84';
const archivePromise = fetch('./consumos-unificacion.json?v=84').then(response => {
  if (!response.ok) throw Error('No se pudo leer el archivo semanal.');
  return response.json();
}).then(data => ({data}), error => ({error: error.message}));
const vouchersPromise=fetch('./consumo-explosivos-santa-maria.json?v=55').then(r=>{if(!r.ok)throw Error('No se pudieron leer los vales de Santa María.');return r.json();}).then(data=>({data}),error=>({error:error.message}));
const consumptionPromise=fetch('./consumos-santa-maria-diciembre-2026.json?v=57').then(r=>{if(!r.ok)throw Error('No se pudo leer el control de diésel y acero de Santa María.');return r.json();}).then(data=>({data}),error=>({error:error.message}));
export const loadWeeklyArchive = async () => {const [archive,vouchers,consumption]=await Promise.all([archivePromise,vouchersPromise,consumptionPromise]);return {...archive,explosiveLedger:vouchers.data,vouchersError:vouchers.error,consumptionLedger:consumption.data,consumptionError:consumption.error};};
export function createInputsPanel(root) {
  const $ = id => root.querySelector('[data-field="' + id + '"]');
  const formatted = value => value==null?'—':Number(value).toLocaleString('es-MX',{maximumFractionDigits:1,minimumFractionDigits:1});
  const monthLabel = month => new Date(month+'-02T12:00:00').toLocaleDateString('es-MX',{month:'long',year:'numeric'});
  const shortDate = date => new Date(date+'T12:00:00').toLocaleDateString('es-MX',{day:'2-digit',month:'short'});
  let context = null, current = null;
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const voucherDetail=document.createElement('details');voucherDetail.className='inline-detail';voucherDetail.hidden=true;
  voucherDetail.innerHTML='<summary>Ver vales de explosivo de Santa María</summary><p class="data-note"></p><div class="table-wrap"><table><thead><tr><th>Folio</th><th>Fecha</th><th>Turno</th><th>Obra</th><th>Mexamon · kg</th><th>Emulex 1×8 · kg</th><th>Emulex 1×39 · kg</th><th>Emulex C1 · kg</th><th>Total · kg</th></tr></thead><tbody></tbody></table></div>' ;
  root.querySelector('.inputs-close').before(voucherDetail);
  const consumptionDetail=document.createElement('details');consumptionDetail.className='inline-detail';consumptionDetail.hidden=true;
  consumptionDetail.innerHTML='<summary>Ver control de diésel y acero de Santa María</summary><p class="data-note"></p><div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Diésel consumido · L</th></tr></thead><tbody></tbody></table></div>';
  root.querySelector('.inputs-close').before(consumptionDetail);
  const steelDetail=document.createElement('details');steelDetail.className='inline-detail';steelDetail.hidden=true;
  steelDetail.innerHTML='<summary>Ver consumo semanal de brocas y barras</summary><p class="data-note">Periodos sin solapamiento. Prorrateo por días del rango seleccionado; barras de 4, 6 y 8 pies agrupadas. Las fracciones son asignaciones del consumo semanal.</p><div class="table-wrap"><table><thead><tr><th>Periodo asignado</th><th>Días / periodo</th><th>Brocas del periodo</th><th>Barras del periodo</th><th>Brocas asignadas</th><th>Barras asignadas</th></tr></thead><tbody></tbody></table></div>';
  root.querySelector('.inputs-close').before(steelDetail);
function invalidateInputs(message) {
  context = null; current = null;voucherDetail.hidden=true;consumptionDetail.hidden=true;steelDetail.hidden=true;
  $('inputsCloseConfirm').checked = false;
  $('inputsCloseConfirm').disabled = true;
  $('inputsMonthlyReport').disabled = true;
  $('inputsStatus').textContent = 'Sin actualizar';
  $('inputsMonth').textContent = 'Rango «Desde / Hasta» dentro del mes seleccionado.';
  $('inputsWeeklyDetail').hidden = true;
  $('inputsReportNote').textContent = 'Disponible al terminar el mes, consultar hasta el último día y validar los datos completos. Se descarga un reporte con valores fijos para imprimir o guardar PDF.';
  $('inputsNote').textContent = message;
  ['kpiDieselRate','kpiExplosiveRate','kpiBrocaRate','kpiBarraRate','kpiBrocas','kpiBarras',
   'kpiDieselTotal','kpiExplosiveTotal','kpiShipmentForInputs','kpiDrilledMeters','kpiDrilledHoles'].forEach(id => $(id).textContent = '—');
  $('inputsCoverage').textContent = '—';
  $('inputsWeekBody').innerHTML = '';root.dispatchEvent(new CustomEvent('minecad:inputs-updated'));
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
    current = calculateMonthly({...data, archive: archiveResult.data, explosiveLedger:archiveResult.explosiveLedger, consumptionLedger:archiveResult.consumptionLedger, source: selection});
  } catch (error) { invalidateInputs(error.message); return; }
  const result = current, period = result.period;
  if(archiveResult.vouchersError&&data.mine==='Santa Maria'&&selection==='auto'&&period.month==='2026-12'){result.totals.EXPLOSIVO=null;result.rates.explosive=null;result.canClose=false;result.problems.push(archiveResult.vouchersError);}
  if(archiveResult.consumptionError&&data.mine==='Santa Maria'&&selection==='auto'&&period.month==='2026-12'){for(const key of ['DIESEL','BROCA','BARRA'])result.totals[key]=null;for(const key of ['diesel','brocas','barras'])result.rates[key]=null;result.canClose=false;result.problems.push(archiveResult.consumptionError);}
  const show = (id, value, unit) => $(id).textContent = value === null ? '—' : `${formatted(value)}${unit ? ' ' + unit : ''}`;
  show('kpiDieselRate', result.rates.diesel, 'L/t');
  show('kpiExplosiveRate', result.rates.explosive, 'kg/t');
  show('kpiBrocaRate', result.rates.brocas, 'm/broca');
  show('kpiBarraRate', result.rates.barras, 'm/barra');
  show('kpiBrocas', result.totals.BROCA, 'pzas');
  show('kpiBarras', result.totals.BARRA, 'pzas');
  show('kpiDieselTotal', result.totals.DIESEL, 'L');
  show('kpiExplosiveTotal', result.totals.EXPLOSIVO, 'kg');
  show('kpiShipmentForInputs', result.tons, 't');
  show('kpiDrilledMeters', result.meters, 'm');
  show('kpiDrilledHoles', result.holes, '');
  $('inputsMonth').textContent = `${result.mine} · ${monthLabel(period.month)} · ${shortDate(period.start)} a ${shortDate(period.cutoff)}`;
  $('inputsStatus').textContent = period.days === 0 ? 'Mes futuro · sin acumulado' : !period.ended ? 'Acumulado provisional' : result.canClose ? 'Mes terminado · validar cierre' : 'Mes terminado · datos pendientes';
  $('inputsCoverage').textContent = result.source === 'weekly'
    ? `Archivo semanal · ${result.coveredDays} de ${period.days} días cubiertos · consumos y piezas prorrateados por días.`
    : 'Registro MineCAD · valida que estén capturados todos los consumos, embarques y barrenos hasta el corte.';
  if(result.vouchers)$('inputsCoverage').textContent=`Explosivo: ${result.vouchers.rows.length} vales de Santa María · kilos reportados · ${shortDate(result.vouchers.from)} a ${shortDate(result.vouchers.to)}. Otros insumos: registro MineCAD.`;
  if(result.supplemental){const parts=[];if(result.vouchers)parts.push(`Explosivo: ${result.vouchers.rows.length} vales hasta ${shortDate(result.vouchers.to)}`);if(result.supplemental.diesel)parts.push(`Diésel: salidas del control hasta ${shortDate(result.supplemental.diesel.to)}`);if(result.supplemental.steel)parts.push(`Acero: salidas semanales prorrateadas al ${shortDate(result.supplemental.steel.fechaCorte)}`);$('inputsCoverage').textContent=parts.join(' · ');}
  consumptionDetail.hidden=!result.supplemental;
  if(result.supplemental){const st=result.supplemental.steel;consumptionDetail.querySelector('p').textContent='Diésel: suma de Salidas en litros, con detalle por fecha; las Entradas no son consumo. '+(st?`${formatted(st.brocas)} brocas y ${formatted(st.barras)} barras acumuladas al ${shortDate(st.fechaCorte)}. Consumo semanal distribuido por días del rango seleccionado.`:'');consumptionDetail.querySelector('tbody').innerHTML=(result.supplemental.diesel?.daily||[]).map(row=>`<tr><td>${escape(row.fecha)}</td><td>${formatted(row.litros)}</td></tr>`).join('');}
  steelDetail.hidden=!result.supplemental?.steel;
  if(result.supplemental?.steel)steelDetail.querySelector('tbody').innerHTML=result.supplemental.steel.details.map(row=>`<tr><td>${escape(row.from)} a ${escape(row.to)}</td><td>${formatted(row.days)} / ${formatted(row.totalDays)}</td><td>${formatted(row.sourceBrocas)}</td><td>${formatted(row.sourceBarras)}</td><td>${formatted(row.brocas)}</td><td>${formatted(row.barras)}</td></tr>`).join('');
  voucherDetail.hidden=!result.vouchers;
  if(result.vouchers){voucherDetail.querySelector('p').textContent='Se usan los kilos del vale. Folio 480: fecha normalizada a 07/12/2026. Folio 476: se conservan 8 kg de C1 aunque registre cero piezas. Folio 482: sin obra, incluido en el total de la mina.';
    voucherDetail.querySelector('tbody').innerHTML=result.vouchers.rows.map(row=>`<tr><td>${escape(row.folio)}</td><td>${escape(row.fecha)}</td><td>${row.turno}</td><td>${escape(row.obra||'Sin obra')}</td>${['mexamonKg','emulex1x8Kg','emulex1x39Kg','emulexC1x39Kg','kg'].map(key=>`<td>${formatted(row[key])}</td>`).join('')}</tr>`).join('');}
  const notes = [...result.problems];
  if (archiveResult.error && selection === 'auto') notes.push('Archivo semanal no disponible; se utiliza únicamente el registro MineCAD.');
  notes.push('Metros barrenados = barrenos dados × 1.70 m. Acero: consumos del rango seleccionado, sin ajuste por piezas a medio usar.');
  $('inputsNote').textContent = notes.join(' ');
  $('inputsCloseConfirm').checked = false;
  $('inputsCloseConfirm').disabled = !result.canClose;
  $('inputsMonthlyReport').disabled = true;
  $('inputsWeeklyDetail').hidden = result.source !== 'weekly';
  $('inputsWeekBody').innerHTML = result.detail.map(row => `<tr><td>${shortDate(row.from)} a ${shortDate(row.to)}</td><td>${formatted(row.days)}</td><td>${formatted(row.diesel)}</td><td>${formatted(row.explosive)}</td><td>${formatted(row.brocas)}</td><td>${formatted(row.barras)}</td></tr>`).join('');root.dispatchEvent(new CustomEvent('minecad:inputs-updated'));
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
  return {getSnapshot(){return current?structuredClone(current):null;},invalidate:invalidateInputs,update(value){context=value;renderMonthlyInputs();}};
}
