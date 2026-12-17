# Mina Unificación: referencia de barrenos para KPI

Fuente: tabla proporcionada por el usuario el 16 de diciembre de 2026.
Uso: cantidades de referencia por sección u obra para el análisis de consumos y KPI de Mina Unificación.

## Base de evaluación del dashboard

Acuerdo del usuario del 16 de diciembre de 2026: la evaluación se realiza cada mes con lo puesto en planta. Usar los embarques a planta como denominador de los indicadores por tonelada.

- Diésel: litros consumidos del mes / toneladas embarcadas a planta del mismo mes y mina (L/t).
- Explosivo: kilogramos consumidos del mes / toneladas embarcadas a planta del mismo mes y mina (kg/t).
- Etiquetar ambos indicadores como «por tonelada enviada a planta», de acuerdo con el dashboard existente.
- Calcular cada indicador mensual a partir de sus totales; no promediar cocientes semanales o diarios.
- El bloque de insumos respeta Desde/Hasta dentro del mes de Hasta, con límite en la fecha actual. Desde se limita al primer día del mes si se eligió una fecha anterior. Usar Desde = día 1 para el acumulado mensual y las fechas de la semana para consultas semanales. Consumos, embarques y barrenación usan la misma mina y rango. El reporte mensual requiere Desde = día 1.
- Si faltan consumos o no hay toneladas embarcadas, mostrar el indicador como no disponible y explicar el dato faltante; no representar la falta de datos como consumo cero.
- Los indicadores de acero conservan su base en metros barrenados por broca o barra consumida; no utilizan toneladas embarcadas.

## Distribución de semanas que cruzan meses

Acuerdo del usuario del 16 de diciembre de 2026: distribuir los consumos semanales proporcionalmente a los días de cada mes cuando no se cuente con el detalle diario.

- Usar días calendario, incluyendo ambos extremos del periodo.
- Consumo asignado al mes = consumo semanal × días de la semana reportada que pertenecen al mes / días totales de la semana reportada.
- Para la semana del 30 de noviembre al 6 de diciembre de 2026: noviembre recibe 1/7 y diciembre 6/7.
- Aplicar a los consumos semanales de diésel, explosivo, brocas y barras. Conservar los conteos originales como piezas enteras; las asignaciones proporcionales de piezas se identifican como estimaciones y no como movimientos reales.
- Identificar los resultados como «Consumos prorrateados por días»; no presentarlos como consumos diarios medidos.
- Conservar toda la precisión durante el cálculo y redondear únicamente para mostrar resultados. Las asignaciones deben sumar el consumo original.
- Los embarques a planta mantienen sus fechas reales; no prorratearlos a partir del consumo semanal.
- Sustituir el prorrateo por datos reales si posteriormente se dispone del detalle diario.
- No extrapolar a días sin cobertura del archivo. El registro recibido abarca del 9 de noviembre al 13 de diciembre de 2026; los acumulados de esos meses son parciales mientras no se incorporen los días faltantes.

## Pesos de explosivos para convertir consumos a kg

Fuente: equivalencias proporcionadas por el usuario el 16 de diciembre de 2026.

| Material / presentación del registro | Unidad de origen | kg por unidad |
| --- | --- | ---: |
| ANFO / Mexamon | saco | 25 |
| 1x8 | pieza | 0.11 |
| 1x39, registrada como 1-1x39 | pieza | 0.416 |
| 1x39, registrada como c1-1x39 | pieza | 0.416 |

- Ambas presentaciones de 1x39 tienen el mismo peso por pieza.
- Explosivo total (kg) = sacos de ANFO/Mexamon × 25 + piezas 1x8 × 0.11 + piezas 1-1x39 × 0.416 + piezas c1-1x39 × 0.416.
- Aplicar la equivalencia de 25 kg a los registros de ANFO/Mexamon en sacos. El usuario confirmó que el registro «25» de la semana 7–13 de diciembre está en **kg**, no en sacos: corresponde a **25 kg** de agente explosivo y a **129.516 kg** de explosivo total de esa semana.
- Mantener cordón detonante y artificios en sus unidades originales; estas equivalencias no proporcionan una conversión a kg para ellos.

## Cantidades de referencia

| SECCIÓN | dados | cargados |
| --- | ---: | ---: |
| 2.5 x 2.5 | 29 | 25 |
| 2.5 x 3.0 | 34 | 30 |
| 3.0 x 3.0 | 37 | 33 |
| 3.0 x 3.5 | 38 | 34 |
| 3.5 x 3.5 | 42 | 38 |
| Ancho 1.50 | 50 | 50 |
| Ancho 2.00 | 50 | 50 |
| Ancho 2.50 | 50 | 50 |
| Ancho 3.00 | 50 | 50 |
| Ancho 3.50 | 50 | 50 |
| C/pozo | 15 | 11 |

## Criterios para utilizar la tabla

- Conservar las categorías y cantidades tal como las entregó el usuario. No deducir alturas para las categorías «Ancho» ni ampliar el significado de «C/pozo» sin confirmación.
- Usar los barrenos **dados** para estimar metros barrenados. Los barrenos **cargados** son una cantidad distinta y no sustituyen a los dados en ese cálculo.
- Metros barrenados reales = suma de las longitudes efectivamente perforadas de todos los barrenos.
- Si no existe registro real y todos los barrenos tienen la misma longitud: metros barrenados estimados = cantidad de ejecuciones de la obra × barrenos dados de su categoría × longitud perforada por barreno. Identificar el resultado como estimación.
- El usuario confirmó que **1.70 m por barreno aplica en todas las barrenaciones**. Para estos KPI, metros barrenados = suma de barrenos dados × 1.70 m.
- Esta tabla sustituye la referencia inicial aproximada de 38 barrenos para una frente de 2.5 x 3.0 m: corresponden **34 dados y 30 cargados**. Con longitud de 1.70 m, representa **57.8 m barrenados estimados** por ejecución.
- El usuario indicó frentes de 2.5 x 3.0 m y rampas/cruceros de 3.5 x 3.0 m. La tabla contiene 3.0 x 3.5; confirmar el orden ancho/alto antes de asignarla automáticamente a rampas/cruceros.
- Los metros avanzados son una medida independiente; no equivalen a metros barrenados.
- Para rendimiento del acero, usar los consumos registrados de brocas y barras desde inicio de mes, sin ajustar por piezas que ya estaban a medio usar. El usuario indicó que ese efecto se compensa de un mes a otro. Este indicador mensual no representa vida útil individual ni requiere bajas comprobadas.
- Los barrenos cargados por sí solos no determinan kg de explosivo: se requiere la cantidad efectivamente consumida y el peso por presentación.
- Si se dispone de datos reales de una ejecución, utilizarlos para el KPI y conservar esta tabla como referencia de comparación.

## Dashboard y reporte mensual

- Mostrar el acumulado del mes en curso como provisional. No esperar al cierre para presentar KPI.
- Consultar `perforacion_disparos` para los barrenos dados; `barrenacion` contiene avances y no debe usarse como sustituto de metros barrenados.
- El archivo semanal normalizado se guarda en `reporte-operativo-mina/consumos-unificacion.json`. Se utiliza automáticamente solo cuando la consulta de consumos MineCAD fue exitosa y no devolvió registros del mes; también puede seleccionarse explícitamente.
- No sumar el archivo semanal al registro MineCAD: son fuentes alternativas para evitar doble conteo. Si existen registros MineCAD parciales, completarlos en origen o seleccionar explícitamente el archivo semanal.
- El archivo semanal corresponde exclusivamente a Unificación/Hallazgo y cubre del 9 de noviembre al 13 de diciembre de 2026. Mostrar los días cubiertos y advertir los faltantes; no completar con ceros ni extrapolar.
- Generar el reporte mensual únicamente después de terminar el mes, consultar hasta su último día, contar con los insumos, embarques y barrenos necesarios, y validar explícitamente que el mes está completamente capturado. La cobertura conocida incompleta del archivo semanal bloquea el reporte.
- El reporte descargado es HTML autónomo con valores fijos y fecha de validación, imprimible o guardable como PDF. No constituye un bloqueo central de datos en Google Sheets: el archivo descargado es el respaldo del cierre.
