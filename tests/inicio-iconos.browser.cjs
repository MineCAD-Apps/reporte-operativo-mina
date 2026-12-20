const {chromium}=require(process.env.MINECAD_PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const file=path.resolve(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html');if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,executablePath:process.env.MINECAD_CHROMIUM_EXECUTABLE});
 try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:1100}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/mantenimiento-conexion.mjs',r=>r.fulfill({contentType:'text/javascript',body:'export const maintenanceConnection={apiUrl:null};'}));
  const base=`http://127.0.0.1:${server.address().port}`;await page.goto(base+'/mapa-areas.html');
  await page.waitForFunction(()=>document.querySelectorAll('.module-node .home-animated-icon').length===10);
  const links=await page.locator('.module-node').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')));
  assert.equal(new Set(links).size,10);assert.equal(await page.locator('.module-node .module-icon img').count(),0);
  assert.equal(await page.locator('.module-node [data-motion="drop-box"]').evaluate(e=>getComputedStyle(e).opacity),'0');
  for(const node of await page.locator('.module-node').all()){
   await page.mouse.move(0,0);const icon=node.locator('svg'),cube=await icon.getAttribute('data-icon')==='visualizador-3d';
   const before=cube?await icon.locator('line').first().getAttribute('x1'):null;
   await node.hover();await page.waitForTimeout(280);
   assert(await node.evaluate(n=>n.classList.contains('icon-animating')));
   if(cube)assert.notEqual(await icon.locator('line').first().getAttribute('x1'),before,'cube geometry rotates');
   else assert(await icon.evaluate(s=>s.getAnimations({subtree:true}).some(a=>a.playState==='running')),'icon parts are animated');
   await page.waitForTimeout(650);assert.equal(await node.evaluate(n=>n.classList.contains('icon-animating')),false);
   assert.equal(await icon.evaluate(s=>s.getAnimations({subtree:true}).length),0,'no continuous animations while hovering');
  }
  await page.mouse.move(0,0);await page.locator('.module-node').first().focus();assert(await page.locator('.module-node').first().evaluate(n=>n.classList.contains('icon-animating')),'keyboard focus animates');await page.waitForTimeout(850);
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('.module-node').first().hover();assert.equal(await page.locator('.icon-animating').count(),0,'reduced motion respected');
  for(const width of [1440,900,390,320]){await page.setViewportSize({width,height:1100});await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth);assert.equal(await page.locator('.module-node').count(),10);}
  if(process.env.MINECAD_SCREENSHOT){await page.setViewportSize({width:1440,height:1100});await page.mouse.move(0,0);await page.screenshot({path:process.env.MINECAD_SCREENSHOT,fullPage:true});
   const sheet=await browser.newPage({viewport:{width:1100,height:460}}),svgs=await page.locator('.module-node').evaluateAll(nodes=>nodes.map(n=>({title:n.querySelector('h3').textContent,svg:n.querySelector('svg').outerHTML})));
   await sheet.setContent(`<style>body{margin:0;padding:24px;background:#edf3f8;font:13px system-ui;color:#18334e;display:grid;grid-template-columns:repeat(5,1fr);gap:20px}article{text-align:center;background:white;border-radius:14px;padding:20px}svg{display:block;width:100px;height:100px;margin:0 auto 14px}[data-motion=drop-box],[data-motion=lab-drop]{opacity:0}</style>${svgs.map(s=>`<article>${s.svg}${s.title}</article>`).join('')}`);await sheet.screenshot({path:process.env.MINECAD_SCREENSHOT.replace('.png','-detalle.png'),fullPage:true});await sheet.close();
  }
  assert.deepEqual(errors,[]);console.log('PASS: all ten inline SVG icons, animated parts and 90-degree cube, single cycle, keyboard focus, reduced motion, responsive orbit, unchanged destinations.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
