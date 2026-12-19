const n=v=>{const x=Number(v);return Number.isFinite(x)?x:0;};
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const displayDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)?new Date(value+'T12:00:00').toLocaleDateString('es-MX',{day:'2-digit',month:'2-digit',year:'numeric'}):String(value||'—');
function dateSet(list, last) { const set = new Set(Array.isArray(list) ? list : []); if (last) set.add(last); return set; }
export function renderSafety(root, data = {}) {
  const $ = id => root.querySelector('[id="' + id + '"]');
  ["A","B","C","D","T"].forEach(type => { $(`kpiSafety${type}`).textContent = data[`diasSinAccidente${type}`] == null ? "—" : String(n(data[`diasSinAccidente${type}`])); });
  for (const [suffix,key] of [['IF','indiceFrecuencia'],['IG','indiceGravedad'],['IA','indiceAccidentabilidad']]) {
    const target=$('kpiSafety'+suffix);
    if (target) target.textContent=data[key]!=null && Number.isFinite(Number(data[key])) ? Number(data[key]).toFixed(3) : '—';
  }
  $('safetyStatus').textContent = 'Datos globales de ambas minas';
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

