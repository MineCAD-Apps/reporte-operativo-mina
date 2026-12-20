const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const allowed=new Set(['dashboard','operacion-mina','planeacion-gantt','visualizador-3d','mantenimiento','laboratorio','planta','seguridad-medio-ambiente','personal','almacen-compras']);

// A quarter turn of a wireframe cube ends on the same silhouette, without a reset jump.
function drawCube(svg,progress){
  const angle=Math.PI/4+progress*Math.PI/2,cos=Math.cos(angle),sin=Math.sin(angle);
  const points=Array.from({length:8},(_,i)=>{
    const x=i&1?1:-1,y=i&2?1:-1,z=i&4?1:-1;
    const rx=x*cos+z*sin,rz=-x*sin+z*cos;
    return [32+rx*15,29+y*14-rz*7];
  });
  const lines=svg.querySelectorAll('[data-motion="cube"] line');let index=0;
  for(let i=0;i<8;i++)for(const axis of [1,2,4])if(!(i&axis)){
    const line=lines[index++],a=points[i],b=points[i|axis];
    for(const [key,value] of [['x1',a[0]],['y1',a[1]],['x2',b[0]],['y2',b[1]]])line.setAttribute(key,value.toFixed(2));
  }
}

export async function animateHomeIcons(selector='.module-node'){
  await Promise.allSettled([...document.querySelectorAll(selector)].map(async node=>{
    const image=node.querySelector('.module-icon img');if(!image)return;
    const url=new URL(image.src),key=url.pathname.split('/').at(-1).replace(/\.svg$/,'');
    if(url.origin!==location.origin||!allowed.has(key))return;
    const response=await fetch(url.href);if(!response.ok)return;
    const doc=new DOMParser().parseFromString(await response.text(),'image/svg+xml');
    if(doc.querySelector('parsererror')||doc.documentElement.localName!=='svg')return;
    const svg=document.importNode(doc.documentElement,true);
    svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.classList.add('home-animated-icon');svg.dataset.icon=key;
    if(key==='visualizador-3d')drawCube(svg,0);
    image.replaceWith(svg);
    let timer,frame,start;
    const stop=()=>{clearTimeout(timer);cancelAnimationFrame(frame);node.classList.remove('icon-animating');if(key==='visualizador-3d')drawCube(svg,0);};
    const play=()=>{
      if(reducedMotion.matches||node.classList.contains('icon-animating'))return;
      node.classList.add('icon-animating');
      if(key==='visualizador-3d'){
        start=performance.now();
        const tick=now=>{if(reducedMotion.matches){stop();return;}const t=Math.min(1,(now-start)/720),eased=t*t*(3-2*t);drawCube(svg,eased);if(t<1)frame=requestAnimationFrame(tick);};
        frame=requestAnimationFrame(tick);
      }
      timer=setTimeout(stop,820);
    };
    node.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch')play();});
    node.addEventListener('focus',()=>{if(node.matches(':focus-visible'))play();});
    reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)stop();});
  }));
}
