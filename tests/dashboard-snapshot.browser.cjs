const {chromium}=require(process.env.MINECAD_PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!p.startsWith(root+path.sep)||!fs.existsSync(p)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',/\.m?js$/.test(p)?'text/javascript':p.endsWith('.json')?'application/json':p.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(p));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.MINECAD_CHROMIUM_EXECUTABLE});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000},serviceWorkers:'block',timezoneId:'America/Mexico_City'}),errors=[],google=[],data=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/script\.google/.test(r.url()))google.push(r.url());if(/\/data\/dashboard\//.test(r.url()))data.push(r.url())});
  await page.route('https://script.google.com/**',r=>r.abort());
  if(process.env.MINECAD_CHART_JS)await page.route('https://cdn.jsdelivr.net/npm/chart.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(process.env.MINECAD_CHART_JS)}));
  const started=Date.now();await page.goto('http://127.0.0.1:'+server.address().port+'/dashboard.html');
  await page.waitForFunction(()=>document.getElementById('statusText').textContent==='Ambas minas actualizadas',{},{timeout:15000}).catch(async e=>{console.log(JSON.stringify({errors,data,status:await page.locator('#statusText').textContent(),body:(await page.locator('body').innerText()).slice(0,4000)}));throw e});
  const initialMs=Date.now()-started;
  assert.equal(await page.locator('iframe').count(),0);assert.equal(google.length,0);assert.equal(data.filter(u=>u.includes('snapshot-')).length,1);
  assert.match(await page.locator('#snapshotInfo').textContent(),/Base publicada/);
  assert.equal(await page.locator('.mine-panel').count(),2);
  const refreshed=Date.now();await page.click('#applyFilters');await page.waitForFunction(()=>!document.getElementById('applyFilters').disabled);
  const refreshMs=Date.now()-refreshed;
  assert.equal(data.filter(u=>u.includes('snapshot-')).length,1,'Refresh must reuse the immutable version');
  assert.equal(data.filter(u=>u.includes('latest.json')).length,2,'Refresh must check the current pointer');
  assert.deepEqual(errors,[]);assert.equal(google.length,0);
  if(process.env.MINECAD_TEST_OUTPUT){fs.mkdirSync(process.env.MINECAD_TEST_OUTPUT,{recursive:true});await page.screenshot({path:path.join(process.env.MINECAD_TEST_OUTPUT,'snapshot-dashboard.png'),fullPage:true})}
  console.log(JSON.stringify({passed:true,initialMs,refreshMs,googleRequests:google.length,snapshotDownloads:1,manifestChecks:2}));
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});

