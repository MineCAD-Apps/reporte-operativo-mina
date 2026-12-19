import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {MaintenanceClient} from '../mantenimiento-client.mjs';
function harness(){
 const posts=[],host={location:{origin:'https://minecad-apps.github.io'},crypto:webcrypto,setTimeout,clearTimeout,addEventListener(){},removeEventListener(){}},frame={contentWindow:{postMessage:(message,origin)=>posts.push({message,origin})},remove(){}};
 const doc={createElement:()=>frame,body:{append(){}}};const client=new MaintenanceClient({apiUrl:'https://script.google.com/macros/s/test-deployment/exec',parentOrigin:host.location.origin,timeoutMs:1000},host,doc);
 const ready=(extra={})=>({origin:'https://script.googleusercontent.com',source:frame.contentWindow,data:{channel:'minecad-maintenance-v1',nonce:client.nonce,kind:'ready',capabilities:{maintenance:true}},...extra});
 return {client,frame,posts,ready};
}
test('conexión y respuestas requieren origen Google, nonce y ventana correctos',async()=>{
 const h=harness(),promise=h.client.connect();
 h.client.receive(h.ready({source:{}}));assert.equal(h.client.source,undefined);
 h.client.receive(h.ready({origin:'https://example.com'}));assert.equal(h.client.source,undefined);
 h.client.receive(h.ready());await promise;
 const pending=h.client.call('saveMaintenanceCommand',{requestId:'request-example'});await Promise.resolve();
 assert.equal(h.posts.length,1);const message=h.posts[0].message;
 h.client.receive({origin:'https://script.googleusercontent.com',source:{},data:{...message,kind:'response',ok:true,result:'spoof'}});assert.equal(h.client.pending.size,1);
 h.client.receive({origin:'https://script.googleusercontent.com',source:h.frame.contentWindow,data:{...message,kind:'response',ok:true,result:{ok:true}}});assert.deepEqual(await pending,{ok:true});
 h.client.dispose();
});
test('rechazo confirmado del servidor se distingue de falta de confirmación',async()=>{
 const h=harness(),ready=h.client.connect();h.client.receive(h.ready());await ready;
 const call=h.client.call('saveMaintenanceCommand',{});await Promise.resolve();const message=h.posts[0].message;
 h.client.receive({origin:'https://script.googleusercontent.com',source:h.frame.contentWindow,data:{...message,kind:'response',ok:false,error:'Revisa el registro'}});
 await assert.rejects(call,error=>error.confirmedFailure===true);await assert.rejects(h.client.call('unknownMethod'),/no admitida/);h.client.dispose();
});

test('acepta el marco HTML anidado de Apps Script y responde a esa misma ventana',async()=>{
 const h=harness(),ready=h.client.connect();
 const outer={parent:null};outer.parent=outer;
 h.client.receive(h.ready({source:{parent:outer}}));assert.equal(h.client.source,undefined);
 const inner={parent:{parent:h.frame.contentWindow},postMessage:(message,origin)=>h.posts.push({message,origin})};
 h.client.receive(h.ready({source:inner}));await ready;
 const call=h.client.call('loadMaintenanceSnapshot','equipos');await Promise.resolve();
 const message=h.posts[0].message;
 h.client.receive({origin:'https://script.googleusercontent.com',source:h.frame.contentWindow,data:{...message,kind:'response',ok:true,result:'wrong-frame'}});
 assert.equal(h.client.pending.size,1);
 h.client.receive({origin:'https://script.googleusercontent.com',source:inner,data:{...message,kind:'response',ok:true,result:{records:[]}}});
 assert.deepEqual(await call,{records:[]});h.client.dispose();
});
