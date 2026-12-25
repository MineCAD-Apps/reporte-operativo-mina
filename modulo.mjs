import {navigationAreas} from './navegacion-config.mjs?v=73';
const key=new URLSearchParams(location.search).get('modulo'),area=navigationAreas.find(a=>a.id===key&&a.url);
const content=document.getElementById('moduleContent');
if(area){
  document.title=area.name+' · MineCAD';document.getElementById('moduleTitle').textContent=area.name;
  const frame=document.createElement('iframe');frame.className='minecad-module-frame';frame.title=area.name;
  const source=new URL(area.url),zone=new URLSearchParams(location.search).get('zone');
  if(area.id==='planeacion')source.searchParams.set('minecad','77');
  if(area.id==='visualizador'&&['Santa-María','Unificacion'].includes(zone))source.searchParams.set('zone',zone);
  frame.src=source.href;frame.allowFullscreen=true;
  frame.addEventListener('load',()=>{
    // These established tools share the MineCAD origin. Their Home links leave the
    // frame so they cannot accidentally create a second sidebar inside the tool.
    try{
      const doc=frame.contentDocument;
      if(area.id==='visualizador'){
        // Keep the functional viewer toolbar, while the outer header owns its title.
        if(!doc.getElementById('minecadViewerHeading')){const style=doc.createElement('style');style.id='minecadViewerHeading';style.textContent='#topbar .logo{display:none}';doc.head.append(style);}
      }
      for(const link of doc.querySelectorAll('a[href]')){
      const url=new URL(link.href);if(url.origin===location.origin&&/\/reporte-operativo-mina\/(?:index\.html)?$/.test(url.pathname)){link.href=new URL('dashboard.html',location.href).href;link.target='_top';if(window.top.MineCADSession?.version===1)link.addEventListener('click',event=>{event.preventDefault();window.top.MineCADSession.open('dashboard.html');});}
    }}catch{}
  });
  content.append(frame);
}else{
  document.getElementById('moduleTitle').textContent='Área no encontrada';
  const message=document.createElement('p');message.className='minecad-module-error';message.textContent='Selecciona un área desde el menú lateral.';content.append(message);
}
