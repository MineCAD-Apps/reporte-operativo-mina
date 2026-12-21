// Run against the planner release checkout. Rebuilding never selects a newer revision.
import fs from 'node:fs/promises';
import {pathToFileURL,fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const repo=fileURLToPath(new URL('../',import.meta.url));
const planner=path.resolve(process.argv[2]||path.join(repo,'../../planeacion-integrada'));
const load=name=>import(pathToFileURL(path.join(planner,name)).href);
const {planningBase}=await load('planning-data.mjs'),{planBase}=await load('mine-context.mjs');
const {schedule,monthly,dateAt,endDate,tick}=await load('engine.mjs'),{mineMonth}=await load('mine-production.mjs');
const manifest=JSON.parse(await fs.readFile(path.join(planner,'data/planning/latest.json'),'utf8'));
assert.equal(manifest.sha256,'31d48469e0e2463054e484bf7f5af82a582feb97da4c1f49ed5a50d676f5f2e0','La base cambió. Revisar y autorizar otra referencia antes de regenerar.');
const source=await fs.readFile(path.join(planner,'data/planning',manifest.file),'utf8');
assert.equal(createHash('sha256').update(source).digest('hex'),manifest.sha256);
const raw=JSON.parse(source).data;
const selection=[['santa-maria','94e81823-ade1-47cb-a8ca-09595fcdcac7'],['unificacion','eed79026-818c-4e1f-844c-7df5f8a26969']];
const fields=['meters','tumbeTons','tons'];
const pack=r=>Object.fromEntries(fields.map(k=>[k,r[k]===null?null:Number(r[k].toFixed(8))]));
const addDay=d=>new Date(Date.parse(d+'T00:00:00Z')+86400000).toISOString().slice(0,10);
const mines={};
for(const [mineId,id] of selection){
 const initial=planningBase(raw,mineId),plan=initial.plans.find(p=>p.id===id);
 assert.ok(plan,'Missing selected plan '+mineId);assert.equal(plan.revision,5);assert.equal(plan.updatedAt,'2026-12-15T03:02:01.328Z');
 const base=planBase(initial,plan),result=schedule(base,plan),distribution=monthly(result),from=plan.start.slice(0,7)+'-01',to=endDate(result.end),months={};
 for(let date=from;date<=to;date=addDay(date)){
  const month=date.slice(0,7),row=months[month]??={total:pack(mineMonth(base,distribution,month)),days:[]};
  const start=tick(date),end=tick(addDay(date));
  const segments=result.segments.flatMap(s=>{const a=Math.max(start,s.start),b=Math.min(end,s.end);if(b-a<1e-8)return [];const fraction=(b-a)/(s.end-s.start);return [{...s,start:a,end:b,quantity:s.quantity*fraction,...(s.resourceQuantity===undefined?{}:{resourceQuantity:s.resourceQuantity*fraction})}];});
  row.days.push(pack(mineMonth(base,monthly({...result,segments}),month)));
 }
 // Pad the last partial month: the absence of later work within this month is zero.
 const last=to.slice(0,7),length=new Date(Number(last.slice(0,4)),Number(last.slice(5)),0).getDate();
 while(months[last].days.length<length)months[last].days.push({meters:0,tumbeTons:0,tons:0});
 for(const [month,row]of Object.entries(months))for(const key of fields){
  if(row.total[key]===null)continue;
  assert.ok(row.days.every(d=>d[key]!==null),month+' missing daily metric '+key);
  assert.ok(Math.abs(row.days.reduce((s,d)=>s+d[key],0)-row.total[key])<.0001,month+' daily/monthly mismatch '+key);
 }
 mines[mineId]={id:plan.id,name:plan.name,revision:plan.revision,updatedAt:plan.updatedAt,from,to,months};
}
const data={schemaVersion:1,sourceSHA256:manifest.sha256,sourceModifiedAt:manifest.sourceModifiedAt,selection:'Versiones definitivas vinculadas por instrucción del usuario',metrics:{meters:'Metros lineales',tumbeTons:'Tumbe mineral (t)',tons:'Mineral a patio (t); no equivale a embarques a planta'},mines};
await fs.writeFile(path.join(repo,'data/gerencia-planes-r5.json'),JSON.stringify(data)+'\n');
console.log(JSON.stringify(Object.fromEntries(Object.entries(mines).map(([key,m])=>[key,{name:m.name,revision:m.revision,december:m.months['2026-12'].total}]))));
