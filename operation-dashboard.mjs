import {mountOperationResources} from './operation-resources.mjs?v=sacos-67';
import {dailyOperationActivity,planOperationLabels} from './operation-daily-activity.mjs?v=50';
import {createWeeklyWidget} from './operation-weekly-widget.mjs?v=54';
import {DASHBOARD_MINES} from './dashboard-data.mjs?v=41';
import {operationKey,operationActualQueries,matchOperationActual,operationEquipment} from './operation-data.mjs?v=42';
const CHANNEL='minecad-operation-v1',LAYOUT='minecad-operation-layout-v3';
const read=key=>{try{return JSON.parse(localStorage.getItem(key));}catch{return null;}};
export function createOperationDashboard({root,getData,query}){
  root.innerHTML=`<div class="operation-toolbar"><div role="group" aria-label="Mina del operativo">${DASHBOARD_MINES.map(m=>`<button type="button" data-mine="${m.key}" aria-pressed="false">${m.name}</button>`).join('')}</div><div><button type="button" data-action="layout">Restablecer distribución</button><a data-action="full" target="_blank" rel="noopener">Abrir visor completo ↗</a></div></div>
  <div class="op-layout"><div class="op-upper"><section class="op-panel op-view"><header><strong>Visor de mina</strong><span class="op-view-status" role="status"></span><button type="button" data-action="planta">Planta</button><button type="button" data-action="longitudinal">Longitudinal</button><button type="button" data-action="isometrico">Isométrico</button><button type="button" data-action="reset">Restablecer vista</button><span class="op-label-size" role="group" aria-label="Tamaño de etiquetas de obras"><span>Texto</span><button type="button" data-action="text-smaller" aria-label="Reducir texto de etiquetas">−</button><button type="button" data-action="text-larger" aria-label="Aumentar texto de etiquetas">+</button></span><button type="button" data-max="view" aria-label="Maximizar visor">⛶</button></header><div class="op-frame-wrap"><iframe title="Visor operativo de mina" loading="lazy" referrerpolicy="same-origin"></iframe><p class="op-panel-note">Arrastrar con botón izquierdo: paneo · Rueda: zoom · Café: obra del plan · Verde: avance del día de corte · Arrastra una etiqueta para moverla</p></div><p class="op-topography-status" role="status"></p></section>
  <div class="op-separator" role="separator" tabindex="0" aria-label="Ancho del visor" aria-orientation="vertical" data-split="left"></div><div class="op-side"><section class="op-panel op-chart"><header><strong>Cumplimiento · mes</strong></header><div class="op-chart-wrap"><div class="op-chart-summary"><div><span>Enviado a planta · mes</span><strong data-metric="0">—</strong></div><small data-reference="0"></small><p class="op-cutoff data-note"></p></div><canvas aria-label="Plan y real de toneladas a planta"></canvas></div></section></div></div>
  <section class="op-resources" aria-label="Recursos de la mina"></section></div>`;
  const resources=mountOperationResources(root.querySelector('.op-resources'));
  const upper=root.querySelector('.op-upper'),side=root.querySelector('.op-side'),weekly=document.createElement('section');weekly.className='op-panel op-weekly';
  const middleDivider=document.createElement('div');middleDivider.className='op-separator';middleDivider.tabIndex=0;middleDivider.dataset.split='middle';middleDivider.setAttribute('role','separator');middleDivider.setAttribute('aria-label','Ancho de tabla semanal');middleDivider.setAttribute('aria-orientation','vertical');upper.insertBefore(weekly,side);upper.insertBefore(middleDivider,side);
  const weeklyWidget=createWeeklyWidget({root:weekly,query,onWeekChange:week=>{plannedEntries=week?.entries||[];syncDailyLabels();},onSelect:name=>{const candidates=plan?.tasks.filter(task=>operationKey(task.name)===operationKey(name))||[];if(candidates.length===1)selectWork(candidates[0].id);}});
  const find=s=>root.querySelector(s),layout=find('.op-layout'),frame=find('iframe');
  let labelSize=Math.max(6,Math.min(18,Number(read('minecad-operation-label-size-v1'))||8));
  let dailyItems=[],dailyActivity=[],plannedEntries=[],dailyGeneration=0;
  let mine=DASHBOARD_MINES.find(m=>m.key===read('minecad-operation-mine'))||DASHBOARD_MINES[0],visible=false,session='',plan=null,snapshot=null,actualRows=[],actualKey='',actualGeneration=0,currentDate='',selected=null,chart=null,ready=false;
  const defaults={left:52,middle:28},saved=read(LAYOUT),ratios={...defaults};for(const key of Object.keys(defaults))if(Number.isFinite(saved?.[key]))ratios[key]=Math.max(20,Math.min(80,saved[key]));
  ratios.left=Math.max(25,Math.min(72,ratios.left));ratios.middle=Math.max(16,Math.min(88-ratios.left,ratios.middle));
  function adjustSplit(key,delta,initial){
    if(key==='left'){const total=initial.left+initial.middle;ratios.left=Math.max(25,Math.min(total-16,initial.left+delta));ratios.middle=total-ratios.left;}
    else if(key==='middle')ratios.middle=Math.max(16,Math.min(88-initial.left,initial.middle+delta));
    else ratios[key]=Math.max(20,Math.min(80,initial[key]+delta));
    applyLayout();
  }
  function persist(){try{localStorage.setItem(LAYOUT,JSON.stringify(ratios));}catch{}}
  function applyLayout(){for(const [key,value] of Object.entries(ratios)){layout.style.setProperty('--'+key,value+'%');find('[data-split='+key+']').setAttribute('aria-valuenow',Math.round(value));}chart?.resize();}
  function size(){if(!visible)return;root.style.height=Math.max(640,innerHeight-(root.getBoundingClientRect().top+scrollY)-12)+'px';chart?.resize();}
  for(const divider of root.querySelectorAll('[data-split]')){
    const key=divider.dataset.split,vertical=key==='left'||key==='middle';divider.setAttribute('aria-valuemin','20');divider.setAttribute('aria-valuemax','80');let start=null;
    divider.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const rect=(vertical?find('.op-upper'):layout).getBoundingClientRect();start={pointer:e.pointerId,values:{...ratios},position:vertical?e.clientX:e.clientY,extent:vertical?rect.width:rect.height};divider.setPointerCapture(e.pointerId);root.classList.add('op-resizing');};
    divider.onpointermove=e=>{if(!start||start.pointer!==e.pointerId)return;adjustSplit(key,((vertical?e.clientX:e.clientY)-start.position)/start.extent*100,start.values);};
    const end=()=>{if(!start)return;start=null;root.classList.remove('op-resizing');persist();};divider.onpointerup=end;divider.onpointercancel=end;divider.onlostpointercapture=end;
    divider.onkeydown=e=>{const change=['ArrowRight','ArrowDown'].includes(e.key)?2:['ArrowLeft','ArrowUp'].includes(e.key)?-2:0;if(change){e.preventDefault();adjustSplit(key,change,{...ratios});persist();}};
  }
  function send(type,payload={}){if(frame.contentWindow&&session)frame.contentWindow.postMessage({channel:CHANNEL,session,type,...payload},location.origin);}
  function setLabelSize(value){
    labelSize=Math.max(6,Math.min(18,value));try{localStorage.setItem('minecad-operation-label-size-v1',JSON.stringify(labelSize));}catch{}
    find('[data-action=text-smaller]').disabled=labelSize<=6;find('[data-action=text-larger]').disabled=labelSize>=18;
    find('.op-label-size').title='Etiquetas: '+labelSize+' px';send('label-size',{value:labelSize});
  }
  find('[data-action=text-smaller]').onclick=()=>setLabelSize(labelSize-1);find('[data-action=text-larger]').onclick=()=>setLabelSize(labelSize+1);setLabelSize(labelSize);
  function currentActual(){const densityRows=(snapshot?.catalogs||[]).filter(c=>operationKey(c.tipoCatalogo)==='material'&&operationKey(c.nombre)==='mineral'&&Number(c.valor)>0),density=densityRows.find(c=>operationKey(c.mina)===operationKey(mine.value))||densityRows.find(c=>operationKey(c.mina)==='todas');return matchOperationActual(plan?.tasks||[],actualRows,currentDate,density?Number(density.valor):null,plan?.start);}
  function equipment(){return operationEquipment(snapshot?.equipment,snapshot?.movements,currentDate);}
  function setDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return;currentDate=value;send('date',{date:currentDate});sendActual();syncSelection();weeklyWidget.setDate(currentDate);}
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
  function syncSelection(){weeklyWidget.select(plan?.tasks.find(task=>task.id===selected)?.name||'');}
  function selectWork(id){selected=id;send('select',{id});syncSelection();}
  async function loadActual(){
    if(!plan||!snapshot)return;const until=snapshot.period.cutoff,key=mine.key+'|'+plan.start+'|'+until;if(key===actualKey)return;actualKey=key;const generation=++actualGeneration;actualRows=[];
    const specs=operationActualQueries(mine.value,plan.start,until);if(!specs.length){setDate(currentDate);return;}
    find('.op-topography-status').textContent='Consultando avances topográficos…';
    try{
      const responses=[];for(let i=0;i<specs.length;i+=40)responses.push(...await query(specs.slice(i,i+40)));if(generation!==actualGeneration)return;
      const byId=new Map(responses.map(r=>[r.id,r]));for(const spec of specs){const r=byId.get(spec.id);if(!r?.ok||!r.result?.ok)throw Error(r?.error||r?.result?.mensaje||'Respuesta incompleta de topografía');actualRows.push(...r.result.datos||[]);}
      find('.op-topography-status').textContent='Avances topográficos del '+plan.start+' al '+until;setDate(currentDate);
    }catch(error){if(generation===actualGeneration){actualKey='';find('.op-topography-status').textContent='No se pudo consultar el real: '+error.message;sendActual();}}
  }
  function update(){
    snapshot=getData(mine.key);if(!snapshot)return;find('.op-cutoff').style.color=snapshot.stale?'#a04a19':'';find('.op-cutoff').textContent=(snapshot.stale?'DATOS SIN ACTUALIZAR · ':'')+'Corte: '+snapshot.period.cutoff;const values=snapshot.values||{};
    find('[data-metric="0"]').textContent=values.monthPlantActual||'—';find('[data-reference="0"]').textContent='Plan al día: '+(values.monthPlantPlanned||'—');
    weeklyWidget.update({mine,snapshot});loadDaily();
    chart?.destroy();chart=new Chart(find('.op-chart canvas'),{type:'line',data:structuredClone(snapshot.chart),options:{responsive:true,maintainAspectRatio:false,animation:false,layout:{padding:{top:54}},plugins:{legend:{position:'bottom'}},scales:{y:{beginAtZero:true,ticks:{font:{size:9}}},x:{ticks:{maxTicksLimit:12,font:{size:9}}}}}});
    resources.update(snapshot,mine);setDate(snapshot.period.cutoff);if(snapshot.stale)find('.op-view-status').textContent='Datos sin actualizar';syncSelection();loadActual();size();
  }
  function changeMine(value){
    dailyGeneration++;dailyItems=[];dailyActivity=[];plannedEntries=[];weeklyWidget.clear();mine=value;snapshot=null;chart?.destroy();chart=null;for(const el of root.querySelectorAll('[data-metric]'))el.textContent='—';for(const el of root.querySelectorAll('[data-reference]'))el.textContent='';plan=null;actualRows=[];actualKey='';actualGeneration++;selected=null;currentDate='';ready=false;resources.update(null,mine);find('.op-topography-status').textContent='Esperando el plan publicado de '+mine.name+'…';find('.op-view-status').textContent='Cargando topografía…';
    try{localStorage.setItem('minecad-operation-mine',JSON.stringify(mine.key));}catch{}
    for(const button of root.querySelectorAll('[data-mine]'))button.setAttribute('aria-pressed',button.dataset.mine===mine.key);
    const viewer=new URL('../Underground/',location.href),zone=mine.key==='santa-maria'?'Santa-María':'Unificacion';session=crypto.randomUUID();viewer.searchParams.set('zone',zone);viewer.searchParams.set('dashboard','1');viewer.searchParams.set('session',session);frame.src=viewer.href;viewer.searchParams.delete('dashboard');viewer.searchParams.delete('session');const fullViewer=new URL('modulo.html?modulo=visualizador',location.href);fullViewer.searchParams.set('zone',zone);find('[data-action=full]').href=fullViewer.href;update();
  }
  for(const button of root.querySelectorAll('[data-mine]'))button.onclick=()=>{if(button.dataset.mine!==mine.key)changeMine(DASHBOARD_MINES.find(m=>m.key===button.dataset.mine));};
  frame.onload=()=>send('hello');
  window.addEventListener('message',event=>{
    const m=event.data;if(event.source!==frame.contentWindow||event.origin!==location.origin||m?.channel!==CHANNEL||m.session!==session)return;
    if(m.type==='ready'){ready=true;send('label-size',{value:labelSize});send('active',{value:visible});send('date',{date:currentDate});sendActual();send('daily-activity',{date:snapshot?.period.cutoff||'',items:dailyItems});}
    if(m.type==='activity-located'&&m.date===snapshot?.period.cutoff){const count=m.located?.length||0,missing=m.missing||[];find('.op-view-status').textContent=dailyItems.length?count+' / '+dailyItems.length+' obras ubicadas · '+m.date+' · '+dailyActivity.length+' con avance'+(missing.length?' · '+missing.length+' sin línea semanal':''):'Sin obras del plan ni avances para '+m.date;find('.op-view-status').title=missing.map(r=>r.name+': '+r.reason).join('\n');}
    if(m.type==='plan'){plan=m.plan;actualKey='';if(!plan){find('.op-topography-status').textContent=m.status||'Esperando el plan publicado; la topografía sigue disponible.';}else{find('.op-topography-status').textContent=plan.scenario||'Plan publicado';loadActual();}syncSelection();}
    if(m.type==='selected'){if(m.kind==='work')selectWork(m.id);else{const item=equipment().find(e=>e.equipment===m.id),task=plan?.tasks.find(t=>operationKey(t.name)===operationKey(item?.location));if(task)selectWork(task.id);}}
    if(m.type==='view-saved')find('.op-view-status').textContent='Encuadre guardado · '+m.mode;
  });
  find('[data-action=layout]').onclick=()=>{Object.assign(ratios,defaults);layout.removeAttribute('data-max');applyLayout();persist();};
  for(const b of root.querySelectorAll('[data-max]'))b.onclick=()=>{if(layout.dataset.max===b.dataset.max){layout.removeAttribute('data-max');b.setAttribute('aria-label','Maximizar '+({view:'visor',weekly:'tabla semanal'}[b.dataset.max]));}else{layout.dataset.max=b.dataset.max;b.setAttribute('aria-label','Restaurar distribución');}setTimeout(()=>{chart?.resize();},0);};
  for(const mode of ['planta','longitudinal','isometrico'])find('[data-action='+mode+']').onclick=()=>send('view',{mode});
  for(const action of ['reset'])find('[data-action='+action+']').onclick=()=>send(action);
  window.addEventListener('resize',()=>{size();});applyLayout();
  return {show(){visible=true;root.hidden=false;size();if(!session)changeMine(mine);else{send('active',{value:true});update();chart?.resize();}},hide(){visible=false;send('active',{value:false});root.hidden=true;},update(){actualKey='';if(visible)update();}};
}
