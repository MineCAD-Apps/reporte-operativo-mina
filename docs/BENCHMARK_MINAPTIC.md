# Benchmark de Minaptic para MineCAD

Revisión pública: 18 de diciembre de 2026.

## Alcance y calidad de la evidencia

Se recorrieron las pestañas públicas de Mina y operación, Laboratorio, Planta, Mantenimiento, Seguridad y medio ambiente, Gestión de talento, Administración y Gerencia; además de Reportes e integración, Por qué Minaptic, Servicios y el acceso a la demo.

Es una revisión de su presentación pública. Las funcionalidades descritas a continuación son afirmaciones del proveedor, salvo las observaciones explícitas de interfaz. La propia página indica que sus pantallas contienen datos de ejemplo de una unidad ficticia y que las conexiones de equipos se definen durante la implementación.

La demo muestra un acceso con usuario y contraseña. No se inició sesión ni se probaron guardados, solicitudes internas, integraciones, sincronización o recuperación de información. No se solicitó una demostración ni se contactó al proveedor.

## Resultado principal

La referencia más útil para MineCAD es la continuidad entre procesos: capturar el dato una vez, asignarle responsables y reutilizarlo en otras áreas. Separar las hojas por área solo funcionará como sistema integrado si comparten identidades, reglas, permisos y trazabilidad.

## Qué presenta cada área y qué adoptar

| Área | Oferta declarada por Minaptic | Aplicación propuesta a MineCAD |
|---|---|---|
| Mina y operación | Plan y real por frente/turno, demoras, conciliación mina–planta, patios y polvorín | Enlazar producción, embarques y recepción; distinguir plan, real y medición oficial |
| Laboratorio | Recepción, preparación, fundición, química, control de calidad y certificados; resultados aprobados alimentan Planta | Identificador de muestra/lote, estados de proceso y aprobación antes de usar una ley |
| Planta | Circuito de trituración a concentrado; molienda, paros, balance metalúrgico, reactivos y control de variables | Tonelaje, leyes, recuperación, concentrado/colas y causas de paro ligados a turno y lote |
| Mantenimiento | Ficha e historial de equipo, horómetros, órdenes por etapa, preventivos y refacciones | Compartir `equipoId` con Operación; enlazar falla → orden → refacción → liberación |
| Seguridad y medio ambiente | Incidentes y casi accidentes, permisos, acciones y lecturas frente a límites | Responsable, evidencia, fecha compromiso y cierre; mantener historial de lecturas |
| Gestión de talento | Plantilla, asistencia, movimientos, vacaciones, capacitación y expedientes | Comenzar con plantilla/asistencia y vigencia de cursos; separar datos personales de indicadores agregados |
| Administración | Requisiciones, cotizaciones, compras, contratos, inventarios, facturas y costos por área | Iniciar Almacén/Compras con insumos, movimientos y seguimiento de requisiciones |
| Gerencia | Consolidación de producción, leyes, recuperación, costos, disponibilidad y seguridad | Resumen calculado a partir de fuentes de área, con fechas de corte y acceso al origen |

Fuente de las capacidades declaradas: [Áreas de Minaptic](https://minaptic.com.mx/#areas). Las recomendaciones para MineCAD son diseño propio.

## Cómo declara que administra y enlaza información

1. **Dato reutilizable.** La ley aprobada en Laboratorio alimenta el balance de Planta; mina y planta concilian tonelaje y ley.
2. **Procesos con etapas.** Las muestras avanzan hasta certificado; las órdenes de trabajo hasta cierre; las compras desde requisición hasta recepción, factura y pago.
3. **Relaciones entre áreas.** Una orden de mantenimiento puede originar una requisición; existencias y costos alimentan tableros administrativos y gerenciales.
4. **Roles.** Cada usuario ve y captura lo correspondiente a su función, según el sitio.
5. **Auditoría.** El proveedor anuncia registro de autor, momento y cambios; correcciones con autorización.
6. **Integración empresarial.** Anuncia intercambio con SAP u otros ERP mediante sus interfaces estándar, acordado con Sistemas. No publica una especificación de API en las páginas revisadas.
7. **Instrumentación.** Anuncia conexiones con balanzas e instrumentos de laboratorio, control de planta, básculas, horómetros y otros sensores. La compatibilidad concreta depende de la implementación.
8. **Consulta y reportes.** Ofrece indicadores por rol, reportes por periodo y documentos para imprimir/PDF; certificados y otras salidas también en Excel.

Fuentes: [Reportes e integración](https://minaptic.com.mx/#reportes), [Beneficios y trazabilidad](https://minaptic.com.mx/#porque).

## Qué se pudo observar de su tecnología

| Aspecto | Evidencia pública | Conclusión permitida |
|---|---|---|
| Sitio comercial | Pestañas interactivas y rutas mediante fragmentos `#areas`, `#reportes`, etc. | Presenta contenido por selección de sección; esto no describe su servidor de datos |
| Demo | Subdominio `demo.minaptic.com.mx` con `login.html`, usuario y contraseña | Hay una entrada separada para la demo; la pantalla por sí sola no prueba cómo se validan sesiones |
| Recursos del acceso | Enlaces DOM a `base.css`, `manifest.json`, iconos y `i18n-plataforma.js?v=20261217c` | Hay recursos de estilo, traducción y un manifiesto declarado; no revela motor de base de datos |
| Instalación móvil | El proveedor anuncia instalación desde navegador y avisos por rol | Ofrece comportamiento de aplicación web instalable; notificaciones y uso desconectado no se probaron |
| Alojamiento | El proveedor ofrece nube o servidor del cliente | Es una modalidad comercial declarada, sin identificación de infraestructura concreta |

Fuente: [Acceso a la demo](https://demo.minaptic.com.mx/login.html), [Servicios y alojamiento](https://minaptic.com.mx/#servicios), [Uso móvil](https://minaptic.com.mx/#reportes).

**No se pudo confirmar** el motor de base de datos, esquema de tablas, lenguaje del servidor, proveedor de nube, endpoints de negocio, uso de archivos JSON como almacenamiento o caché, frecuencia real de actualización, respaldo/restauración, control de concurrencia ni funcionamiento sin conexión. Tampoco se midió rendimiento bajo carga.

No hay base para afirmar que Minaptic usa Google Sheets o que su implementación interna sea equivalente a la propuesta para MineCAD. El sitio comercial y las imágenes de muestra no demuestran la persistencia del producto.

## Diseño recomendado para MineCAD a partir del benchmark

### 1. Un origen responsable para cada dato

- Maestro de equipos compartido entre Mantenimiento y Operación, con identidad estable.
- Catálogos comunes de conceptos y tarifas de costo con moneda, unidad y vigencia.
- Cada área conserva sus registros propios y publica sus datos validados.
- Laboratorio aprueba resultados; Planta los consulta y no mantiene una segunda captura independiente.
- Una salida de almacén referencia orden, equipo y centro de costo cuando corresponda.

### 2. Estados explícitos y seguimiento

Proponer estados simples por proceso y definir quién puede moverlos. Ejemplos iniciales, sujetos al diseño de cada módulo:

- Orden: abierta → asignada → en proceso / esperando refacción → cerrada.
- Requisición: solicitada → autorizada → comprada → recibida / cancelada.
- Resultado de laboratorio: capturado → revisado → aprobado / rechazado.

Cada transición debe conservar autor, fecha y motivo. No publicar como aprobados resultados todavía pendientes.

### 3. JSON para servir consultas, con coherencia entre áreas

El JSON generado por área reduce trabajo de consulta, pero no resuelve por sí mismo permisos, validación ni enlaces. Registrar esquema, versión, fecha de corte y versiones de catálogos. Publicar el archivo completo antes de actualizar el índice de versiones.

Para Gerencia, generar un resumen que identifique qué versiones de área se utilizaron. Un corte de Planta del día 18 y uno de Laboratorio del día 17 deben mostrarse con esa diferencia, sin aparentar actualización simultánea.

### 4. Costos con trazabilidad

Mantener separados tarifa estándar, presupuesto y gasto real. Vincular movimientos a equipo, orden, insumo y centro de costo según corresponda. Al cerrar un periodo, conservar el precio aplicado para que una actualización del catálogo no cambie reportes anteriores.

### 5. Indicadores antes que integración de sensores

Empezar con captura validada y datos compartidos. Las conexiones con básculas, instrumentos y telemetría requieren protocolos, equipos y pruebas específicas; no deben darse por disponibles por tener un módulo visible.

## Prioridad sugerida

| Prioridad | Trabajo | Resultado esperado |
|---|---|---|
| 1 | Catálogo de equipos y costos compartidos; identificadores y responsables | Eliminar duplicados y diferencias entre módulos |
| 2 | Piloto Operación–Mantenimiento–Almacén con publicación JSON | Trazar una falla y su costo hasta la solución |
| 3 | Laboratorio–Planta: muestras, leyes aprobadas y balance | Evitar recaptura y diferenciar datos pendientes de definitivos |
| 4 | Seguridad y Personal con permisos por rol | Publicar indicadores sin distribuir expedientes privados |
| 5 | Gerencia y reporte consolidado | Comparar metas y resultados con fuentes y cortes visibles |

La numeración es una recomendación de secuencia, no un compromiso de implementar todos los alcances anunciados por el competidor.

## Preguntas para una futura demo autorizada

- ¿Dónde persiste los datos y qué opciones de exportación completa tiene el cliente?
- ¿Cómo conserva historial y autoriza correcciones de periodos cerrados?
- ¿Cómo resuelve ediciones simultáneas y operación sin conexión, si la admite?
- ¿Qué campos e identificadores enlazan equipos, órdenes, almacén y centros de costo?
- ¿Qué APIs y conectores entrega realmente y cuáles requieren desarrollo adicional?
- ¿Qué respalda, con qué frecuencia, y cómo se demuestra una restauración?
- ¿Cómo representa datos atrasados o pendientes de aprobación en Gerencia?
- ¿Qué puede exportarse al terminar el servicio, incluidos adjuntos y auditoría?

Para pasar de este benchmark público a verificar guardados reales haría falta una demo habilitada o documentación técnica del proveedor. Esta revisión no requiere ni presupone acceso privado.

## Fuentes

- [Áreas](https://minaptic.com.mx/#areas).
- [Reportes e integración](https://minaptic.com.mx/#reportes).
- [Beneficios, roles y auditoría](https://minaptic.com.mx/#porque).
- [Servicios e implementación](https://minaptic.com.mx/#servicios).
- [Acceso a la demo](https://demo.minaptic.com.mx/login.html).
- Diseño local complementario: [Arquitectura de datos por área](ARQUITECTURA_DATOS_POR_AREA.md).
