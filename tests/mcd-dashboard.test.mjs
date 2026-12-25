import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {MineCADCore as C} from '../minecad-core.js';
import {packageDashboard,readDashboardBytes,prepareDashboardData,validateDashboardManifest} from '../dashboard-snapshot-package.mjs';
import {DashboardSnapshotClient} from '../dashboard-snapshot-client.mjs';
import {createDashboardEngine} from '../dashboard-snapshot-engine.mjs';
import {dashboardQueries,dashboardPeriod} from '../dashboard-data.mjs';
import {prepareSnapshot} from '../tools/prepare-dashboard-snapshot.mjs';
import {syntheticSnapshot} from './fixtures/dashboard-synthetic.mjs';
const password='Solo prueba sintética MineCAD 2026!',snapshot=syntheticSnapshot();
const packed=await packageDashboard(snapshot,password),unlock=bytes=>C.unpack(bytes,password);
test('MCD conserva todas las consultas existentes de ambas minas',async()=>{
 const decoded=await readDashboardBytes(packed.manifest,packed.bytes,{unlock});
 assert.deepEqual(decoded,prepareDashboardData(snapshot));
 const a=createDashboardEngine(snapshot),b=createDashboardEngine(decoded);
 for(const q of dashboardQueries(dashboardPeriod('2026-12-01','2026-12-16','2026-12-16')))assert.deepEqual(b.query(q.action,q.params),a.query(q.action,q.params));
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
 const reused=await packageDashboard(snapshot,key);assert.deepEqual(await readDashboardBytes(reused.manifest,reused.bytes,{unlock}),decoded);
});
test('cargas concurrentes comparten la lectura; actualizar comprueba la versión',async()=>{
 let manifests=0,files=0;
 const client=new DashboardSnapshotClient({manifestUrl:'https://example.test/data/latest.json',unlock,fetcher:async url=>{
  if(url.includes('latest.json')){manifests++;return Response.json(packed.manifest);}
  files++;assert(url.endsWith('.mcd'));return new Response(packed.bytes);
 }});
 const [a,b]=await Promise.all([client.load(),client.load()]);assert.equal(a,b);await client.load();assert.equal(manifests,2);assert.equal(files,1);
 client.dispose();await assert.rejects(client.load(),/cerrada/);
});
test('MCD explícito nunca recurre a JSON cuando falla la carga',async()=>{
 const urls=[];const client=new DashboardSnapshotClient({manifestUrl:'https://example.test/latest.json',unlock:()=>{throw Error('Credencial no válida');},fetcher:async url=>{
  urls.push(url);return url.includes('latest.json')?Response.json(packed.manifest):new Response(packed.bytes);
 }});
 await assert.rejects(client.load(),/Credencial/);assert.equal(urls.length,2);assert(urls[1].endsWith('.mcd'));
 const damaged=packed.bytes.slice();damaged[damaged.length-1]^=1;await assert.rejects(readDashboardBytes(packed.manifest,damaged,{unlock}),/no coincide/);
 await assert.rejects(readDashboardBytes(packed.manifest,packed.bytes,{unlock:bytes=>C.unpack(bytes,'Clave distinta para prueba')}),e=>e.code==='MCD_AUTH');
 assert.throws(()=>validateDashboardManifest({...packed.manifest,file:'../copia.json'}),/inválida/);
});
test('publicador conserva el último archivo cuando falla y rechaza volver a texto claro',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'minecad-mcd-test-')),input=path.join(dir,'input.json'),repo=path.join(dir,'repo');
 try{
  await fs.writeFile(input,JSON.stringify(snapshot));const manifest=await prepareSnapshot(input,repo,{credential:password});
  const directory=path.join(repo,'data/dashboard');assert.deepEqual((await fs.readdir(directory)).sort(),['latest.json',manifest.file].sort());
  const pointer=await fs.readFile(path.join(directory,'latest.json'),'utf8');
  await assert.rejects(prepareSnapshot(input,repo),/no se permite/);
  await assert.rejects(prepareSnapshot(input,repo,{credential:'Clave distinta para prueba'}),e=>e.code==='MCD_AUTH');
  const older={...snapshot,generatedAt:'2026-12-01T00:00:00Z'};await fs.writeFile(input,JSON.stringify(older));
  await assert.rejects(prepareSnapshot(input,repo,{credential:password}),/anterior/);
  assert.equal(await fs.readFile(path.join(directory,'latest.json'),'utf8'),pointer);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
