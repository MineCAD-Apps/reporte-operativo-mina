import {selectExplosiveVouchers} from './explosive-vouchers.mjs?v=55';
import {selectSantaInputs} from './santa-maria-inputs.mjs?v=57';
// El archivo semanal es una fuente alternativa. Los vales de explosivo
// sustituyen esa categoría en su cobertura, sin duplicar los registros de Mina.
export const LONGITUD_BARRENO = 1.70;
const DAY = 86400000;
const timestamp = value => Date.parse(`${value}T00:00:00Z`);
const dateText = value => new Date(value).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.max(0, Math.round((timestamp(to) - timestamp(from)) / DAY) + 1);
export function monthPeriod(month, requestedCutoff, today, requestedStart) {
  const [year, number] = month.split('-').map(Number);
  const start = requestedStart&&requestedStart>`${month}-01`?requestedStart:`${month}-01`;
  const end = new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10);
  const cutoff = [end, requestedCutoff, today].sort()[0];
  return {month, start, end, cutoff, days: daysBetween(start, cutoff), ended: today > end};
}
function validNumber(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}
export function explosiveKg(week) {
  if(week.agenteUnidad==null)return null;
  const agentFactor = week.agenteUnidad === 'kg' ? 1 : week.agenteUnidad === 'saco' ? 25 : null;
  if (agentFactor === null) throw Error('Unidad de agente explosivo desconocida.');
  return week.agenteCantidad * agentFactor + week.piezas1x8 * .11 + week.piezas1x39 * .416;
}
export function allocateWeeks(archive, mine, period) {
  const totals = {DIESEL: null, EXPLOSIVO: null, BROCA: null, BARRA: null};
  const covered = new Set(), detail = [],unknown = new Set();
  if (archive?.mina !== mine) return {totals, detail, coveredDays: 0};
  for (const week of archive.semanas) {
    const from = [period.start, week.desde].sort().at(-1);
    const to = [period.cutoff, week.hasta].sort()[0];
    const days = daysBetween(from, to);
    if (!days) continue;
    const fraction = days / daysBetween(week.desde, week.hasta);
    const values = {DIESEL: week.diesel, EXPLOSIVO: explosiveKg(week), BROCA: week.brocas, BARRA: week.barras};
    for (const [key, value] of Object.entries(values)){if(value===null)unknown.add(key);else totals[key] = (totals[key] ?? 0) + value * fraction;}
    for (let day = timestamp(from); day <= timestamp(to); day += DAY) {
      const key = dateText(day);
      if (covered.has(key)) throw Error('El archivo tiene semanas superpuestas.');
      covered.add(key);
    }
    detail.push({from, to, days, fraction, diesel: values.DIESEL * fraction, explosive: values.EXPLOSIVO===null?null:values.EXPLOSIVO * fraction,
      brocas: values.BROCA * fraction, barras: values.BARRA * fraction});
  }
  for(const key of unknown)totals[key]=null;
  return {totals, detail, coveredDays: covered.size,unknown:[...unknown]};
}
function periodRows(rows, mine, period) {
  return (rows || []).filter(row => (!row.mina || row.mina === mine) && row.fecha >= period.start && row.fecha <= period.cutoff);
}
export function calculateMonthly({mine, period, inputs = [], shipments = [], drilling = [], archive, explosiveLedger, consumptionLedger, source = 'auto', inputsOk = true, shipmentsOk = true, drillingOk = true}) {
  const live = periodRows(inputs, mine, period);
  const weekly = allocateWeeks(archive, mine, period);
  const useWeekly = source === 'weekly' || (source === 'auto' && inputsOk && !live.length && weekly.coveredDays > 0);
  const totals = {DIESEL: null, EXPLOSIVO: null, BROCA: null, BARRA: null};
  const problems = [];
  if(useWeekly&&weekly.unknown?.includes('EXPLOSIVO'))problems.push('Confirmar unidad del agente explosivo en el archivo semanal antes de calcular kg.');
  const vouchers=source==='auto'?selectExplosiveVouchers(explosiveLedger,mine,period):null;
  const supplemental=source==='auto'?selectSantaInputs(consumptionLedger,mine,period):null;
  let invalidOutsideInputs=new Set();
  let invalidOutsideExplosive=false;
  if (useWeekly) Object.assign(totals, weekly.totals);
  else if (inputsOk) {
    const units = {DIESEL: ['L', 'LITRO', 'LITROS'], EXPLOSIVO: ['KG', 'KILOGRAMO', 'KILOGRAMOS'], BROCA: ['PZA','PZAS','PIEZA','PIEZAS'], BARRA: ['PZA','PZAS','PIEZA','PIEZAS']};
    const invalid = new Set();
    for (const row of live) {
      const key = String(row.insumo || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
      if (!(key in totals)) continue;
      if(vouchers&&key==='EXPLOSIVO'&&row.fecha>=vouchers.from&&row.fecha<=vouchers.to)continue;
      if(supplemental?.diesel&&key==='DIESEL'&&row.fecha>=supplemental.diesel.from&&row.fecha<=supplemental.diesel.to)continue;
      if(supplemental?.steel&&['BROCA','BARRA'].includes(key)&&row.fecha>=supplemental.steel.desde&&row.fecha<=supplemental.steel.fechaCorte)continue;
      const number = validNumber(row.cantidad);
      if (number === null || !units[key].includes(String(row.unidad || '').trim().toUpperCase())) {invalid.add(key); continue;}
      totals[key] = (totals[key] ?? 0) + number;
    }
    for (const key of invalid) {totals[key] = null; problems.push(`Revisar cantidad o unidad de ${key}.`);}
    invalidOutsideExplosive=invalid.has('EXPLOSIVO');
    invalidOutsideInputs=invalid;
  } else problems.push('No se pudo consultar el registro de consumos.');
  if(vouchers&&!invalidOutsideExplosive)totals.EXPLOSIVO=(totals.EXPLOSIVO??0)+vouchers.kg;
  if(supplemental?.diesel&&!invalidOutsideInputs.has('DIESEL'))totals.DIESEL=(totals.DIESEL??0)+supplemental.diesel.liters;
  if(supplemental?.steel)for(const [key,value] of [['BROCA',supplemental.steel.brocas],['BARRA',supplemental.steel.barras]])if(!invalidOutsideInputs.has(key))totals[key]=(totals[key]??0)+value;
  const laterInput=(key,end)=>live.some(row=>String(row.insumo).trim().toUpperCase()===key&&row.fecha>end);
  const dieselLimited=!!supplemental?.diesel&&period.cutoff>supplemental.diesel.to&&!laterInput('DIESEL',supplemental.diesel.to);
  const steelLimited=!!supplemental?.steel&&period.cutoff>supplemental.steel.fechaCorte&&['BROCA','BARRA'].some(key=>!laterInput(key,supplemental.steel.fechaCorte));
  if(dieselLimited)problems.push(`Diésel: control disponible hasta ${supplemental.diesel.to}; faltan consumos posteriores. KPI provisional.`);
  if(steelLimited)problems.push(`Acero: acumulado disponible hasta ${supplemental.steel.fechaCorte}; faltan consumos posteriores. KPI provisional.`);
  const laterExplosive=vouchers&&live.some(row=>String(row.insumo).trim().toUpperCase()==='EXPLOSIVO'&&row.fecha>vouchers.to);
  const vouchersLimited=!!vouchers&&period.cutoff>vouchers.to&&!laterExplosive;
  if(vouchersLimited)problems.push(`Explosivo: vales disponibles hasta ${vouchers.to}; faltan consumos posteriores al corte de los vales. KPI provisional.`);
  const sumRequired = (rows, key) => {
    if (!rows.length) return null;
    const values = rows.map(row => validNumber(row[key]));
    return values.some(value => value === null) ? null : values.reduce((a, b) => a + b, 0);
  };
  const tons = shipmentsOk ? sumRequired(periodRows(shipments, mine, period), 'tonelaje') : null;
  const holes = drillingOk ? sumRequired(periodRows(drilling, mine, period), 'barrenosDados') : null;
  const meters = holes === null ? null : holes * LONGITUD_BARRENO;
  const rate = (a, b) => a !== null && b !== null && b > 0 ? a / b : null;
  const rates = {diesel: rate(totals.DIESEL, tons), explosive: rate(totals.EXPLOSIVO, tons), brocas: rate(meters, totals.BROCA), barras: rate(meters, totals.BARRA)};
  const missing = Object.entries(totals).filter(([, value]) => value === null).map(([key]) => key);
  if (missing.length) problems.push(`Faltan consumos: ${missing.join(', ')}.`);
  if (tons === null) problems.push('Faltan embarques válidos a planta.');
  else if (tons === 0) problems.push('Sin toneladas embarcadas; no se calculan L/t ni kg/t.');
  if (meters === null) problems.push('Faltan registros válidos de barrenos dados.');
  if (totals.BROCA === 0) problems.push('Sin consumo de brocas; rendimiento no disponible.');
  if (totals.BARRA === 0) problems.push('Sin consumo de barras; rendimiento no disponible.');
  if (useWeekly && weekly.coveredDays < period.days) problems.push(`Consumos con cobertura parcial: ${weekly.coveredDays} de ${period.days} días. Los KPI son provisionales.`);
  if (!period.ended) problems.push('Mes en curso; el reporte mensual requiere terminar y validar el mes.');
  else if (period.cutoff !== period.end) problems.push('Selecciona el último día del mes para el reporte mensual.');
  if(period.start!==period.month+'-01')problems.push('Para el reporte mensual selecciona Desde el primer día del mes y Hasta su último día.');
  const canClose = period.start===period.month+'-01'&&period.ended && period.cutoff === period.end && !missing.length && tons > 0 && meters !== null && (!useWeekly || weekly.coveredDays === period.days)&&!vouchersLimited&&!dieselLimited&&!steelLimited;
  return {mine, period, source: useWeekly ? 'weekly' : 'live', totals, tons, holes, meters, rates, problems, canClose,vouchers,supplemental,
    coveredDays: useWeekly ? weekly.coveredDays : null, detail: useWeekly ? weekly.detail : [],
    sourceLabel: useWeekly ? archive?.fuente || 'Archivo semanal' : [vouchers?'Vales de Santa María para explosivo':null,supplemental?.diesel?'Control de diésel de Santa María':null,supplemental?.steel?'Salidas semanales de acero de almacén':null,'Registro MineCAD fuera de las coberturas importadas'].filter(Boolean).join('; '),
    methodology: 'Consumos del rango seleccionado dentro del mes; embarques reales a planta; metros = barrenos dados × 1.70 m. Acero semanal prorrateado por días; barras agrupadas por medida, sin ajuste por vida remanente. '+(vouchers?'Explosivo con kilos reportados en vales, sin recalcular piezas ni duplicar registros de su cobertura.':'Archivo semanal prorrateado por días.')};
}

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function monthlyReportHtml(snapshot) {
  if (!snapshot.canClose || !snapshot.validatedAt) throw Error('El mes debe estar completo y validado antes de generar el reporte.');
  const fmt = n => n === null ? 'No disponible' : Number(n).toLocaleString('es-MX', {maximumFractionDigits:1,minimumFractionDigits:1});
  const rows = [
    ['Diésel por tonelada enviada a planta', snapshot.rates.diesel, 'L/t'],
    ['Explosivo por tonelada enviada a planta', snapshot.rates.explosive, 'kg/t'],
    ['Rendimiento de brocas', snapshot.rates.brocas, 'm/broca'],
    ['Rendimiento de barras', snapshot.rates.barras, 'm/barra'],
    ['Diésel consumido', snapshot.totals.DIESEL, 'L'], ['Explosivo consumido', snapshot.totals.EXPLOSIVO, 'kg'],
    ['Brocas consumidas', snapshot.totals.BROCA, 'pzas'], ['Barras consumidas', snapshot.totals.BARRA, 'pzas'],
    ['Enviado a planta', snapshot.tons, 't'], ['Barrenos dados', snapshot.holes, 'barrenos'], ['Metros barrenados', snapshot.meters, 'm']
  ];
  return `<!doctype html><html lang="es"><meta charset="utf-8"><title>MineCAD · KPI ${escapeHtml(snapshot.period.month)}</title>
<style>body{font:15px system-ui;color:#18334e;max-width:900px;margin:40px auto;padding:0 24px}h1{font-size:26px}table{width:100%;border-collapse:collapse}td,th{padding:12px;text-align:left;border-bottom:1px solid #ccd8e2}th{background:#edf3f8}p{line-height:1.6}button{padding:10px 18px}@media print{button{display:none}body{margin:0}}</style>
<h1>MineCAD · Reporte mensual de insumos</h1><p>${escapeHtml(snapshot.mine)} · ${escapeHtml(snapshot.period.start)} a ${escapeHtml(snapshot.period.end)}<br>Datos validados al generar el reporte · ${escapeHtml(snapshot.validatedAt)}</p>
<table><thead><tr><th>Indicador / cantidad</th><th>Resultado</th><th>Unidad</th></tr></thead><tbody>${rows.map(([label, value, unit]) => `<tr><td>${label}</td><td>${fmt(value)}</td><td>${unit}</td></tr>`).join('')}</tbody></table>
<p>Fuente de consumos: ${escapeHtml(snapshot.sourceLabel)}. ${escapeHtml(snapshot.methodology)}</p>
<p>Reporte con valores fijos al momento de la validación; no cambia con actualizaciones posteriores del dashboard. Conserva este archivo como respaldo del cierre.</p>
<button onclick="window.print()">Imprimir / Guardar PDF</button></html>`;
}
