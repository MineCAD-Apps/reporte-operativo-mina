import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {setTimeout} from 'node:timers/promises';
import {prepareSnapshot} from './prepare-dashboard-snapshot.mjs';

const input=process.argv[2],repo=path.resolve(process.argv[3]||'.');
const credential=process.env.MINECAD_MCD_PASSWORD;delete process.env.MINECAD_MCD_PASSWORD;
if(!input)throw Error('Uso: node tools/publish-dashboard-snapshot.mjs archivo-exportado.json [repositorio]');
if(!credential)throw Error('Falta la credencial privada MINECAD_MCD_PASSWORD. No se publicarán datos sin cifrar.');
function git(...args){const result=spawnSync('git',['-C',repo,...args],{encoding:'utf8',windowsHide:true});if(result.status!==0)throw Error((result.stderr||result.stdout||'Falló git').trim());return result.stdout.trim()}
if(git('status','--porcelain'))throw Error('El repositorio tiene cambios pendientes; no se mezclan con la publicación de datos.');
if(git('branch','--show-current')!=='main')throw Error('El publicador de datos requiere la rama main. Para una prueba utiliza prepare-dashboard-snapshot.mjs en una carpeta de salida.');
if(git('remote','get-url','origin').toLowerCase().replace(/\.git$/,'').replace(/\/$/,'')!=='https://github.com/minecad-apps/reporte-operativo-mina')throw Error('Destino de publicación no autorizado.');
git('pull','--ff-only');
const manifest=await prepareSnapshot(path.resolve(input),repo,{credential});
// Remove superseded public copies from the current tree in the same commit.
// This does not rewrite Git history or remove previously downloaded files.
for(const file of git('ls-files','--','data/dashboard/snapshot-*.json').split('\n').filter(Boolean))git('rm','--',file);
git('add','--','data/dashboard/latest.json','data/dashboard/'+manifest.file);
git('-c','user.name=Codex','-c','user.email=codex@openai.com','commit','-m','Actualizar datos precargados del dashboard · '+manifest.generatedAt);
git('push','origin','HEAD');
const url='https://minecad-apps.github.io/reporte-operativo-mina/data/dashboard/latest.json';
for(let attempt=0;attempt<30;attempt++){
 try{const response=await fetch(url+'?verify='+Date.now(),{cache:'no-store'});if(response.ok&&(await response.json()).sha256===manifest.sha256){console.log(JSON.stringify({published:true,version:manifest.sha256,generatedAt:manifest.generatedAt,url}));process.exit(0)}}catch{}
 console.log('Esperando la publicación de GitHub Pages…');await setTimeout(10000);
}
throw Error('El commit se subió, pero no se confirmó su disponibilidad en Pages. No marcar la publicación como verificada ni volver a crear otro commit a ciegas.');
