const DAY=86400000;
export const numeric=v=>v!==''&&v!=null&&typeof v!=='boolean'&&Number.isFinite(Number(v))?Number(v):null;
const total=(rows,key)=>rows.length&&rows.every(r=>numeric(r[key])!==null)?rows.reduce((n,r)=>n+Number(r[key]),0):null;
const distance=(a,b)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/DAY);
export function shipmentTrend(shipped,lastDate,month,monthEnd){
 const value=numeric(shipped),baseDays=lastDate?.startsWith(month+'-')?Number(lastDate.slice(-2)):0,monthDays=Number(monthEnd.slice(-2));
 if(value===null||value<0||!(baseDays>0)||baseDays>monthDays)return {forecast:null,dailyRate:null,baseDays:0};
 const dailyRate=value/baseDays;
 return {forecast:dailyRate*monthDays,dailyRate,baseDays};
}
export function reportCoverage(days,start,cutoff){
 const valid=Array.from(new Set((days||[]).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=start&&d<=cutoff))).sort(),last=valid.at(-1)||null,expected=cutoff<start?0:distance(start,cutoff)+1;
 return {last,count:valid.length,expected,missing:Math.max(0,expected-valid.length),lag:last?Math.max(0,distance(last,cutoff)):expected,complete:expected>0&&valid.length===expected};
}
export function executiveMine({mine,period,plan,stock,days=[],shipments=[],production=[],productionMeta={},equipment=[],movements=[],catalogs=[],today,gantt}){
 const {month,monthStart,monthEnd,cutoff}=period,coverage=reportCoverage(days,monthStart,cutoff),monthDays=Number(monthEnd.slice(-2)),elapsed=cutoff>=monthStart?Number(cutoff.slice(-2)):0;
 const inMonth=rows=>rows.filter(r=>r.fecha>=monthStart&&r.fecha<=cutoff),actualShipments=coverage.last?inMonth(shipments).filter(r=>r.fecha<=coverage.last):[];
 const shipped=total(actualShipments,'tonelaje'),target=numeric(plan?.tonPlantaPlan),metaLinear=numeric(plan?.metrosLinealesPlan),metaTumble=numeric(plan?.tonTumbePlan);
 const planned=target===null?null:target*elapsed/monthDays;
 const sourceRows=inMonth(production),official=numeric(productionMeta.totalOficiales),provisional=numeric(productionMeta.totalProvisionales),pending=Array.isArray(productionMeta.periodosPendientes)?productionMeta.periodosPendientes.length:0;
 const measured=official>0&&!(provisional>0)&&pending===0,hasProduction=sourceRows.length>0;
 const linearValues=sourceRows.map(r=>numeric(r.metrosLineales)).filter(n=>n!==null&&n>=0),linear=linearValues.length?linearValues.reduce((a,b)=>a+b,0):null;
 const materials=catalogs.filter(r=>String(r.tipoCatalogo).toUpperCase()==='MATERIAL'&&String(r.nombre).toUpperCase()==='MINERAL'&&numeric(r.valor)>0),densityRow=materials.find(r=>r.mina===mine.value)||materials.find(r=>String(r.mina).toUpperCase()==='TODAS');
 const density=numeric(densityRow?.valor),tumbles=sourceRows.filter(r=>String(r.tipoTrabajo).toUpperCase()==='TUMBE'&&String(r.material).toUpperCase()==='MINERAL');
 const tumble=hasProduction&&density!==null?(tumbles.length?total(tumbles,'m3')*density:0):null;
 const {forecast,dailyRate,baseDays}=shipmentTrend(shipped,coverage.last,month,monthEnd);
 const state=hasProduction?(measured?'Medido':provisional>0||pending?'Provisional':'Fuente sin validar'):'Sin medición';
 const hours=total(equipment,'horasOperadas'),moved=total(movements,'tonelajeEstimado'),productivity=hours>0&&moved>0?moved/hours:null;
 const availability=equipment.length?equipment.filter(r=>String(r.estadoTecnico||r.estado).trim().toUpperCase()==='DISPONIBLE').length/equipment.length*100:null;
 const stockValue=numeric(stock?.stockPatioTon),stockAge=stock?.fecha&&stock.fecha<=cutoff?distance(stock.fecha,cutoff):null;
 return {key:mine.key,name:mine.name,period,coverage,shipped,target,planned,forecast,dailyRate,baseDays,linear,tumble,linearPlan:gantt?(gantt.available?gantt.linear:null):metaLinear===null?null:metaLinear*elapsed/monthDays,tumblePlan:gantt?(gantt.available?gantt.tumble:null):metaTumble===null?null:metaTumble*elapsed/monthDays,gantt,productionState:state,measured,official,provisional,pending,availability,hours,moved,productivity,stock:stockValue,stockDate:stock?.fecha||null,stockAge,oldStock:!!stock?.fecha&&stock.fecha<monthStart,stale:false};
}
export function combineMines(models){
 const list=[...models],valid=list.length===2&&list.every(m=>m&&!m.stale),sameCut=valid&&list.every(m=>m.coverage.last&&m.coverage.last===list[0].coverage.last),sum=key=>valid&&list.every(m=>m[key]!==null)?list.reduce((n,m)=>n+m[key],0):null;
 return {valid,sameCut,cut:sameCut?list[0].coverage.last:null,shipped:sameCut?sum('shipped'):null,linear:valid?sum('linear'):null,planned:sum('planned'),linearPlan:sum('linearPlan'),target:sum('target'),forecast:sameCut?sum('forecast'):null,complete:valid&&list.every(m=>m.coverage.complete),measured:valid&&list.every(m=>m.measured),missing:valid?list.reduce((n,m)=>n+m.coverage.missing,0):null};
}
export function mineAlerts(m){if(!m||m.stale)return [{kind:'data',text:(m?.name||'Mina')+': consulta sin actualizar.'}];const out=[];
 if(m.coverage.missing)out.push({kind:'data',text:`${m.name}: ${m.coverage.missing} días sin parte en el mes; último ${m.coverage.last||'sin fecha'}.`});
 if(!m.measured)out.push({kind:'data',text:`${m.name}: producción ${m.productionState.toLowerCase()}${m.pending?' · '+m.pending+' periodos pendientes':''}.`});
 if(m.oldStock)out.push({kind:'data',text:`${m.name}: stock anterior al mes · medición ${m.stockDate}.`});
 if(m.target===null)out.push({kind:'data',text:`${m.name}: sin meta mensual publicada.`});
 if(m.gantt&&!m.gantt.available)out.push({kind:'data',text:`${m.name}: ${m.gantt.reason}`});
 if(m.measured&&m.coverage.complete&&m.linear!==null&&m.linearPlan>m.linear)out.push({kind:'performance',text:`${m.name}: faltan ${(m.linearPlan-m.linear).toLocaleString('es-MX',{maximumFractionDigits:1})} m frente a la meta lineal.`});
 return out;
}
