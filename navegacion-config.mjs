export const navigationAreas=[
  {id:'gerencia',name:'Dashboard Gerencia',icon:'dashboard',href:'dashboard.html'},
  {id:'operacion',name:'Operación mina',icon:'operacion-mina',href:'dashboard.html?vista=operacion'},
  {id:'planeacion',name:'Planeación de producción y escenarios',icon:'planeacion-gantt',href:'modulo.html?modulo=planeacion',url:'https://minecad-apps.github.io/planeador-produccion-mina/'},
  {id:'visualizador',name:'Visualizador 3D',icon:'visualizador-3d',href:'modulo.html?modulo=visualizador',url:'https://minecad-apps.github.io/Underground/'},
  ...[['mantenimiento','Mantenimiento'],['laboratorio','Laboratorio'],['planta','Planta'],['seguridad-medio-ambiente','Seguridad y medio ambiente'],['personal','Personal'],['almacen-compras','Almacén/Compras']].map(([id,name])=>({id,name,icon:id,href:`area.html?area=${id}`}))
];
export function currentArea(url){
  const file=url.pathname.split('/').at(-1),params=url.searchParams;
  if(file==='dashboard.html')return params.get('vista')==='operacion'?'operacion':'gerencia';
  if(file==='area.html')return params.get('area');
  if(file==='modulo.html')return params.get('modulo');
  return null;
}
