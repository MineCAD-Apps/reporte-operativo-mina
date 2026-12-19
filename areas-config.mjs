const metric = (id, label, unit = '') => ({id, label, unit});
export const areas = {
  mantenimiento: {
    name: 'Mantenimiento', description: 'Disponibilidad de equipos, mantenimiento preventivo y seguimiento de intervenciones.',
    metrics: [metric('disponibilidad', 'Disponibilidad técnica', '%'), metric('ordenesAbiertas', 'Órdenes abiertas'), metric('preventivosPendientes', 'Preventivos pendientes'), metric('equiposDetenidos', 'Equipos detenidos')],
    processes: [['Equipos e historial', 'Ficha técnica, horómetros e intervenciones de cada equipo.', 'Consulta disponible en la ficha del equipo'], ['Órdenes de trabajo', 'Del reporte de falla al cierre de la intervención.'], ['Mantenimiento preventivo', 'Servicios programados por fecha y horómetro.', 'Programación y realización desde la ficha del equipo'], ['Refacciones', 'Necesidades de material vinculadas con Almacén/Compras.']],
    links: [['equipos', 'Catálogo compartido de equipos', 'La misma identificación de equipos utilizada por Operación Mina.'], ['costos', 'Catálogo común de costos', 'Tarifas de refacciones, servicios y mano de obra con vigencia.']]
  },
  laboratorio: {
    name: 'Laboratorio', description: 'Seguimiento de muestras y resultados para la operación y el balance metalúrgico.',
    metrics: [metric('muestrasPendientes', 'Muestras pendientes'), metric('resultadosAprobados', 'Resultados aprobados'), metric('tiempoEntrega', 'Tiempo de entrega', 'h'), metric('controlesFueraRango', 'Controles fuera de rango')],
    processes: [['Recepción de muestras', 'Identificación, procedencia, análisis solicitados y seguimiento.'], ['Preparación y análisis', 'Etapas de preparación y registro de resultados.'], ['Control de calidad', 'Revisión de estándares, blancos y duplicados.'], ['Aprobación de resultados', 'Resultados validados para su consulta desde Planta.']],
    links: [['costos', 'Catálogo común de costos', 'Reactivos, consumibles y servicios de análisis.']]
  },
  planta: {
    name: 'Planta', description: 'Planta de beneficio: molienda, flotación y balance metalúrgico.',
    metrics: [metric('toneladasMolidas', 'Toneladas molidas', 't'), metric('ritmoMolienda', 'Ritmo de molienda', 't/h'), metric('recuperacion', 'Recuperación metalúrgica', '%'), metric('horasParo', 'Horas de paro', 'h')],
    processes: [['Alimentación y molienda', 'Mineral recibido, tonelaje procesado y ritmo de molienda.'], ['Flotación', 'Seguimiento del circuito y sus variables de operación.'], ['Balance metalúrgico', 'Cabeza, concentrado y colas con resultados aprobados de Laboratorio.'], ['Paros y consumos', 'Causas de paro, reactivos y energía por periodo.']],
    links: [['costos', 'Catálogo común de costos', 'Reactivos, energía y consumibles de proceso.']]
  },
  'seguridad-medio-ambiente': {
    name: 'Seguridad y medio ambiente', description: 'Prevención, seguimiento de incidentes y control ambiental.',
    metrics: [metric('diasSinAccidente', 'Días sin accidente'), metric('incidentesAbiertos', 'Incidentes abiertos'), metric('accionesPendientes', 'Acciones pendientes'), metric('lecturasFueraLimite', 'Lecturas fuera de límite')],
    processes: [['Incidentes y observaciones', 'Registro de hechos, evidencias y responsables de seguimiento.'], ['Acciones correctivas', 'Compromisos, fechas de atención y cierre.'], ['Permisos de trabajo', 'Autorizaciones y vigencias de trabajos de riesgo.'], ['Monitoreo ambiental', 'Mediciones de agua, polvo y ruido con su historial.']],
    links: [['costos', 'Catálogo común de costos', 'Servicios, materiales y actividades del área.']]
  },
  personal: {
    name: 'Personal', description: 'Plantilla, asistencia y capacitación de las áreas de la operación.',
    metrics: [metric('plantillaActual', 'Plantilla actual'), metric('coberturaPlantilla', 'Cobertura de plantilla', '%'), metric('ausentismo', 'Ausentismo', '%'), metric('capacitacionesPorVencer', 'Capacitaciones por vencer')],
    processes: [['Plantilla por área', 'Personal asignado y cobertura frente a lo requerido.'], ['Asistencia', 'Presencia e incidencias por turno.'], ['Capacitación', 'Cursos, autorizaciones y fechas de vigencia.'], ['Movimientos de personal', 'Seguimiento de altas, bajas y cambios de asignación.']],
    links: [['costos', 'Catálogo común de costos', 'Conceptos autorizados de mano de obra y capacitación.']]
  },
  'almacen-compras': {
    name: 'Almacén/Compras', description: 'Existencias, movimientos y seguimiento de necesidades de materiales y servicios.',
    metrics: [metric('insumosBajoMinimo', 'Insumos bajo mínimo'), metric('requisicionesAbiertas', 'Requisiciones abiertas'), metric('pedidosPendientes', 'Pedidos pendientes'), metric('recepcionesPendientes', 'Recepciones pendientes')],
    processes: [['Existencias y movimientos', 'Entradas, salidas y existencias por insumo.'], ['Requisiciones', 'Solicitudes vinculadas al área, equipo u orden de trabajo.'], ['Compras y proveedores', 'Seguimiento de cotizaciones, pedidos y entregas.'], ['Recepción y costos', 'Recepción de materiales y precios con fecha de vigencia.']],
    links: [['equipos', 'Catálogo compartido de equipos', 'Referencias para requisiciones y salidas destinadas a un equipo.'], ['costos', 'Catálogo común de costos', 'Conceptos, unidades, monedas y tarifas compartidos.']]
  }
};
