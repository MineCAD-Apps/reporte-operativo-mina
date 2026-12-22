const {chromium} = require(process.env.MINECAD_PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..'), workspace = path.resolve(root, '../../..');
const output = path.join(workspace, '.browser-tests/insumos-publicacion');
const sel = id => '[data-mine="unificacion"] [data-field="'+id.slice(1)+'"]';
fs.mkdirSync(output, {recursive:true});
const server = http.createServer((req,res) => {
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'dashboard.html';
  const file=path.resolve(root,name);
  if (!file.startsWith(root+path.sep) || !fs.existsSync(file)) {res.writeHead(404);return res.end();}
  res.setHeader('Content-Type', ({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png'})[path.extname(file)]||'text/plain');
  res.end(fs.readFileSync(file));
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({headless:true,executablePath:path.join(workspace,'.browser-tests/chromium_headless_shell-1234/chrome-headless-shell-win64/chrome-headless-shell.exe')});
  const page = await browser.newPage({acceptDownloads:true,viewport:{width:1440,height:1000}}), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    const RealDate=Date;
    globalThis.Date=class extends RealDate{constructor(...args){super(...(args.length?args:['2026-12-17T18:00:00Z']))}static now(){return RealDate.parse('2026-12-17T18:00:00Z')}};
    window.__mode='weekly';window.__queries=[];
    window.__reply=queries=>{
      window.__queries.push(queries);
      return queries.map(q=>{
        if(window.__mode==='drilling-error'&&q.action==='perforacion_disparos')return {id:q.id,ok:false,error:'Prueba de fallo'};
        const date=(q.params?.desde||'2026-12-01'), mina=q.params?.mina||'Santa Maria';
        let datos=[];
        if(q.action==='seguridad')datos={anioActual:2026,mesActual:12,fechaActual:'2026-12-16'};
        if(q.action==='personal')datos={};
        if(q.action==='plan_produccion_mensual'||q.action==='stock_patio')datos=null;
        if(q.action==='dias_reportados')datos=[date];
        if(q.action==='acarreo_planta')datos=[{fecha:date,mina,tonelaje:100}];
        if(q.action==='perforacion_disparos')datos=[{fecha:date,mina,barrenosDados:100,barrenosPegados:60}];
        if(q.action==='consumo_insumos'&&window.__mode==='live')datos=[['DIESEL',1000,'L'],['EXPLOSIVO',200,'kg'],['BROCA',4,'pza'],['BARRA',2,'pza']].map(([insumo,cantidad,unidad])=>({fecha:date,mina,insumo,cantidad,unidad}));
        return {id:q.id,ok:true,result:{ok:true,datos}};
      });
    };
  });
  await page.route('**/dashboard-snapshot-client.mjs',route=>route.fulfill({contentType:'text/javascript',body:'export class DashboardSnapshotClient {snapshot={generatedAt:"2026-12-16T18:00:00Z",dataThrough:{"Santa Maria":"2026-12-15","Unificación/Hallazgo":"2026-12-15"}};async call(method, queries){return window.__reply(queries)} dispose(){} authorizationUrl(){return "about:blank"}}'}));
  await page.route('https://cdn.jsdelivr.net/npm/chart.js',route=>route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(workspace,'.browser-tests/dashboard-review/chart.min.js'),'utf8')}));
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/dashboard.html`);
    const loaded=()=>page.waitForFunction(()=>['ready','partial'].includes(document.getElementById('statusText').dataset.loadState));
    await loaded();
    await page.fill('#filterTo','2026-12-16');
    await page.click('#applyFilters');await loaded();
    for(const key of ['santa-maria','unificacion'])await page.locator('[data-mine="'+key+'"] .executive-input-details>summary').click();
    const santa=field=>page.locator('[data-mine="santa-maria"] [data-field="'+field+'"]');
    assert.match(await santa('kpiBrocas').textContent(),/37\.3 pzas/);
    assert.match(await santa('kpiBarras').textContent(),/7\.3 pzas/);
    assert.match(await santa('kpiExplosiveTotal').textContent(),/1,015\.0 kg/);
    assert.match(await santa('kpiExplosiveRate').textContent(),/10\.1 kg\/t/);
    assert.match(await santa('inputsCoverage').textContent(),/27 vales.*15-dic/);
    assert.match(await santa('inputsNote').textContent(),/faltan consumos posteriores/);
    assert.equal(await page.locator('[data-mine="santa-maria"] .inline-detail').filter({has:page.locator('summary',{hasText:'Ver vales de explosivo de Santa María'})}).locator('tbody tr').count(),27);
    assert.match(await page.locator(sel('#inputsCoverage')).textContent(),/16 de 16/);
    assert.match(await page.locator('[data-mine="santa-maria"] [data-field="kpiDieselRate"]').textContent(),/239\.3 L\/t/);
    assert.match(await page.locator(sel('#kpiExplosiveTotal')).textContent(),/1,378\.1 kg/);
    assert.match(await page.locator(sel('#kpiDrilledMeters')).textContent(),/170\.0 m/);
    assert.equal(await page.locator(sel('#inputsMonthlyReport')).isDisabled(),true);
    const queries=await page.evaluate(()=>window.__queries.at(-1));
    for(const action of ['consumo_insumos','perforacion_disparos'])assert.equal(queries.find(q=>q.action===action).params.desde,'2026-12-01');
    assert.equal(queries.filter(q=>q.action==='perforacion_disparos').length,2);
    for(const width of [1440,390]){
      await page.setViewportSize({width,height:1000});if(width<700)await page.click('[data-executive-view="unificacion"]');
      await page.locator('[data-mine="unificacion"] .inputs-panel').scrollIntoViewIfNeeded();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'No overflow at '+width);
      await page.locator('[data-mine="unificacion"] .inputs-panel').screenshot({path:path.join(output,`kpi-${width}.png`)});
    }
    await page.setViewportSize({width:1440,height:1000});
    await page.fill('#filterTo','2026-12-17');await page.click('#applyFilters');await loaded();
    assert.match(await santa('kpiDieselTotal').textContent(),/24,330\.5 L/);
    assert.match(await santa('kpiBrocas').textContent(),/37\.3 pzas/);
    assert.match(await santa('kpiBarras').textContent(),/7\.3 pzas/);
    assert.match(await santa('kpiBrocaRate').textContent(),/4\.6 m\/broca/);
    assert.match(await santa('kpiBarraRate').textContent(),/23\.4 m\/barra/);
    await page.fill('#filterFrom','2026-12-03');await page.fill('#filterTo','2026-12-09');await page.click('#applyFilters');await loaded();
    assert.match(await santa('kpiBrocas').textContent(),/20\.0 pzas/);assert.match(await santa('kpiBarras').textContent(),/2\.0 pzas/);
    await page.fill('#filterFrom','2026-11-01');await page.fill('#filterTo','2026-11-30');
    await page.click('#applyFilters');await loaded();
    assert.equal(await page.locator(sel('#inputsCloseConfirm')).isDisabled(),true,'Archive November missing first 8 days');
    await page.evaluate(()=>window.__mode='live');await page.click('#applyFilters');await loaded();
    assert.match(await page.locator(sel('#kpiBrocaRate')).textContent(),/42\.5 m\/broca/);
    assert.equal(await page.locator(sel('#inputsMonthlyReport')).isDisabled(),true,'Requires explicit validation');
    await page.check(sel('#inputsCloseConfirm'));
    const downloadPromise=page.waitForEvent('download');await page.click(sel('#inputsMonthlyReport'));
    const download=await downloadPromise;await download.saveAs(path.join(output,download.suggestedFilename()));
    const report=fs.readFileSync(path.join(output,download.suggestedFilename()),'utf8');
    assert.match(report,/42.5/);assert.match(report,/valores fijos/);assert.match(report,/2026-11-01 a 2026-11-30/);
    await page.fill('#filterTo','2026-12-16');assert.equal(await page.locator(sel('#inputsMonthlyReport')).isDisabled(),true);
    await page.evaluate(()=>window.__mode='drilling-error');await page.click('#applyFilters');await loaded();
    assert.equal(await page.locator(sel('#kpiBrocaRate')).textContent(),'—');
    assert.match(await page.locator(sel('#inputsNote')).textContent(),/Faltan registros válidos/);
    assert.equal(await page.locator('#errorBox').isVisible(),false,'Optional drilling failure preserves the rest of dashboard');
    assert.deepEqual(errors,[]);
    console.log('PASS: monthly scope, corrected kg, archive coverage, desktop/mobile, validated fixed report download, stale filter invalidation, isolated drilling failure.');
  } finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1});
