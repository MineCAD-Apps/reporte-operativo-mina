# KPI mensuales de insumos

Implementación local del acuerdo de Mina Unificación del 16 de diciembre de 2026.
La referencia completa del proyecto está en `REFERENCIA_BARRENOS_KPI.md`.

## Comportamiento

El bloque existente «Rendimiento de insumos» muestra cuatro KPI: L/t enviada a planta, kg/t enviada a planta, m/broca y m/barra. Todos respetan Desde/Hasta dentro del mes del filtro Hasta, con corte máximo en la fecha actual. Desde se limita al día 1 de ese mes cuando se selecciona un mes anterior. Usar Desde = día 1 para el acumulado mensual o las fechas de una semana para su consulta; consumos, embarques y barrenos usan el mismo rango. El reporte mensual requiere Desde = día 1 y Hasta = último día del mes.

Los metros barrenados se calculan con los barrenos dados de `perforacion_disparos` multiplicados por 1.70 m. No se utilizan los metros lineales avanzados ni los barrenos pegados. Los consumos de acero son los registrados en el mes, sin ajustar por piezas a medio usar.

Las consultas de consumos y perforación fallidas dejan sus indicadores sin dato sin bloquear el resto del tablero. Cambiar los filtros invalida los KPI anteriores y deshabilita la generación del reporte hasta volver a consultar.

## Fuentes de consumos

- `Registro MineCAD`: consulta `consumo_insumos`; requiere DIESEL en L, EXPLOSIVO en kg, BROCA y BARRA en pza. La API del archivo `Code.gs` de la raíz del proyecto ya admite esta consulta y `perforacion_disparos`. El `Code.gs` antiguo dentro de `reporte-operativo-mina` no contiene todas estas funciones: no sustituir el servidor por esa copia antigua.
- `Archivo semanal`: `../consumos-unificacion.json`, transcripción de los resúmenes del Excel recibido, con su fuente y unidades originales. Aplica solo a Unificación/Hallazgo. El agente explosivo del 7–13 de diciembre corresponde a **25 kg**, según la confirmación del usuario; el total de explosivo de esa semana es **129.516 kg**.
- `Automática`: usa MineCAD si existen registros del mes. Si la consulta fue exitosa y no hay registros, utiliza el archivo semanal cuando cubre el periodo. No mezcla fuentes ni sustituye silenciosamente una consulta fallida. La selección explícita permite consultar el archivo semanal aunque el registro no esté completo.

El prorrateo por días calendario incluye diésel, explosivo, brocas y barras. Se conserva la precisión de cálculo; las fracciones de piezas se identifican como prorrateo. No se inventan días fuera de la cobertura del archivo ni se prorratean los embarques.

El archivo actual tiene cobertura parcial de noviembre y diciembre. En diciembre al 16, cubre 13 de 16 días y aporta 7,594.571428571429 L y 968.1017142857143 kg. Estos son acumulados parciales, no cierres mensuales.

## Reporte mensual

Se habilita cuando el mes ya terminó, el corte coincide con el último día, existen las cuatro categorías de consumo, hay toneladas positivas y registros válidos de barrenos. La cobertura incompleta conocida del archivo semanal lo bloquea. Para registros MineCAD, la cantidad de filas no prueba que todos los días estén capturados: el usuario debe validar explícitamente que consumos, embarques y barrenación del mes están completos.

El botón descarga un HTML autónomo con valores fijos, fuente, método y fecha de validación. Puede imprimirse o guardarse como PDF. No crea un cierre central en Google Sheets ni impide correcciones posteriores; conservar el archivo descargado como respaldo del reporte emitido.

## Archivos para publicar

Actualizar juntos, en la misma carpeta del sitio:

- `dashboard.html`
- `dashboard.js`
- `dashboard.css`
- `insumos-kpi.mjs`
- `insumos-panel.mjs`
- `dashboard-data.mjs`
- `consumos-unificacion.json`
- `service-worker.js`

No hay cambios a Apps Script ni escrituras a Google Sheets en esta entrega. Integrado sobre la versión vigente del tablero de ambas minas. La verificación con las consultas autenticadas reales requiere sesión de Google; las pruebas locales usan respuestas simuladas para embarques y barrenos, y el archivo semanal real normalizado para consumos.

## Verificación

- `node --test tests/insumos-kpi.test.mjs`: conversión de kg, prorrateo, conservación de totales, alcance mensual, acero, fuentes, datos faltantes/cero, unidades y condiciones de cierre.
- `node tests/insumos-dashboard.browser.cjs`: integración con respuestas simuladas, acumulado mensual, cobertura parcial, vistas de 1440 y 390 px, descarga del reporte, invalidación de filtros y aislamiento de errores de perforación. El script utiliza las rutas del runtime y navegador de este equipo.

## Presentación de cantidades

Por indicación del usuario, los cuatro KPI de insumos, todas sus cantidades de respaldo, desgloses y el reporte mensual se muestran con exactamente un decimal. Los cálculos, datos originales y prorrateos conservan toda su precisión. Fechas, folios y turnos mantienen su formato de identificador.
