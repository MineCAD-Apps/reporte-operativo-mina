const {chromium}=require(process.env.MINECAD_PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),underground=path.resolve(process.env.MINECAD_UNDERGROUND_ROOT||path.join(root,'../../../Underground-publicacion-v11'));
const viewer=`<!doctype html><html><body>Visor de prueba<script>
const session=new URLSearchParams(location.search).get('session');
window.addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin||e.data.session!==session)return;document.body.dataset.command=e.data.type;});
parent.postMessage({channel:'minecad-operation-v1',session,type:'ready'},location.origin);
parent.postMessage({channel:'minecad-operation-v1',session,type:'plan',plan:{scenario:'Plan de prueba',start:'2026-12-01',end:'2026-12-31',tasks:[],days:[]}},location.origin);
</script></body></html>`;
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/Underground/'){res.setHeader('Content-Type','text/html');return res.end(viewer);}
 const viewerAsset=url.pathname.startsWith('/Underground/'),source=viewerAsset?underground:root;
 const name=decodeURIComponent(url.pathname).replace(/^\/(?:reporte-operativo-mina|Underground)\//,'');
 const file=path.resolve(source,name||'index.html');
 if(!file.startsWith(source+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.MINECAD_CHROMIUM_EXECUTABLE});
 try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:1050}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const OriginalDate=Date;globalThis.Date=class extends OriginalDate{constructor(...args){super(...(args.length?args:['2026-12-18T18:00:00Z']));}static now(){return OriginalDate.parse('2026-12-18T18:00:00Z');}};});
  if(process.env.MINECAD_CHART_JS)await page.route('https://cdn.jsdelivr.net/npm/chart.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(process.env.MINECAD_CHART_JS)}));
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  await page.route('https://script.google.com/**',r=>r.abort());
  const base='http://127.0.0.1:'+server.address().port+'/reporte-operativo-mina/';
  for(const width of [1440,900,390,320]){
   await page.setViewportSize({width,height:1050});await page.goto(base+'mapa-areas.html');
   await page.waitForFunction(()=>document.querySelectorAll('.spoke').length===10);
   assert.equal(await page.locator('.module-node').count(),10);
   const layout=await page.evaluate(()=>{const center=document.querySelector('.orbit-ring').getBoundingClientRect(),items=[...document.querySelectorAll('.module-node')].map(e=>e.getBoundingClientRect());const radii=items.map(b=>Math.hypot(b.x+b.width/2-center.x-center.width/2,b.y+b.height/2-center.y-center.height/2));return {overflow:document.documentElement.scrollWidth>innerWidth,overlap:items.some((a,i)=>items.slice(i+1).some(b=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)),radiusDelta:Math.max(...radii)-Math.min(...radii)};});
   assert.equal(layout.overflow,false);assert.equal(layout.overlap,false);assert(layout.radiusDelta<1);
  }
  await page.setViewportSize({width:1440,height:1050});
  await page.getByRole('link',{name:'Operación mina Visor y cumplimiento del plan',exact:true}).click();
  await page.getByRole('heading',{name:'Operación mina',exact:true}).waitFor();
  await page.waitForFunction(()=>document.getElementById('statusText').dataset.loadState==='ready');
  await page.locator('#operationWorkspace').waitFor({state:'visible',timeout:10000}).catch(async error=>{console.log({errors,errorBox:await page.locator('#errorBox').textContent()});throw error;});
  assert.equal(await page.title(),'Operación mina · MineCAD');
  assert.equal(await page.locator('.dashboard-grid').isVisible(),false);
  assert.equal(await page.locator('#operationWorkspace').isVisible(),true);
  assert.equal(await page.locator('iframe[title="Visor operativo de mina"]').count(),1);
  assert.match(await page.locator('iframe').getAttribute('src'),/dashboard=1/);
  assert.match(await page.locator('.op-weekly thead').innerText(),/PLAN[\s\S]*REAL[\s\S]*CUMPL\.[\s\S]*APEGO/);
  assert(await page.locator('.op-chart').isVisible());assert.equal(await page.locator('.op-gantt').count(),0);
  assert.equal(await page.getByRole('button',{name:'Reproducir',exact:true}).count(),0);
  assert.equal(await page.locator('.op-resource-card').count(),4);
  assert.equal(await page.locator('[data-resource="stope-hours"]').textContent(),'—');
  assert.match(await page.locator('.op-resources').textContent(),/Inventario pendiente de conexión/);
  assert.match(await page.locator('.op-resources').textContent(),/Asistencia por mina pendiente de conexión/);
  const santaMetres=await page.locator('[data-resource="stope-metres"]').textContent();
  assert.match(santaMetres,/\d/);
  const resourceBox=await page.locator('.op-resources').boundingBox(),layoutBox=await page.locator('.op-layout').boundingBox();
  assert(resourceBox.y+resourceBox.height<=layoutBox.y+layoutBox.height+2,'Los recuadros caben dentro del área visible');
  if(process.env.MINECAD_TEST_OUTPUT){fs.mkdirSync(process.env.MINECAD_TEST_OUTPUT,{recursive:true});await page.screenshot({path:path.join(process.env.MINECAD_TEST_OUTPUT,'operacion-recursos-escritorio.png'),fullPage:true});}
  await page.getByRole('button',{name:'Unificación / Hallazgo',exact:true}).click();
  assert.match(await page.locator('iframe').getAttribute('src'),/zone=Unificacion/);
  assert.equal(await page.getByRole('heading',{name:'Stope-mate',exact:true}).isVisible(),false);
  assert.equal(await page.locator('.op-resource-card:visible').count(),3);
  await page.getByRole('button',{name:'Ver detalle del inventario',exact:true}).waitFor();
  assert.match(await page.locator('.op-inventory-summary').textContent(),/14 cajas cerradas · 58 piezas sueltas/);
  assert.match(await page.locator('.op-inventory-summary').textContent(),/10 cajas cerradas · 35 piezas sueltas/);
  assert.match(await page.locator('.op-inventory-summary').textContent(),/17 cajas cerradas · 23 piezas sueltas/);
  assert.match(await page.locator('.op-inventory-summary').textContent(),/68 sacos · 1,700 kg/);
  await page.getByRole('button',{name:'Ver detalle del inventario',exact:true}).click();
  assert(await page.getByRole('dialog',{name:'Existencias del almacén de mina Unificación',exact:true}).isVisible());
  assert.equal(await page.getByRole('cell',{name:'2-367 · Unidad por confirmar',exact:true}).count(),1);
  const emulex=page.locator('.op-inventory-dialog table').first().locator('tbody tr').first();
  assert.deepEqual(await emulex.locator('td').allTextContents(),['Emulex 1 (1 × 8)','14','58','14-58']);
  assert.deepEqual(await page.locator('.op-inventory-dialog table').first().locator('tbody tr').nth(1).locator('td').allTextContents(),['Emulex 1 (1 × 39) Alto','10','35','10-35']);
  assert.deepEqual(await page.locator('.op-inventory-dialog table').first().locator('tbody tr').nth(2).locator('td').allTextContents(),['Emulex C (1 × 39)','17','23','17-23']);
  assert.deepEqual(await page.locator('.op-inventory-dialog table').nth(1).locator('tbody tr').first().locator('td').allTextContents(),['Mexamón','68','25','1,700']);
  assert.equal(await page.getByRole('cell',{name:'210',exact:true}).count(),1);
  if(process.env.MINECAD_TEST_OUTPUT)await page.screenshot({path:path.join(process.env.MINECAD_TEST_OUTPUT,'inventario-unificacion-detalle.png'),fullPage:true});
  await page.getByRole('button',{name:'Cerrar inventario',exact:true}).click();
  assert.match(await page.locator('[data-resource="stock"]').textContent(),/392/);
  assert.match(await page.locator('[data-resource="stock-note"]').textContent(),/2026-10-14/);
  assert.equal(await page.locator('[data-resource="stope-metres"]').textContent(),'—','No conserva los metros de Santa María al cambiar de mina');
  const unificationCards=await page.locator('.op-resources').boundingBox(),unificationLayout=await page.locator('.op-layout').boundingBox();assert(unificationCards.y+unificationCards.height<=unificationLayout.y+unificationLayout.height+2);
  if(process.env.MINECAD_TEST_OUTPUT)await page.screenshot({path:path.join(process.env.MINECAD_TEST_OUTPUT,'unificacion-sin-stopemate.png'),fullPage:true});
  await page.setViewportSize({width:390,height:900});
  await page.getByRole('button',{name:'Ver detalle del inventario',exact:true}).click();
  assert.equal(await page.locator('.op-inventory-dialog').evaluate(dialog=>dialog.scrollWidth>dialog.clientWidth),false);
  await page.keyboard.press('Escape');assert.equal(await page.locator('.op-inventory-dialog').isVisible(),false);
  await page.setViewportSize({width:1440,height:1050});
  await page.getByRole('button',{name:'Santa María',exact:true}).click();
  assert.match(await page.locator('iframe').getAttribute('src'),/zone=Santa/);
  assert(await page.getByRole('heading',{name:'Stope-mate',exact:true}).isVisible());
  assert.equal(await page.getByRole('button',{name:'Ver detalle del inventario',exact:true}).isVisible(),false);
  assert.equal(await page.locator('[data-resource="stope-metres"]').textContent(),santaMetres);
  await page.getByRole('button',{name:'Longitudinal',exact:true}).click();
  await page.setViewportSize({width:390,height:900});
  assert(await page.locator('.op-weekly').isVisible());assert.equal(await page.locator('.op-resource-card').count(),4);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  if(process.env.MINECAD_TEST_OUTPUT)await page.screenshot({path:path.join(process.env.MINECAD_TEST_OUTPUT,'operacion-recursos-movil.png'),fullPage:true});
  await page.goto(base+'dashboard.html');
  await page.waitForFunction(()=>document.getElementById('statusText').dataset.loadState==='ready');
  assert.equal(await page.getByRole('heading',{name:'Dashboard Gerencia',exact:true}).count(),1);
  assert(await page.locator('[data-mine="santa-maria"]').isVisible());assert.equal(await page.locator('#executiveSummary').count(),0);assert.equal(await page.locator('iframe').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS: sin Stope-mate ni hueco en Unificación, inventario fechado y detalle de artificios/cajas abiertas, Stope-mate de Santa María, visor/tabla y móvil.');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
