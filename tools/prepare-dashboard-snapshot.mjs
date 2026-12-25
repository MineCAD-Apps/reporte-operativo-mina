import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {validateSnapshot} from '../dashboard-snapshot-runtime.mjs';
import {createDashboardEngine} from '../dashboard-snapshot-engine.mjs';
import {dashboardQueries,dashboardPeriod} from '../dashboard-data.mjs';
import {prepareDashboardData,packageDashboard,readDashboardBytes} from '../dashboard-snapshot-package.mjs';
import {MineCADCore} from '../minecad-core.js';

export async function prepareSnapshot(input,repo,{credential}={}){
 const raw=await fs.readFile(input,'utf8'),snapshot=prepareDashboardData(JSON.parse(raw.replace(/^\uFEFF/,'')));
 const directory=path.resolve(repo,'data/dashboard');
 let previous=null;try{previous=JSON.parse(await fs.readFile(path.join(directory,'latest.json'),'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
 if(previous?.schemaVersion===2){
  if(!credential)throw Error('La publicación ya usa MCD. Introduce la credencial; no se permite volver al JSON público.');
  const prior=await readDashboardBytes(previous,await fs.readFile(path.join(directory,previous.file)),{unlock:bytes=>MineCADCore.unpack(bytes,credential)});
  previous={...previous,dataThrough:prior.dataThrough,generatedAt:prior.generatedAt};
 }
 if(previous&&Date.parse(snapshot.generatedAt)<Date.parse(previous.generatedAt))throw Error('No se publica una versión anterior a la disponible.');
 for(const [mine,date]of Object.entries(previous?.dataThrough||{}))if(date&&(!snapshot.dataThrough?.[mine]||snapshot.dataThrough[mine]<date))throw Error('Retroceso del corte publicado en '+mine);
 const text=JSON.stringify(snapshot),sha256=createHash('sha256').update(text).digest('hex');
 const packed=credential?await packageDashboard(snapshot,credential):{bytes:text,manifest:{schemaVersion:1,generatedAt:snapshot.generatedAt,dataThrough:snapshot.dataThrough,sha256,file:'snapshot-'+sha256+'.json',bytes:Buffer.byteLength(text)}};
 const {manifest,bytes}=packed;
 await fs.mkdir(directory,{recursive:true});
 await fs.writeFile(path.join(directory,manifest.file),bytes);
 // Commit both files together. latest only references an existing validated immutable file.
 const temporary=path.join(directory,'latest.pending.json');await fs.writeFile(temporary,JSON.stringify(manifest));await fs.rename(temporary,path.join(directory,'latest.json'));
 return manifest;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv[2])throw Error('Uso: node tools/prepare-dashboard-snapshot.mjs archivo-exportado.json [repositorio]');
 const credential=process.env.MINECAD_MCD_PASSWORD;delete process.env.MINECAD_MCD_PASSWORD;
 if(!credential)throw Error('Configura MINECAD_MCD_PASSWORD de forma privada. No se publicarán datos sin cifrar.');
 console.log(JSON.stringify(await prepareSnapshot(path.resolve(process.argv[2]),path.resolve(process.argv[3]||'.'),{credential}),null,2));
}
