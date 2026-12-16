import {PlanningClient} from './reportes-client.mjs';
import {DASHBOARD_MINES,dashboardPeriod,dashboardQueries,dashboardResults} from './dashboard-data.mjs?v=41';
"use strict";
const API_URL = "https://script.google.com/macros/s/AKfycbzstqms0HqJ5wWqt8oECspm9VkqRy5i5cYrMQ3kY3rhYADVnttDVu2He9tZuCu44w7p/exec";
let renderRoot=null;
const $ = id => renderRoot?.querySelector('[data-field="'+id+'"]') || document.getElementById(id);
const mineRoots=new Map();
for(const mine of DASHBOARD_MINES){
  const fragment=document.getElementById('mineTemplate').content.cloneNode(true),root=fragment.querySelector('.mine-panel');
  root.dataset.mine=mine.key;
  for(const element of root.querySelectorAll('[id]')){element.dataset.field=element.id;element.id=mine.key+'-'+element.id;}
  for(const element of [root,...root.querySelectorAll('[aria-labelledby]')])if(element.hasAttribute('aria-labelledby'))element.setAttribute('aria-labelledby',element.getAttribute('aria-labelledby').split(' ').map(id=>mine.key+'-'+id).join(' '));
  root.querySelector('[data-field="mineTitle"]').textContent=mine.name;
  mineRoots.set(mine.key,root);document.getElementById('minePanels').append(fragment);
}
Chart.defaults.font.size=9;
Chart.defaults.font.family='Inter, system-ui, sans-serif';
Chart.defaults.plugins.legend.labels.boxWidth=10;
Chart.defaults.plugins.legend.labels.boxHeight=3;
Chart.defaults.plugins.legend.labels.padding=8;
Chart.defaults.animation.duration=250;
const charts = {};
const operationSnapshots=new Map();
let operation=null,operationLoading=null,activeMode='executive';
const executiveTitle=document.querySelector('.filter-heading h2').textContent;
for(const button of document.querySelectorAll('[data-mode]'))button.onclick=async()=>{
  activeMode=button.dataset.mode;
  for(const item of document.querySelectorAll('[data-mode]'))item.setAttribute('aria-pressed',item===button);
  const active=activeMode==='operation';document.body.classList.toggle('operation-mode',active);document.querySelector('.dashboard-grid').hidden=active;document.querySelector('.filter-heading h2').textContent=active?'Consulta operativa · una mina':executiveTitle;
  if(!active){operation?.hide();document.getElementById('operationWorkspace').hidden=true;requestAnimationFrame(()=>Object.values(charts).forEach(chart=>chart.resize()));return;}
  try{operationLoading??=import('./operation-dashboard.mjs?v=48').then(({createOperationDashboard})=>operation=createOperationDashboard({root:document.getElementById('operationWorkspace'),getData:key=>operationSnapshots.get(key),query:specs=>dashboardClient.call('loadOperationalQueries',specs)}));await operationLoading;if(activeMode==='operation')operation.show();}
  catch(error){operationLoading=null;showError('No se pudo abrir el modo operativo: '+error.message);}
};
const colors = { blue: "#3375c2", green: "#23845b", gold: "#e78139", red: "#b52828", purple: "#7257a8" };
const valueLabelsPlugin = {
  id: "valueLabels",
  afterDatasetsDraw(chart, args, options) {
    if (!options?.enabled) return;
    const {ctx, chartArea} = chart;
    ctx.save();
    const fontSize = options.fontSize || 9;
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    chart.data.datasets.forEach((dataset, datasetIndex) => {
      const meta = chart.getDatasetMeta(datasetIndex);
      meta.data.forEach((bar, index) => {
        const value = dataset.data[index];
        if (value === null || value === undefined || !Number.isFinite(Number(value))) return;
        const unit = Array.isArray(options.units) ? options.units[datasetIndex] : options.unit;
        const label = `${formatted(value)} ${unit || ""}`.trim();
        if (options.orientation === "vertical") {
          const labelLength = ctx.measureText(label).width;
          const barHeight = Math.abs(bar.base - bar.y);
          const placeInside = options.position === "inside" || (options.position === "auto" && barHeight >= labelLength + 18);
          ctx.save();
          ctx.fillStyle = placeInside ? (options.insideColor || "#fff") : (options.color || "#18334e");
          ctx.textBaseline = "middle";
          ctx.textAlign = placeInside ? "right" : "left";
          ctx.translate(bar.x, placeInside ? bar.y + 8 : bar.y - 6);
          ctx.rotate(-Math.PI / 2);
          ctx.fillText(label, 0, 0);
          ctx.restore();
        } else {
          ctx.fillStyle = options.color || "#18334e";
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillText(label, bar.x, Math.max(chartArea.top + 13, bar.y - 7));
        }
      });
    });
    ctx.restore();
  }
};
Chart.register(valueLabelsPlugin);
function iso(date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`; }
function esc(v) { return String(v ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;"); }
function n(v) { const x = Number(v); return Number.isFinite(x) ? x : 0; }
function normalized(v) { return String(v || "").trim().toUpperCase(); }
function sum(rows, field) { return rows.reduce((s, x) => s + n(x[field]), 0); }
function emptySummary(container, text = "Sin datos") { container.innerHTML = `<div class="summary-item"><span>${text}</span><strong>—</strong></div>`; }
function renderSummary(id, map, suffix = "") { const el = $(id), entries = Object.entries(map).sort((a,b)=>b[1]-a[1]); if (!entries.length) return emptySummary(el); el.innerHTML = entries.map(([k,v])=>`<div class="summary-item"><span>${esc(k)}</span><strong>${n(v).toLocaleString("es-MX",{maximumFractionDigits:2})}${suffix}</strong></div>`).join(""); }
function showError(message) { $('errorBox').hidden = false; $('errorBox').textContent = message; }
function clearError() { $('errorBox').hidden = true; $('errorBox').textContent = ""; }

function defaults() { const cutoff=new Date();cutoff.setDate(cutoff.getDate()-1);const first=new Date(cutoff.getFullYear(),cutoff.getMonth(),1);$('filterFrom').value=iso(first);$('filterTo').value=iso(cutoff); }
const connectionConfig = { apiUrl: API_URL, parentOrigin: 'https://minecad-apps.github.io' };
let dashboardClient = new PlanningClient(connectionConfig);

function formatted(value, decimals=1) { return Number(value).toLocaleString("es-MX", {maximumFractionDigits:decimals,minimumFractionDigits:decimals}); }
function daysOfMonth(month) { const [year,number]=month.split("-").map(Number); return new Date(year,number,0).getDate(); }
function monthLabel(month) { return new Date(`${month}-02T12:00:00`).toLocaleDateString("es-MX",{month:"long",year:"numeric"}); }

async function load() {
  const from=$('filterFrom').value,to=$('filterTo').value;
  if(!from||!to||from>to)return alert('Selecciona un rango de fechas válido.');
  const button=$('applyFilters');button.disabled=true;button.textContent='Consultando…';$('statusText').textContent='Consultando ambas minas…';clearError();$('dashboardConnection').hidden=true;
  const period=dashboardPeriod(from,to,iso(new Date())),queries=dashboardQueries(period);
  const stale=(root,message)=>{root.classList.add('is-stale');root.querySelector('[data-field="mineStatus"]').textContent=message;};
  try{
    const response=await dashboardClient.call('loadOperationalQueries',queries);
    const {results,errors}=dashboardResults(queries,response),messages=[];
    for(const [id,render] of [['safety',renderSafety],['people',renderPersonal]]){
      if(errors.has(id))messages.push((id==='safety'?'Seguridad':'Personal')+': '+errors.get(id));
      else render(results.get(id)?.datos||{});
    }
    let updated=0;
    for(const mine of DASHBOARD_MINES){
      const root=mineRoots.get(mine.key),failures=[...errors].filter(([id])=>id.startsWith(mine.key+':')||id==='catalogs');
      if(failures.length){stale(root,'Sin actualizar · revisa la conexión');messages.push(mine.name+': '+failures.map(([id,error])=>id.split(':').at(-1)+' · '+error).join(' | '));continue;}
      renderRoot=root;
      try{
        const raw=key=>results.get(mine.key+':'+key),data=key=>raw(key)?.datos??[];
        renderProduction(data('production'),raw('production'));renderFleet(data('equipment'),data('movements'),data('mp'));renderMp(data('mp'));renderPlant(data('shipments'));renderStope(data('stope'));renderExploration(data('exploration'));
        const hasMonth=period.cutoff>=period.monthStart;
        renderExecutiveMonth({...period,mine:mine.value,plan:raw('plan')?.datos??null,stock:raw('stock')?.datos??null,days:data('days'),shipments:data('monthShipments'),drilling:data('monthProduction'),drillingMeta:raw('monthProduction')||{},catalogs:results.get('catalogs')?.datos||[],daysOk:hasMonth,shipmentsOk:hasMonth,drillingOk:hasMonth,catalogsOk:true});
        renderInputs(data('inputs'),data('shipments'),true,true);renderReportedWorks(data('reported'));
        operationSnapshots.set(mine.key,{period,equipment:data('equipment'),movements:data('movements'),catalogs:results.get('catalogs')?.datos||[],chart:structuredClone(charts[$('shipmentChart').id].data),values:Object.fromEntries(['monthPlantActual','monthPlantPlanned','kpiAvailability','kpiProductivity'].map(id=>[id,$(id).textContent]).concat([['linearPlanned',$('linearPlanChart').cells[1].textContent],['linearReal',$('linearPlanChart').cells[2].textContent],['tumblePlanned',$('tumblePlanChart').cells[1].textContent],['tumbleReal',$('tumblePlanChart').cells[2].textContent]]))});
        $('rangeSourceNote').textContent='Consumos y embarques corresponden a '+mine.name+' en el rango seleccionado.';
        $('mineStatus').textContent=from+' a '+to;root.classList.remove('is-stale');updated++;
      }finally{renderRoot=null;}
    }
    $('statusText').textContent=updated===2?'Ambas minas actualizadas':updated+'/2 minas actualizadas';
    if(messages.length){showError(messages.join(' · '));$('dashboardConnection').hidden=false;}
  }catch(error){renderRoot=null;showError(error.message);$('statusText').textContent='Tablero sin actualizar';$('dashboardConnection').hidden=false;for(const root of mineRoots.values())stale(root,'Datos sin actualizar · revisa la conexión');}
  finally{renderRoot=null;button.disabled=false;button.textContent='Actualizar';for(const [key,snapshot] of operationSnapshots)snapshot.stale=mineRoots.get(key).classList.contains('is-stale');operation?.update();}
}

function dateSet(list, last) { const set = new Set(Array.isArray(list) ? list : []); if (last) set.add(last); return set; }
function renderSafety(data = {}) {
  ["A","B","C","D","T"].forEach(type => { $(`kpiSafety${type}`).textContent = data[`diasSinAccidente${type}`] == null ? "—" : String(n(data[`diasSinAccidente${type}`])); });
  $('kpiSafetyIF').textContent = n(data.indiceFrecuencia).toFixed(3); $('kpiSafetyIG').textContent = n(data.indiceGravedad).toFixed(3); $('kpiSafetyIA').textContent = n(data.indiceAccidentabilidad).toFixed(3); $('safetyStatus').textContent = "Datos globales de ambas minas";
  const year = n(data.anioActual) || new Date().getFullYear(), month = n(data.mesActual) || new Date().getMonth()+1, today = data.fechaActual || iso(new Date());
  const sets = {};
  const detailsByDate = new Map();
  ["A","B","C","D","T"].forEach(t => {
    const last = data[`fechaUltimoAccidente${t}`] || "";
    sets[t] = dateSet(data[`accidentesMes${t}`], last);
    if (!last) return;
    const description = String(data[`descripcionUltimoAccidente${t}`] || "").trim();
    const detail = description ? `Tipo ${t}: ${description}` : `Accidente Tipo ${t}`;
    if (!detailsByDate.has(last)) detailsByDate.set(last, []);
    detailsByDate.get(last).push(detail);
  });
  $('safetyCalendarTitle').textContent = new Date(year,month-1,1).toLocaleDateString("es-MX",{month:"long",year:"numeric"});
  const grid = $('safetyCalendarGrid'); grid.innerHTML = ""; for(let i=0;i<new Date(year,month-1,1).getDay();i++) grid.insertAdjacentHTML("beforeend",'<div class="calendar-cell empty"></div>');
  for(let day=1; day<=new Date(year,month,0).getDate();day++) {
    const d=`${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
    let state=d>today?"future":"safe";
    const accidentTypes=[];
    if(sets.A.has(d)){state="warning";accidentTypes.push("A");}
    if(sets.B.has(d)){state="warning";accidentTypes.push("B");}
    if(sets.C.has(d)){state="danger";accidentTypes.push("C");}
    if(sets.T.has(d)){state="transit";accidentTypes.push("T");}
    if(sets.D.has(d)){state="fatal";accidentTypes.push("D");}
    const details = detailsByDate.get(d) || [];
    const tooltipParts = [displayDate(d)];
    if (details.length) tooltipParts.push(...details);
    else if (accidentTypes.length) tooltipParts.push(`Accidente Tipo ${accidentTypes.join(", ")}`);
    const tooltip = tooltipParts.join(" · ");
    grid.insertAdjacentHTML("beforeend",`<div class="calendar-cell ${state}" title="${esc(tooltip)}"><span class="day-number">${day}</span></div>`);
  }
}

function renderPersonal(data = {}) { $('kpiPlantillaRequerida').textContent=n(data.plantillaRequerida); $('kpiPlantillaActual').textContent=n(data.plantillaActual); $('kpiCumplimientoPlantilla').textContent=`${n(data.cumplimientoPlantilla).toFixed(1)}%`; $('kpiAusentismo').textContent=`${n(data.indiceAusentismo).toFixed(1)}%`; $('kpiRotacion').textContent=`${n(data.indiceRotacion).toFixed(1)}%`; }

function parseDashboardDate(value) {
  if (!value) return null;
  const text = String(value).trim();
  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]), 12);
  const mxMatch = text.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
  if (mxMatch) return new Date(Number(mxMatch[3]), Number(mxMatch[2]) - 1, Number(mxMatch[1]), 12);
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}
function shortDate(value) {
  const date = parseDashboardDate(value);
  return date ? date.toLocaleDateString("es-MX",{day:"2-digit",month:"short"}) : (value ? String(value) : "—");
}
function displayDate(value) {
  const date = parseDashboardDate(value);
  return date ? date.toLocaleDateString("es-MX",{day:"2-digit",month:"2-digit",year:"numeric"}) : (value ? String(value) : "—");
}
function topographyStatus(meta = {}) {
  const parts = [];
  const official = n(meta.totalOficiales), provisional = n(meta.totalProvisionales);
  if (official) parts.push(`${official} registro${official===1?"":"s"} de topografía oficial.`);
  if (provisional && meta.periodoAbierto) parts.push(`Periodo abierto ${shortDate(meta.periodoAbierto.inicio)} a ${shortDate(meta.periodoAbierto.finProgramado)}: ${provisional} registro${provisional===1?"":"s"} provisional${provisional===1?"":"es"} de Mina.`);
  const pending = Array.isArray(meta.periodosPendientes) ? meta.periodosPendientes : [];
  if (pending.length) parts.push(`Pendiente de medida: ${pending.map(x=>`${shortDate(x.inicio)} a ${shortDate(x.fin)}`).join(", ")}.`);
  if (!parts.length) parts.push("Sin mediciones ni avances provisionales en el periodo.");
  return parts.join(" ");
}

function renderProduction(rows, meta = {}) {
  const ml=sum(rows,"metrosLineales"), m3=sum(rows,"m3"), mineral=rows.filter(x=>normalized(x.material)==="MINERAL"); $('kpiMl').textContent=`${ml.toFixed(2)} m`; $('kpiM3').textContent=`${m3.toFixed(2)} m³`; $('kpiMineral').textContent=`${sum(mineral,"metrosLineales").toFixed(2)} m · ${sum(mineral,"m3").toFixed(2)} m³`;
  const linear={}, volume={}, periods={}; rows.forEach(x=>{ if(n(x.metrosLineales)>0) linear[x.clasificacionAvance||x.detalleTrabajo||"Sin clasificar"]=(linear[x.clasificacionAvance||x.detalleTrabajo||"Sin clasificar"]||0)+n(x.metrosLineales); if(n(x.m3)>0) volume[x.tipoTrabajo||x.tipoObra||"Sin clasificar"]=(volume[x.tipoTrabajo||x.tipoObra||"Sin clasificar"]||0)+n(x.m3); const key=`${x.periodoInicio||x.fecha}|${x.periodoFin||x.fecha}`; periods[key] ||= {inicio:x.periodoInicio||x.fecha,fin:x.periodoFin||x.fecha,ml:0,m3:0}; periods[key].ml+=n(x.metrosLineales); periods[key].m3+=n(x.m3); });
  renderSummary("linearSummary",linear," m"); renderSummary("volumeSummary",volume," m³");
  const periodList=Object.values(periods).sort((a,b)=>a.inicio.localeCompare(b.inicio));
  const labels=periodList.map(x=>`${shortDate(x.inicio)}–${shortDate(x.fin)}`); chart("weeklyChart","bar",labels,[{label:"Metros lineales (m)",data:periodList.map(x=>x.ml),backgroundColor:colors.blue,yAxisID:"y"},{label:"Volumen (m³)",data:periodList.map(x=>x.m3),backgroundColor:colors.green,yAxisID:"y1"}],false,{layout:{padding:{top:70}},plugins:{legend:{position:"bottom"},valueLabels:{enabled:true,units:["m","m³"],fontSize:10,orientation:"vertical",position:"auto",insideColor:"#fff"}},scales:{y:{beginAtZero:true,grace:"18%",title:{display:true,text:"m"}},y1:{beginAtZero:true,grace:"18%",position:"right",grid:{drawOnChartArea:false},title:{display:true,text:"m³"}}}});
  $('productionSourceNote').textContent=topographyStatus(meta);
  $('productionBody').innerHTML=rows.length?rows.map(x=>`<tr class="${normalized(x.material)==="MINERAL"?"mineral-row":""}"><td>${esc(x.fuente==="TOPOGRAFIA"?`${displayDate(x.periodoInicio)} a ${displayDate(x.periodoFin)}`:displayDate(x.fecha))}</td><td>${x.fuente==="TOPOGRAFIA"?esc(displayDate(x.fechaMedicion||x.fechaFin)):"—"}</td><td>${x.fuente==="TOPOGRAFIA"?"Topografía":"Reporte Mina"}</td><td>${esc(x.obra)}</td><td>${esc(x.tipoTrabajo||x.tipoObra)}</td><td>${esc(x.detalleTrabajo||"—")}</td><td>${esc(x.clasificacionAvance||"—")}</td><td>${x.metrosLineales??"—"}</td><td>${x.m3??"—"}</td><td>${esc(x.material)}</td></tr>`).join(""):'<tr><td colspan="10" class="empty-cell">Sin registros.</td></tr>';
}

function renderReportedWorks(rows) {
  const tbody = $('reportedWorksBody');
  if (!tbody) return;
  const ordered = [...(rows || [])].sort((a,b) => {
    const byDate = String(b.fecha || '').localeCompare(String(a.fecha || ''));
    if (byDate) return byDate;
    return String(a.obra || '').localeCompare(String(b.obra || ''), 'es', {sensitivity:'base'});
  });
  $('reportedWorksCount').textContent = `${ordered.length} registro${ordered.length===1?'':'s'} en el periodo seleccionado`;
  tbody.innerHTML = ordered.length ? ordered.map(x=>`<tr class="${normalized(x.material)==="MINERAL"?"mineral-row":""}"><td>${esc(displayDate(x.fecha))}</td><td>${esc(x.obra||"—")}</td><td>${esc(x.tipoTrabajo||x.tipoObra||"—")}</td><td>${esc(x.detalleTrabajo||"—")}</td><td>${esc(x.clasificacionAvance||"—")}</td><td>${n(x.metrosLineales)>0?n(x.metrosLineales).toLocaleString('es-MX',{maximumFractionDigits:2}):"—"}</td><td>${n(x.m3)>0?n(x.m3).toLocaleString('es-MX',{maximumFractionDigits:2}):"—"}</td><td>${esc(x.material||"—")}</td><td>${esc(x.responsable||"—")}</td></tr>`).join('') : '<tr><td colspan="9" class="empty-cell">No hay obras reportadas en el rango seleccionado.</td></tr>';
}

function available(value) { return normalized(value)==="DISPONIBLE"; }
function inferEquipmentFailureReason(row) {
  const explicit = String(row.motivoNoOperacion || row.motivo || "").trim();
  if (explicit) return explicit;
  const text = String(row.comentarios || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  if (!text) return "Sin motivo";
  if (/ACCIDENTE|CHOQUE|VOLCADURA|COLISION|IMPACTO/.test(text)) return "Accidente/Daño";
  if (/ESPERANDO.*REFACCION|ESPERA.*REFACCION|FALTA.*REFACCION|SIN.*REFACCION|REFACCION PENDIENTE/.test(text)) return "Esperando Refacción";
  if (/SERVICIO PROGRAMADO|MANTENIMIENTO PROGRAMADO|MTTO PROGRAMADO/.test(text)) return "Servicio Programado";
  if (/FALTA DE PERSONAL|SIN PERSONAL/.test(text)) return "Falta de Personal";
  if (/FALTA DE LUGAR|SIN LUGAR|SIN FRENTE/.test(text)) return "Falta de Lugar";
  return "Falla de Equipo";
}
function renderFleet(equipment, movements, mpRows) {
  const availableCount=equipment.filter(x=>available(x.estadoTecnico||x.estado)).length, hours=sum(equipment,"horasOperadas"), tons=sum(movements,"tonelajeEstimado"); $('kpiAvailability').textContent=equipment.length?`${(availableCount/equipment.length*100).toFixed(1)}%`:"—"; $('kpiHours').textContent=`${hours.toFixed(1)} h`; $('kpiMovedTons').textContent=`${tons.toFixed(2)} t`; $('kpiProductivity').textContent=hours>0?`${(tons/hours).toFixed(2)} t/h`:"—"; $('fleetProductivityDetail').textContent=$('kpiProductivity').textContent;
  const families={}; equipment.forEach(x=>{const f=x.familiaEquipo||"SIN_FAMILIA"; families[f]||={total:0,ok:0};families[f].total++;if(available(x.estadoTecnico||x.estado))families[f].ok++;}); mpRows.forEach(x=>{families.MAQUINA_PIERNA||={total:0,ok:0};families.MAQUINA_PIERNA.total+=n(x.totalMaquinas);families.MAQUINA_PIERNA.ok+=n(x.disponiblesTecnicamente);});
  const labels=Object.keys(families); chart("familyAvailabilityChart","bar",labels,[{label:"Disponibilidad (%)",data:labels.map(x=>families[x].total?families[x].ok/families[x].total*100:0),backgroundColor:colors.blue}],true,{layout:{padding:{top:24}},plugins:{legend:{position:"bottom"},valueLabels:{enabled:true,unit:"%"}},scales:{y:{beginAtZero:true,max:110,ticks:{callback:value=>value<=100?`${value}%`:""}}}});
  const failures={}; equipment.filter(x=>!available(x.estadoTecnico||x.estado)).forEach(x=>{const key=inferEquipmentFailureReason(x);failures[key]=(failures[key]||0)+1;}); renderSummary("failureSummary",failures);
  const moved={}; movements.forEach(x=>moved[x.equipo||"Sin equipo"]=(moved[x.equipo||"Sin equipo"]||0)+n(x.tonelajeEstimado));renderSummary("movementSummary",moved," t");
  $('equipmentBody').innerHTML=equipment.length?equipment.map(x=>`<tr><td>${esc(x.fecha)}</td><td>${esc(x.equipo)}</td><td>${esc(x.familiaEquipo)}</td><td>${esc(x.estadoTecnico||x.estado)}</td><td>${n(x.horasOperadas).toFixed(1)}</td><td>${esc(x.motivoNoOperacion||x.motivo||"—")}</td><td>${esc(x.tipoFalla||"—")}</td></tr>`).join(""):'<tr><td colspan="7" class="empty-cell">Sin registros.</td></tr>';
}
function renderMp(rows) { const latest=[...rows].sort((a,b)=>String(b.fecha).localeCompare(String(a.fecha)))[0]||{}; $('kpiMpTotal').textContent=n(latest.totalMaquinas); $('kpiMpAvailable').textContent=n(latest.disponiblesTecnicamente); $('kpiMpScheduled').textContent=n(latest.programadas); $('kpiMpOperating').textContent=n(latest.pobladas ?? latest.operando); }
function renderPlant(rows) { $('kpiPlantTons').textContent=`${sum(rows,"tonelaje").toFixed(2)} t`; const map={};rows.forEach(x=>map[x.procedencia||"Sin procedencia"]=(map[x.procedencia||"Sin procedencia"]||0)+n(x.tonelaje));renderSummary("plantOriginSummary",map," t"); }
function renderStope(rows) { $('kpiStopeMate').textContent=`${sum(rows,"metrosDia")||sum(rows,"metrosTurno")} m`; const map={};rows.forEach(x=>map[x.lugar||"Sin lugar"]=(map[x.lugar||"Sin lugar"]||0)+n(x.metrosDia||x.metrosTurno));renderSummary("stopeLocationSummary",map," m"); }
function renderExploration(rows) { $('kpiExploration').textContent=`${sum(rows,"metrosBarrenados").toFixed(2)} m`; const map={};rows.forEach(x=>map[x.objetivo||"Sin objetivo"]=(map[x.objetivo||"Sin objetivo"]||0)+n(x.metrosBarrenados));renderSummary("explorationSummary",map," m"); }

function renderInputs(inputs, shipments, inputsOk, shipmentsOk) {
  const grouped = {};
  (inputs || []).forEach(row => {
    const key = normalized(row.insumo);
    (grouped[key] ||= {cantidad:0,registros:0}).cantidad += n(row.cantidad);
    grouped[key].registros++;
  });
  const amount = key => grouped[key]?.registros ? grouped[key].cantidad : null;
  const diesel = amount("DIESEL"), explosive = amount("EXPLOSIVO");
  const tons = shipmentsOk ? sum(shipments || [],"tonelaje") : null;
  $('kpiBrocas').textContent=inputsOk&&amount("BROCA")!==null?formatted(amount("BROCA"),0):"—";
  $('kpiBarras').textContent=inputsOk&&amount("BARRA")!==null?formatted(amount("BARRA"),0):"—";
  $('kpiDieselTotal').textContent=inputsOk&&diesel!==null?`${formatted(diesel,1)} L`:"—";
  $('kpiExplosiveTotal').textContent=inputsOk&&explosive!==null?`${formatted(explosive,1)} kg`:"—";
  $('kpiShipmentForInputs').textContent=tons!==null?`${formatted(tons,1)} t`:"—";
  $('kpiDieselRate').textContent=inputsOk&&diesel!==null&&tons>0?`${formatted(diesel/tons,2)} L/t`:"—";
  $('kpiExplosiveRate').textContent=inputsOk&&explosive!==null&&tons>0?`${formatted(explosive/tons,3)} kg/t`:"—";
  const messages=[];
  if(!inputsOk)messages.push("No se pudieron consultar los consumos de almacén.");
  else if(!inputs.length)messages.push("Sin consumos registrados en el periodo.");
  if(!shipmentsOk)messages.push("No se pudieron consultar los embarques a planta.");
  else if(tons<=0)messages.push("No hay toneladas enviadas a planta; no se calcula una razón por tonelada.");
  messages.push("Consumos de almacén y embarques acumulados de la misma mina y el mismo rango de fechas. Las piezas se muestran solo cuando hay registros.");
  $('inputsNote').textContent=messages.join(" ");
}

function renderExecutiveMonth({mine,month,monthStart,monthEnd,cutoff,plan,stock,days,shipments,drilling,drillingMeta,catalogs,daysOk,shipmentsOk,drillingOk,catalogsOk}) {
  $('shipmentMonth').textContent=monthLabel(month);
  const totalDays=daysOfMonth(month), actualDays=Array.isArray(days)?days.filter(d=>d>=monthStart&&d<=cutoff).sort():[];
  const last=actualDays.at(-1), lastDay=last?Number(last.slice(-2)):0;
  const elapsed=cutoff>=monthStart?Math.min(totalDays,Number(cutoff.slice(-2))):0;
  const planFraction=elapsed/totalDays, target=plan?Number(plan.tonPlantaPlan):null;
  const shipmentTotals={};
  (shipments||[]).forEach(row=>{if(row.fecha>=monthStart&&row.fecha<=cutoff) shipmentTotals[row.fecha]=(shipmentTotals[row.fecha]||0)+n(row.tonelaje);});
  let running=0;
  const labels=Array.from({length:totalDays},(_,i)=>String(i+1));
  const actual=labels.map((label,i)=>{
    const key=`${month}-${String(i+1).padStart(2,"0")}`;
    running+=shipmentTotals[key]||0;
    return daysOk&&shipmentsOk&&i<lastDay?running:null;
  });
  const accumulated=lastDay?actual[lastDay-1]:0;
  const currentMonth=month===iso(new Date()).slice(0,7);
  const projected=daysOk&&shipmentsOk&&currentMonth&&lastDay>0&&lastDay<totalDays?accumulated/lastDay*totalDays:null;
  const forecast=labels.map((_,i)=>projected!==null&&i>=lastDay-1?(i===lastDay-1?accumulated:accumulated/lastDay*(i+1)):null);
  $('monthPlantActual').textContent=daysOk&&shipmentsOk&&lastDay?`${formatted(accumulated)} t`:"—";
  $('monthPlantPlanned').textContent=plan?`${formatted(target*planFraction)} t`:"Sin plan";
  $('monthPlantProjected').textContent=projected!==null?`${formatted(projected)} t`:"—";
  const note=[];
  if(!plan)note.push("Sin plan mensual registrado.");
  if(!daysOk||!shipmentsOk)note.push("No se pudo consultar el avance mensual.");
  else if(!last)note.push("Todavía no hay días de Mina reportados en este mes.");
  else {
    note.push(`Real hasta el ${last}.`);
    if(actualDays.length<lastDay)note.push(`Faltan ${lastDay-actualDays.length} días de reporte entre el inicio del mes y el último registro.`);
    if(cutoff>last)note.push("Hay días posteriores al último reporte pendientes de captura.");
    if(projected!==null)note.push("Proyección lineal: acumulado real ÷ días transcurridos al último reporte × días del mes.");
  }
  $('shipmentFootnote').textContent=note.join(" ");
  chart("shipmentChart","line",labels,[
    {label:"Plan acumulado",data:plan?labels.map((_,i)=>target*(i+1)/totalDays):[],borderColor:colors.blue,backgroundColor:colors.blue,pointRadius:0,borderWidth:2.5,tension:0},
    {label:"Real acumulado",data:actual,borderColor:colors.gold,backgroundColor:colors.gold,pointRadius:0,pointHoverRadius:5,borderWidth:3,tension:0,spanGaps:false},
    {label:"Proyección",data:forecast,borderColor:"#788899",backgroundColor:"#788899",borderDash:[7,5],pointRadius:0,borderWidth:2,tension:0,spanGaps:false}
  ],false,{interaction:{intersect:false,mode:"index"},plugins:{tooltip:{callbacks:{label:context=>`${context.dataset.label}: ${formatted(context.parsed.y)} t`}}},scales:{x:{title:{display:true,text:"Día del mes"}},y:{beginAtZero:true,title:{display:true,text:"Toneladas acumuladas"}}}});
  const linear=drillingOk?sum((drilling||[]).filter(x=>x.fecha>=monthStart&&x.fecha<=cutoff),"metrosLineales"):null;
  const materialRows=catalogsOk?(catalogs||[]).filter(x=>normalized(x.tipoCatalogo)==="MATERIAL"&&normalized(x.nombre)==="MINERAL"&&n(x.valor)>0):[];
  const densityRow=materialRows.find(x=>normalized(x.mina)===normalized(mine))||materialRows.find(x=>normalized(x.mina)==="TODAS");
  const density=densityRow?n(densityRow.valor):null;
  const tumble=drillingOk&&density!==null?(drilling||[]).filter(x=>x.fecha>=monthStart&&x.fecha<=cutoff&&normalized(x.tipoTrabajo)==="TUMBE"&&normalized(x.material)==="MINERAL").reduce((sum,row)=>sum+n(row.m3)*density,0):null;
  renderPlanRow("linearPlanChart","Metros lineales",plan?Number(plan.metrosLinealesPlan)*planFraction:null,linear,"m");
  renderPlanRow("tumblePlanChart","Tumbe mineral",plan?Number(plan.tonTumbePlan)*planFraction:null,tumble,"t");
  const sourceStatus=drillingOk?topographyStatus(drillingMeta):"No se pudo consultar la medición topográfica.";
  $('linearPlanNote').textContent=`${plan?"Plan al día: "+formatted(plan.metrosLinealesPlan*planFraction)+" m.":"Sin plan mensual."} ${linear!==null?"Real acumulado: "+formatted(linear)+" m.":"Sin datos de avance."} ${sourceStatus}`;
  $('tumblePlanNote').textContent=`${plan?"Plan al día: "+formatted(plan.tonTumbePlan*planFraction)+" t.":"Sin plan mensual."} ${tumble!==null?"Estimado: "+formatted(tumble)+" t (solo TUMBE en MINERAL; "+density+" t/m³).":density===null?"No hay densidad activa de MINERAL en CATALOGOS.":"Sin datos de avance."} ${sourceStatus}`;
  $('kpiStockPatio').textContent=stock?`${formatted(stock.stockPatioTon)} t`:"—";
  $('stockDate').textContent=stock?`Medición de Geología · ${stock.fecha}`:"Sin medición de Geología";
}
function renderPlanRow(id,label,planned,actual,unit){
  const valid=value=>value!==null&&Number.isFinite(value),ratio=valid(planned)&&planned>0&&valid(actual)?actual/planned*100:null;
  const number=value=>valid(value)?formatted(value,1)+' '+unit:'—';
  $(id).innerHTML='<th scope="row">'+esc(label)+'</th><td>'+number(planned)+'</td><td>'+number(actual)+'</td><td><div class="compliance '+(ratio>=100?'good':'')+'">'+(ratio!==null?'<span class="compliance-track"><i style="width:'+Math.min(100,Math.max(0,ratio))+'%"></i></span>':'')+'<strong>'+(ratio!==null?formatted(ratio,0)+'%':'—')+'</strong></div></td>';
}
function chart(id,type,labels,datasets,percent=false,extras={}) { const canvas=$(id),key=canvas.id; if(charts[key])charts[key].destroy(); charts[key]=new Chart(canvas,{type,data:{labels,datasets},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:"bottom"}},scales:{y:{beginAtZero:true,max:percent?100:undefined,ticks:{callback:percent?v=>`${v}%`:undefined}}},...extras}}); }
document.querySelectorAll(".area-detail").forEach(detail=>detail.addEventListener("toggle",()=>{if(detail.open){detail.closest(".mine-panel").querySelectorAll(".area-detail").forEach(other=>{if(other!==detail)other.open=false;});requestAnimationFrame(()=>Object.values(charts).forEach(instance=>instance.resize()));}else{detail.querySelectorAll(".records-detail").forEach(records=>records.open=false);}}));
$('dashboardAuthorize').addEventListener('click', () => {
  window.open(dashboardClient.authorizationUrl(), '_blank', 'noopener,noreferrer');
});
$('dashboardReconnect').addEventListener('click', () => {
  if ($('applyFilters').disabled) return;
  dashboardClient.dispose();
  dashboardClient = new PlanningClient(connectionConfig);
  load();
});
$('applyFilters').addEventListener("click",load); defaults(); load();
