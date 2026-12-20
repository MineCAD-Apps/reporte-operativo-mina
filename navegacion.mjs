import {navigationAreas,currentArea} from './navegacion-config.mjs?v=73';
import {animateHomeIcons} from './inicio-iconos.mjs?v=73';

const el=(tag,text='',className='')=>{const node=document.createElement(tag);node.textContent=text;node.className=className;return node;};
function mountNavigation(){
  // If a module's own Home link loads MineCAD inside its frame, restore the outer navigation.
  try{if(window.top!==window&&window.top.document.querySelector('.minecad-sidebar')){window.top.location.replace(location.href);return;}}catch{}
  if(document.querySelector('.minecad-sidebar'))return;
  document.body.classList.add('minecad-app');
  const sidebar=el('aside','','minecad-sidebar');sidebar.id='minecadSidebar';sidebar.setAttribute('aria-label','Navegación MineCAD');
  const brand=el('a','','minecad-nav-brand');brand.href='dashboard.html';brand.setAttribute('aria-label','MineCAD · Dashboard Gerencia');
  const logo=el('img');logo.src='logo-minecad.png';logo.alt='';brand.append(logo,el('strong','MineCAD'));
  const nav=el('nav','','minecad-nav');nav.setAttribute('aria-label','Áreas de MineCAD');
  const active=currentArea(new URL(location.href));
  for(const area of navigationAreas){
    const link=el('a','','minecad-nav-link');link.href=area.href;link.title=area.name;link.setAttribute('aria-label',area.name);
    if(area.id===active)link.setAttribute('aria-current','page');
    const icon=el('span','','module-icon'),image=el('img');image.src=`iconos/${area.icon}.svg?v=71`;image.alt='';icon.append(image);
    link.append(icon,el('span',area.name,'minecad-nav-label'));nav.append(link);
  }
  const bottom=el('div','','minecad-nav-bottom'),overview=el('a','Vista general','minecad-nav-overview');overview.href='mapa-areas.html';overview.title='Vista general de áreas';
  const collapse=el('button','','minecad-nav-collapse');collapse.type='button';collapse.setAttribute('aria-controls',sidebar.id);
  const glyph=el('span','‹','minecad-nav-chevron');glyph.setAttribute('aria-hidden','true');collapse.append(glyph,el('span','Contraer menú','minecad-nav-label'));
  bottom.append(overview,collapse);sidebar.append(brand,nav,bottom);
  const toggle=el('button','☰','minecad-mobile-menu');toggle.type='button';toggle.setAttribute('aria-label','Abrir menú de áreas');toggle.setAttribute('aria-controls',sidebar.id);toggle.setAttribute('aria-expanded','false');
  const overlay=el('button','','minecad-nav-overlay');overlay.type='button';overlay.tabIndex=-1;overlay.setAttribute('aria-label','Cerrar menú de áreas');overlay.hidden=true;
  document.body.prepend(sidebar,toggle,overlay);
  const mobile=matchMedia('(max-width:700px)');let opened=false;const inertStates=new Map();
  function setCollapsed(value,save=false){
    document.body.classList.toggle('minecad-nav-collapsed',value);collapse.setAttribute('aria-expanded',String(!value));collapse.setAttribute('aria-label',value?'Expandir menú lateral':'Contraer menú lateral');collapse.title=value?'Expandir menú lateral':'Contraer menú lateral';glyph.textContent=value?'›':'‹';
    if(save)try{localStorage.setItem('minecad.navigation.collapsed',String(value));}catch{}
    requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
  }
  let collapsed=false;try{collapsed=localStorage.getItem('minecad.navigation.collapsed')==='true';}catch{}setCollapsed(collapsed);
  function setOpen(value,restoreFocus=false){
    opened=value&&mobile.matches;document.body.classList.toggle('minecad-nav-open',opened);overlay.hidden=!opened;toggle.setAttribute('aria-expanded',String(opened));toggle.setAttribute('aria-label',opened?'Cerrar menú de áreas':'Abrir menú de áreas');toggle.textContent=opened?'×':'☰';
    if(opened){
      for(const node of document.body.children)if(![sidebar,toggle,overlay].includes(node)&&!['SCRIPT','STYLE','LINK'].includes(node.tagName)){inertStates.set(node,node.inert);node.inert=true;}
      nav.querySelector('[aria-current="page"]')?.focus();
    }else{for(const [node,inert] of inertStates)node.inert=inert;inertStates.clear();if(restoreFocus)toggle.focus();}
    sidebar.inert=mobile.matches&&!opened;
  }
  collapse.addEventListener('click',()=>setCollapsed(!document.body.classList.contains('minecad-nav-collapsed'),true));
  toggle.addEventListener('click',()=>setOpen(!opened,!opened?false:true));overlay.addEventListener('click',()=>setOpen(false,true));
  sidebar.addEventListener('click',event=>{if(event.target.closest('a'))setOpen(false);});
  document.addEventListener('keydown',event=>{
    if(!opened)return;
    if(event.key==='Escape'){event.preventDefault();setOpen(false,true);return;}
    if(event.key==='Tab'){
      const focusable=[toggle,...sidebar.querySelectorAll('a[href],button')].filter(n=>n.getClientRects().length),first=focusable[0],last=focusable.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    }
  });
  mobile.addEventListener('change',()=>setOpen(false));setOpen(false);
  document.querySelectorAll('a.back-link[href="index.html"]').forEach(link=>link.remove());
  // Keep the optional circular view within the same navigation, including the two tools.
  for(const area of navigationAreas.filter(a=>a.url))document.querySelectorAll(`.module-node[href="${area.url}"]`).forEach(link=>{link.href=area.href;});
  void animateHomeIcons('.minecad-nav-link');
  if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js?v=73').catch(error=>console.warn('Actualización de MineCAD:',error));
}
mountNavigation();
