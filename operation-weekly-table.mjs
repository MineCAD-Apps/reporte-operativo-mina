import {operationKey} from './operation-data.mjs?v=42';
export const weeklyWorkKey=value=>operationKey(value).replace(/^fte\.?\s+/,'frente ').replace(/\s*[-–—]\s*/g,'-');
// Explicit, mine-specific equivalences confirmed by operations. Exact matches take priority.
const aliases={
  'santa maria':[['Frente 1930-430','Frente 1930-435']],
  unificacion:[
    ['Rampa Negativa General','RMP.(-) GENERAL'],
    ['Rampa Positiva-UH-1770-145','RMP. (+) UH-1770-145'],
    ['Rampa By-Pass-UH-1780-320','FRENTE BY PASS 250'],
    ['By-Pass 326 (Hallazgo)','BY-PASS-UH-1845-326'],
    ['C/pozo-UH-1772-118','C/P VENT. UH-1772-118']
  ]
};
export function weeklyMatchKeys(value,mine){
  const key=weeklyWorkKey(value),mineKey=operationKey(mine).replace(/[-_]/g,' '),groups=aliases[mineKey==='unificacion/hallazgo'?'unificacion':mineKey]||[];
  return groups.map(group=>group.map(weeklyWorkKey)).find(group=>group.includes(key))||[key];
}
export const weeklyAliasKey=(value,mine)=>weeklyMatchKeys(value,mine)[0];
const unit=value=>['t','ton','toneladas'].includes(operationKey(value))?'t':operationKey(value)||'m';
const material=value=>['m','min','mineral'].includes(operationKey(value))?'M':['t','tepe','tepetate'].includes(operationKey(value))?'T':'';
const valid=value=>value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value));

// Plan: whole published week. Real: daily Mine reports through the stated cutoff.
// Aggregate adherence follows the agreed global rule, capped at 100%.
export function weeklyOperationTable(week,reports,cutoff,{metadata=[],density=null,reportedDays=[],available=true,mine=''}={}){
  const grouped=new Map(),unmatched=[],ambiguous=[];
  for(const entry of week.entries||[]){
    if(valid(entry.quantity)?Number(entry.quantity)<0:entry.quantity!==null&&entry.quantity!==undefined&&entry.quantity!=='')continue;
    const u=unit(entry.unit),id=String(entry.id||operationKey(entry.name))+'|'+u;
    if(!grouped.has(id))grouped.set(id,{id,name:entry.name,unit:u,plan:null,real:0,material:material(entry.material),materials:new Set(),hasReal:false,unplanned:false});
    if(valid(entry.quantity))grouped.get(id).plan=(grouped.get(id).plan||0)+Number(entry.quantity);else grouped.get(id).unplanned=true;
  }
  const effective=cutoff<week.end?cutoff:week.end,hasReports=reports.some(r=>r.fecha>=week.start&&r.fecha<=effective)||reportedDays.some(d=>d>=week.start&&d<=effective),seen=new Set();
  for(const report of reports){
    if(!report.fecha||report.fecha<week.start||report.fecha>effective)continue;
    const fingerprint=JSON.stringify(report);if(seen.has(fingerprint))continue;seen.add(fingerprint);
    if(/desborde/i.test([report.tipoTrabajo,report.detalleTrabajo,report.tipoObra].join(' ')))continue;
    let quantity=null,u='m';
    if(valid(report.metrosLineales)&&Number(report.metrosLineales)>0)quantity=Number(report.metrosLineales);
    else if(operationKey(report.tipoTrabajo||report.tipoObra)==='tumbe'&&material(report.material)==='M'){
      u='t';if(valid(report.tonelaje))quantity=Number(report.tonelaje);else if(valid(report.m3)&&density>0)quantity=Number(report.m3)*density;
    }
    if(quantity===null||quantity<=0)continue;
    const candidates=[...grouped.values()].filter(row=>row.unit===u);
    let matches=candidates.filter(row=>weeklyWorkKey(row.name)===weeklyWorkKey(report.obra));
    if(!matches.length)matches=candidates.filter(row=>weeklyAliasKey(row.name,mine)===weeklyAliasKey(report.obra,mine));
    if(matches.length>1){ambiguous.push(report);for(const row of matches)row.ambiguous=true;continue;}
    let row=matches[0];
    if(!row){const id='extra:'+weeklyWorkKey(report.obra)+'|'+u;row=grouped.get(id);if(!row){row={id,name:report.obra,unit:u,plan:null,real:0,material:'',materials:new Set(),hasReal:false,unplanned:true};grouped.set(id,row);}unmatched.push(report);}
    row.real+=quantity;row.hasReal=true;const flag=material(report.material);if(flag)row.materials.add(flag);
  }
  const rows=[...grouped.values()].map(row=>{
    const source=metadata.find(m=>weeklyAliasKey(m.name,mine)===weeklyAliasKey(row.name,mine)),flags=[...row.materials];
    const real=available&&hasReports&&!row.ambiguous&&(row.plan!==null||row.hasReal)?row.real:null;
    const compliance=row.plan>0&&real!==null?real/row.plan*100:null;
    return {...row,materials:undefined,real,material:row.material||flags.sort().join('/')||material(source?.material)||'—',difference:row.plan!==null&&real!==null?real-row.plan:null,compliance,adherence:compliance===null?null:Math.min(100,compliance)};
  });
  const totals=[...new Set(rows.map(r=>r.unit))].map(u=>{
    const selected=rows.filter(r=>r.unit===u),planned=selected.reduce((sum,r)=>sum+(r.plan||0),0),complete=available&&hasReports&&selected.filter(r=>r.plan!==null||r.hasReal).every(r=>r.real!==null),real=complete?selected.reduce((sum,r)=>sum+(r.real||0),0):null,compliance=planned>0&&real!==null?real/planned*100:null;
    return {unit:u,plan:planned,real,difference:real===null?null:real-planned,compliance,adherence:compliance===null?null:Math.min(100,compliance)};
  });
  return {rows,totals,unmatched,ambiguous,effective,hasReports};
}
