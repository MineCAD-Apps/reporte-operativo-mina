const {chromium}=require(process.env.MINECAD_PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const source=path.resolve(__dirname,'..'),draft=source;
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),before=url.pathname.startsWith('/before/'),name=decodeURIComponent(url.pathname).replace(/^\/before\//,'/').slice(1)||'dashboard.html';let file=path.join(before?source:draft,name);if(!fs.existsSync(file))file=path.join(source,name);if(!file.startsWith(source+path.sep)&&!file.startsWith(draft+path.sep)){res.writeHead(403);return res.end()}if(!fs.existsSync(file)){res.writeHead(404);return res.end()}const type={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png'};res.setHeader('Content-Type',(type[path.extname(file)]||'text/plain')+';charset=utf-8');res.end(fs.readFileSync(file))});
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
    case 'movimiento_material':datos=[{equipo:'ST-'+f,tonelajeEstimado:50*f}];break;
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
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,executablePath:process.env.MINECAD_CHROMIUM_EXECUTABLE});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(installFixtures);
  await page.route('**/dashboard-snapshot-client.mjs',r=>r.fulfill({contentType:'text/javascript',body:"export class DashboardSnapshotClient{snapshot={generatedAt:'2026-12-16T18:00:00Z',dataThrough:{'Santa Maria':'2026-12-15','Unificación/Hallazgo':'2026-12-15'}};async call(method,queries){return window.__fakeReply(queries)}dispose(){}authorizationUrl(){return 'about:blank'}}"}));
  if(process.env.MINECAD_CHART_JS)await page.route('https://cdn.jsdelivr.net/npm/chart.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(process.env.MINECAD_CHART_JS)}));
  const base='http://127.0.0.1:'+server.address().port;
  await page.goto(base+'/dashboard.html');await page.waitForFunction(()=>document.getElementById('statusText').textContent==='Ambas minas actualizadas');
  const mine=key=>page.locator('[data-mine="'+key+'"]'),field=(key,id)=>mine(key).locator('[data-field="'+id+'"]');
  assert.equal(await page.locator('#filterMine').count(),0);assert.equal(await page.locator('.mine-panel').count(),2);
  assert.equal(await field('santa-maria','monthPlantActual').textContent(),'300.0 t');assert.equal(await field('unificacion','monthPlantActual').textContent(),'600.0 t');
  assert.match(await field('santa-maria','tumblePlanChart').textContent(),/100\.0 t/);assert.match(await field('unificacion','tumblePlanChart').textContent(),/240\.0 t/);
  assert.equal(await field('santa-maria','kpiAvailability').textContent(),'100.0%');assert.equal(await field('unificacion','kpiAvailability').textContent(),'50.0%');
  assert.equal(await page.locator('#kpiPlantillaActual').textContent(),'112');
  const queries=await page.evaluate(()=>window.__requests.at(-1));assert.equal(queries.filter(q=>q.action==='seguridad').length,1);assert.equal(queries.filter(q=>q.action==='personal').length,1);assert.equal(new Set(queries.map(q=>q.id)).size,queries.length);assert.equal(queries.length,33);
  assert.deepEqual(await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(x=>x.id);return ids.filter((id,i)=>ids.indexOf(id)!==i)}),[],'No duplicate field or chart IDs');
  for(const size of [{width:1440,height:900},{width:1366,height:768},{width:1920,height:1080},{width:390,height:844}]){
   await page.setViewportSize(size);await page.waitForTimeout(350);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal page overflow '+size.width);
   if(size.width>=1366){const first=await mine('santa-maria').boundingBox(),second=await mine('unificacion').boundingBox();assert(Math.abs(first.y-second.y)<1,'Mines must remain side by side');const bottom=await field('santa-maria','kpiExploration').boundingBox();assert(bottom.y+bottom.height<size.height,'Primary metrics must fit on first screen '+size.width);}
   if(process.env.MINECAD_TEST_OUTPUT){fs.mkdirSync(process.env.MINECAD_TEST_OUTPUT,{recursive:true});await page.screenshot({path:path.join(process.env.MINECAD_TEST_OUTPUT,'dashboard-'+size.width+'.png'),fullPage:true});}
  }
  await page.setViewportSize({width:1440,height:900});
  for(const key of ['santa-maria','unificacion']){await mine(key).locator('[data-field="productionDetail"]>summary').click();assert(await field(key,'productionDetail').evaluate(el=>el.open));}
  assert(await field('santa-maria','productionDetail').evaluate(el=>el.open),'Opening one mine must preserve the other mine detail');
  assert.equal(await field('santa-maria','productionBody').locator('tr').count(),2);assert.equal(await field('unificacion','productionBody').locator('tr').count(),2);
  await page.evaluate(()=>window.__failMine=true);await page.click('#applyFilters');await page.waitForFunction(()=>!document.getElementById('applyFilters').disabled);
  assert(await mine('unificacion').evaluate(el=>el.classList.contains('is-stale')));assert(!await mine('santa-maria').evaluate(el=>el.classList.contains('is-stale')));assert.match(await page.locator('#errorBox').textContent(),/Unificación/);
  await page.evaluate(()=>window.__failMine=false);await page.fill('#filterFrom','2027-01-01');await page.fill('#filterTo','2027-01-31');await page.click('#applyFilters');await page.waitForFunction(()=>document.getElementById('statusText').textContent==='Ambas minas actualizadas');
  assert.equal((await page.evaluate(()=>window.__requests.at(-1))).length,23,'Future months must not query an inverted date range');
  assert.deepEqual(errors,[]);console.log('PASS: two mines, scoped densities/metas, global data queried once, 33-query batch, dates, partial failure, responsive layout and details.');
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
