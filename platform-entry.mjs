import {unlockMcd,sealMcdJson,bindMcdCredentials} from './minecad-auth.js';
import {readDashboardBytes,validateDashboardManifest} from './dashboard-snapshot-package.mjs';
import {rootGoogleClient} from './platform-google-client.mjs';
const status=document.getElementById('platform-status'),retry=document.getElementById('platform-retry'),frame=document.getElementById('platform-content');
bindMcdCredentials(document.getElementById('btn-mcd-credentials'));
const root=new URL('./',import.meta.url);
function destination(value='dashboard.html'){
 const url=new URL(value,root);
 if(url.origin!==root.origin||!url.pathname.startsWith(root.pathname)||!/^[-a-z0-9]+\.html$/i.test(url.pathname.slice(root.pathname.length))||url.pathname===new URL('index.html',root).pathname)throw Error('Destino de MineCAD no válido.');
 return url.href;
}
async function start(){
 retry.hidden=true;status.textContent='Desbloquea la información para entrar a MineCAD.';
 try{
  const manifestUrl=new URL('data/dashboard/latest.json',root);
  const response=await fetch(manifestUrl,{cache:'no-store'});
  if(!response.ok)throw Error('No se pudo consultar el acceso protegido. Vuelve a intentar.');
  const manifest=validateDashboardManifest(await response.json());
  if(manifest.schemaVersion!==2)throw Error('La entrada requiere una publicación MCD del dashboard.');
  const data=await fetch(new URL(manifest.file,manifestUrl),{cache:'force-cache'});
  if(!data.ok)throw Error('No se pudo descargar el acceso protegido. Vuelve a intentar.');
  await readDashboardBytes(manifest,await data.arrayBuffer(),{unlock:unlockMcd});
  const open=value=>{frame.src=destination(value);};
  Object.defineProperty(window,'MineCADSession',{value:Object.freeze({version:1,unlock:unlockMcd,seal:sealMcdJson,open,googleClient:rootGoogleClient}),configurable:false,writable:false});
  const next=new URLSearchParams(location.search).get('next');
  let target;try{target=destination(next||'dashboard.html');}catch{target=destination();}
  frame.src=target;document.getElementById('platform-start').hidden=true;frame.hidden=false;
 }catch(error){status.textContent=error.message;retry.hidden=false;}
}
retry.addEventListener('click',start);
if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js?v=91-mcd').catch(()=>{});
void start();
