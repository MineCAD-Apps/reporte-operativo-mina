import {officialWeeklyTable,selectOperationWeek} from './operation-weekly-official.mjs?v=54';
import {loadOperationWeeks} from './operation-weekly-source.mjs?v=54';
import {weeklyOperationTable,weeklyWorkKey} from './operation-weekly-table.mjs?v=50';
import {operationKey} from './operation-data.mjs?v=42';
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=v=>v===null?'—':Number(v).toLocaleString('es-MX',{maximumFractionDigits:2});
const pct=v=>v===null?'—':Number(v).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2})+'%';
const short=d=>d?d.slice(8)+'/'+d.slice(5,7):'—';
export function createWeeklyWidget({root,query,onSelect,onWeekChange=()=>{}}){
  root.innerHTML='<header><strong>Plan semanal · operación</strong><button type="button" data-max="weekly" aria-label="Maximizar tabla semanal">⛶</button></header><div class="op-weekly-controls"><label>Semana <select aria-label="Semana del plan"></select></label><p class="op-weekly-period" role="status"></p></div><div class="op-weekly-scroll"><table><colgroup><col class="rank"><col class="work"><col class="material"><col class="quantity"><col class="quantity"><col class="percent"><col class="percent"></colgroup><thead><tr><th scope="col">#</th><th scope="col">OBRAS</th><th scope="col">MIN/<br>TEPE</th><th scope="col">PLAN</th><th scope="col">REAL</th><th scope="col">CUMPL.</th><th scope="col">APEGO</th></tr></thead><tbody></tbody><tfoot></tfoot></table></div><p class="op-weekly-status" role="status">Consultando el plan mensual publicado…</p><details class="op-weekly-notes"><summary>Fuente y criterios</summary><p>Semanas cerradas: PLAN y REAL oficiales del acumulado COMPARATIVAS PLAN REAL. El cierre muestra el total completo de su semana, sin prorratearlo por día. Semanas sin cierre oficial: plan publicado y real provisional de los reportes de Mina hasta la fecha seleccionada. Apego por obra y global limitado al 100%. No se suman metros y toneladas. No incluye desbordes. Reconoce FTE como Frente y las equivalencias de nombres confirmadas para cada mina; las coincidencias exactas tienen prioridad.</p><div></div></details>';
  const select=root.querySelector('select'),body=root.querySelector('tbody'),foot=root.querySelector('tfoot'),period=root.querySelector('.op-weekly-period'),status=root.querySelector('.op-weekly-status'),cache=new Map();
  let current=null,source=null,generation=0,realGeneration=0,selectedName='',selectedWeek='',state=null;
  const density=()=>{const values=(current?.snapshot.catalogs||[]).filter(c=>operationKey(c.tipoCatalogo)==='material'&&operationKey(c.nombre)==='mineral'&&Number(c.valor)>0);return Number((values.find(c=>operationKey(c.mina)===operationKey(current.mine.value))||values.find(c=>operationKey(c.mina)==='todas'))?.valor)||null;};
  function highlight(){for(const row of body.rows)row.classList.toggle('selected',weeklyWorkKey(row.dataset.name)===weeklyWorkKey(selectedName));}
  function render(week,reports,days,available,error=''){
    state=week.official?officialWeeklyTable(week):weeklyOperationTable(week,reports,current.date<current.snapshot.period.cutoff?current.date:current.snapshot.period.cutoff,{metadata:source.metadata,density:density(),reportedDays:days,available,mine:current.mine.key});
    period.textContent='Del '+short(week.start)+' al '+short(week.end)+(week.official?' · Cierre oficial al ':' · Provisional de Mina al ')+short(state.effective);
    body.innerHTML=state.rows.map((row,i)=>`<tr data-name="${esc(row.name)}" tabindex="0" title="${esc(row.unplanned?'Sin meta en esta semana':row.ambiguous?'Coincidencia ambigua de nombre':week.source)}"><td>${i+1}</td><th scope="row">${esc(row.name)}${row.unit!=='m'?'<small>'+esc(row.unit)+'</small>':''}</th><td class="material-flag">${esc(row.material)}</td><td>${num(row.plan)}</td><td>${num(row.real)}</td><td class="${row.compliance!==null&&row.compliance>=100?'good':row.compliance!==null?'behind':''}">${pct(row.compliance)}</td><td>${pct(row.adherence)}</td></tr>`).join('');
    if(!state.rows.length)body.innerHTML='<tr><td colspan="7" class="empty-cell">Sin obras programadas ni avances reportados para esta semana.</td></tr>';
    foot.innerHTML=state.totals.map(t=>`<tr><td></td><th scope="row">TOTAL${state.totals.length>1?' · '+esc(t.unit):''}</th><td></td><td>${num(t.plan)}</td><td>${num(t.real)}</td><td>${pct(t.compliance)}</td><td>${pct(t.adherence)}</td></tr>`).join('');
    status.textContent=week.official?'Oficial cerrado · '+week.source+' · '+week.sheet+' · '+state.rows.length+' obras':error||(!state.hasReports?'Sin reportes de Mina para el periodo al corte.':reports.length+' registro'+(reports.length===1?'':'s')+' de Mina · '+state.rows.filter(r=>r.unplanned).length+' obras fuera de meta semanal'+(state.ambiguous.length?' · '+state.ambiguous.length+' nombres ambiguos':''));
    highlight();
  }
  async function loadReal(){
    const week=source?.weeks.find(w=>w.key===select.value);selectedWeek=select.value;onWeekChange(week);const request=++realGeneration;body.replaceChildren();foot.replaceChildren();
    if(!week){period.textContent='Sin semana publicada para el corte '+short(current?.date);status.textContent='Selecciona una semana disponible o publica el plan mensual correspondiente.';return;}
    if(week.official){render(week,[],[],true);return;}
    const cutoff=[current.date,current.snapshot.period.cutoff,week.end].sort()[0];
    if(cutoff<week.start){render(week,[],[],true);status.textContent='Semana futura; todavía no corresponde calcular el real.';return;}
    status.textContent='Consultando reportes diarios de Mina…';
    const params={mina:current.mine.value,desde:week.start,hasta:cutoff};
    try{
      const responses=await query([{id:'weekly-reports',action:'barrenacion',params},{id:'weekly-days',action:'dias_reportados',params}]);if(request!==realGeneration)return;
      const byId=new Map(responses.map(r=>[r.id,r]));for(const id of ['weekly-reports','weekly-days']){const r=byId.get(id);if(!r?.ok||!r.result?.ok)throw Error(r?.error||r?.result?.mensaje||'Respuesta incompleta de Mina');}
      render(week,byId.get('weekly-reports').result.datos||[],byId.get('weekly-days').result.datos||[],true);
    }catch(error){if(request===realGeneration)render(week,[],[],false,'No se pudo consultar el real: '+error.message);}
  }
  select.onchange=loadReal;
  const choose=row=>{if(!row?.dataset.name)return;selectedName=row.dataset.name;highlight();onSelect(selectedName);};
  body.onclick=e=>choose(e.target.closest('tr'));body.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(e.target.closest('tr'));}};
  return {
    async update({mine,snapshot,date:selectedDate=snapshot.period.cutoff}){
      const same=current?.mine.key===mine.key&&current.date===selectedDate&&current.snapshot.period.cutoff===snapshot.period.cutoff;
      if(current?.mine.key===mine.key&&current.snapshot===snapshot&&current.date===selectedDate)return;
      onWeekChange(null);current={mine,snapshot,date:selectedDate};source=null;state=null;realGeneration++;const request=++generation;selectedName='';body.replaceChildren();foot.replaceChildren();select.replaceChildren();period.textContent='';status.textContent='Consultando el plan mensual publicado…';
      const selectedMonth=selectedDate.slice(0,7),cacheKey=mine.key+'|'+selectedMonth;
      try{
        let saved=cache.get(cacheKey);if(saved?.snapshot!==snapshot){saved={snapshot,promise:loadOperationWeeks(mine,selectedMonth)};cache.set(cacheKey,saved);}const result=await saved.promise;if(request!==generation)return;
        source=result;const options=[new Option('Selecciona semana',''),...result.weeks.map(w=>new Option(short(w.start)+' – '+short(w.end)+(w.official?' · Oficial cerrado':' · Provisional'),w.key))];select.replaceChildren(...options);
        const preferred=same&&result.weeks.some(w=>w.key===selectedWeek)?selectedWeek:selectOperationWeek(result.weeks,current.date)?.key||'';select.value=preferred;
        root.querySelector('.op-weekly-notes div').textContent=[...new Set(result.weeks.map(w=>w.source)),...result.warnings].join(' · ');
        if(!result.weeks.length){onWeekChange(null);status.textContent=result.warnings.join(' · ')||'No hay plan semanal publicado para el mes seleccionado.';return;}
        await loadReal();
      }catch(error){if(request===generation){cache.delete(cacheKey);onWeekChange(null);status.textContent='No se pudo cargar el plan semanal: '+error.message;}}
    },
    setDate(value){
      if(!current||current.date===value)return;
      if(current.date.slice(0,7)!==value.slice(0,7))return this.update({mine:current.mine,snapshot:current.snapshot,date:value});
      current.date=value;if(!source)return;select.value=selectOperationWeek(source.weeks,value)?.key||'';return loadReal();
    },
    select(name){selectedName=name||'';highlight();},
    clear(){generation++;realGeneration++;current=null;source=null;state=null;selectedName='';selectedWeek='';body.replaceChildren();foot.replaceChildren();select.replaceChildren();period.textContent='';status.textContent='Esperando los datos de la mina…';}
  };
}
