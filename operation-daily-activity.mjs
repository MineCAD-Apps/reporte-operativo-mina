import {weeklyMatchKeys,weeklyAliasKey,weeklyWorkKey} from './operation-weekly-table.mjs?v=50';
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
    item.matchKeys=[...new Set([...item.matchKeys,...weeklyMatchKeys(r.obra,mine)])];
  }
  const n=v=>Number(v).toLocaleString('es-MX',{maximumFractionDigits:2});
  return [...works.values()].map(item=>({...item,text:[item.metres?n(item.metres)+' m':'',item.tonnes?n(item.tonnes)+' t de tumbe':'',item.volume?n(item.volume)+' m³ de tumbe':''].filter(Boolean).join(' · ')}));
}

export function planOperationLabels(entries,activity,mine){
  const planned=[...new Map((entries||[]).filter(e=>Number(e.quantity)>0&&!/desborde/i.test(e.name)).map(e=>[weeklyWorkKey(e.name),e])).values()],used=new Set();
  const labels=planned.map(entry=>{
    let matches=activity.filter(item=>weeklyWorkKey(item.name)===weeklyWorkKey(entry.name));
    if(!matches.length)matches=activity.filter(item=>weeklyAliasKey(item.name,mine)===weeklyAliasKey(entry.name,mine));
    const ambiguous=planned.filter(p=>weeklyAliasKey(p.name,mine)===weeklyAliasKey(entry.name,mine)).length>1;
    const item=matches.length===1&&(!ambiguous||weeklyWorkKey(matches[0].name)===weeklyWorkKey(entry.name))?matches[0]:null;
    if(item)used.add(item);
    return {...(item||{}),name:entry.name,matchKeys:weeklyMatchKeys(entry.name,mine),hasAdvance:!!item,text:item?.text||'',planned:true};
  });
  return [...labels,...activity.filter(item=>!used.has(item)).map(item=>({...item,hasAdvance:true,planned:false}))];
}
