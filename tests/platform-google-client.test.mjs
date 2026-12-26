import assert from 'node:assert/strict';
import test from 'node:test';
import {rootGoogleClient,sharedGoogleClient} from '../platform-google-client.mjs';
test('la conexión de Google conserva su cliente y su ventana superior',async()=>{
 let listener,frame,removed=false,resolveFrame;
 const created=new Promise(resolve=>resolveFrame=resolve);
 const host={location:{origin:'https://minecad-apps.github.io'},crypto:globalThis.crypto,setTimeout,clearTimeout,
  addEventListener(type,fn){assert.equal(type,'message');listener=fn;},removeEventListener(type,fn){assert.equal(fn,listener);listener=null;}};
 host.document={body:{appendChild(value){frame=value;resolveFrame();}},createElement(){return {remove(){removed=true;}};}};
 const config={apiUrl:'https://script.google.com/macros/s/test-deployment/exec',parentOrigin:host.location.origin,timeoutMs:1000};
 const client=rootGoogleClient('planning',config,host),pending=client.call('loadPlanningData');
 await created;const nonce=new URL(frame.src).searchParams.get('nonce');
 const source={postMessage(message,origin){assert.equal(origin,'https://script.googleusercontent.com');assert.equal(message.method,'loadPlanningData');queueMicrotask(()=>listener({origin,source,data:{...message,kind:'response',ok:true,result:{schemaVersion:3,projects:[]}}}));}};
 listener({origin:'https://script.googleusercontent.com',source,data:{channel:'minecad-planning-v2',nonce,kind:'ready'}});
 assert.deepEqual(await pending,{schemaVersion:3,projects:[]});
 await assert.rejects(client.call('otroMetodo'),/no admitida/);
 client.dispose();assert(removed);assert.equal(listener,null);await assert.rejects(client.call('loadPlanningData'),/cerrada/);
});
test('el módulo delegado libera la conexión al abandonar la página',()=>{
 let disposed=false,leave;const proxy={dispose(){disposed=true;}};
 const top={location:{origin:'https://minecad-apps.github.io'},MineCADSession:{version:1,googleClient:(type,config)=>{assert.equal(type,'reports');return proxy;}}};
 const owner={top,location:{origin:top.location.origin},addEventListener(type,fn,options){assert.equal(type,'pagehide');assert.equal(options.once,true);leave=fn;}};
 assert.equal(sharedGoogleClient('reports',{},owner),proxy);leave();assert(disposed);
 assert.equal(sharedGoogleClient('reports',{},top),null);
});
