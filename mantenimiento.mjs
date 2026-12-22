import {loadSnapshot} from './datos-area.mjs?v=84';
import {buildFleet, localEquipment, equipmentIcon, equipmentState, dailyHistory, serviceStatus, todayLocal} from './mantenimiento-model.mjs';
import {maintenanceActions} from './mantenimiento-form.mjs';
import {mountEquipmentTimes} from './mantenimiento-tiempos.mjs?v=84';

const names = {available:'Disponible', unavailable:'Fuera de servicio', unknown:'Sin estado registrado', mixed:'Día con ambos estados'};
const places = [['santa-maria','Mina Santa María'], ['unificacion','Mina Unificación'], ['taller-central','Taller Central']];
const el = (tag, text = '', className = '') => { const node = document.createElement(tag); node.textContent = text; if (className) node.className = className; return node; };
const number = value => value == null ? 'Sin lectura registrada' : `${value.toLocaleString('es-MX', {maximumFractionDigits:1})} h`;
const dateLabel = value => value ? new Date(`${value}T12:00:00`).toLocaleDateString('es-MX', {day:'numeric',month:'short',year:'numeric'}) : 'Sin fecha';
function status(state) { return el('span', names[state], `equipment-status ${state}`); }
function table(headers, rows, empty) {
  const wrap = el('div', '', 'maintenance-table'); wrap.tabIndex = 0;
  const table = el('table'), head = el('thead'), heading = el('tr'), body = el('tbody');
  for (const title of headers) { const th = el('th', title); th.scope = 'col'; heading.append(th); }
  head.append(heading);
  for (const values of rows) { const row = el('tr'); for (const value of values) { const cell = el('td'); if (value instanceof Node) cell.append(value); else cell.textContent = value; row.append(cell); } body.append(row); }
  if (!rows.length) { const row = el('tr'), cell = el('td', empty, 'empty-cell'); cell.colSpan = headers.length; row.append(cell); body.append(row); }
  table.append(head, body); wrap.append(table); return wrap;
}

export function mountMaintenance({onUpdate} = {}) {
  const board = el('section', '', 'maintenance-board'); board.setAttribute('aria-labelledby','fleetTitle');
  const heading = el('div', '', 'section-heading'); const title = el('h2','Equipos por ubicación'); title.id='fleetTitle';
  heading.append(title, el('span','Selecciona un equipo para consultar su ficha'));
  const note = el('p', '', 'fleet-source-note'); note.setAttribute('role','status');
  const legend = el('div', '', 'fleet-legend'); legend.append(status('available'), status('unavailable'), status('unknown'));
  const columns = el('div', '', 'fleet-columns'); const unresolved = el('div');
  const saveNotice=el('p','','maintenance-save-notice');saveNotice.setAttribute('role','status');
  board.append(heading, legend, note, saveNotice, columns, unresolved);
  const times=mountEquipmentTimes(board);
  document.querySelector('.area-intro .badge').textContent = 'Equipos y servicios';

  const dialog = document.createElement('dialog'); dialog.className = 'equipment-dialog';
  dialog.setAttribute('aria-labelledby','equipmentDialogTitle');
  dialog.innerHTML = '<div class="equipment-dialog-header"><div><p class="eyebrow">Ficha del equipo</p><h2 id="equipmentDialogTitle"></h2></div><button type="button" class="dialog-close" aria-label="Cerrar ficha del equipo">Cerrar ×</button></div><div class="equipment-dialog-content"></div>';
  document.body.append(dialog);
  dialog.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>document.body.classList.remove('equipment-dialog-open'));
  dialog.addEventListener('click',event=>{const box=dialog.getBoundingClientRect();if(event.target===dialog&&(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom))dialog.close();});
  let active = null, month = todayLocal().slice(0,7), sourceText = '', fleet = [], localCatalogPromise, maintenanceSnapshot;

  function renderDialog() {
    const equipment = active;
    dialog.querySelector('h2').textContent = equipment.nombre;
    const content = dialog.querySelector('.equipment-dialog-content'); content.replaceChildren();
    const intro = el('div', '', 'equipment-overview');
    const image = el('img'); image.src=`iconos/${equipmentIcon(equipment.familia)}.svg`; image.alt='';
    const info = el('div');
    info.append(status(equipment.state),el('p',`Mina de origen: ${equipment.mina || 'Sin registrar'} · Ubicación: ${places.find(([id])=>id===equipment.location)?.[1] || 'Sin confirmar'}${equipment.locationConfirmed ? '' : ' (según asignación del catálogo)'}`));
    if(equipment.state==='unavailable')info.append(el('p',`Motivo: ${equipment.motivo || 'Pendiente de registrar'}`, 'equipment-reason'));
    intro.append(image,info); content.append(intro,el('p',sourceText,'fleet-source-note'));
    if(saveNotice.textContent)content.append(el('p',saveNotice.textContent,'maintenance-save-notice'));
    const reading = el('div', '', 'hourmeter'); reading.append(el('span','Último horómetro registrado'),el('strong',number(equipment.horometro)),el('small',equipment.fechaHorometro ? `Lectura del ${dateLabel(equipment.fechaHorometro)}` : 'Fecha de lectura sin registrar'));
    content.append(reading);
    if(maintenanceSnapshot?.data?.readOnlyImport){
      if(equipment.observacionReporte)content.append(el('p','Observación general: '+equipment.observacionReporte,'fleet-source-note'));
      for(const note of equipment.notasSinFecha||[])content.append(el('p','Nota sin fecha: '+note.texto,'fleet-source-note'));
      content.append(el('p','Consulta del reporte de Mantenimiento. Este corte no contiene horómetros ni un programa preventivo confirmado.','fleet-source-note'));
    }else content.append(maintenanceActions({equipment,revision:maintenanceSnapshot?.data?.version,onSaved:async response=>{
      if(response?.ok)saveNotice.textContent=response.published===false?'Registro guardado. Publicación pendiente; no es necesario volver a guardarlo.':'Último registro guardado y publicación actualizada.';
      await onUpdate?.();
    }}));

    const history = el('section'); const controls = el('div','','calendar-controls');
    const previous = el('button','← Mes anterior'), next = el('button','Mes siguiente →'); previous.type=next.type='button';
    const monthDate = new Date(`${month}-01T12:00:00`);
    const heading = el('h3',monthDate.toLocaleDateString('es-MX',{month:'long',year:'numeric'})); heading.id='historyMonthTitle'; heading.tabIndex=-1;
    const move = delta => {
      const form=dialog.querySelector('.maintenance-form');
      if(form){form.querySelector('.maintenance-form-message').textContent='Cierra el formulario antes de cambiar de mes para conservar la captura.';return;}
      month=todayLocal(new Date(monthDate.getFullYear(),monthDate.getMonth()+delta,1,12)).slice(0,7);renderDialog();dialog.querySelector('#historyMonthTitle').focus();
    };
    previous.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
    controls.append(previous,heading,next); history.append(el('h3','Historial de disponibilidad'),controls);
    const days = dailyHistory(equipment.historial,month), count = new Date(monthDate.getFullYear(),monthDate.getMonth()+1,0).getDate();
    const summary = el('div','','history-summary');
    for(const [key,label] of [['available','Días disponibles registrados'],['unavailable','Días fuera de servicio registrados'],['mixed','Días con ambos estados'],['unknown','Días sin estado confirmado']]){
      const total=key==='unknown'?count-[...days.values()].filter(d=>d.state!=='unknown').length:[...days.values()].filter(d=>d.state===key).length;
      const card=el('div');card.append(el('strong',String(total)),el('span',label));summary.append(card);
    }
    history.append(summary,el('p','Solo se cuentan los días con registros. Un día sin información no se considera disponible. Los días con cambios de estado se muestran en ámbar.','fleet-source-note'));
    const calendar=el('div','','availability-calendar');calendar.setAttribute('aria-label','Calendario de disponibilidad');
    for(const weekday of ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'])calendar.append(el('span',weekday,'weekday'));
    for(let i=0;i<monthDate.getDay();i++)calendar.append(el('span'));
    for(let day=1;day<=count;day++){
      const key=`${month}-${String(day).padStart(2,'0')}`, info=days.get(key), state=info?.state || 'unknown';
      const cell=el('div',String(day),`calendar-day ${state}`);
      const reason=(info?.entries||[]).map(e=>e.motivoNoOperacion||e.motivo||e.intervencion||'').filter(Boolean).join('; ');
      cell.title=`${dateLabel(key)}: ${names[state]}${reason ? '. '+reason : ''}`;cell.setAttribute('aria-label',cell.title);calendar.append(cell);
    }
    history.append(calendar);
    const entries=equipment.historial.filter(e=>e.fecha.startsWith(month)).slice().sort((a,b)=>b.fecha.localeCompare(a.fecha));
    history.append(table(['Fecha','Estado','Motivo / intervención','Ubicación','Horómetro'],entries.map(entry=>[
      dateLabel(entry.fecha),status(equipmentState(entry.estadoTecnico||entry.estado)),[entry.motivoNoOperacion||entry.motivo,entry.intervencion].filter(Boolean).join(' · ')||'Sin detalle registrado',entry.ubicacionActual||'Sin registrar',number(entry.horometro)
    ]),'No hay registros de disponibilidad o intervenciones para este mes.'));
    content.append(history);

    const services=el('section');services.append(el('h3','Programa de mantenimiento preventivo'),el('p','Servicios por fecha u horómetro; se atiende la primera condición que se alcance. La evaluación por horas usa la última lectura registrada.','fleet-source-note'));
    const order={overdue:0,due:1,planned:2,unknown:3,done:4};
    const serviceRows=equipment.servicios.map(service=>({service,state:serviceStatus(service,equipment.horometro)})).sort((a,b)=>order[a.state.key]-order[b.state.key]||String(a.service.fechaProgramada||'9999').localeCompare(String(b.service.fechaProgramada||'9999')));
    services.append(table(['Servicio','Programado para','Horómetro objetivo','Estado','Realización'],serviceRows.map(({service,state})=>[
      service.nombre,service.fechaProgramada?dateLabel(service.fechaProgramada):'Por horómetro / sin fecha',service.horometroProgramado==null?'Sin objetivo por horas':number(service.horometroProgramado),el('span',state.label,`service-status ${state.key}`),service.fechaRealizada?`${dateLabel(service.fechaRealizada)}${service.horometroRealizado!=null?' · '+number(service.horometroRealizado):''}`:'Pendiente'
    ]),'Este equipo todavía no tiene servicios preventivos registrados.'));
    content.append(services);
  }

  function openEquipment(equipment){active=equipment;month=todayLocal().slice(0,7);renderDialog();dialog.showModal();document.body.classList.add('equipment-dialog-open');}
  function equipmentCard(equipment){
    const card=el('button','','equipment-card');card.type='button';card.dataset.equipmentId=equipment.equipoId;
    const icon=el('img');icon.src=`iconos/${equipmentIcon(equipment.familia)}.svg`;icon.alt='';
    icon.title=equipment.familia||'Tipo sin registrar';
    const info=el('span','','equipment-card-copy'); info.append(el('strong',equipment.nombre),status(equipment.state));
    if(equipment.state==='unavailable')info.append(el('span',`Motivo: ${equipment.motivo||'Pendiente de registrar'}`,'equipment-reason'));
    if(!equipment.locationConfirmed)info.append(el('small','Ubicación física sin confirmar'));
    card.append(icon,info,el('span','›','equipment-card-action'));card.addEventListener('click',()=>openEquipment(equipment));return card;
  }

  async function refresh(maintenance){
    maintenanceSnapshot=maintenance;
    const catalog=maintenance.data?.catalog?{state:'ready',data:{records:maintenance.data.catalog,version:maintenance.data.version}}:await loadSnapshot('equipos');let equipment=catalog.data?.records||[],isLocal=false;
    if(catalog.state==='unconfigured'){
      localCatalogPromise ||= fetch('catalogos.json',{cache:'no-store'}).then(response=>{if(!response.ok)throw Error('Sin catálogo de referencia');return response.json();}).then(localEquipment).catch(()=>[]);
      equipment=await localCatalogPromise;isLocal=true;
    }
    fleet=buildFleet(equipment,maintenance.data?.records||[]);
    void times.refresh(fleet,maintenance.data);
    const unmatched=(maintenance.data?.records||[]).filter(row=>!equipment.some(e=>e.equipoId===row.equipoId)).length;
    sourceText=[maintenance.data?.readOnlyImport?`Reporte de Mantenimiento: ${maintenance.data.filename}. Estados diarios hasta ${maintenance.data.dataThrough.slice(0,10)}. Disponible no equivale a horas trabajadas. Las notas sin fecha se conservan como observaciones.`:isLocal?'Equipos del catálogo local de referencia. La columna indica la asignación de mina; falta confirmar la ubicación física.':catalog.data?`Catálogo de equipos: versión ${catalog.data.version}.`:'El catálogo compartido de equipos no está disponible.',
      catalog.state==='stale'?'El catálogo no pudo actualizarse. Se conserva la última consulta válida.':'',maintenance.data?`Mantenimiento: versión ${maintenance.data.version}.`:'Disponibilidad, historial y servicios pendientes de conexión.',maintenance.state==='stale'?'Los datos de mantenimiento no pudieron actualizarse.':'',unmatched?`${unmatched} ficha(s) sin correspondencia en el catálogo de equipos.`:''].filter(Boolean).join(' ');
    note.textContent=sourceText;columns.replaceChildren();unresolved.replaceChildren();
    for(const [key,name] of places){
      const column=el('section','','fleet-column');column.setAttribute('aria-label',name);
      const equipment=fleet.filter(row=>row.location===key);const heading=el('div','','fleet-column-heading');heading.append(el('h3',name),el('span',String(equipment.length)));
      column.append(heading);for(const row of equipment)column.append(equipmentCard(row));
      if(!equipment.length)column.append(el('p',key==='taller-central'?'No hay equipos registrados en Taller Central.':'No hay equipos registrados en esta ubicación.','fleet-empty'));
      columns.append(column);
    }
    const missing=fleet.filter(e=>!e.location);
    if(missing.length){const details=el('details','','fleet-unresolved');details.append(el('summary',`${missing.length} equipo(s) pendientes de ubicación`));for(const row of missing)details.append(equipmentCard(row));unresolved.append(details);}
    if(active&&dialog.open){const latest=fleet.find(e=>e.equipoId===active.equipoId);if(latest){active=latest;renderDialog();}else dialog.close();}
  }
  return {refresh};
}
