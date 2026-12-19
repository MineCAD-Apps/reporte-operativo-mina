# Operación mina

Nueva entrada del menú circular, junto a Dashboard Gerencia. El menú distribuye automáticamente las diez opciones sin posiciones fijas.

La entrada abre `dashboard.html?vista=operacion`. Comparte el cálculo y la lectura de los JSON publicados del dashboard; no crea otra copia editable de la información. El título y la vista inicial corresponden a Operación mina. La ruta `dashboard.html` conserva Dashboard Gerencia con su vista ejecutiva y sin cargar el visor.

## Contenido conservado de la vista operativa

- Selector de Santa María y Unificación/Hallazgo.
- Visor limitado con controles de planta, longitudinal, isométrico y encuadre; enlace al visor completo.
- Tabla semanal con plan, real, cumplimiento y apego.
- Gráfica de cumplimiento de envíos a planta.
- Cuatro recuadros de recursos: Stope-mate (estado, metros y horas), mineral en patio, explosivos en polvorín y asistencia de personal en mina.

Se retiraron el Gantt y sus controles de reproducción. El plan sigue disponible en Planeación de producción y escenarios. El visor conserva las referencias del plan y los avances topográficos para ubicar y seleccionar obras, usando el corte general del tablero.

Los metros de Stope-mate se acumulan dentro del rango seleccionado, sin sumar dos veces los alias `metrosTurno` y `metrosDia`. Su estado requiere un registro explícito de equipo: no se deduce de los metros barrenados. La publicación actual no aporta horas trabajadas de Stope-mate. El stock de mineral usa la última medición de Geología con su fecha visible, incluyendo cero cuando fue registrado.

Stope-mate es exclusivo de Santa María: se oculta al seleccionar Unificación y los tres recuadros restantes ocupan la fila. Los datos se limpian al cambiar de mina para evitar conservar cifras de otra ubicación.

Unificación muestra el corte de inventario fotografiado del 16 de diciembre de 2026, columna del tercer turno. La revisión `data/inventario-unificacion-2026-12-16-v3.json` incorpora los desgloses confirmados por el usuario: Emulex 1 (1 × 8), 14 cajas cerradas y 58 piezas sueltas; Emulex 1 (1 × 39) Alto, 10 cajas y 35 piezas; Emulex C (1 × 39), 17 cajas y 23 piezas. Se muestran en columnas separadas, sin calcular un total de piezas ni asumir cuántas contiene una caja. Se conservan las anotaciones originales para trazabilidad.

Mexamón: 68 sacos de 25 kg cada uno. El resumen muestra 68 sacos y 1,700 kg; el detalle presenta número de sacos, kg por saco y kg totales en un apartado propio. Los kg se calculan a partir del peso por saco confirmado, sin combinar productos diferentes.

El detalle contiene explosivos, artificios y las piezas anotadas en cajas abiertas. Las demás anotaciones, como `2-367`, mantienen su unidad pendiente de confirmar. Cordón, visible en ambos pizarrones, se registra una sola vez. Las piezas de cajas abiertas se presentan separadas. El corte se ofrece únicamente desde su fecha, sin presentarlo como inventario actual automático. La primera transcripción se conserva en el archivo original sin modificar.

El inventario de Santa María y la asistencia por mina continúan pendientes de conexión. Los campos sin datos se muestran con un guion.

El visor sigue usando la implementación existente de Underground y su protocolo de comunicación. La apertura desde el menú activa directamente el modo operativo; no requiere pasar por un selector dentro de Gerencia.

## Verificación

`tests/operacion-mina.browser.cjs` verifica el menú a 1440, 900, 390 y 320 píxeles, el visor limitado, la ausencia del Gantt, los cuatro recuadros, el cambio de mina sin mezclar cifras y Gerencia sin iframe. Usa los JSON reales ya presentes en el repositorio, Chart.js local y un marco de prueba para el protocolo del visor. `tests/operation-resources.test.mjs` comprueba rangos, ceros, estados explícitos, fechas de stock y acumulados parciales.

La entrada está publicada en el menú principal de MineCAD. El visor, la tabla semanal y la gráfica de cumplimiento se conservan al incorporar los recuadros de recursos.
