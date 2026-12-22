const {chromium}=require(process.env.MINECAD_PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.MINECAD_CHROMIUM_EXECUTABLE});
 try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const RealDate=Date;globalThis.Date=class extends RealDate{constructor(...args){super(...(args.length?args:['2026-12-18T18:00:00Z']))}static now(){return RealDate.parse('2026-12-18T18:00:00Z')}};});
  await page.route('**/mantenimiento-conexion.mjs',r=>r.fulfill({contentType:'text/javascript',body:'export const maintenanceConnection={apiUrl:null};'}));
  await page.route('**/fuentes-config.mjs*',r=>r.fulfill({contentType:'text/javascript',body:'export const fuentes=Object.fromEntries(["equipos","mantenimiento","costos"].map(id=>[id,{id,url:null}]));'}));
  const base=`http://127.0.0.1:${server.address().port}`;
  await page.goto(base+'/area.html?area=mantenimiento');await page.waitForFunction(()=>document.querySelectorAll('.equipment-time-row').length===16);
  const work=page.locator('.maintenance-workspace'),divider=page.getByRole('separator');
  const size=await work.boundingBox(),left=await page.locator('.maintenance-board').boundingBox();assert(Math.abs(left.width/size.width-2/3)<.01);
  assert.equal(await page.locator('.equipment-time-group').count(),2);
  assert.deepEqual(await page.locator('.equipment-time-group h3').allTextContents(),['Santa María','Unificación/Hallazgo']);
  assert.equal(await page.locator('.equipment-time-row details,.equipment-time-row summary,.equipment-time-row small').count(),0);
  assert(await page.locator('.equipment-time-bar>.worked').count()>0,'real operational data loaded');
  assert(await page.locator('.equipment-times-chart').evaluate(e=>e.scrollHeight===e.clientHeight&&getComputedStyle(e).overflowY==='visible'),'all rows visible without an inner scrollbar');
  assert(await page.locator('.equipment-time-row').evaluateAll(rows=>rows.every(row=>{const name=row.querySelector('.equipment-time-heading').getBoundingClientRect(),bar=row.querySelector('.equipment-time-bar').getBoundingClientRect();return Math.abs((name.top+name.height/2)-(bar.top+bar.height/2))<2&&row.getBoundingClientRect().height<=24;})),'one compact horizontal line per equipment');
  await divider.focus();await page.keyboard.press('ArrowLeft');assert.equal(await divider.getAttribute('aria-valuenow'),'64');
  const handle=await divider.boundingBox();await page.mouse.move(handle.x+6,handle.y+50);await page.mouse.down();await page.mouse.move(size.x+size.width*.55,handle.y+50);await page.mouse.up();assert(Number(await divider.getAttribute('aria-valuenow'))<57);
  await page.reload();await page.waitForFunction(()=>document.querySelectorAll('.equipment-time-row').length===16);assert(Number(await divider.getAttribute('aria-valuenow'))<57,'persisted splitter');
  await page.getByLabel('Mes del acumulado de equipos').fill('2026-11');await page.getByLabel('Mes del acumulado de equipos').dispatchEvent('change');assert.match(await page.locator('.equipment-times [role=status]').textContent(),/2026-11-30/);
  for(const width of [1440,900,850,390,320]){await page.setViewportSize({width,height:1000});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no overflow ${width}`);}
  await page.setViewportSize({width:1440,height:1000});await page.getByLabel('Mes del acumulado de equipos').fill('2026-12');await page.getByLabel('Mes del acumulado de equipos').dispatchEvent('change');
  if(process.env.MINECAD_SCREENSHOT){await divider.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.screenshot({path:process.env.MINECAD_SCREENSHOT,fullPage:true});}
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'data/dashboard/latest.json'))),snapshot=JSON.parse(fs.readFileSync(path.join(root,'data/dashboard',manifest.file)));
  snapshot.tables.ESTADO_EQUIPOS.values=[['ID_REPORTE','FECHA','MINA','PERIODO','EQUIPO','HORAS_OPERADAS','HORAS_TIEMPO_MUERTO','HORAS_FUERA_SERVICIO','HORAS_MANTENIMIENTO_PREVENTIVO'],['test-1',{$date:'2026-12-01T06:00:00.000Z'},'Santa Maria','Día completo','ST 06',8,4,2,2],['test-2',{$date:'2026-12-02T06:00:00.000Z'},'Santa Maria','Día completo','ST 06',8,4,2,2]];
  const json=JSON.stringify(snapshot),hash=crypto.createHash('sha256').update(json).digest('hex');
  await page.route('**/data/dashboard/latest.json?*',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({...manifest,sha256:hash,file:`snapshot-${hash}.json`})}));
  await page.route(`**/snapshot-${hash}.json`,r=>r.fulfill({contentType:'application/json',body:json}));
  await page.getByRole('button',{name:'Actualizar',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.equipment-time-row .preventive'));
  const first=page.locator('.equipment-time-group[data-mine="santa-maria"] .equipment-time-row').first();assert.match(await first.textContent(),/Scooptram 06/);assert.equal(await first.locator('.equipment-time-bar>span').count(),5);assert.match(await first.locator('[role=img]').getAttribute('aria-label'),/Horas trabajadas: 16 h/);
  assert.equal(await page.locator('.equipment-time-group[data-mine="unificacion"] .equipment-time-row').count(),8,'other mine stays separate');
  await page.getByLabel('Mes del acumulado de equipos').fill('2027-01');await page.getByLabel('Mes del acumulado de equipos').dispatchEvent('change');assert.equal(await page.locator('.equipment-time-bar>.worked').count(),0);assert.equal(await first.locator('.equipment-time-bar').getAttribute('title'),'Sin registros del mes');
  await page.route('**/data/dashboard/latest.json?*',r=>r.fulfill({status:503,body:'unavailable'}));await page.getByRole('button',{name:'Actualizar',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.equipment-times [role=status]').textContent.includes('No se pudieron actualizar'));
  assert.equal(await page.locator('.equipment-time-row').count(),0);assert.deepEqual(errors,[]);
  console.log('PASS: real monthly source, four categories, percentages, sorting, missing data, month changes, pointer/keyboard splitter persistence, mobile and source failures.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
