// Configure only after publishing each source with its intended access permissions.
// Private snapshots require an authenticated endpoint, not a public repository.
export const fuentes = Object.freeze(Object.fromEntries([
  'mantenimiento', 'laboratorio', 'planta', 'seguridad-medio-ambiente',
  'personal', 'almacen-compras', 'equipos', 'costos'
].map(id => [id, Object.freeze({id, url: id==='mantenimiento'?'./data/mantenimiento-reporte-2026-12-20.json':null})])));
