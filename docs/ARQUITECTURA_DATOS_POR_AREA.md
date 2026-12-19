# MineCAD: datos por área y catálogos compartidos

Fecha: 18 de diciembre de 2026.
Estado: acuerdos de diseño y propuesta de implementación. No constituye una migración ni una conexión activa con Google Sheets.

## Acuerdos

- Un archivo de Google Sheets por área, con actualización independiente y las pestañas necesarias para sus procesos.
- Un JSON previamente generado por área para consultas rápidas; no reconstruirlo leyendo Sheets cada vez que se abre una pantalla.
- Un catálogo maestro de equipos compartido entre Mantenimiento y Operación Mina.
- Catálogos de costos comunes para las áreas que los requieran.
- Dashboard Gerencia recibe indicadores ejecutivos de las áreas.

## Fuentes propuestas

| Fuente | Contenido | Usuarios principales |
|---|---|---|
| Catálogos compartidos | Equipos, minas, áreas, turnos, unidades, materiales, insumos, centros de costo y costos con vigencia | Todas las áreas según permisos |
| Operación Mina | Producción, movimientos, uso de equipos y reportes de turno | Operación y planeación |
| Mantenimiento | Fallas, órdenes, intervenciones, preventivos y liberaciones de equipo | Mantenimiento |
| Laboratorio | Muestras, resultados, controles y aprobaciones | Laboratorio |
| Planta | Alimentación, molienda, flotación, concentrados, colas y paros | Planta de beneficio |
| Seguridad y medio ambiente | Incidentes, acciones, permisos y mediciones ambientales | Seguridad y medio ambiente |
| Personal | Plantilla, asistencia y capacitación | Personal |
| Almacén/Compras | Existencias, movimientos, requisiciones, órdenes y recepciones | Almacén y Compras |

Esta tabla propone organización futura; no afirma que los campos o módulos ya existan.

## Equipos: una identidad para ambos procesos

Cada equipo recibe un `equipoId` estable. Mantenimiento y Operación lo referencian; no crean fichas duplicadas por nombre.

- Maestro: identificador, código visible, descripción, familia, modelo, serie, mina, centro de costo y estado de alta.
- Operación: turno, horas operadas, trabajo, material movido y lectura de horómetro, ligados al mismo identificador.
- Mantenimiento: falla, orden, intervención, paro y liberación, ligados al mismo identificador.
- Los cambios de código, nombre o ubicación no cambian su identidad histórica.
- La disponibilidad técnica y la asignación operativa son conceptos diferentes: un equipo disponible puede estar sin operador, sin frente o en espera.
- Definir un responsable de altas y cambios del maestro. Evitar que cada área cambie el mismo atributo por separado.
- Normalizar horómetros con fecha de lectura, origen y manejo explícito de reemplazo o reinicio del medidor.

## Costos: referencia compartida e historial

Separar el catálogo de conceptos de costo de los movimientos reales y del presupuesto.

Campos propuestos para tarifas: `costoId`, concepto, unidad, moneda, importe, mina/área aplicable, `vigenteDesde`, `vigenteHasta` y versión. Registrar impuestos y tipo de cambio cuando correspondan al cálculo.

- Un cambio de tarifa no reescribe meses cerrados.
- Cada movimiento o cálculo cerrado conserva la tarifa aplicada y su versión, además de la referencia al concepto.
- Distinguir costo presupuestado, estándar y real; no sumarlos como si fueran movimientos equivalentes.
- Las compras actualizan precios según una regla de aprobación; no sustituyen automáticamente todas las tarifas de planeación.
- Distribuir únicamente los campos de costo autorizados para cada rol.

## Enlaces entre áreas

Usar identificadores, no coincidencias de texto: `minaId`, `equipoId`, `insumoId`, `centroCostoId`, `muestraId`, `loteId`, `ordenTrabajoId` y `requisicionId`, según el proceso.

Ejemplo de enlace propuesto:

1. Operación reporta una falla del equipo `EQ-001`.
2. Mantenimiento abre una orden vinculada al reporte y a `EQ-001`.
3. La orden solicita una refacción por `insumoId`.
4. Almacén registra la salida contra la orden y el centro de costo.
5. Si no hay existencia, Compras da seguimiento a una requisición vinculada.
6. Gerencia recibe disponibilidad, tiempo detenido y costo, sin recapturarlos.

Cada área mantiene sus propios registros y es responsable de su publicación; el enlace permite consultar su origen.

## Publicación y lectura

Flujo propuesto: guardar → validar → marcar cambios pendientes → generar versión → publicar completa → actualizar índice de versiones.

- Agrupar ediciones consecutivas para evitar publicar una versión por cada celda modificada.
- Publicar desde el guardado de MineCAD; detectar también ediciones manuales e importaciones. Los cambios vía scripts/API no disparan por sí solos `onEdit`.
- Usar exclusión mutua en la publicación y conservar la última versión válida si hay error.
- Cada JSON incluye área, versión de esquema, versión de datos, fecha de generación, fecha de corte y versiones de catálogos utilizadas.
- Un índice ligero permite saber qué versión descargar. No subir todos los JSON cuando solo cambió un área.
- Los resúmenes de Gerencia conservan las versiones y cortes de sus fuentes; si los cortes son distintos, indicarlo.
- Guardar histórico por periodos y publicar por separado los indicadores recientes para que el JSON no crezca indefinidamente.
- La caché del navegador debe comprobar versiones y mostrar fecha de corte; una copia antigua no se presenta como información en vivo.
- Los JSON son productos de consulta. Los guardados se validan en el servicio y se confirman antes de actualizar la interfaz.

## Alojamiento pendiente de definir

Falta elegir dónde servir los JSON y cómo controlar lectura y publicación. Una web estática pública no debe recibir expedientes de personal, resultados sensibles ni costos restringidos. Los datos privados requieren un servicio de lectura autenticado y permisos comprobados en servidor, aunque el contenido se haya generado previamente.

No se han creado hojas, disparadores, cuentas, permisos ni publicaciones externas en esta etapa.

## Etapas propuestas

1. Inventariar catálogos actuales y acordar responsables, identificadores y reglas de costos.
2. Probar equipos compartidos entre Operación y Mantenimiento con un conjunto controlado.
3. Implementar publicación independiente y lectura con versiones para ese piloto.
4. Validar trazabilidad, actualizaciones simultáneas y comportamiento ante errores.
5. Extender a las demás áreas y consolidar Gerencia.

Referencia técnica: [Disparadores instalables de Apps Script](https://developers.google.com/apps-script/guides/triggers/installable).
