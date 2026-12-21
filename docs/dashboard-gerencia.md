# Dashboard gerencial compacto

El tablero ejecutivo usa el ancho principal para comparar las dos minas. Se conservan la navegación lateral, la consulta pública del JSON y los filtros existentes. No se modifican las hojas de Google ni los datos publicados.

## Presentación

- Tipografía compacta: etiquetas y notas de 8–10 px; cifras de 14–17 px. La jerarquía depende de alineación, agrupación y contraste, sin encabezados grandes.
- Resumen consolidado de embarques, metros, estimación de cierre y cobertura. Los embarques solo se consolidan cuando ambas minas comparten corte real; no se promedian porcentajes.
- Brechas y cumplimiento junto a las metas. Se explicitan el corte solicitado, el corte real y el carácter provisional de la comparación.
- Gráficas de embarques con escala vertical común, nombres al final de las líneas y zona de capturas pendientes. La estimación lineal se omite cuando faltan partes del mes.
- Comparación de insumos en cuatro filas, con fuente/prorrateo al lado de cada valor. Los respaldos, selección de fuentes y validación de cierres permanecen en un detalle por mina. Se conserva la confirmación explícita antes de generar un reporte mensual.
- Seguridad y personal se presentan debajo del resultado de las minas. Gerencia conserva calendario y días por tipo; los índices de seguridad siguen en su propia área.
- En móvil hay Resumen, Santa María y Unificación. El resumen compara ambas minas sin recorrer un panel completo para llegar al siguiente. El calendario inicia plegado y mantiene visibles los contadores.
- Las gráficas de detalles se construyen al abrirlos. Chart.js 4.6.3 se sirve localmente con su licencia MIT para evitar depender del CDN al abrir el tablero.

## Criterios y límites de información

**Plan de referencia.** Las metas proceden de `PLAN_PRODUCCION_MENSUAL`, publicadas en el mismo corte del JSON. Se conserva la distribución uniforme por día natural, identificada como meta lineal. No se toma automáticamente un escenario abierto del Gantt, ni se atribuye una aprobación que no está documentada. La pantalla indica «Aprobación del escenario Gantt no registrada». Vincular un escenario aprobado requiere que se identifique y publique esa decisión por mina/periodo.

**Consulta y cobertura.** «Consultadas» indica una lectura exitosa, no datos completos. Se distinguen fecha de publicación, últimos partes y días pendientes. Último corte común vuelve al menor de los dos cortes publicados y vuelve a consultar. La cobertura de partes completa no certifica por sí misma topografía o consumos.

**Producción.** Se distingue Medido, Provisional, Fuente sin validar y Sin medición. Los campos no aplicables de volumen no invalidan los metros de otras filas. Ausencia de registros no se convierte en cero confirmado. Las cifras y porcentajes provisionales llevan su estado y asterisco. Las brechas no se califican como incumplimiento confirmado mientras falten cobertura o mediciones.

**Equipos.** La fuente actual ofrece estado y horas operadas, sin todas las categorías de horas programadas/disponibles. El indicador conserva su cálculo por registros y lo nombra explícitamente; no se presenta como disponibilidad horaria. Para sustituirlo por horas hace falta completar esas categorías y la base programada. El movimiento por hora usa tonelaje estimado y horas de la flota registrada; cuando no hay base cuantificada suficiente aparece «—», sin afirmar productividad cero.

**Stock.** Se conserva el valor y la fecha de la última medición. Si es anterior al mes consultado se destaca y se muestra su antigüedad. No se presenta como una medición actual ni se suma entre minas con fechas incompatibles.

**Seguridad.** El archivo no contiene confirmación diaria de ausencia de eventos. Los días sin evento registrado se distinguen como sin validación diaria. Los contadores son días desde el último evento conocido y muestran fecha de cálculo y publicación. La clasificación y los eventos originales no se alteran. El calendario admite consulta por toque y teclado. Los tipos se remiten al catálogo del área; no se inventan definiciones.

**Personal.** Plantilla y faltante se muestran juntos. Ausentismo y rotación usan dos decimales y se advierte que el periodo de personal no está informado en la fuente; estos datos globales no se transforman en un histórico al cambiar Desde/Hasta.

## Validación

`tests/gerencia-model.test.mjs` verifica cortes, proyecciones conservadoras, ausencia frente a cero, stock antiguo y consolidación comparable. `tests/gerencia.browser.cjs` usa el JSON real sin Google, comprueba 1440/1366/1024/390/320 px, selector móvil, fuentes de insumos, gráficas diferidas, corte común, reutilización de caché y recuperación de errores. Se ejecutan además las regresiones de dashboard, cierres de insumos, seguridad, navegación y Operación mina.
