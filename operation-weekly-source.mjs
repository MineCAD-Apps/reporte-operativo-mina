import {readMiningWorkbook} from '../Underground/print/xlsx-reader.js?v=61';
import {expandFlexiblePlan} from '../Underground/print/mining-geometry.js';
import {workClassification} from '../Underground/print/work-annotations.js';
import {discoverPlans} from '../Underground/production-catalog.js?v=39';
import {planFilePeriod} from '../Underground/print/plan-file.js';
import {day,date,operationKey} from './operation-data.mjs?v=42';
import {officialWeeksForMonth,mergeOfficialWeeks} from './operation-weekly-official.mjs?v=54';

export async function loadOperationWeeks(mine,month){
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'America/Mexico_City'});
  const [plan,closures]=await Promise.allSettled([
    loadPublishedOperationWeeks(mine,month),
    fetch('./comparativas-semanales-oficiales.json?v=54',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(data=>officialWeeksForMonth(data,mine.key,month,today))
  ]);
  const result=plan.status==='fulfilled'?plan.value:{weeks:[],metadata:[],warnings:['No se pudo cargar el plan publicado: '+plan.reason.message]};
  if(closures.status==='rejected')return {...result,warnings:[...result.warnings,'No se pudo consultar el acumulado oficial; el real de Mina es provisional. '+closures.reason.message]};
  return {...result,weeks:mergeOfficialWeeks(result.weeks,closures.value)};
}

async function loadPublishedOperationWeeks(mine,month){
  const name=mine.key==='santa-maria'?'Santa-María':'Unificacion',base=new URL('../Underground/'+name+'/',location.href);
  const response=await fetch(new URL('models.json',base),{cache:'no-store'});if(!response.ok)throw Error('No se pudo consultar el catálogo de la mina: HTTP '+response.status);
  const manifest=await response.json(),catalog=await discoverPlans({path:name+'/',planMensual:manifest.planMensual});
  const previous=date(day(month+'-01')-1).slice(0,7),files=catalog.files.filter(file=>[month,previous].includes(planFilePeriod(file))).sort((a,b)=>(planFilePeriod(a)===month?-1:1)-(planFilePeriod(b)===month?-1:1));
  if(!files.length)return {weeks:[],warnings:['No hay plan mensual publicado para '+month+'.'],metadata:[]};
  const metadata=[],warnings=catalog.notice?[catalog.notice]:[];
  try{
    const target=manifest.planDiseno||'Proy_Diseno_Semanal.json',r=await fetch(new URL(target,base),{cache:'no-store'});
    if(r.ok){const data=await r.json();for(const line of Array.isArray(data)?data:data.lineas||data.obras||[]){const classification=workClassification(line.categoria||line.category);metadata.push({name:line.nombre||line.name,material:classification.material,category:line.categoria||line.category});}}
  }catch{warnings.push('No se pudo consultar la clasificación de las líneas; se usa el material reportado.');}
  const weeks=new Map();
  for(const filename of files){
    try{
      const r=await fetch(new URL(filename,base),{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);
      const book=await readMiningWorkbook(new File([await r.arrayBuffer()],filename));
      const values=book.format==='flexible'?expandFlexiblePlan(book.weeks,Number(planFilePeriod(filename).slice(0,4))):{days:book.days||[],periods:[]};
      const local=new Map();
      for(const record of values.days){
        const start=record.week||date(day(record.date)-(new Date(record.date+'T00:00:00Z').getUTCDay()+6)%7),end=record.end||values.periods.find(p=>p.week===start)?.end||date(day(start)+6),key=start+'|'+end;
        if(!local.has(key))local.set(key,{key,start,end,source:filename,entries:[]});
        local.get(key).entries.push({id:record.id||operationKey(record.name),name:record.name,unit:record.unit||'m',quantity:Number(record.metres??record.quantity),material:record.material||''});
      }
      for(const [key,week] of local)if(!weeks.has(key))weeks.set(key,week);
      if(book.omittedTonnes)warnings.push(filename+': las metas disponibles de este formato son metros; no se calcula cumplimiento de toneladas sin su meta semanal.');
    }catch(error){warnings.push(filename+': '+error.message);}
  }
  const lastMonthDay=date(day(month+'-01')+32).slice(0,7)+'-01',endOfMonth=date(day(lastMonthDay)-1);
  return {weeks:[...weeks.values()].filter(w=>w.start<=endOfMonth&&w.end>=month+'-01').sort((a,b)=>a.start.localeCompare(b.start)),metadata,warnings};
}
