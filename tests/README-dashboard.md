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
