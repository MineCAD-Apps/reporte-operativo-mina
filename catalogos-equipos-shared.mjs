import {maintenanceConnection} from './mantenimiento-conexion.mjs';
import {loadSnapshot} from './datos-area.mjs';

export async function withSharedEquipment(legacy) {
  if (!maintenanceConnection.apiUrl) return legacy;
  const snapshot = await loadSnapshot('equipos');
  if (!snapshot.data) throw Error('No se pudo consultar el catálogo maestro de equipos. Autoriza la conexión de Mantenimiento antes de capturar la operación.');
  const equipment = snapshot.data.records.filter(row => row.activo !== false).map(row => ({
    tipoCatalogo:'EQUIPO',mina:row.mina,nombre:row.nombre,
    grupo:String(row.familia||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase(),
    valor:row.capacidadYd3 ?? '',unidad:'yd3',activo:true,equipoId:row.equipoId
  }));
  return {...legacy,rows:[...legacy.rows.filter(row=>row.tipoCatalogo!=='EQUIPO'),...equipment],source:'shared-equipment',
    equipmentVersion:snapshot.data.version,warning:snapshot.state==='stale'?'No se pudo actualizar el catálogo maestro; se conserva la última consulta de la sesión.':legacy.warning};
}
