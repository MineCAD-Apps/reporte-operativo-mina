import {DashboardSnapshotClient} from './dashboard-snapshot-client.mjs';
import {todayLocal,locationKey} from './mantenimiento-model.mjs';
import {monthlyEquipmentTimes,timeCategories} from './mantenimiento-tiempos-model.mjs';
import {renderMechanicalAvailability} from './mantenimiento-disponibilidad.mjs?v=84';
const el=(tag,text='',className='')=>{const n=document.createElement(tag);n.textContent=text;n.className=className;return n;};
const fmt=n=>n.toLocaleString('es-MX',{maximumFractionDigits:1});

export function mountEquipmentTimes(board){
  document.body.classList.add('maintenance-page');
  const workspace=el('div','','maintenance-workspace'),separator=el('div','','maintenance-divider'),panel=el('section','','equipment-times');
  panel.setAttribute('aria-labelledby','equipmentTimesTitle');separator.tabIndex=0;
  for(const [key,value] of Object.entries({role:'separator','aria-label':'Ajustar ancho del listado de equipos','aria-orientation':'vertical','aria-valuemin':'35','aria-valuemax':'80','aria-controls':'maintenanceFleetPane equipmentTimesPane'}))separator.setAttribute(key,value);
  board.id='maintenanceFleetPane';panel.id='equipmentTimesPane';
  let ratio=2/3;try{const saved=Number(localStorage.getItem('minecad.maintenance.split'));if(saved>=.35&&saved<=.8)ratio=saved;}catch{}
  function resize(value,save=false){ratio=Math.max(.35,Math.min(.8,value));workspace.style.setProperty('--fleet-share',`${ratio*100}%`);separator.setAttribute('aria-valuenow',String(Math.round(ratio*100)));separator.setAttribute('aria-valuetext',`${Math.round(ratio*100)} % para el listado`);if(save)try{localStorage.setItem('minecad.maintenance.split',String(ratio));}catch{}}
  resize(ratio);
  let dragging=false;
  separator.addEventListener('pointerdown',e=>{if(e.button!==0)return;dragging=true;separator.setPointerCapture(e.pointerId);e.preventDefault();});
  separator.addEventListener('pointermove',e=>{if(dragging){const rect=workspace.getBoundingClientRect();resize((e.clientX-rect.left)/(rect.width-12));}});
  const finish=()=>{if(dragging){dragging=false;resize(ratio,true);}};
  separator.addEventListener('pointerup',finish);separator.addEventListener('pointercancel',finish);separator.addEventListener('lostpointercapture',finish);
  separator.addEventListener('keydown',e=>{const value=e.key==='ArrowLeft'?ratio-.025:e.key==='ArrowRight'?ratio+.025:e.key==='Home'?.35:e.key==='End'?.8:null;if(value!==null){e.preventDefault();resize(value,true);}});
  const title=el('h2','Distribución del tiempo');title.id='equipmentTimesTitle';
  const controls=el('label','Acumulado mensual','equipment-times-month'),input=el('input');input.type='month';input.value=todayLocal().slice(0,7);input.setAttribute('aria-label','Mes del acumulado de equipos');controls.append(input);
  const legend=el('div','','equipment-times-legend');for(const [,label,key] of [...timeCategories,['','Sin clasificar','unclassified']]){const item=el('span',label);item.prepend(el('i','',key));legend.append(item);}
  const note=el('p','Consultando horas registradas…','fleet-source-note');note.setAttribute('role','status');
  const view=el('label','Indicador','equipment-times-month'),select=el('select');select.setAttribute('aria-label','Tipo de gráfica de equipos');
  for(const [value,label]of [['mechanical','Disponibilidad mecánica'],['hours','Utilización horaria']]){const option=el('option',label);option.value=value;select.append(option);}select.value='hours';view.append(select);
  const chart=el('div','','equipment-times-chart');
  panel.append(el('p','MANTENIMIENTO · EQUIPOS','eyebrow'),title,controls,view,el('p','Por tipo de equipo; dentro de cada tipo, mayor a menor por horas trabajadas','equipment-times-order'),legend,note,chart);
  workspace.append(board,separator,panel);document.querySelector('.source-status').before(workspace);
  const client=new DashboardSnapshotClient();let fleet=[],snapshot=null,generation=0,reported=null,selected=false;
  function render(){
    if(select.value==='mechanical'&&reported){title.textContent='Disponibilidad mecánica';panel.querySelector('.equipment-times-order').textContent='Por tipo de equipo; dentro de cada tipo, mayor a menor por días disponibles';renderMechanicalAvailability(chart,note,legend,fleet,reported,input.value,todayLocal());return;}
    title.textContent='Distribución del tiempo';panel.querySelector('.equipment-times-order').textContent='Por tipo de equipo; dentro de cada tipo, mayor a menor por horas trabajadas';
    legend.replaceChildren();for(const [,label,key]of [...timeCategories,['','Sin clasificar','unclassified']]){const item=el('span',label);item.prepend(el('i','',key));legend.append(item);}
    chart.replaceChildren();if(!snapshot)return;
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.value)){note.textContent='Selecciona un mes válido.';return;}
    const result=monthlyEquipmentTimes(fleet,snapshot,input.value,todayLocal());
    const cuts=[...new Set(result.rows.filter(r=>r.base).map(r=>r.cutoff))].sort();
    note.textContent=`Porcentajes sobre tiempo calendario: 24 h por día, desde el inicio del mes hasta el corte${cuts.length?` (${cuts.join(' / ')})`:''}. El gris indica horas sin clasificar; los datos pendientes no se consideran cero.${result.unmatched?` ${result.unmatched} registro(s) sin equipo correspondiente en el catálogo actual.`:''}`;
    const groups=new Map();
    for(const [key,name] of [['santa-maria','Santa María'],['unificacion','Unificación/Hallazgo']]){
      const group=el('section','','equipment-time-group');group.dataset.mine=key;
      const heading=el('h3',name);heading.id=`equipmentTimes-${key}`;group.setAttribute('aria-labelledby',heading.id);
      const rows=el('div','','equipment-time-rows');group.append(heading,rows);groups.set(key,rows);chart.append(group);
    }
    for(const row of result.rows){
      const group=groups.get(locationKey(row.mina));if(!group)continue;
      const item=el('article','','equipment-time-row');item.dataset.equipmentId=row.equipoId;
      const heading=el('strong',row.nombre,'equipment-time-heading');heading.title=row.nombre;item.append(heading);
      const bar=el('div','','equipment-time-bar');bar.setAttribute('role','img');const labels=[];
      row.hours.forEach((n,i)=>{const [,label,key]=timeCategories[i],pct=row.percentages[i];labels.push(`${label}: ${n===null?'sin registro':`${fmt(n)} h${pct===null?'':` (${fmt(pct)} %)`}`}`);
        if(pct>0){const segment=el('span','',key);segment.style.width=`${pct}%`;segment.title=labels.at(-1);bar.append(segment);}
      });
      if(row.conflict){bar.classList.add('time-conflict');bar.title='Revisar horas registradas';}
      else if(!row.records||!row.base){bar.classList.add('unclassified');bar.title='Sin registros del mes';}
      else if(row.unclassified){const gap=el('span','','unclassified');gap.style.width=`${row.unclassified/row.base*100}%`;gap.title=`Sin clasificar: ${fmt(row.unclassified)} h`;bar.append(gap);}
      bar.setAttribute('aria-label',`${row.nombre}. ${labels.join('. ')}.${row.conflict?' Inconsistencia: revisar los registros.':` Sin clasificar: ${fmt(row.unclassified??0)} h.`}`);
      item.append(bar);group.append(item);
    }
    for(const group of groups.values())if(!group.children.length)group.append(el('p','No hay equipos en el catálogo para esta mina.','fleet-source-note'));
  }
  input.addEventListener('change',render);
  select.addEventListener('change',()=>{selected=true;render();});
  return {async refresh(nextFleet,report){fleet=nextFleet;reported=report?.availability?report:null;select.querySelector('[value="mechanical"]').disabled=!reported;if(reported&&!selected)select.value='mechanical';if(reported)render();const current=++generation;try{await client.load();if(current!==generation)return;snapshot=client.snapshot;render();}catch{if(current!==generation)return;snapshot=null;if(select.value==='mechanical'&&reported){render();return;}chart.replaceChildren();note.textContent='No se pudieron actualizar las horas. Vuelve a pulsar Actualizar para consultar el acumulado mensual.';}}};
}
