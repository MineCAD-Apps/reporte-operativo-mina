import {operationKey} from './operation-data.mjs?v=42';
import {mountInventory} from './operation-inventory.mjs?v=cajas-66';
const numeric=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null;
const stopeName=value=>operationKey(value).replace(/[^a-z0-9]/g,'').startsWith('stopemate');

export function operationResources(snapshot){
  const period=snapshot?.period,cutoff=period?.cutoff||'';
  const rows=(snapshot?.stope||[]).filter(row=>row.fecha&&row.fecha>=period?.from&&row.fecha<=cutoff);
  const sum=field=>{const values=rows.map(field),valid=values.filter(value=>value!==null);return {value:valid.length?valid.reduce((a,b)=>a+b,0):null,partial:valid.length>0&&valid.length<rows.length};};
  const metres=sum(row=>numeric(row.metrosTurno)??numeric(row.metrosDia));
  const hours=sum(row=>numeric(row.horasTrabajadas));
  const states=(snapshot?.equipment||[]).filter(row=>stopeName(row.equipo)&&row.fecha&&row.fecha<=cutoff&&(row.estadoTecnico||row.estado));
  const latestDate=states.map(row=>row.fecha).sort().at(-1)||null;
  const latest=states.filter(row=>row.fecha===latestDate),labels=[...new Map(latest.map(row=>[operationKey(row.estadoTecnico||row.estado),String(row.estadoTecnico||row.estado)])).values()];
  const state=labels.length===1?labels[0]:labels.length>1?'Estados distintos reportados':'Sin registro';
  const stock=snapshot?.stock;
  const stockValue=stock?.fecha&&stock.fecha<=cutoff?numeric(stock.stockPatioTon):null;
  return {metres,hours,state,stateDate:latestDate,stock:stockValue,stockDate:stockValue!==null?stock.fecha:null,from:period?.from||'',cutoff,stale:!!snapshot?.stale};
}

const formatted=(value,unit)=>value===null?'—':value.toLocaleString('es-MX',{maximumFractionDigits:1})+(unit?' '+unit:'');
export function mountOperationResources(root){
  root.innerHTML=`<article class="op-resource-card" aria-labelledby="resourceStope"><h3 id="resourceStope">Stope-mate</h3><div class="op-stope-fields"><div><span>Estado</span><strong data-resource="stope-state">Sin registro</strong></div><div><span>Metros barrenados</span><strong data-resource="stope-metres">—</strong></div><div><span>Horas trabajadas</span><strong data-resource="stope-hours">—</strong></div></div><p data-resource="stope-period"></p><p data-resource="stope-note"></p></article>
  <article class="op-resource-card" aria-labelledby="resourceStock"><h3 id="resourceStock">Inventario de mineral en patio</h3><strong class="op-resource-value" data-resource="stock">—</strong><p data-resource="stock-note">Sin medición registrada.</p></article>
  <article class="op-resource-card" aria-labelledby="resourceExplosives"><h3 id="resourceExplosives">Existencia de explosivos en polvorín</h3><strong class="op-resource-value">—</strong><p>Inventario pendiente de conexión.</p><small>Existencias por tipo de explosivo y unidad.</small></article>
  <article class="op-resource-card" aria-labelledby="resourceAttendance"><h3 id="resourceAttendance">Asistencia de personal en mina</h3><strong class="op-resource-value">—</strong><p>Asistencia por mina pendiente de conexión.</p><small>Personal presente y programado al corte.</small></article>`;
  const inventory=mountInventory(root.querySelector('[aria-labelledby="resourceExplosives"]'));
  const write=(name,value)=>{root.querySelector('[data-resource="'+name+'"]').textContent=value;};
  return {update(snapshot,mine){
    const data=operationResources(snapshot);
    root.setAttribute('aria-label','Recursos de '+mine.name);root.dataset.stale=String(data.stale);
    root.querySelector('[aria-labelledby="resourceStope"]').hidden=mine.key!=='santa-maria';
    root.style.setProperty('--resource-columns',mine.key==='santa-maria'?'4':'3');
    inventory.update(snapshot,mine);
    write('stope-state',data.state);write('stope-metres',formatted(data.metres.value,'m'));write('stope-hours',formatted(data.hours.value,'h'));
    write('stope-period',data.from?'Del '+data.from+' al '+data.cutoff:'Esperando datos de '+mine.name+'.');
    const notes=[];
    if(data.stateDate)notes.push('Estado registrado: '+data.stateDate);
    if(data.hours.value===null)notes.push('Sin registro de horas');
    if(data.metres.partial||data.hours.partial)notes.push('Acumulado parcial: hay registros incompletos');
    if(data.stale)notes.push('Datos sin actualizar');
    write('stope-note',notes.join(' · '));
    write('stock',formatted(data.stock,'t'));
    write('stock-note',data.stockDate?'Última medición de Geología: '+data.stockDate+(data.stale?' · Datos sin actualizar':''):'Sin medición registrada al corte.');
  }};
}
