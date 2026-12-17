import {dailyOperationActivity,planOperationLabels} from './operation-daily-activity.mjs?v=50';
import {createWeeklyWidget} from './operation-weekly-widget.mjs?v=54';
import {DASHBOARD_MINES} from './dashboard-data.mjs?v=41';
import {operationKey,day,date,operationActualQueries,matchOperationActual,operationPlanned,operationEquipment} from './operation-data.mjs?v=42';
const CHANNEL='minecad-operation-v1',LAYOUT='minecad-operation-layout-v2';
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const number=(value,unit='')=>Number(value).toLocaleString('es-MX',{maximumFractionDigits:1})+(unit?' '+unit:'');
const read=key=>{try{return JSON.parse(localStorage.getItem(key));}catch{return null;}};
export function createOperationDashboard({root,getData,query}){
  root.innerHTML=`<div class="operation-toolbar"><div role="group" aria-label="Mina del operativo">${DASHBOARD_MINES.map(m=>`<button type="button" data-mine="${m.key}" aria-pressed="false">${m.name}</button>`).join('')}</div><div><button type="button" data-action="layout">Restablecer distribución</button><a data-action="full" target="_blank" rel="noopener">Abrir visor completo ↗</a></div></div>
  <div class="op-layout"><div class="op-upper"><section class="op-panel op-view"><header><strong>Visor de mina</strong><span class="op-view-status" role="status"></span><button type="button" data-action="planta">Planta</button><button type="button" data-action="longitudinal">Longitudinal</button><button type="button" data-action="isometrico">Isométrico</button><button type="button" data-action="reset">Restablecer vista</button><span class="op-label-size" role="group" aria-label="Tamaño de etiquetas de obras"><span>Texto</span><button type="button" data-action="text-smaller" aria-label="Reducir texto de etiquetas">−</button><button type="button" data-action="text-larger" aria-label="Aumentar texto de etiquetas">+</button></span><button type="button" data-max="view" aria-label="Maximizar visor">⛶</button></header><div class="op-frame-wrap"><iframe title="Visor operativo de mina" loading="lazy" referrerpolicy="same-origin"></iframe><p class="op-panel-note">Arrastrar con botón izquierdo: paneo · Rueda: zoom · Café: obra del plan · Verde: avance del día de corte · Arrastra una etiqueta para moverla</p></div></section>
  <div class="op-separator" role="separator" tabindex="0" aria-label="Ancho del visor" aria-orientation="vertical" data-split="left"></div><div class="op-side"><section class="op-panel op-chart"><header><strong>Cumplimiento · mes</strong></header><div class="op-chart-wrap"><div class="op-chart-summary"><div><span>Enviado a planta · mes</span><strong data-metric="0">—</strong></div><small data-reference="0"></small><p class="op-cutoff data-note"></p></div><canvas aria-label="Plan y real de toneladas a planta"></canvas></div></section></div></div>
  <div class="op-separator" role="separator" tabindex="0" aria-label="Altura del visor y Gantt" aria-orientation="horizontal" data-split="top"></div><section class="op-panel op-gantt"><header class="op-gantt-toolbar"><strong>Plan de producción · Gantt</strong><select data-action="scope" aria-label="Alcance del Gantt"><option value="month">Mes seleccionado</option><option value="period">Rango seleccionado</option><option value="all">Plan completo</option></select><button type="button" data-action="play">Reproducir</button><select data-action="speed" aria-label="Velocidad de reproducción"><option value="1">1 día/s</option><option value="3" selected>3 días/s</option><option value="7">7 días/s</option><option value="30">30 días/s</option></select><input type="date" data-action="date" aria-label="Fecha del plan"><input type="range" data-action="cursor" step="1" aria-label="Fecha de la animación"><button type="button" data-max="gantt" aria-label="Maximizar Gantt">⛶</button></header><p class="op-panel-note op-plan-note" role="status">Esperando el plan publicado de la mina…</p><div class="op-gantt-scroll"><div class="op-gantt-table"></div></div><div class="op-legend"><span><i></i>Plan aprobado</span><span><i class="real"></i>Topografía medida</span><span><i class="provisional"></i>Reporte provisional</span></div></section></div>`;
  const upper=root.querySelector('.op-upper'),side=root.querySelector('.op-side'),weekly=document.createElement('section');weekly.className='op-panel op-weekly';
  const middleDivider=document.createElement('div');middleDivider.className='op-separator';middleDivider.tabIndex=0;middleDivider.dataset.split='middle';middleDivider.setAttribute('role','separator');middleDivider.setAttribute('aria-label','Ancho de tabla semanal');middleDivider.setAttribute('aria-orientation','vertical');upper.insertBefore(weekly,side);upper.insertBefore(middleDivider,side);
  const weeklyWidget=createWeeklyWidget({root:weekly,query,onWeekChange:week=>{plannedEntries=week?.entries||[];syncDailyLabels();},onSelect:name=>{const candidates=plan?.tasks.filter(task=>operationKey(task.name)===operationKey(name))||[];if(candidates.length===1)selectWork(candidates[0].id);}});
  const find=s=>root.querySelector(s),layout=find('.op-layout'),frame=find('iframe'),timeline=find('.op-gantt-table'),cursorDate=find('[data-action=date]'),cursorRange=find('[data-action=cursor]');
  let labelSize=Math.max(6,Math.min(18,Number(read('minecad-operation-label-size-v1'))||8));
  let dailyItems=[],dailyActivity=[],plannedEntries=[],dailyGeneration=0;
  let mine=DASHBOARD_MINES.find(m=>m.key===read('minecad-operation-mine'))||DASHBOARD_MINES[0],visible=false,session='',plan=null,snapshot=null,actualRows=[],actualKey='',actualGeneration=0,currentDate='',selected=null,chart=null,located=[],playing=false,last=0,carry=0,ready=false,periodKey='';
  const defaults={left:52,middle:28,top:75},saved=read(LAYOUT),ratios={...defaults};for(const key of Object.keys(defaults))if(Number.isFinite(saved?.[key]))ratios[key]=Math.max(20,Math.min(80,saved[key]));
  ratios.left=Math.max(25,Math.min(72,ratios.left));ratios.middle=Math.max(16,Math.min(88-ratios.left,ratios.middle));
  function adjustSplit(key,delta,initial){
    if(key==='left'){const total=initial.left+initial.middle;ratios.left=Math.max(25,Math.min(total-16,initial.left+delta));ratios.middle=total-ratios.left;}
    else if(key==='middle')ratios.middle=Math.max(16,Math.min(88-initial.left,initial.middle+delta));
    else ratios[key]=Math.max(20,Math.min(80,initial[key]+delta));
    applyLayout();
  }
  function persist(){try{localStorage.setItem(LAYOUT,JSON.stringify(ratios));}catch{}}
  function applyLayout(){for(const [key,value] of Object.entries(ratios)){layout.style.setProperty('--'+key,value+'%');find('[data-split='+key+']').setAttribute('aria-valuenow',Math.round(value));}chart?.resize();}
  function size(){if(!visible)return;root.style.height=Math.max(480,innerHeight-(root.getBoundingClientRect().top+scrollY)-12)+'px';chart?.resize();}
  for(const divider of root.querySelectorAll('[data-split]')){
    const key=divider.dataset.split,vertical=key==='left'||key==='middle';divider.setAttribute('aria-valuemin','20');divider.setAttribute('aria-valuemax','80');let start=null;
    divider.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const rect=(vertical?find('.op-upper'):layout).getBoundingClientRect();start={pointer:e.pointerId,values:{...ratios},position:vertical?e.clientX:e.clientY,extent:vertical?rect.width:rect.height};divider.setPointerCapture(e.pointerId);root.classList.add('op-resizing');};
    divider.onpointermove=e=>{if(!start||start.pointer!==e.pointerId)return;adjustSplit(key,((vertical?e.clientX:e.clientY)-start.position)/start.extent*100,start.values);};
    const end=()=>{if(!start)return;start=null;root.classList.remove('op-resizing');persist();renderGantt();};divider.onpointerup=end;divider.onpointercancel=end;divider.onlostpointercapture=end;
    divider.onkeydown=e=>{const change=['ArrowRight','ArrowDown'].includes(e.key)?2:['ArrowLeft','ArrowUp'].includes(e.key)?-2:0;if(change){e.preventDefault();adjustSplit(key,change,{...ratios});persist();renderGantt();}};
  }
  function send(type,payload={}){if(frame.contentWindow&&session)frame.contentWindow.postMessage({channel:CHANNEL,session,type,...payload},location.origin);}
  function setLabelSize(value){
    labelSize=Math.max(6,Math.min(18,value));try{localStorage.setItem('minecad-operation-label-size-v1',JSON.stringify(labelSize));}catch{}
    find('[data-action=text-smaller]').disabled=labelSize<=6;find('[data-action=text-larger]').disabled=labelSize>=18;
    find('.op-label-size').title='Etiquetas: '+labelSize+' px';send('label-size',{value:labelSize});
  }
  find('[data-action=text-smaller]').onclick=()=>setLabelSize(labelSize-1);find('[data-action=text-larger]').onclick=()=>setLabelSize(labelSize+1);setLabelSize(labelSize);
  function stop(){playing=false;find('[data-action=play]').textContent='Reproducir';carry=0;}
  function limits(){const period=snapshot?.period;if(find('[data-action=scope]').value==='all'&&plan)return {start:plan.start,end:plan.end};if(find('[data-action=scope]').value==='month'&&period)return {start:period.monthStart,end:period.monthEnd};return {start:period?.from||plan?.start||currentDate,end:period?.to||plan?.end||currentDate};}
  function currentActual(){const densityRows=(snapshot?.catalogs||[]).filter(c=>operationKey(c.tipoCatalogo)==='material'&&operationKey(c.nombre)==='mineral'&&Number(c.valor)>0),density=densityRows.find(c=>operationKey(c.mina)===operationKey(mine.value))||densityRows.find(c=>operationKey(c.mina)==='todas');return matchOperationActual(plan?.tasks||[],actualRows,currentDate,density?Number(density.valor):null,plan?.start);}
  function equipment(){return operationEquipment(snapshot?.equipment,snapshot?.movements,currentDate);}
  function setDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return;const bounds=limits();currentDate=value<bounds.start?bounds.start:value>bounds.end?bounds.end:value;cursorDate.value=currentDate;cursorRange.value=day(currentDate);send('date',{date:currentDate});sendActual();syncSelection();drawCursor();weeklyWidget.setDate(currentDate);}
  function syncDailyLabels(){
    dailyItems=planOperationLabels(plannedEntries,dailyActivity,mine.key);
    send('daily-activity',{date:snapshot?.period.cutoff||'',items:dailyItems});
  }
  async function loadDaily(){
    if(!snapshot)return;const cutoff=snapshot.period.cutoff,request=++dailyGeneration;
    dailyActivity=[];find('.op-view-status').title='';syncDailyLabels();find('.op-view-status').textContent='Consultando avances del '+cutoff+'…';
    try{
      const [response]=await query([{id:'daily-activity',action:'barrenacion',params:{mina:mine.value,desde:cutoff,hasta:cutoff}}]);if(request!==dailyGeneration)return;
      if(!response?.ok||!response.result?.ok)throw Error(response?.error||response?.result?.mensaje||'Respuesta incompleta');
      const catalogs=(snapshot.catalogs||[]).filter(c=>operationKey(c.tipoCatalogo)==='material'&&operationKey(c.nombre)==='mineral'&&Number(c.valor)>0),density=Number((catalogs.find(c=>operationKey(c.mina)===operationKey(mine.value))||catalogs.find(c=>operationKey(c.mina)==='todas'))?.valor)||null;
      dailyActivity=dailyOperationActivity(response.result.datos||[],cutoff,mine.key,density);syncDailyLabels();
    }catch(error){if(request===dailyGeneration)find('.op-view-status').textContent='No se pudo consultar avances: '+error.message;}
  }
  function sendActual(){if(!ready)return;const actual=currentActual();send('data',{quantities:actual.quantities,provisional:[...actual.works].filter(([,w])=>w.records.some(r=>r.provisional)).map(([id])=>id),equipment:equipment()});}
  function drawCursor(){const range=limits(),element=find('.op-gantt-cursor');if(element)element.style.left=((matchMedia('(max-width:800px)').matches?160:220)+(day(currentDate)-day(range.start))/Math.max(1,day(range.end)-day(range.start)+1)*(timeline.clientWidth-(matchMedia('(max-width:800px)').matches?160:220)))+'px';}
  function syncSelection(){weeklyWidget.select(plan?.tasks.find(task=>task.id===selected)?.name||'');}
  function selectWork(id){selected=id;send('select',{id});syncSelection();for(const row of root.querySelectorAll('.op-gantt-row'))row.classList.toggle('selected',row.dataset.id===id);}
  function renderGantt(){
    if(!visible)return;const bounds=limits(),start=day(bounds.start),end=day(bounds.end);if(!plan||!Number.isFinite(start)||!Number.isFinite(end)){timeline.replaceChildren();return;}
    const span=end-start+1,nameWidth=matchMedia('(max-width:800px)').matches?160:220,width=Math.max(find('.op-gantt-scroll').clientWidth-nameWidth,span*(find('[data-action=scope]').value==='all'?4:20)),actual=currentActual();timeline.style.width=(width+nameWidth)+'px';timeline.style.setProperty('--day-width',width/span+'px');
    const ticks=[];for(let d=start;d<=end;d+=Math.max(1,Math.ceil(span/14)))ticks.push(`<span class="op-gantt-tick" style="left:${(d-start)/span*100}%">${date(d).slice(8)}/${date(d).slice(5,7)}</span>`);
    const bar=(first,last,classes,title)=>{const a=Math.max(start,day(first)),b=Math.min(end+1,day(last)+1);return b>a?`<span class="op-gantt-bar ${classes}" style="left:${(a-start)/span*100}%;width:${(b-a)/span*100}%" title="${esc(title)}"></span>`:'';};
    const tasks=plan.tasks.filter(t=>t.start&&t.end&&t.start<=bounds.end&&t.end>=bounds.start||actual.works.get(t.id)?.records.some(r=>r.start<=bounds.end&&r.end>=bounds.start));
    timeline.innerHTML=`<div class="op-gantt-head"><span class="op-gantt-name">Obra · ${esc(mine.name)}</span><div class="op-gantt-timeline">${ticks.join('')}</div></div>`+tasks.map(task=>`<div class="op-gantt-row ${task.id===selected?'selected':''}" data-id="${esc(task.id)}"><button type="button" class="op-gantt-name" title="${esc(task.id+' · '+task.name)}">${esc(task.name)}</button><div class="op-gantt-timeline">${bar(task.start,task.end,'',task.name+' · Plan '+task.start+' a '+task.end)}${actual.works.get(task.id).records.map(record=>bar(record.start,record.end,'real'+(record.provisional?' provisional':''),number(record.quantity,task.unit)+' · '+record.start+' a '+record.end)).join('')}</div></div>`).join('')+'<div class="op-gantt-cursor"></div>';
    if(!tasks.length)timeline.innerHTML+='<p class="op-panel-note">No hay actividades del plan en este periodo.</p>';
    cursorDate.min=bounds.start;cursorDate.max=bounds.end;cursorRange.min=start;cursorRange.max=end;drawCursor();
  }
  timeline.onclick=e=>{const row=e.target.closest('.op-gantt-row');if(!row)return;selectWork(row.dataset.id);const strip=e.target.closest('.op-gantt-timeline');if(strip){const rect=strip.getBoundingClientRect(),bounds=limits();setDate(date(day(bounds.start)+Math.floor((e.clientX-rect.left)/rect.width*(day(bounds.end)-day(bounds.start)+1))));}};
  async function loadActual(){
    if(!plan||!snapshot)return;const until=snapshot.period.cutoff,key=mine.key+'|'+plan.start+'|'+until;if(key===actualKey)return;actualKey=key;const generation=++actualGeneration;actualRows=[];
    const specs=operationActualQueries(mine.value,plan.start,until);if(!specs.length){setDate(currentDate);return;}
    find('.op-plan-note').textContent='Consultando mediciones desde el inicio del plan…';
    try{
      const responses=[];for(let i=0;i<specs.length;i+=40)responses.push(...await query(specs.slice(i,i+40)));if(generation!==actualGeneration)return;
      const byId=new Map(responses.map(r=>[r.id,r]));for(const spec of specs){const r=byId.get(spec.id);if(!r?.ok||!r.result?.ok)throw Error(r?.error||r?.result?.mensaje||'Respuesta incompleta de topografía');actualRows.push(...r.result.datos||[]);}
      find('.op-plan-note').textContent=(plan.scenario||'Plan publicado')+' · Real: registros desde '+plan.start+' hasta '+until+'. Los periodos topográficos se incorporan al cerrar su fecha de medición.';renderGantt();setDate(currentDate);
    }catch(error){if(generation===actualGeneration){actualKey='';find('.op-plan-note').textContent='No se pudo consultar el real: '+error.message;sendActual();}}
  }
  function update(){
    snapshot=getData(mine.key);if(!snapshot)return;find('.op-cutoff').style.color=snapshot.stale?'#a04a19':'';find('.op-cutoff').textContent=(snapshot.stale?'DATOS SIN ACTUALIZAR · ':'')+'Corte: '+snapshot.period.cutoff;const values=snapshot.values||{};
    find('[data-metric="0"]').textContent=values.monthPlantActual||'—';find('[data-reference="0"]').textContent='Plan al día: '+(values.monthPlantPlanned||'—');
    weeklyWidget.update({mine,snapshot});loadDaily();
    chart?.destroy();chart=new Chart(find('.op-chart canvas'),{type:'line',data:structuredClone(snapshot.chart),options:{responsive:true,maintainAspectRatio:false,animation:false,layout:{padding:{top:54}},plugins:{legend:{position:'bottom'}},scales:{y:{beginAtZero:true,ticks:{font:{size:9}}},x:{ticks:{maxTicksLimit:12,font:{size:9}}}}}});
    const nextPeriod=snapshot.period.from+'|'+snapshot.period.to;if(nextPeriod!==periodKey){periodKey=nextPeriod;stop();currentDate=snapshot.period.cutoff<snapshot.period.from?snapshot.period.from:snapshot.period.cutoff;}if(!currentDate)currentDate=snapshot.period.cutoff;if(snapshot.stale)find('.op-view-status').textContent='Datos sin actualizar';renderGantt();setDate(currentDate);syncSelection();loadActual();size();
  }
  function changeMine(value){
    stop();dailyGeneration++;dailyItems=[];dailyActivity=[];plannedEntries=[];weeklyWidget.clear();mine=value;snapshot=null;chart?.destroy();chart=null;for(const el of root.querySelectorAll('[data-metric]'))el.textContent='—';for(const el of root.querySelectorAll('[data-reference]'))el.textContent='';plan=null;actualRows=[];actualKey='';actualGeneration++;selected=null;located=[];currentDate='';periodKey='';ready=false;timeline.replaceChildren();find('.op-plan-note').textContent='Esperando el plan publicado de '+mine.name+'…';find('.op-view-status').textContent='Cargando topografía…';
    try{localStorage.setItem('minecad-operation-mine',JSON.stringify(mine.key));}catch{}
    for(const button of root.querySelectorAll('[data-mine]'))button.setAttribute('aria-pressed',button.dataset.mine===mine.key);
    const viewer=new URL('../Underground/',location.href),zone=mine.key==='santa-maria'?'Santa-María':'Unificacion';session=crypto.randomUUID();viewer.searchParams.set('zone',zone);viewer.searchParams.set('dashboard','1');viewer.searchParams.set('session',session);frame.src=viewer.href;viewer.searchParams.delete('dashboard');viewer.searchParams.delete('session');find('[data-action=full]').href=viewer.href;update();
  }
  for(const button of root.querySelectorAll('[data-mine]'))button.onclick=()=>{if(button.dataset.mine!==mine.key)changeMine(DASHBOARD_MINES.find(m=>m.key===button.dataset.mine));};
  frame.onload=()=>send('hello');
  window.addEventListener('message',event=>{
    const m=event.data;if(event.source!==frame.contentWindow||event.origin!==location.origin||m?.channel!==CHANNEL||m.session!==session)return;
    if(m.type==='ready'){ready=true;send('label-size',{value:labelSize});send('active',{value:visible});send('date',{date:currentDate});sendActual();send('daily-activity',{date:snapshot?.period.cutoff||'',items:dailyItems});}
    if(m.type==='activity-located'&&m.date===snapshot?.period.cutoff){const count=m.located?.length||0,missing=m.missing||[];find('.op-view-status').textContent=dailyItems.length?count+' / '+dailyItems.length+' obras ubicadas · '+m.date+' · '+dailyActivity.length+' con avance'+(missing.length?' · '+missing.length+' sin línea semanal':''):'Sin obras del plan ni avances para '+m.date;find('.op-view-status').title=missing.map(r=>r.name+': '+r.reason).join('\n');}
    if(m.type==='plan'){plan=m.plan;actualKey='';if(!plan){find('.op-plan-note').textContent=m.status||'Esperando el plan publicado; la topografía sigue disponible.';}else{find('.op-plan-note').textContent=plan.scenario||'Plan publicado';renderGantt();loadActual();}syncSelection();}
    if(m.type==='selected'){if(m.kind==='work')selectWork(m.id);else{const item=equipment().find(e=>e.equipment===m.id),task=plan?.tasks.find(t=>operationKey(t.name)===operationKey(item?.location));if(task)selectWork(task.id);}}
    if(m.type==='equipment-located')located=m.located||[];
    if(m.type==='view-saved')find('.op-view-status').textContent='Encuadre guardado · '+m.mode;
  });
  find('[data-action=layout]').onclick=()=>{Object.assign(ratios,defaults);layout.removeAttribute('data-max');applyLayout();persist();renderGantt();};
  for(const b of root.querySelectorAll('[data-max]'))b.onclick=()=>{if(layout.dataset.max===b.dataset.max){layout.removeAttribute('data-max');b.setAttribute('aria-label','Maximizar '+({view:'visor',gantt:'Gantt',weekly:'tabla semanal'}[b.dataset.max]));}else{layout.dataset.max=b.dataset.max;b.setAttribute('aria-label','Restaurar distribución');}setTimeout(()=>{chart?.resize();renderGantt();},0);};
  for(const mode of ['planta','longitudinal','isometrico'])find('[data-action='+mode+']').onclick=()=>send('view',{mode});
  for(const action of ['reset'])find('[data-action='+action+']').onclick=()=>send(action);
  cursorDate.onchange=()=>{stop();setDate(cursorDate.value);};cursorRange.oninput=()=>{stop();setDate(date(Number(cursorRange.value)));};find('[data-action=scope]').onchange=()=>{stop();renderGantt();setDate(currentDate);};
  find('[data-action=play]').onclick=()=>{if(!plan)return;playing=!playing;carry=0;if(currentDate>=limits().end)setDate(limits().start);find('[data-action=play]').textContent=playing?'Pausar':'Reproducir';};
  function animate(timestamp){requestAnimationFrame(animate);if(visible&&playing){carry+=Math.min(.2,(timestamp-last)/1000)*Number(find('[data-action=speed]').value);if(carry>=1){const step=Math.floor(carry);carry-=step;setDate(date(Math.min(day(limits().end),day(currentDate)+step)));if(currentDate>=limits().end)stop();}}last=timestamp;}requestAnimationFrame(animate);
  window.addEventListener('resize',()=>{size();renderGantt();});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});applyLayout();
  return {show(){visible=true;root.hidden=false;size();if(!session)changeMine(mine);else{send('active',{value:true});update();chart?.resize();renderGantt();}},hide(){visible=false;stop();send('active',{value:false});root.hidden=true;},update(){actualKey='';if(visible)update();}};
}
