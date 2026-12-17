const {chromium}=require(process.env.MINECAD_PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(pathname==='/reporte-operativo-mina/test.html'){res.setHeader('Content-Type','text/html');return res.end('<meta charset="utf-8"><link rel="stylesheet" href="operation-dashboard.css"><style>body{margin:12px;font-family:Arial}#widget{width:min(650px,100%);height:650px;display:flex;flex-direction:column}</style><section id="widget" class="op-panel op-weekly"></section>');}
  const file=path.resolve(root,decodeURIComponent(pathname).replace(/^\/reporte-operativo-mina\//,''));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type',file.endsWith('.json')?'application/json':file.endsWith('.css')?'text/css':'text/javascript');res.end(fs.readFileSync(file));
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({headless:true,executablePath:process.env.MINECAD_CHROMIUM_EXECUTABLE});
  try{
    const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    const moduleRoute=(glob,body)=>page.route(glob,r=>r.fulfill({contentType:'text/javascript',body}));
    await moduleRoute('**/print/xlsx-reader.js*',`export async function readMiningWorkbook(){return {format:'daily',days:[{date:'2026-12-15',week:'2026-12-15',end:'2026-12-21',name:'Obra prueba',unit:'m',metres:10,material:'M'}]}}`);
    await moduleRoute('**/print/mining-geometry.js',`export const expandFlexiblePlan=()=>({days:[],periods:[]});`);
    await moduleRoute('**/print/work-annotations.js',`export const workClassification=()=>({material:'M'});`);
    await moduleRoute('**/production-catalog.js*',`export const discoverPlans=async()=>({files:['plan_mensual_2026-12.xlsx']});`);
    await moduleRoute('**/print/plan-file.js',`export const planFilePeriod=()=> '2026-12';`);
    await page.route('**/models.json',r=>r.fulfill({json:{planMensual:'plan_mensual_2026-12.xlsx'}}));
    await page.route('**/*.xlsx',r=>r.fulfill({body:'fixture'}));
    await page.route('**/Proy_Diseno_Semanal.json',r=>r.fulfill({json:[]}));
    await page.goto('http://127.0.0.1:'+server.address().port+'/reporte-operativo-mina/test.html');
    await page.evaluate(async()=>{
      const {createWeeklyWidget}=await import('/reporte-operativo-mina/operation-weekly-widget.mjs?v=54');
      window.calls=[];
      window.widget=createWeeklyWidget({root:document.querySelector('#widget'),onSelect(){},query:async specs=>{
        window.calls.push(specs);return specs.map(q=>({id:q.id,ok:true,result:{ok:true,datos:q.action==='dias_reportados'?['2026-12-15']:[{fecha:'2026-12-15',obra:'Obra prueba',metrosLineales:9,material:'MINERAL'}]}}));
      }});
      window.snapshot={period:{from:'2026-10-01',to:'2026-12-17',month:'2026-12',cutoff:'2026-12-17'},catalogs:[]};
      await widget.update({mine:{key:'santa-maria',value:'Santa Maria'},snapshot,date:'2026-12-03'});
    });
    assert.match(await page.locator('.op-weekly-period').textContent(),/02\/12 al 08\/12.*Cierre oficial al 08\/12/);
    assert.match(await page.locator('tfoot').textContent(),/22.29/);
    assert.equal(await page.evaluate(()=>calls.length),0,'Official closures must not query or sum daily Mine records');
    assert.equal(await page.locator('tbody tr').count(),10);
    if(process.env.MINECAD_TEST_OUTPUT){fs.mkdirSync(process.env.MINECAD_TEST_OUTPUT,{recursive:true});for(const width of [1280,390]){await page.setViewportSize({width,height:800});await page.locator('#widget').screenshot({path:path.join(process.env.MINECAD_TEST_OUTPUT,'oficial-'+width+'.png')});}}
    await page.evaluate(()=>widget.setDate('2026-12-16'));
    assert.match(await page.locator('.op-weekly-period').textContent(),/Provisional de Mina al 16\/12/);
    assert.match(await page.locator('tfoot').textContent(),/90%|90.00%/);
    assert.equal(await page.evaluate(()=>calls[0][0].params.hasta),'2026-12-16');
    await page.evaluate(()=>widget.update({mine:{key:'unificacion',value:'Unificación/Hallazgo'},snapshot,date:'2026-12-03'}));
    assert.match(await page.locator('tfoot').textContent(),/27.8/);
    assert.match(await page.locator('.op-weekly-period').textContent(),/01\/12 al 07\/12/);
    const count=await page.evaluate(()=>calls.length);
    await page.evaluate(()=>widget.setDate('2026-11-26'));
    assert.match(await page.locator('tfoot').textContent(),/31.13/);
    assert.equal(await page.evaluate(()=>calls.length),count);
    await page.evaluate(()=>widget.update({mine:{key:'santa-maria',value:'Santa Maria'},snapshot,date:'2026-11-26'}));
    assert.match(await page.locator('tfoot').textContent(),/19.77/);
    assert.match(await page.locator('.op-weekly-period').textContent(),/25\/11 al 01\/12/);
    await page.route('**/models.json',r=>r.fulfill({status:503,body:'offline'}));
    await page.evaluate(async()=>{widget.clear();await widget.update({mine:{key:'santa-maria',value:'Santa Maria'},snapshot,date:'2026-12-03'});});
    assert.match(await page.locator('tfoot').textContent(),/22.29/,'Official data works even when plan catalogue is unavailable');
    assert.deepEqual(errors,[]);
    console.log('PASS: real source loader and widget, official precedence, separate mine calendars, whole-week totals, zero daily queries on closures, selected date, cross-month history, provisional real and plan outage.');
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
