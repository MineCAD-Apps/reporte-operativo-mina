import {animateHomeIcons} from './inicio-iconos.mjs?v=73';
const hub = document.querySelector('.hub-menu');
const stage = hub.querySelector('.orbit-stage');

function layoutOrbit() {
  const nodes = [...stage.querySelectorAll('.module-node')];
  stage.querySelectorAll('.spoke').forEach(el => el.remove());
  if (!nodes.length) { hub.style.height = '0px'; return; }
  const compact = matchMedia('(max-width:699px)').matches;
  const width = Math.max(...nodes.map(node => node.offsetWidth));
  const height = Math.max(...nodes.map(node => node.offsetHeight));
  // Leave a gap between every pair of cards, even after adding or removing modules.
  const points = nodes.map((_, i) => {
    const angle = -Math.PI / 2 + i * 2 * Math.PI / nodes.length;
    return {x:Math.cos(angle), y:Math.sin(angle), angle};
  });
  let radius = compact ? 174 : 300;
  for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) {
    const dx = Math.abs(points[i].x - points[j].x), dy = Math.abs(points[i].y - points[j].y);
    radius = Math.max(radius, Math.min(dx > 1e-6 ? (width + 12) / dx : Infinity, dy > 1e-6 ? (height + 12) / dy : Infinity));
  }
  const size = 2 * radius + Math.max(width, height) + 28;
  const scale = Math.min(1, hub.clientWidth / size);
  stage.style.width = stage.style.height = `${size}px`;
  stage.style.transform = `translateX(-50%) scale(${scale})`;
  hub.style.height = `${size * scale}px`;
  const track = stage.querySelector('.orbit-track');
  Object.assign(track.style, {width:`${2*radius}px`,height:`${2*radius}px`,left:`${size/2-radius}px`,top:`${size/2-radius}px`});
  nodes.forEach((node, i) => {
    const point = points[i];
    node.style.left = `${size/2 + radius*point.x}px`;
    node.style.top = `${size/2 + radius*point.y}px`;
    const spoke = document.createElement('span');
    spoke.className = 'spoke'; spoke.setAttribute('aria-hidden','true');
    spoke.style.width = `${radius}px`; spoke.style.transform = `rotate(${point.angle}rad)`;
    stage.prepend(spoke);
  });
}

new ResizeObserver(layoutOrbit).observe(hub);
new MutationObserver(records => {
  if (records.some(r => [...r.addedNodes, ...r.removedNodes].some(n => n.nodeType === 1 && n.matches('.module-node')))) layoutOrbit();
}).observe(stage, {childList:true});
layoutOrbit();
void animateHomeIcons();
