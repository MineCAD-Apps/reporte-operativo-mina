const dayValid = value => typeof value === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
const requiredText = (value, label, max = 1500) => {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw Error(`${label}: revisa el texto requerido.`);
  return value.trim();
};
const optionalText = (value, label) => value == null || value === '' ? '' : requiredText(value, label);
const hours = value => {
  if (value == null || value === '') return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw Error('El horómetro debe ser un número no negativo.');
  return value;
};
const locations = ['Santa María','Unificación','Taller Central'];

export function validateMaintenanceCommand(input, today) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Registro inválido.');
  const equipoId = requiredText(input.equipoId, 'Equipo', 200);
  if (equipoId.startsWith('referencia:')) throw Error('Este equipo aún requiere su identificador definitivo en el catálogo compartido.');
  if (!dayValid(today)) throw Error('Fecha de evaluación inválida.');
  const tipo = input.tipo;
  const allowed = {
    estado:['tipo','equipoId','fecha','estadoTecnico','ubicacionActual','motivoNoOperacion','horometro','comentarios'],
    'programar-servicio':['tipo','equipoId','nombre','fechaProgramada','horometroProgramado','comentarios'],
    'realizar-servicio':['tipo','equipoId','servicioId','fechaRealizada','horometroRealizado','comentarios']
  }[tipo];
  if (!allowed || Object.keys(input).some(key => !allowed.includes(key))) throw Error('Operación o campos no admitidos.');
  const comentarios = optionalText(input.comentarios, 'Comentarios');
  if (tipo === 'estado') {
    if (!dayValid(input.fecha) || input.fecha > today) throw Error('La fecha del estado debe ser válida y no posterior a hoy.');
    if (!['DISPONIBLE','FUERA DE SERVICIO'].includes(input.estadoTecnico)) throw Error('Selecciona la disponibilidad del equipo.');
    if (!locations.includes(input.ubicacionActual)) throw Error('Selecciona Santa María, Unificación o Taller Central.');
    const motivo = input.estadoTecnico === 'FUERA DE SERVICIO' ? requiredText(input.motivoNoOperacion, 'Motivo del paro') : '';
    return {tipo,equipoId,fecha:input.fecha,estadoTecnico:input.estadoTecnico,ubicacionActual:input.ubicacionActual,motivoNoOperacion:motivo,horometro:hours(input.horometro),comentarios};
  }
  if (tipo === 'programar-servicio') {
    const fechaProgramada = input.fechaProgramada || null, horometroProgramado = hours(input.horometroProgramado);
    if (fechaProgramada != null && !dayValid(fechaProgramada)) throw Error('Revisa la fecha programada.');
    if (!fechaProgramada && horometroProgramado == null) throw Error('Indica una fecha o un horómetro objetivo para el servicio.');
    return {tipo,equipoId,nombre:requiredText(input.nombre,'Nombre del servicio',180),fechaProgramada,horometroProgramado,comentarios};
  }
  if (!dayValid(input.fechaRealizada) || input.fechaRealizada > today) throw Error('La realización debe tener una fecha válida y no posterior a hoy.');
  return {tipo,equipoId,servicioId:requiredText(input.servicioId,'Servicio',200),fechaRealizada:input.fechaRealizada,horometroRealizado:hours(input.horometroRealizado),comentarios};
}

export function applyMaintenanceCommand(records, command, audit) {
  const result = JSON.parse(JSON.stringify(records));
  let record = result.find(row => row.equipoId === command.equipoId);
  if (!record) { record = {equipoId:command.equipoId,historial:[],servicios:[]}; result.push(record); }
  record.historial = record.historial || []; record.servicios = record.servicios || [];
  const checkReading = (date, value) => {
    if (value == null) return;
    const readings = [...record.historial.filter(row=>row.horometro!=null).map(row=>({fecha:row.fecha,value:row.horometro})),
      ...(record.horometro!=null && record.fechaHorometro ? [{fecha:record.fechaHorometro,value:record.horometro}] : [])];
    if (readings.some(row => row.fecha <= date && row.value > value || row.fecha > date && row.value < value)) throw Error('La lectura contradice el historial del horómetro. Un reemplazo o reinicio requiere conciliar el medidor.');
  };
  const auditFields = {registroId:audit.id,registradoPor:audit.actor,registradoEn:audit.recordedAt};
  if (command.tipo === 'estado') {
    checkReading(command.fecha,command.horometro);
    record.historial.push({fecha:command.fecha,estadoTecnico:command.estadoTecnico,ubicacionActual:command.ubicacionActual,motivoNoOperacion:command.motivoNoOperacion,horometro:command.horometro,intervencion:command.comentarios,...auditFields});
    // Backdated entries stay in history without replacing a more recent state or location.
    if (!record.fechaEstado || command.fecha >= record.fechaEstado) {
      record.estadoTecnico=command.estadoTecnico; record.ubicacionActual=command.ubicacionActual;record.motivoNoOperacion=command.motivoNoOperacion;record.fechaEstado=command.fecha;
    }
    if (command.horometro != null && (!record.fechaHorometro || command.fecha >= record.fechaHorometro)) {record.horometro=command.horometro;record.fechaHorometro=command.fecha;}
  } else if (command.tipo === 'programar-servicio') {
    record.servicios.push({servicioId:audit.id,nombre:command.nombre,fechaProgramada:command.fechaProgramada,horometroProgramado:command.horometroProgramado,comentarios:command.comentarios,...auditFields});
  } else {
    const service = record.servicios.find(row=>row.servicioId===command.servicioId);
    if (!service) throw Error('El servicio ya no existe en esta ficha. Actualiza antes de continuar.');
    if (service.fechaRealizada) throw Error('Este servicio ya fue registrado como realizado.');
    checkReading(command.fechaRealizada,command.horometroRealizado);
    service.fechaRealizada=command.fechaRealizada;service.horometroRealizado=command.horometroRealizado;service.cierre={...auditFields,comentarios:command.comentarios};
    record.historial.push({fecha:command.fechaRealizada,intervencion:`Servicio realizado: ${service.nombre}${command.comentarios ? '. '+command.comentarios : ''}`,horometro:command.horometroRealizado,...auditFields});
    if (command.horometroRealizado!=null && (!record.fechaHorometro || command.fechaRealizada>=record.fechaHorometro)) {record.horometro=command.horometroRealizado;record.fechaHorometro=command.fechaRealizada;}
  }
  return result;
}
