const {chromium}=require(process.env.MINECAD_PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
const calendar=page=>page.locator('#safetyCalendarGrid .calendar-cell').evaluateAll(cells=>cells.map(cell=>({day:cell.textContent,state:cell.className,title:cell.title})));
const days=page=>page.locator('.safety-days strong').allTextContents();
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.MINECAD_CHROMIUM_EXECUTABLE});
 try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  if(process.env.MINECAD_CHART_JS)await page.route('https://cdn.jsdelivr.net/npm/chart.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(process.env.MINECAD_CHART_JS)}));
  await page.route('https://script.google.com/**',r=>r.abort());
  const base='http://127.0.0.1:'+server.address().port;
  await page.goto(base+'/dashboard.html');
  await page.waitForFunction(()=>document.getElementById('statusText').dataset.loadState==='ready');
  assert.equal(await page.locator('.security-panel .safety-indices').count(),0);
  assert.equal(await page.getByRole('heading',{name:'Calendario de accidentes',exact:true}).count(),1);
  assert.equal(await page.locator('.safety-days strong').count(),5);
  const executiveCalendar=await calendar(page),executiveDays=await days(page);assert(executiveCalendar.length>=28);
  await page.goto(base+'/area.html?area=seguridad-medio-ambiente');
  await page.waitForFunction(()=>document.getElementById('sourceState').textContent==='Fuente consultada');
  assert.equal(await page.getByRole('heading',{name:'Seguridad y medio ambiente',exact:true}).count(),1);
  assert.equal(await page.locator('.security-area .safety-indices strong').count(),3);
  const indices=await page.locator('.safety-indices strong').allTextContents();assert(indices.every(value=>/^\d+\.\d{3}$/.test(value)));
  const events=rows=>rows.map(r=>({...r,state:r.state.replace('unverified','safe'),title:r.title.split(' · Sin evento en el archivo')[0]}));assert.deepEqual(events(await calendar(page)),events(executiveCalendar));assert.deepEqual(await days(page),executiveDays);
  assert.equal(await page.locator('#areaMetrics').isVisible(),false);
  assert.equal(await page.locator('iframe').count(),0,'Seguridad reads the published JSON without a Google iframe');
  const areaCalendar=await calendar(page);
  await page.route('**/data/dashboard/latest.json*',r=>r.fulfill({status:503,body:'Unavailable'}));
  await page.getByRole('button',{name:'Actualizar',exact:true}).click();
  await page.waitForFunction(()=>document.getElementById('sourceState').textContent.includes('sin actualizar'));
  assert.deepEqual(await calendar(page),areaCalendar);assert.deepEqual(await page.locator('.safety-indices strong').allTextContents(),indices);
  await page.unroute('**/data/dashboard/latest.json*');
  for(const width of [390,320]){
   await page.setViewportSize({width,height:950});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert(await page.locator('.security-area').isVisible());
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: Gerencia con calendario/días, Seguridad con tres índices, fuente compartida, mismos eventos y conteos con advertencia de cobertura en Gerencia, conservación ante fallos y móvil.');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
