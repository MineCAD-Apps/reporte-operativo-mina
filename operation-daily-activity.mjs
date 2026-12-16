import {weeklyWorkKey,weeklyAliasKey} from './operation-weekly-table.mjs?v=46';
import {operationKey} from './operation-data.mjs?v=42';
export function dailyOperationActivity(reports,cutoff,mine,density=null){
  const works=new Map(),seen=new Set();
  for(const r of reports||[]){
    if(r.fecha!==cutoff||/desborde/i.test([r.tipoTrabajo,r.detalleTrabajo,r.tipoObra].join(' ')))continue;
    const fingerprint=JSON.stringify(r);if(seen.has(fingerprint))continue;seen.add(fingerprint);
    const metres=Number(r.metrosLineales)>0?Number(r.metrosLineales):0,tumbe=operationKey(r.tipoTrabajo||r.tipoObra)==='tumbe'&&['m','min','mineral'].includes(operationKey(r.material));
    const tonnes=tumbe?(Number(r.tonelaje)>0?Number(r.tonelaje):Number(r.m3)>0&&density>0?Number(r.m3)*density:0):0,volume=tumbe&&!tonnes&&Number(r.m3)>0?Number(r.m3):0;
    if(!r.obra||!(metres||tonnes||volume))continue;
    const id=weeklyAliasKey(r.obra,mine);if(!works.has(id))works.set(id,{name:r.obra,date:cutoff,matchKeys:[],metres:0,tonnes:0,volume:0});
    const item=works.get(id);item.metres+=metres;item.tonnes+=tonnes;item.volume+=volume;
    item.matchKeys=[...new Set([...item.matchKeys,weeklyWorkKey(r.obra),id,...(id==='frente 1930-430'&&weeklyAliasKey('Frente 1930-435',mine)===id?['frente 1930-435']:[])])];
  }
  const n=v=>Number(v).toLocaleString('es-MX',{maximumFractionDigits:2});
  return [...works.values()].map(item=>({...item,text:[item.metres?n(item.metres)+' m':'',item.tonnes?n(item.tonnes)+' t de tumbe':'',item.volume?n(item.volume)+' m³ de tumbe':''].filter(Boolean).join(' · ')}));
}
