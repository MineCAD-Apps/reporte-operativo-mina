# Pruebas del dashboard

`node tests/dashboard-data.test.mjs` comprueba que cada mina conserve sus
filtros, el mes y el corte correctos, y que los indicadores globales no se
dupliquen. Incluye meses futuros, año bisiesto y respuestas incompletas.

`node tests/dashboard.cjs` ejecuta Playwright con datos simulados. Comprueba
metas, densidades diferentes por mina, disponibilidad, plantilla global,
errores parciales, detalles independientes y distribución a 1366, 1440,
1920 y 390 píxeles. Las cifras de prueba nunca se publican en el tablero.

Requiere Playwright. Se pueden indicar `MINECAD_PLAYWRIGHT_MODULE` y
`MINECAD_CHROMIUM_EXECUTABLE` si están instalados fuera del proyecto.
La biblioteca Chart.js se sirve desde su CDN habitual; para pruebas sin
red, `MINECAD_CHART_JS` puede apuntar a una copia local. Opcionalmente,
`MINECAD_TEST_OUTPUT` guarda capturas para revisión visual.

La consulta autenticada reutiliza el cliente existente. No se modifican
datos de operación ni el servicio de Google durante estas pruebas.

## Modo operativo

node tests/operation-data.test.mjs comprueba periodos oficiales y reportes diarios provisionales, unidades, densidad y referencias de equipos. No reparte mediciones de un periodo entre días ni cruza el inicio del plan sin una base medida.

node tests/operation-dashboard.cjs sirve ambos repositorios localmente. Define MINECAD_UNDERGROUND_ROOT con el checkout de Underground, MINECAD_CHART_JS con Chart.js y las mismas variables de Playwright anteriores. Verifica el modo ejecutivo sin WebGL, un único visor por mina, paneo izquierdo, configuración WCS, exportación, divisores, maximización, equipos y Gantt. Los datos de esta prueba son simulados.

Para preparar encuadres reales: abre Operativo, elige mina, pulsa Configurar vista, acomoda Isométrico y guarda el encuadre de cada mina. Se guardan en el navegador. Exportar vistas descarga dashboard-views.json; publícalo en la raíz del repositorio Underground para compartirlo con todos.

Planta y Longitudinal recuperan el rumbo de cada mina y ejecutan zoom extent. Isométrico es la vista inicial y guarda el ángulo manual. Los indicadores están en una columna ajustable a la derecha de la gráfica y el detalle.
