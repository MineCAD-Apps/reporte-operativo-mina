import {sharedGoogleClient} from './platform-google-client.mjs';
import {maintenanceConnection} from './mantenimiento-conexion.mjs';
const CHANNEL='minecad-maintenance-v1';
const isGoogle = origin => {try {const url=new URL(origin);return url.protocol==='https:'&&(url.hostname==='script.google.com'||url.hostname==='script.googleusercontent.com'||url.hostname.endsWith('-script.googleusercontent.com'));}catch{return false;}};
// Apps Script places the HTML service inside its own nested iframe.
const isFrameSource = (source, frame) => {
  if (!source || !frame) return false;
  try {
    for (let depth=0; source && depth<8; depth++) {
      if (source===frame) return true;
      const parent=source.parent;
      if (parent===source) return false;
      source=parent;
    }
  } catch { return false; }
  return false;
};

export class MaintenanceClient {
  constructor(config=maintenanceConnection,host=window,doc=document){const shared=sharedGoogleClient('maintenance',config,host);if(shared)return shared;this.config=config;this.host=host;this.doc=doc;this.pending=new Map();this.onMessage=event=>this.receive(event);host.addEventListener('message',this.onMessage);}
  get configured(){return !!this.config.apiUrl;}
  authorizationUrl(){if(!this.configured)throw Error('La conexión de Mantenimiento está pendiente de configuración.');return this.config.apiUrl;}
  connect(){
    if(this.disposed)return Promise.reject(Error('La conexión se cerró. Vuelve a abrir Mantenimiento.'));
    if(this.ready)return this.ready;
    const url=new URL(this.authorizationUrl());
    if(url.origin!=='https://script.google.com'||!/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname)||url.search||url.hash)throw Error('La dirección del servicio de Mantenimiento no es válida.');
    if(this.host.location.origin!==this.config.parentOrigin)throw Error('La captura compartida debe abrirse desde el sitio de MineCAD.');
    const random=new Uint8Array(32);this.host.crypto.getRandomValues(random);this.nonce=Array.from(random,value=>value.toString(16).padStart(2,'0')).join('');
    this.ready=new Promise((resolve,reject)=>{this.resolve=resolve;this.reject=reject;this.timer=this.host.setTimeout(()=>{this.reset(Error('No se pudo conectar con Google. Autoriza tu cuenta y pulsa Reconectar.'));},this.config.timeoutMs);});
    url.searchParams.set('bridge','1');url.searchParams.set('nonce',this.nonce);url.searchParams.set('parentOrigin',this.config.parentOrigin);
    this.frame=this.doc.createElement('iframe');this.frame.hidden=true;this.frame.title='Conexión privada de Mantenimiento';this.frame.referrerPolicy='strict-origin';this.frame.src=url.href;this.doc.body.append(this.frame);return this.ready;
  }
  receive(event){
    const data=event.data;
    if(!data||data.channel!==CHANNEL||data.nonce!==this.nonce||!isGoogle(event.origin)||!isFrameSource(event.source,this.frame?.contentWindow))return;
    if(data.kind==='ready'){
      if(!data.capabilities?.maintenance) {this.reset(Error('La implementación de Google aún no tiene el módulo de Mantenimiento.'));return;}
      this.host.clearTimeout(this.timer);this.source=event.source;this.origin=event.origin;this.resolve?.(this);this.resolve=this.reject=null;return;
    }
    if(data.kind!=='response'||event.origin!==this.origin||event.source!==this.source)return;
    const pending=this.pending.get(data.id);if(!pending)return;this.host.clearTimeout(pending.timer);this.pending.delete(data.id);
    if(data.ok)pending.resolve(data.result);else {const error=Error(data.error||'No se pudo completar la operación.');error.confirmedFailure=true;pending.reject(error);}
  }
  async call(method,...args){
    if(!['loadMaintenanceSnapshot','saveMaintenanceCommand'].includes(method))throw Error('Operación no admitida.');
    await this.connect();const id=this.host.crypto.randomUUID();
    return new Promise((resolve,reject)=>{const timer=this.host.setTimeout(()=>{this.pending.delete(id);reject(Error(method==='saveMaintenanceCommand'?'No se recibió confirmación. Conserva este formulario y reintenta con el mismo registro; el servicio evita duplicarlo.':'La consulta tardó demasiado. Reconecta para consultar.'));},this.config.timeoutMs);this.pending.set(id,{resolve,reject,timer});this.source.postMessage({channel:CHANNEL,nonce:this.nonce,kind:'request',id,method,args},this.origin);});
  }
  reset(error=Error('La conexión fue reiniciada.')){this.host.clearTimeout(this.timer);this.reject?.(error);for(const p of this.pending.values()){this.host.clearTimeout(p.timer);p.reject(error);}this.pending.clear();this.frame?.remove();this.frame=this.source=this.origin=this.ready=null;this.resolve=this.reject=null;}
  dispose(){this.reset();this.disposed=true;this.host.removeEventListener('message',this.onMessage);}
}

let client;
export function maintenanceClient(){return client ||= new MaintenanceClient();}
export function reconnectMaintenance(){client?.dispose();client=new MaintenanceClient();return client;}
