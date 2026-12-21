# Dashboard gerencial compacto

El tablero ejecutivo usa el ancho principal para comparar las dos minas. Se conservan la navegación lateral, la consulta pública del JSON y los filtros existentes. No se modifican las hojas de Google ni los datos publicados.

## Presentación

- Tipografía compacta: etiquetas y notas de 8–10 px; cifras de 14–17 px. La jerarquía depende de alineación, agrupación y contraste, sin encabezados grandes.
- Resumen consolidado de embarques, metros, proyección de cierre y cumplimiento de embarques, con íconos y barras compactas de composición/comparación. Los embarques solo se consolidan cuando ambas minas comparten corte real; no se promedian porcentajes.
- Brechas y cumplimiento junto a las metas. Se muestran el corte solicitado y el corte real; los pendientes de captura y las referencias se agrupan al final, después de resultados, insumos, seguridad y personal.
- Gráficas de embarques con escala vertical común, nombres al final de las líneas y tendencia punteada hasta el último día del mes. Se añaden barras horizontales para meta mensual, real al corte y cierre proyectado; las tablas de producción comparan plan y real con barras en la misma escala por fila.
- Comparación de insumos en cuatro filas, con fuente/prorrateo al lado de cada valor. Los respaldos, selección de fuentes y validación de cierres permanecen en un detalle por mina. Se conserva la confirmación explícita antes de generar un reporte mensual.
- Seguridad y personal se presentan debajo del resultado de las minas. Gerencia conserva calendario y días por tipo; los índices de seguridad siguen en su propia área.
- En móvil hay Resumen, Santa María y Unificación. El resumen compara ambas minas sin recorrer un panel completo para llegar al siguiente. El calendario inicia plegado y mantiene visibles los contadores.
- Las gráficas de detalles se construyen al abrirlos. Chart.js 4.6.3 se sirve localmente con su licencia MIT para evitar depender del CDN al abrir el tablero.

## Criterios y límites de información

**Planes vinculados.** Por instrucción del usuario se fijaron las versiones definitivas identificadas en el chat «Sube Santa María a Google Sheets»: Santa María · Plan vigente (`94e81823-ade1-47cb-a8ca-09595fcdcac7`) y Plan 03-11-26 Ing. Ricardo Ing. Joaquín jumbo en marzo (`eed79026-818c-4e1f-844c-7df5f8a26969`), ambas revisión 5, guardadas el 14 de diciembre de 2026 a las 21:02 en México (`2026-12-15T03:02:01.328Z`). La decisión se publica con la plataforma, sin modificar las hojas de Google.

Metros lineales y tumbe usan las cantidades programadas hasta el corte según el calendario del Gantt, con sus pausas y días sin actividad. Mineral a patio se presenta como una fila programada independiente, sin inventar una medición real a partir del stock. **Los embarques a planta conservan su meta de `PLAN_PRODUCCION_MENSUAL`, distribuida uniformemente por día natural**: el Gantt programa producción a patio, no fechas de envío a planta. La pantalla identifica ambas fuentes por separado. Operación mina usa las mismas metas vinculadas para metros y tumbe.

`data/gerencia-planes-r5.json` es un archivo público compacto con identidad, revisión, origen y metas mensuales y diarias de ambas minas. Se prepara con `node tools/link-gerencia-plans.mjs [ruta-al-planeador]`, usando `planningBase`, `planBase`, `schedule`, `monthly` y `mineMonth` del mismo código del planeador. El generador verifica que cada suma diaria reproduzca su total mensual. Tanto el origen SHA256 como los IDs, revisiones y fechas quedan fijados; si el origen cambia, el generador se detiene para revisar otra referencia. Una simulación nueva, un borrador o una revisión posterior no sustituyen esta selección automáticamente. Para cambiarla hay que actualizar expresamente la selección y publicar un archivo nuevo con nueva versión y caché.

La carga se realiza en paralelo con los datos operativos, se reutiliza durante la sesión y queda en la caché de la plataforma. No abre Google ni exige inicio de sesión. Se valida identidad, calendario y consistencia mensual al cargar. Si falla, se conservan los datos reales y las metas de embarques, pero las metas Gantt aparecen sin dato con un aviso; no se recuperan silenciosamente metas antiguas de producción. Un mes fuera del horizonte del escenario se indica como fuera de periodo, sin extrapolarlo ni inventar ceros.

**Proyección de embarques.** Por instrucción del usuario se presenta una tendencia simple incluso con capturas pendientes: toneladas acumuladas hasta el último parte ÷ días naturales transcurridos hasta ese parte × días naturales del mes. Los días sin captura dentro de ese intervalo también entran en el denominador; no se divide solo entre los días reportados. La línea parte del último acumulado real y se extiende hasta el cierre. Se aplica también a consultas parciales de meses anteriores. Si ya se llegó al fin de mes, la proyección coincide con el real. Sin tonelaje válido o sin fecha base se muestra sin dato; un cero registrado sí produce una proyección de cero. El consolidado requiere un corte común entre las minas. La fórmula y los pendientes figuran al final; no se presenta como un cierre confirmado.

**Consulta y cobertura.** «Consultadas» indica una lectura exitosa, no datos completos. Se distinguen fecha de publicación, últimos partes y días pendientes. Último corte común vuelve al menor de los dos cortes publicados y vuelve a consultar. La cobertura de partes completa no certifica por sí misma topografía o consumos.

**Producción.** Se distingue Medido, Provisional, Fuente sin validar y Sin medición. Los campos no aplicables de volumen no invalidan los metros de otras filas. Ausencia de registros no se convierte en cero confirmado. Las cifras y porcentajes provisionales llevan su estado y asterisco. Las brechas no se califican como incumplimiento confirmado mientras falten cobertura o mediciones.

**Equipos.** La fuente actual ofrece estado y horas operadas, sin todas las categorías de horas programadas/disponibles. El indicador conserva su cálculo por registros y lo nombra explícitamente; no se presenta como disponibilidad horaria. Para sustituirlo por horas hace falta completar esas categorías y la base programada. El movimiento por hora usa tonelaje estimado y horas de la flota registrada; cuando no hay base cuantificada suficiente aparece «—», sin afirmar productividad cero.

**Stock.** Se conserva el valor y la fecha de la última medición. Si es anterior al mes consultado se destaca y se muestra su antigüedad. No se presenta como una medición actual ni se suma entre minas con fechas incompatibles.

**Seguridad.** La convención de captura indicada por el usuario es que un día sin reporte significa que no hubo accidentes. Los días transcurridos sin accidente se muestran en verde, sin exigir confirmación adicional; las fechas futuras conservan su estado futuro. Los contadores son días desde el último evento conocido y muestran fecha de cálculo y publicación. La clasificación y los eventos originales no se alteran. El calendario admite consulta por toque y teclado. Los tipos se remiten al catálogo del área; no se inventan definiciones.

**Personal.** Plantilla y faltante se muestran juntos. Ausentismo y rotación usan dos decimales y se advierte que el periodo de personal no está informado en la fuente; estos datos globales no se transforman en un histórico al cambiar Desde/Hasta.

## Validación

`tests/gerencia-model.test.mjs` verifica cortes, proyecciones según último parte, huecos interiores y consultas parciales históricas, ausencia frente a cero, stock antiguo y consolidación comparable. `tests/gerencia-plans.test.mjs` verifica identidades y revisiones, metas del calendario Gantt frente al prorrateo lineal, domingos, horizontes, separación de embarques y rechazo de datos incoherentes. `tests/gerencia.browser.cjs` usa los JSON reales sin Google, comprueba las metas vinculadas en pantalla, 1440/1366/1024/390/320 px, selector móvil, fuentes de insumos, gráficas diferidas, corte común, reutilización de caché y recuperación de errores operativos y del plan. Se ejecutan además las regresiones de dashboard y Operación mina al modificar sus metas compartidas.
