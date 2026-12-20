const {chromium}=require(process.env.MINECAD_PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/planeador-produccion-mina/'){res.setHeader('Content-Type','text/html');return res.end('<html><head><link rel="stylesheet" href="/plan.css"></head><body><header><a class="brand">Planeación</a><nav><a href="planeacion.html">Programar</a><a href="comparacion-planes.html">Comparar planes</a><a href="https://docs.google.com/spreadsheets/">Base de datos</a></nav></header><main><div class="heading"><div><h1>Planeación y escenarios</h1><p id="connection">Base consultada</p></div><div class="actions"><button>Actualizar base</button></div></div><h2 id="planName">Plan de prueba</h2></main></body></html>');}
 if(pathname==='/Underground/'){res.setHeader('Content-Type','text/html');return res.end('<html><body><header id="topbar"><a class="logo">Underground · Visor Mina 3D</a><button>Menú</button></header></body></html>');}
 const file=path.resolve(root,decodeURIComponent(pathname).slice(1)||'index.html');if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,executablePath:process.env.MINECAD_CHROMIUM_EXECUTABLE});
 try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const OriginalDate=Date;globalThis.Date=class extends OriginalDate{constructor(...args){super(...(args.length?args:['2026-12-18T18:00:00Z']));}static now(){return OriginalDate.parse('2026-12-18T18:00:00Z')}};});
  await page.addInitScript(()=>localStorage.setItem('minecad.navigation.collapsed','false'));
  await page.route('**/mantenimiento-conexion.mjs',r=>r.fulfill({contentType:'text/javascript',body:'export const maintenanceConnection={apiUrl:null};'}));
  if(process.env.MINECAD_CHART_JS)await page.route('https://cdn.jsdelivr.net/npm/chart.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(process.env.MINECAD_CHART_JS)}));
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  // GitHub project pages share an origin in production; mirror that with local fixtures.
  await page.route('**/modulo.mjs?*',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(root,'modulo.mjs'),'utf8').replace('new URL(area.url)',"new URL(area.url.replace('https://minecad-apps.github.io/',location.origin+'/'))")}));
  const base=`http://127.0.0.1:${server.address().port}`;await page.goto(base+'/index.html');await page.waitForURL('**/dashboard.html');
  await page.locator('.minecad-sidebar').waitFor();await page.waitForFunction(()=>document.getElementById('statusText').textContent==='Ambas minas actualizadas');
  const nav=page.getByRole('navigation',{name:'Áreas de MineCAD',exact:true});assert.equal(await nav.getByRole('link').count(),10);assert.equal(await nav.locator('[aria-current=page]').getAttribute('aria-label'),'Dashboard Gerencia');
  assert.equal(await page.locator('iframe').count(),0,'landing dashboard is native, not nested in a frame');assert.equal(await page.locator('a.back-link').count(),0);
  if(process.env.MINECAD_TEST_OUTPUT){fs.mkdirSync(process.env.MINECAD_TEST_OUTPUT,{recursive:true});await page.screenshot({path:path.join(process.env.MINECAD_TEST_OUTPUT,'dashboard-barra-lateral.png'),fullPage:true});}
  assert(await page.locator('body').evaluate(e=>e.classList.contains('minecad-nav-collapsed')),'always collapsed despite the saved preference');assert.equal(await page.locator('.minecad-nav-collapse').count(),0);
  await nav.getByRole('link',{name:'Mantenimiento',exact:true}).hover();await page.getByRole('tooltip').waitFor();assert.equal(await page.getByRole('tooltip').textContent(),'Mantenimiento');
  await page.mouse.move(300,30);assert.equal(await page.getByRole('tooltip').isVisible(),false);
  for(const [name,pathPart] of [['Mantenimiento','area=mantenimiento'],['Laboratorio','area=laboratorio'],['Planta','area=planta'],['Seguridad y medio ambiente','area=seguridad-medio-ambiente'],['Personal','area=personal'],['Almacén/Compras','area=almacen-compras'],['Planeación de producción y escenarios','modulo=planeacion'],['Visualizador 3D','modulo=visualizador'],['Operación mina','vista=operacion'],['Dashboard Gerencia','dashboard.html']]){
    await nav.getByRole('link',{name,exact:true}).click();await page.locator('.minecad-sidebar').waitFor();assert(page.url().includes(pathPart));assert.equal(await nav.locator('[aria-current=page]').getAttribute('aria-label'),name);assert.equal(await page.locator('.minecad-sidebar').count(),1);assert(await page.locator('body').evaluate(e=>e.classList.contains('minecad-nav-collapsed')),'collapse persists between areas');
    if(name==='Mantenimiento'){await page.waitForFunction(()=>document.querySelectorAll('.equipment-card').length===16);assert.equal(await page.locator('.topbar h1').evaluate(e=>getComputedStyle(e).fontSize),'17px');assert.equal(await page.locator('.equipment-card-copy>strong').first().evaluate(e=>getComputedStyle(e).fontSize),'12px');await page.getByRole('button',{name:/Scooptram 06/}).click();assert(await page.locator('dialog').evaluate(e=>e.open));await page.keyboard.press('Escape');}
    if(name==='Laboratorio'){assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).fontSize),'12px');assert.equal(await page.locator('.section-heading h2').first().evaluate(e=>getComputedStyle(e).fontSize),'15px');}
    if(name==='Planeación de producción y escenarios'){
      const frame=page.frameLocator('.minecad-module-frame');await frame.locator('.minecad-planner').waitFor();await frame.locator('body>header').waitFor({state:'hidden'});
      assert.equal(await frame.locator('body>header').isVisible(),false);assert.equal(await frame.locator('.heading h1').isVisible(),false);assert.equal(await frame.locator('body').evaluate(e=>getComputedStyle(e).fontSize),'12px');
      assert.equal(await frame.getByRole('link',{name:'Comparar planes',exact:true}).count(),1);assert(await frame.locator('.minecad-planner-actions').isVisible());assert(await frame.getByRole('heading',{name:'Plan de prueba',exact:true}).isVisible());
    }
    if(name==='Visualizador 3D'){const frame=page.frameLocator('.minecad-module-frame');await frame.getByRole('button',{name:'Menú',exact:true}).waitFor();assert.equal(await frame.locator('#topbar .logo').isVisible(),false);}
  }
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
