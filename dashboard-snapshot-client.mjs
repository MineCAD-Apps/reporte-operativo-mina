import {createDashboardEngine} from './dashboard-snapshot-engine.mjs';
import {SNAPSHOT_ACTIONS} from './dashboard-snapshot-runtime.mjs';
import {readDashboardBytes,validateDashboardManifest} from './dashboard-snapshot-package.mjs';
import {unlockMcd} from './minecad-auth.js';

export class DashboardSnapshotClient{
 constructor({manifestUrl=new URL('./data/dashboard/latest.json',import.meta.url),fetcher=globalThis.fetch.bind(globalThis),crypto=globalThis.crypto,unlock=unlockMcd,onProtected=()=>{}}={}){this.manifestUrl=String(manifestUrl);this.fetcher=fetcher;this.crypto=crypto;this.unlock=unlock;this.onProtected=onProtected;this.revision=null;this.engine=null;this.snapshot=null;this.loading=null;this.disposed=false}
 async load(){
  if(this.disposed)throw Error('Consulta cerrada.');
  if(this.loading)return this.loading;
  this.loading=this.loadVersion();
  try{return await this.loading}finally{this.loading=null}
 }
 async loadVersion(){
  const checkUrl=new URL(this.manifestUrl);checkUrl.searchParams.set('check',String(Date.now()));
  const response=await this.fetcher(checkUrl.href,{cache:'no-store'});if(!response.ok)throw Error('No se pudo comprobar la última versión publicada del dashboard.');
  const manifest=validateDashboardManifest(await response.json());
  if(manifest.schemaVersion===2)this.onProtected();
  if(this.engine&&manifest.sha256===this.revision)return this.engine;
  const data=await this.fetcher(new URL(manifest.file,this.manifestUrl).href,{cache:'force-cache'});if(!data.ok)throw Error('La nueva versión aún no está disponible. Vuelve a actualizar.');
  const snapshot=await readDashboardBytes(manifest,await data.arrayBuffer(),{crypto:this.crypto,unlock:this.unlock});
  const engine=createDashboardEngine(snapshot);
  if(this.disposed)throw Error('Consulta cerrada.');
  this.engine=engine;this.snapshot=snapshot;this.revision=manifest.sha256;return engine;
 }
 async call(method,queries){
  if(method!=='loadOperationalQueries'||!Array.isArray(queries)||!queries.length||queries.length>48)throw Error('Consulta del dashboard no admitida.');
  const seen=new Set();
  for(const q of queries){
   if(!q||typeof q.id!=='string'||seen.has(q.id)||!SNAPSHOT_ACTIONS.has(q.action))throw Error('Operación no disponible en la copia pública del dashboard.');
   seen.add(q.id);const p=q.params||{};
   if(typeof p!=='object'||Array.isArray(p)||Object.keys(p).some(k=>!['mina','desde','hasta','mes'].includes(k)))throw Error('Filtros no admitidos.');
   if(p.mina&&!['Santa Maria','Unificación/Hallazgo'].includes(p.mina))throw Error('Mina no admitida.');
   for(const k of ['desde','hasta'])if(p[k]&&!/^20\d{2}-\d{2}-\d{2}$/.test(p[k]))throw Error('Fecha inválida.');
   if(p.mes&&!/^20\d{2}-(0[1-9]|1[0-2])$/.test(p.mes))throw Error('Mes inválido.');
   if(p.desde&&p.hasta&&(p.desde>p.hasta||Date.parse(p.hasta)-Date.parse(p.desde)>367*86400000))throw Error('Periodo inválido.');
  }
  const engine=await this.load();
  return queries.map(q=>{try{return {id:q.id,ok:true,result:engine.query(q.action,q.params||{})}}catch(e){return {id:q.id,ok:false,error:e.message}}});
 }
 authorizationUrl(){return this.manifestUrl}
 dispose(){this.disposed=true;this.engine=null;this.snapshot=null}
}

