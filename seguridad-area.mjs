import {DashboardSnapshotClient} from './dashboard-snapshot-client.mjs';
import {renderSafety} from './seguridad-view.mjs';

export function mountSafetyArea(){
  const root=document.createElement('section');root.className='security-area';root.setAttribute('aria-label','Calendario e indicadores de seguridad');
  root.innerHTML=`<section class="card security-panel" aria-labelledby="securityTitle"><header class="section-title"><h2 id="securityTitle">Calendario de accidentes</h2><span class="scope-tag">Ambas minas</span></header><p id="safetyStatus" class="data-note">Consultando información de seguridad…</p><p id="safetyCalendarTitle" class="calendar-title">Calendario de seguridad</p><div class="calendar-weekdays"><span>D</span><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span></div><div id="safetyCalendarGrid" class="calendar-grid"></div><div class="calendar-legend"><span><i class="legend-box safe"></i>Sin accidentes</span><span><i class="legend-box warning"></i>A/B</span><span><i class="legend-box danger"></i>C</span><span><i class="legend-box fatal"></i>D</span><span><i class="legend-box transit"></i>T</span></div><h3>Días sin accidentes</h3><div class="safety-days">${['A','B','C','D','T'].map(type=>'<div><span>Tipo '+type+'</span><strong id="kpiSafety'+type+'">—</strong></div>').join('')}</div><h3>Indicadores de seguridad</h3><div class="safety-indices"><div><span>Frecuencia</span><strong id="kpiSafetyIF">—</strong></div><div><span>Gravedad</span><strong id="kpiSafetyIG">—</strong></div><div><span>Accidentabilidad</span><strong id="kpiSafetyIA">—</strong></div></div></section>`;
  document.querySelector('.source-status').before(root);
  document.querySelector('.area-intro .badge').textContent='Calendario e indicadores';
  document.getElementById('areaMetrics').closest('section').hidden=true;
  const client=new DashboardSnapshotClient();let last=null;
  return {async refresh(){
    try{
      const [response]=await client.call('loadOperationalQueries',[{id:'safety',action:'seguridad',params:{}}]);
      const data=response?.result?.datos;
      if(!response?.ok||response.result?.ok===false||!data||typeof data!=='object')throw Error(response?.error||'La publicación no contiene información de seguridad válida.');
      renderSafety(root,data);
      last={version:client.revision,generatedAt:client.snapshot.generatedAt,dataThrough:client.snapshot.generatedAt,indicators:{},records:[data]};
      return {state:'ready',data:last};
    }catch(error){
      if(!last)root.querySelector('#safetyStatus').textContent='Sin información de seguridad disponible.';
      return {state:last?'stale':'error',data:last,message:error.message};
    }
  }};
}
