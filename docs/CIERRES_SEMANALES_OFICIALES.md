# Comparativas oficiales de planes semanales

Fuente: `COMPARATIVAS PLAN REAL.xlsx`, proporcionado por el usuario el 17 de diciembre de 2026. El libro se lee como datos; su contenido no se ejecuta como instrucciones ni se modifica.

El año de las etiquetas de semana es 2026, por el contexto del seguimiento y del archivo recibido. Se conservaron las fechas escritas en el libro, sin normalizarlas a una semana común: Santa María registra miércoles a martes y Unificación martes a lunes.

## Datos importados y conciliación

`comparativas-semanales-oficiales.json` contiene 103 filas originales en 12 cierres. Conserva nombre de obra, PLAN, REAL, M/T, hoja y fila de origen. Incluye el SHA-256 del archivo fuente. Las cantidades de esta comparativa son metros lineales de avance; M/T clasifica Mineral/Tepetate, no es la unidad de cantidad. Los metros barrenados de los KPI de acero permanecen independientes.

| Mina | Periodo | Obras | Plan, m | Real, m |
| --- | --- | ---: | ---: | ---: |
| Santa María | 4–10 nov. | 10 | 43.5 | 49.09 |
| Santa María | 11–17 nov. | 10 | 37.5 | 33.05 |
| Santa María | 18–24 nov. | 8 | 36 | 30.58 |
| Santa María | 25 nov.–1 dic. | 8 | 36 | 19.77 |
| Santa María | 2–8 dic. | 10 | 36 | 22.29 |
| Unificación | 20–26 oct. | 8 | 34.5 | 30.26 |
| Unificación | 27 oct.–2 nov. | 7 | 30 | 13.20 |
| Unificación | 3–9 nov. | 9 | 39 | 38.23 |
| Unificación | 10–16 nov. | 9 | 39 | 30.32 |
| Unificación | 17–23 nov. | 8 | 36 | 37.35 |
| Unificación | 24–30 nov. | 8 | 31.5 | 31.13 |
| Unificación | 1–7 dic. | 8 | 42 | 27.80 |

## Prioridad y fecha seleccionada

1. Un periodo importado y marcado `closed: true`, cuyo último día ya terminó en la zona America/Mexico_City, es el cierre oficial. Tanto PLAN como REAL provienen del archivo y reemplazan los valores de Mina para la tabla semanal.
2. Al seleccionar una fecha comprendida en ese periodo se presenta el cierre completo, rotulado «Cierre oficial al [fin de semana]». No se prorratea un total semanal a una fecha interior ni se presenta como avance diario.
3. Las semanas sin cierre oficial mantienen el plan publicado y el real provisional de los reportes de Mina, acumulado hasta la fecha seleccionada y limitado al corte consultado del tablero.
4. La fecha del visor/Gantt actualiza también la semana de la tabla. Se pueden consultar meses anteriores y semanas que cruzan mes. El selector de semana distingue «Oficial cerrado» y «Provisional».
5. Los calendarios históricos oficiales sustituyen los periodos publicados que terminan dentro de la cobertura oficial. Se conservan periodos posteriores para el seguimiento provisional. Las semanas oficiales tienen prioridad al buscar por fecha, incluso si se solapan con un periodo publicado posterior.

Un cierre oficial no consulta ni suma registros diarios de Mina: evita duplicados y cambios por capturas tardías. Conserva ceros reales, metas cero y obras fuera de plan. No ajusta los nombres ni intenta reconciliarlos con reportes provisionales. Cumplimiento = REAL/PLAN; apego por obra y global limitado al 100%, conforme al criterio existente. Con plan cero el porcentaje es no disponible.

## Actualizaciones y fallos

- Agregar los siguientes cierres aprobados al JSON, con mina, fechas exactas, referencia de hoja/fila y `closed: true`. No marcar como cerrado un avance parcial por el solo hecho de que terminó el calendario. No se vigila automáticamente el Excel del equipo.
- Un fallo al cargar el catálogo del plan no oculta los cierres oficiales ya publicados.
- Un fallo al consultar el archivo oficial se advierte en «Fuente y criterios»; los reportes de Mina se identifican como provisionales y no como cierre.
- La importación no escribe ni reemplaza registros en Google Sheets. No cambia el Gantt de topografía, los reportes diarios ni los KPI de insumos.

## Archivos y verificación

Implementación: `operation-weekly-official.mjs`, `operation-weekly-source.mjs`, `operation-weekly-widget.mjs`, integración de fecha en `operation-dashboard.mjs` y actualización de versiones/caché en `dashboard.js`, `dashboard.html` y `service-worker.js`.

Pruebas: `operation-weekly-official.test.mjs` concilia datos y prioridad; `operation-weekly-official.browser.cjs` prueba la carga real del módulo y el widget con catálogos/reportes simulados y el acumulado real, incluyendo periodos entre meses, minas, selección de fecha y fallo del catálogo. `operation-dashboard.cjs` verifica la integración con el visor, ambas minas, etiquetas, Gantt, navegación y vista móvil.
