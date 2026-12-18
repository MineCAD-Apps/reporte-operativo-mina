import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {validateSnapshot} from '../dashboard-snapshot-runtime.mjs';
import {createDashboardEngine} from '../dashboard-snapshot-engine.mjs';
import {dashboardQueries,dashboardPeriod} from '../dashboard-data.mjs';

export async function prepareSnapshot(input,repo){
 const raw=await fs.readFile(input,'utf8'),snapshot=validateSnapshot(JSON.parse(raw.replace(/^\uFEFF/,'')));
 const topo=snapshot.tables.MEDICION_TOPOGRAFICA_SEMANAL,active=topo.values[0].indexOf('ACTIVO');
 if(active<0)throw Error('Falta ACTIVO en topografía.');
 const isActive=v=>['si','true','1','x','vigente'].includes(String(v||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''));
 topo.values=[topo.values[0],...topo.values.slice(1).filter(r=>isActive(r[active]))];
 for(const row of snapshot.tables.REPORTES_DIARIOS?.values||[])if(row[0]||row[1]||row.length>4)throw Error('Los reportes contienen campos ajenos al dashboard.');
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:snapshot.timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
 const today=`${parts.year}-${parts.month}-${parts.day}`;
 const engine=createDashboardEngine(snapshot),queries=dashboardQueries(dashboardPeriod(today.slice(0,7)+'-01',today,today));
 for(const q of queries){const result=engine.query(q.action,q.params);if(!result.ok)throw Error(q.action+': '+result.mensaje)}
 const directory=path.resolve(repo,'data/dashboard');
 let previous=null;try{previous=JSON.parse(await fs.readFile(path.join(directory,'latest.json'),'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
 if(previous&&Date.parse(snapshot.generatedAt)<Date.parse(previous.generatedAt))throw Error('No se publica una versión anterior a la disponible.');
 for(const [mine,date]of Object.entries(previous?.dataThrough||{}))if(date&&(!snapshot.dataThrough?.[mine]||snapshot.dataThrough[mine]<date))throw Error('Retroceso del corte publicado en '+mine);
 const text=JSON.stringify(snapshot),sha256=createHash('sha256').update(text).digest('hex'),file='snapshot-'+sha256+'.json';
 const manifest={schemaVersion:1,generatedAt:snapshot.generatedAt,dataThrough:snapshot.dataThrough,sha256,file,bytes:Buffer.byteLength(text)};
 await fs.mkdir(directory,{recursive:true});
 await fs.writeFile(path.join(directory,file),text);
 // Commit both files together. latest only references an existing validated immutable file.
 const temporary=path.join(directory,'latest.pending.json');await fs.writeFile(temporary,JSON.stringify(manifest));await fs.rename(temporary,path.join(directory,'latest.json'));
 return manifest;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv[2])throw Error('Uso: node tools/prepare-dashboard-snapshot.mjs archivo-exportado.json [repositorio]');
 console.log(JSON.stringify(await prepareSnapshot(path.resolve(process.argv[2]),path.resolve(process.argv[3]||'.')),null,2));
}
