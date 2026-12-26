const modules={planning:['./api-client.mjs','PlanningClient'],reports:['./reportes-client.mjs','PlanningClient'],plans:['./planos-client.mjs','PlanningClient'],maintenance:['./mantenimiento-client.mjs','MaintenanceClient']};
// Apps Script sends its handshake to window.top. Keep its existing client in
// that same realm when an application is displayed inside the MineCAD shell.
export function rootGoogleClient(type,config,host=window){
 const spec=modules[type];if(!spec)throw Error('Conexión de Google no admitida.');
 let pending,instance,closed=false;
 const get=()=>{
  if(closed)return Promise.reject(Error('Conexión cerrada.'));
  return pending||=(import(spec[0]).then(module=>{
   if(closed)throw Error('Conexión cerrada.');
   return instance=new module[spec[1]](config,host,host.document);
  }));
 };
 return {
  get configured(){return !!config?.apiUrl;},
  authorizationUrl(){
   const url=new URL(config.apiUrl);if(url.origin!=='https://script.google.com'||!/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname)||url.search||url.hash)throw Error('Conexión de Google inválida.');
   return url.href+(type==='maintenance'?'':'?status=1');
  },
  async connect(){await(await get()).connect();return this;},
  async call(...args){return(await get()).call(...args);},
  dispose(){closed=true;instance?.dispose();}
 };
}
export function sharedGoogleClient(type,config,owner=globalThis.window){
 try{
  const top=owner.top;
  if(!top||top===owner||top.location.origin!==owner.location.origin||top.MineCADSession?.version!==1||!top.MineCADSession.googleClient)return null;
  const client=top.MineCADSession.googleClient(type,config);
  owner.addEventListener('pagehide',()=>client.dispose(),{once:true});return client;
 }catch{return null;}
}
