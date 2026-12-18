const {chromium}=require(process.env.MINECAD_PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const source=path.resolve(process.env.MINECAD_DASHBOARD_ROOT||path.join(__dirname,'..')),underground=path.resolve(process.env.MINECAD_UNDERGROUND_ROOT||path.join(source,'../Underground'));
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),isViewer=url.pathname.startsWith('/Underground/'),root=isViewer?underground:source,name=decodeURIComponent(url.pathname).replace(/^\/(?:Underground|reporte-operativo-mina)\//,'')||'index.html',file=path.resolve(root,name);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end()}const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json'};res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file))});
function installFixtures(){
 const realDate=Date,fixed=realDate.parse('2026-12-16T18:00:00Z');globalThis.Date=class extends realDate{constructor(...args){super(...(args.length?args:[fixed]))}static now(){return realDate.now()}};
 window.__requests=[];window.__failMine=false;
 window.__fakeReply=queries=>{
  window.__requests.push(queries);
  return queries.map(q=>{
   const f=q.params?.mina==='Unificación/Hallazgo'?2:1,date='2026-12-15',period={periodoInicio:'2026-12-08',periodoFin:date,fecha:date,fuente:'TOPOGRAFIA',fechaMedicion:date,obra:'Obra '+f,material:'MINERAL'};
   if(window.__failMine&&q.params?.mina==='Unificación/Hallazgo'&&q.action==='equipos')return {id:q.id,ok:false,error:'Falla simulada de consulta'};
   let datos;
   switch(q.action){
    case 'seguridad':datos={anioActual:2026,mesActual:12,fechaActual:'2026-12-16',diasSinAccidenteA:123,diasSinAccidenteB:234,diasSinAccidenteC:345,diasSinAccidenteD:456,diasSinAccidenteT:567,indiceFrecuencia:.123,indiceGravedad:.234,indiceAccidentabilidad:.345,accidentesMesA:['2026-12-05']};break;
    case 'personal':datos={plantillaActual:112,plantillaRequerida:120,cumplimientoPlantilla:93.3,indiceAusentismo:2.5,indiceRotacion:1.2};break;
    case 'catalogos':datos=[{tipoCatalogo:'MATERIAL',nombre:'MINERAL',mina:'Santa Maria',valor:2.5},{tipoCatalogo:'MATERIAL',nombre:'MINERAL',mina:'Unificación/Hallazgo',valor:3}];break;
    case 'avance_topografico':datos=[{...period,metrosLineales:100*f,m3:0,tipoTrabajo:'CUELE'},{...period,metrosLineales:0,m3:40*f,tipoTrabajo:'TUMBE'}];break;
    case 'equipos':datos=[{fecha:date,equipo:'ST-'+f,familiaEquipo:'SCOOPTRAM',estadoTecnico:'DISPONIBLE',horasOperadas:10*f},{fecha:date,equipo:'CA-'+f,familiaEquipo:'CAMION',estadoTecnico:f===1?'DISPONIBLE':'FUERA DE SERVICIO',horasOperadas:0,motivo:'Falla de Equipo'}];break;
    case 'movimiento_material':datos=[{equipo:'ST-'+f,fecha:date,tonelajeEstimado:50*f,procedencia:'Obra '+f}];break;
    case 'maquinas_pierna':datos=[{fecha:date,totalMaquinas:10*f,disponiblesTecnicamente:8*f,programadas:7*f,pobladas:6*f}];break;
    case 'acarreo_planta':datos=[{fecha:'2026-12-01',tonelaje:100*f,procedencia:'Patio'},{fecha:date,tonelaje:200*f,procedencia:'Patio'}];break;
    case 'stopemate':datos=[{metrosDia:12*f,lugar:'Rebaje '+f}];break;
    case 'barrenacion_exploracion':datos=[{metrosBarrenados:14*f,objetivo:'Sondeo '+f}];break;
    case 'plan_produccion_mensual':datos={metrosLinealesPlan:600*f,tonTumbePlan:1000*f,tonPlantaPlan:5000*f};break;
    case 'stock_patio':datos={stockPatioTon:1500*f,fecha:date};break;
    case 'dias_reportados':datos=Array.from({length:15},(_,i)=>'2026-12-'+String(i+1).padStart(2,'0'));break;
    case 'perforacion_disparos':datos=[{fecha:date,barrenosDados:100*f}];break;
    case 'consumo_insumos':datos=[{insumo:'DIESEL',cantidad:600*f},{insumo:'EXPLOSIVO',cantidad:300*f},{insumo:'BROCA',cantidad:9*f},{insumo:'BARRA',cantidad:3*f}];break;
    case 'barrenacion':datos=[{...period,responsable:'Supervisor '+f,metrosLineales:5*f,m3:0}];break;
    default:throw Error(q.action);
   }
   return {id:q.id,ok:true,result:{ok:true,datos,...(q.action==='avance_topografico'?{totalOficiales:2,totalProvisionales:0,periodosPendientes:[]}:{} )}};
  });
 };
}
function cubeStl() {
  const points = [[428790,2983990,1797],[428810,2983990,1797],[428810,2984010,1797],[428790,2984010,1797],[428790,2983990,1803],[428810,2983990,1803],[428810,2984010,1803],[428790,2984010,1800]];
  const faces = [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
  return 'solid test\n' + faces.map(f => { const [a,b,c]=f.map(i=>points[i]),u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...n);return 'facet normal '+n.map(x=>x/length).join(' ')+'\nouter loop\n'+f.map(i=>'vertex '+points[i].join(' ')).join('\n')+'\nendloop\nendfacet';}).join('\n') + '\nendsolid';
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,executablePath:process.env.MINECAD_CHROMIUM_EXECUTABLE,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block',acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(installFixtures);
  await page.route('**/dashboard-snapshot-client.mjs',r=>r.fulfill({contentType:'text/javascript',body:"export class DashboardSnapshotClient{snapshot={generatedAt:'2026-12-16T18:00:00Z',dataThrough:{'Santa Maria':'2026-12-15','Unificación/Hallazgo':'2026-12-15'}};async call(method,queries){return window.__fakeReply(queries)}dispose(){}authorizationUrl(){return 'about:blank'}}"}));
  await page.route('https://cdn.jsdelivr.net/npm/chart.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(process.env.MINECAD_CHART_JS)}));
  await page.route('**/dashboard-views.json',r=>r.fulfill({json:{version:1,mines:Object.fromEntries(['Santa-María','Unificacion'].map(name=>[name,{isometrico:{mode:'isometrico',center:[428800,2984000,1800],rotation:[-30,35],height:180,azimuth:name==='Santa-María'?90:345}}]))}}));
  await page.route('**/models.json',r=>r.fulfill({json:{models:['topo.stl'],geologia:['no-cargar.stl'],planMensual:'plan_mensual_2026-12.xlsx',planAnual:r.request().url().includes('Santa-')?'Santa.xlsx':'Unificacion.xlsx',proyectosDiseno:'Proy_Diseno_General.json'}}));
  await page.route('**/*.stl',r=>r.fulfill({body:cubeStl()}));
  await page.route('**/*.xlsx',r=>r.fulfill({body:r.request().url().includes('Santa-')?'Santa':'Unificacion'}));
  await page.route('**/print/xlsx-reader.js*',r=>r.fulfill({contentType:'text/javascript',body:`export async function readMiningWorkbook(file){const f=(await file.text()).includes('Santa')?1:2;if(file.name.startsWith('plan_mensual'))return {format:'flexible',weeks:[{month:12,yearOffset:0,startDay:8,endDay:14,advances:[{id:'W'+f,name:'Obra '+f,metres:20*f}]},{month:12,yearOffset:0,startDay:15,endDay:21,advances:[{id:'W'+f,name:'Obra '+f,metres:30*f},{id:'A'+f,name:'Auxiliar '+f,metres:10}]}]};return {scenario:{name:'Escenario '+f},activities:[{id:'W'+f,name:'Obra '+f,unit:'m',start:'2026-12-01',end:'2026-12-20',quantity:100},{id:'A'+f,name:'Auxiliar '+f,unit:'m',start:'2026-12-10',end:'2026-12-31',quantity:50}],days:[...Array.from({length:20},(_,i)=>({id:'W'+f,name:'Obra '+f,unit:'m',date:'2026-12-'+String(i+1).padStart(2,'0'),metres:5})),{id:'A'+f,name:'Auxiliar '+f,unit:'m',date:'2026-12-10',metres:50}]};}` }));
  await page.route('**/Proy_Diseno_Semanal*.json',r=>{const f=r.request().url().includes('Santa-')?1:2;r.fulfill({json:{lineas:[{nombre:'Obra '+f,ancho:4,alto:3,vertices:[[428750,2984000,1800],[428850,2984000,1800]]},{nombre:'Auxiliar '+f,ancho:3,alto:3,vertices:[[428800,2984000,1800],[428800,2984050,1800]]}]}});});
  await page.route('**/Proy_Diseno_General.json',r=>{const f=r.request().url().includes('Santa-')?1:2;r.fulfill({json:{lineas:[{idObra:'W'+f,nombre:'Obra '+f,ancho:4,alto:3,tipo:'R',vertices:[[428750,2984000,1800],[428850,2984000,1800]]},{idObra:'A'+f,nombre:'Auxiliar '+f,ancho:3,alto:3,tipo:'F',vertices:[[428800,2984000,1800],[428800,2984050,1800]]}]}});});
  await page.route('https://api.github.com/repos/MineCAD-Apps/Underground/contents/**',r=>r.fulfill({json:[]}));
  await page.route('**/vendor/three.min.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(underground,'vendor/three.min.js'),'utf8')+`;(()=>{const R=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const self=new R(...a),render=self.render;self.render=function(scene,camera){window.__viewer={scene,camera,renderer:self};return render.call(this,scene,camera)};return self};THREE.WebGLRenderer.prototype=R.prototype})();`}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/reporte-operativo-mina/dashboard.html');await page.waitForFunction(()=>document.getElementById('statusText').textContent==='Ambas minas actualizadas');
  assert.equal(await page.locator('iframe').count(),0,'Executive must not load a 3D context');
  await page.click('[data-mode=operation]');await page.locator('#operationWorkspace iframe').waitFor();
  let frame=page.frames().find(f=>f.url().includes('dashboard=1'));await page.waitForFunction(()=>document.querySelectorAll('.op-gantt-row').length===2);frame=page.frames().find(f=>f.url().includes('dashboard=1'));
  await frame.waitForFunction(()=>window.__viewer&&document.getElementById('loading-overlay').classList.contains('hidden'));
  assert.equal(await page.locator('#operationWorkspace iframe').count(),1);assert.match(await page.locator('.op-plan-note').textContent(),/2026-12-01/);
  const chartBox=await page.locator('.op-chart').boundingBox(),sideDetail=await page.locator('.op-weekly').boundingBox(),viewBox=await page.locator('.op-view').boundingBox(),sideBox=await page.locator('.op-side').boundingBox();
  assert(chartBox.x>sideDetail.x,'Weekly table must be between the viewer and the chart');assert.equal(await page.locator('.op-metrics').count(),0);assert.equal(await page.locator('[data-metric="3"]').count(),0);assert.equal(await page.locator('.op-chart [data-metric="0"]').count(),1);assert(Math.abs(sideBox.y-viewBox.y)<2&&Math.abs(sideBox.height-viewBox.height)<2,'KPIs share the right-hand viewer height');
  const rock=await frame.evaluate(()=>{let model;window.__viewer.scene.traverse(o=>{if(o.isMesh&&o.material.userData.rockEnabled)model=o});return {color:model.material.color.getHex(),opacity:model.material.opacity,transparent:model.material.transparent}});assert.deepEqual(rock,{color:0x248bd1,opacity:.18,transparent:true});
  await page.waitForFunction(()=>document.querySelector('.op-weekly tbody tr')?.dataset.name==='Obra 1');
  assert.equal(await page.locator('#filterTo').inputValue(),'2026-12-15','Default cutoff is yesterday');
  const cells=await page.locator('.op-weekly tbody tr').first().locator('th,td').allTextContents();assert.deepEqual(cells.slice(2),['M','30','5','16.67%','16.67%']);
  assert.equal(await page.locator('.op-details').count(),0,'Old operational detail is removed');
  await frame.locator('.dashboard-daily-activity.has-advance').waitFor();assert.match(await frame.locator('.dashboard-daily-activity.has-advance').textContent(),/Obra 1.*5 m/);await frame.waitForFunction(()=>document.querySelectorAll('.dashboard-daily-activity').length===2);assert.equal(await frame.locator('.dashboard-daily-activity:not(.has-advance)').textContent(),'Auxiliar 1');assert.equal(await frame.locator('.has-advance').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(23, 76, 43, 0.933)');
  await page.waitForFunction(()=>document.querySelector('.op-view-status').textContent.includes('2 / 2 obras ubicadas'));
  const marker=frame.locator('.dashboard-daily-activity.has-advance'),markBox=await marker.boundingBox();await page.mouse.move(markBox.x+10,markBox.y+5);await page.mouse.down();await page.mouse.move(markBox.x+60,markBox.y+30,{steps:5});await page.mouse.up();await page.waitForTimeout(50);const movedMarker=await marker.boundingBox();assert(Math.abs(movedMarker.x-markBox.x)>20,'Daily activity label can be dragged');
  const area=await page.locator('.op-view').boundingBox();assert(area.width*area.height>1440*900*.25,'Initial viewer must occupy at least one quarter of the viewport');
  assert.equal(await frame.locator('.dashboard-daily-activity.has-advance').evaluate(e=>getComputedStyle(e).fontSize),'8px');assert.equal(await page.locator('.op-weekly table').evaluate(e=>getComputedStyle(e).fontSize),'9px');
  await page.click('[data-action=text-larger]');await frame.waitForFunction(()=>[...document.querySelectorAll('.dashboard-daily-activity')].every(e=>getComputedStyle(e).fontSize==='9px'));assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('minecad-operation-label-size-v1'))),9);
  await page.click('[data-action=text-smaller]');await frame.waitForFunction(()=>[...document.querySelectorAll('.dashboard-daily-activity')].every(e=>getComputedStyle(e).fontSize==='8px'));
  const middle=page.locator('[data-split=middle]'),middleBox=await middle.boundingBox(),tableWidth=(await page.locator('.op-weekly').boundingBox()).width,chartWidth=(await page.locator('.op-chart').boundingBox()).width;
  await page.mouse.move(middleBox.x+middleBox.width/2,middleBox.y+middleBox.height/2);await page.mouse.down();await page.mouse.move(middleBox.x-70,middleBox.y+middleBox.height/2,{steps:6});await page.mouse.up();
  assert((await page.locator('.op-weekly').boundingBox()).width<tableWidth-50,'Dragging the middle separator resizes the plan table');assert((await page.locator('.op-chart').boundingBox()).width>chartWidth+50,'Dragging the middle separator gives space to the chart');
  await middle.focus();await page.keyboard.press('ArrowRight');assert((await page.locator('.op-weekly').boundingBox()).width>tableWidth-70,'Keyboard resizing also changes the table width');
  const planOpacity=await frame.evaluate(()=>{let opacity;window.__viewer.scene.traverse(o=>{if(o.isMesh&&o.userData.annualWork&&o.material.color?.getHex()===0x248bd1)opacity=o.material.opacity});return opacity});assert.equal(planOpacity,.72,'Operational plan is more opaque');
  const canvas=frame.locator('#canvas-container>canvas'),rect=await canvas.boundingBox();
  const before=await frame.evaluate(()=>({rotation:window.__viewer.scene.children.find(o=>o.isGroup).rotation.toArray(),camera:window.__viewer.camera.position.toArray()}));
  await page.mouse.move(rect.x+rect.width*.2,rect.y+rect.height*.2);await page.mouse.down();await page.mouse.move(rect.x+rect.width*.2+50,rect.y+rect.height*.2+25,{steps:7});await page.mouse.up();await page.waitForTimeout(80);
  const after=await frame.evaluate(()=>({rotation:window.__viewer.scene.children.find(o=>o.isGroup).rotation.toArray(),camera:window.__viewer.camera.position.toArray()}));assert.deepEqual(after.rotation,before.rotation,'Left drag pans without orbit');assert.notDeepEqual(after.camera,before.camera);
  for(const mode of ['planta','longitudinal']){
    await page.click('[data-action='+mode+']');await page.waitForTimeout(80);
    const extent=await frame.evaluate(()=>{const {scene,camera}=window.__viewer,group=scene.children.find(o=>o.isGroup);let maximum=0;scene.traverse(o=>{if(o.isMesh&&o.material.userData.rockEnabled){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).project(camera);maximum=Math.max(maximum,Math.abs(v.x),Math.abs(v.y))}}});return {maximum,rotation:group.rotation.toArray().slice(0,2)}});
    assert(extent.maximum<=.95,'Preset must fit the mine without manual zoom');assert.deepEqual(extent.rotation,[0,0],'Plan and longitudinal do not inherit the configured isometric orbit');
  }
  await page.click('[data-action=isometrico]');await page.waitForTimeout(70);
  assert.equal(await page.locator('[data-action=configure]').count(),0);assert.equal(await frame.locator('#btn-configure-dashboard-view').count(),0);
  const capturedRotation=await frame.evaluate(()=>window.__viewer.scene.children.find(o=>o.isGroup).rotation.toArray().slice(0,2));
  await page.click('[data-action=reset]');
  const divider=page.locator('[data-split=top]'),split=await divider.boundingBox(),originalHeight=(await page.locator('.op-gantt').boundingBox()).height;
  await page.mouse.move(split.x+split.width/2,split.y+split.height/2);await page.mouse.down();await page.mouse.move(split.x+split.width/2,split.y-80,{steps:8});await page.mouse.up();assert((await page.locator('.op-gantt').boundingBox()).height>originalHeight+50);
  assert(await page.evaluate(()=>localStorage.getItem('minecad-operation-layout-v2')));
  await page.click('button[data-max=view]');assert((await page.locator('.op-view').boundingBox()).height>area.height);await page.click('button[data-max=view]');
  await page.locator('.op-gantt-name').filter({hasText:'Obra 1'}).last().click();assert(await page.locator('.op-weekly tbody tr.selected').count());
  await frame.waitForFunction(()=>document.querySelectorAll('.dashboard-equipment').length===1);
  await page.click('[data-action=text-larger]');
  await page.click('button[data-mine=unificacion]');await page.waitForFunction(()=>document.querySelector('.op-gantt-name[title]')?.textContent==='Obra 2');assert.match(await page.locator('[data-metric="0"]').textContent(),/600/);
  await page.click('button[data-mine=santa-maria]');await page.waitForFunction(()=>document.querySelector('.op-gantt-name[title]')?.textContent==='Obra 1');frame=page.frames().find(f=>f.url().includes('dashboard=1'));await frame.waitForFunction(()=>window.__viewer&&document.getElementById('loading-overlay').classList.contains('hidden'));await page.waitForTimeout(250);
  await frame.locator('.dashboard-daily-activity').first().waitFor({state:'attached'});assert.equal(await frame.locator('.dashboard-daily-activity').first().evaluate(e=>getComputedStyle(e).fontSize),'9px','Label size survives mine changes');
  assert.deepEqual(await frame.evaluate(()=>window.__viewer.scene.children.find(o=>o.isGroup).rotation.toArray().slice(0,2)),capturedRotation,'Captured view is restored per mine');
  await page.locator('.op-gantt-name').filter({hasText:'Obra 1'}).last().click();
  await page.locator('[data-action=date]').fill('2026-12-10');await page.locator('[data-action=date]').dispatchEvent('change');await page.waitForFunction(()=>document.querySelector('.op-weekly-period').textContent.includes('Provisional de Mina al 10/12'));
  await page.locator('[data-action=date]').fill('2026-12-16');await page.locator('[data-action=date]').dispatchEvent('change');assert.match(await page.locator('.op-weekly-period').textContent(),/15\/12/);
  await page.click('button[data-max=weekly]');assert((await page.locator('.op-weekly').boundingBox()).width>1000);await page.click('button[data-max=weekly]');
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert(await page.locator('.op-side').isVisible());
  if(process.env.MINECAD_TEST_OUTPUT)await page.screenshot({path:path.join(process.env.MINECAD_TEST_OUTPUT,'operation-mobile.png'),fullPage:true});
  await page.setViewportSize({width:1440,height:900});await page.waitForTimeout(150);assert(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+15),'Desktop layout must fit after returning from a scrolled mobile layout');
  if(process.env.MINECAD_TEST_OUTPUT){fs.mkdirSync(process.env.MINECAD_TEST_OUTPUT,{recursive:true});await page.screenshot({path:path.join(process.env.MINECAD_TEST_OUTPUT,'operation.png'),fullPage:true});}
  await page.locator('#filterTo').fill('2026-12-14');await page.click('#applyFilters');await page.waitForFunction(()=>document.querySelector('.op-view-status').textContent.includes('0 con avance'));assert.equal(await frame.locator('.dashboard-daily-activity.has-advance').count(),0,'Changing cutoff clears the advance indicator');assert.equal(await frame.locator('.dashboard-daily-activity').count(),1,'Planned work remains labeled without advance');
  await page.click('[data-mode=executive]');assert(await page.locator('.dashboard-grid').isVisible());assert(!await page.locator('#operationWorkspace').isVisible());assert.equal(await page.locator('.mine-panel').count(),2);
  await page.waitForTimeout(100);const rendered=await frame.evaluate(()=>window.__viewer.renderer.info.render.frame);await page.waitForTimeout(150);assert.equal(await frame.evaluate(()=>window.__viewer.renderer.info.render.frame),rendered,'Hidden operational viewer must stop rendering');
  if(process.env.MINECAD_TEST_REAL==='1'){
    await page.unroute('**/*.xlsx');await page.unroute('**/models.json');await page.unroute('**/print/xlsx-reader.js*');
    await page.route('**/source-fixture',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><title>Source verification</title>'}));
    await page.goto('http://127.0.0.1:'+server.address().port+'/reporte-operativo-mina/source-fixture');
    for(const key of ['santa-maria','unificacion']){const info=await page.evaluate(async key=>{const {loadOperationWeeks}=await import('./operation-weekly-source.mjs?v=44');const data=await loadOperationWeeks({key},'2026-12');return {weeks:data.weeks.length,works:data.weeks.flatMap(w=>w.entries).length,warnings:data.warnings};},key);assert(info.weeks>0&&info.works>0,JSON.stringify(info));console.log('SOURCE '+key+': '+info.weeks+' semanas, '+info.works+' asignaciones.');}
  }
  assert.deepEqual(errors,[]);console.log('PASS: operativo integrado con Underground, plan, real, equipos, paneo, encuadres WCS, etiquetas café/verde, divisores, maximizar y cambio de mina.');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1});
