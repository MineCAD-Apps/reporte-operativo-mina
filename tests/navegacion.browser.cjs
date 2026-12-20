const {chromium}=require(process.env.MINECAD_PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const file=path.resolve(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html');if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,executablePath:process.env.MINECAD_CHROMIUM_EXECUTABLE});
 try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const OriginalDate=Date;globalThis.Date=class extends OriginalDate{constructor(...args){super(...(args.length?args:['2026-12-18T18:00:00Z']));}static now(){return OriginalDate.parse('2026-12-18T18:00:00Z')}};});
  await page.route('**/mantenimiento-conexion.mjs',r=>r.fulfill({contentType:'text/javascript',body:'export const maintenanceConnection={apiUrl:null};'}));
  if(process.env.MINECAD_CHART_JS)await page.route('https://cdn.jsdelivr.net/npm/chart.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(process.env.MINECAD_CHART_JS)}));
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  for(const [project,label] of [['planeador-produccion-mina','Planeador de prueba'],['Underground','Visor de prueba']])await page.route(`https://minecad-apps.github.io/${project}/**`,r=>r.fulfill({contentType:'text/html',body:`<html><head><title>${label}</title></head><body><header><a href="https://minecad-apps.github.io/reporte-operativo-mina/">Inicio</a></header><h1>${label}</h1></body></html>`}));
  const base=`http://127.0.0.1:${server.address().port}`;await page.goto(base+'/index.html');await page.waitForURL('**/dashboard.html');
  await page.locator('.minecad-sidebar').waitFor();await page.waitForFunction(()=>document.getElementById('statusText').textContent==='Ambas minas actualizadas');
  const nav=page.getByRole('navigation',{name:'Áreas de MineCAD',exact:true});assert.equal(await nav.getByRole('link').count(),10);assert.equal(await nav.locator('[aria-current=page]').getAttribute('aria-label'),'Dashboard Gerencia');
  assert.equal(await page.locator('iframe').count(),0,'landing dashboard is native, not nested in a frame');assert.equal(await page.locator('a.back-link').count(),0);
  if(process.env.MINECAD_TEST_OUTPUT){fs.mkdirSync(process.env.MINECAD_TEST_OUTPUT,{recursive:true});await page.screenshot({path:path.join(process.env.MINECAD_TEST_OUTPUT,'dashboard-barra-lateral.png'),fullPage:true});}
  await page.getByRole('button',{name:'Contraer menú lateral',exact:true}).click();assert(await page.locator('body').evaluate(e=>e.classList.contains('minecad-nav-collapsed')));assert.equal(await nav.getByRole('link').count(),10);
  for(const [name,pathPart] of [['Mantenimiento','area=mantenimiento'],['Laboratorio','area=laboratorio'],['Planta','area=planta'],['Seguridad y medio ambiente','area=seguridad-medio-ambiente'],['Personal','area=personal'],['Almacén/Compras','area=almacen-compras'],['Planeación de producción y escenarios','modulo=planeacion'],['Visualizador 3D','modulo=visualizador'],['Operación mina','vista=operacion'],['Dashboard Gerencia','dashboard.html']]){
    await nav.getByRole('link',{name,exact:true}).click();await page.locator('.minecad-sidebar').waitFor();assert(page.url().includes(pathPart));assert.equal(await nav.locator('[aria-current=page]').getAttribute('aria-label'),name);assert.equal(await page.locator('.minecad-sidebar').count(),1);assert(await page.locator('body').evaluate(e=>e.classList.contains('minecad-nav-collapsed')),'collapse persists between areas');
    if(name==='Mantenimiento'){await page.waitForFunction(()=>document.querySelectorAll('.equipment-card').length===16);await page.getByRole('button',{name:/Scooptram 06/}).click();assert(await page.locator('dialog').evaluate(e=>e.open));await page.keyboard.press('Escape');}
    if(name==='Planeación de producción y escenarios'||name==='Visualizador 3D'){assert.match(await page.locator('.minecad-module-frame').getAttribute('src'),/https:\/\/minecad-apps.github.io\//);await page.frameLocator('.minecad-module-frame').getByRole('heading').waitFor();}
  }
  await page.getByRole('button',{name:'Expandir menú lateral',exact:true}).click();
  for(const width of [900,768,700,390,320]){await page.setViewportSize({width,height:1000});await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth);}
  await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Abrir menú de áreas',exact:true}).waitFor();
  assert.equal(await nav.getByRole('link',{name:'Mantenimiento',exact:true}).isVisible(),false);
  await page.getByRole('button',{name:'Abrir menú de áreas',exact:true}).click();assert(await nav.getByRole('link',{name:'Mantenimiento',exact:true}).isVisible());assert(await page.locator('main').evaluate(e=>e.inert));
  if(process.env.MINECAD_TEST_OUTPUT)await page.screenshot({path:path.join(process.env.MINECAD_TEST_OUTPUT,'menu-lateral-movil.png'),fullPage:true});
  await page.keyboard.press('Escape');assert.equal(await page.locator('main').evaluate(e=>e.inert),false);assert.equal(await page.getByRole('button',{name:'Abrir menú de áreas',exact:true}).getAttribute('aria-expanded'),'false');
  await page.getByRole('button',{name:'Abrir menú de áreas',exact:true}).click();await nav.getByRole('link',{name:'Mantenimiento',exact:true}).click();await page.locator('#fleetTitle').waitFor();assert.equal(await nav.getByRole('link',{name:'Mantenimiento',exact:true}).isVisible(),false);
  for(const width of [390,320,900,1440]){await page.setViewportSize({width,height:1000});await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth);}
  await page.getByRole('link',{name:'Vista general',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('.spoke').length===10);assert.equal(await page.locator('.module-node').count(),10);assert.equal(await page.locator('.module-node[href="modulo.html?modulo=planeacion"]').count(),1);
  assert.deepEqual(errors,[]);console.log('PASS: direct executive landing, ten areas in one click, persistent active/collapsed sidebar, framed tools, maintenance modal, mobile drawer/Escape/inert, responsive layout and optional circular overview.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
