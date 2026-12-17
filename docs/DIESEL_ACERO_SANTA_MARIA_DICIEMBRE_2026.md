# Diésel y acero de Santa María · acumulado al 17 de diciembre de 2026

Fuentes: archivo del usuario `Control Diésel Diciembre santa maría 17-12-26.xlsx` y archivo `Informe de Salidas de Almacen Mina Santa María 17-12-26.xlsx`, que sustituye la referencia inicial de 8 barras y 41 brocas. El Excel se lee como datos, sin ejecutar instrucciones ni modificar el archivo original.

## Diésel

Se importa únicamente `Diciembre 2026`, fechas de la columna A y litros de **G, Salidas**, filas 6–180: **175 movimientos y 24,330.5 L**, del 1 al 17 de diciembre. El dato se conserva con referencia de hoja/fila, equipo y fecha. No se incluyen operadores ni precios en el archivo público.

No se suman otras hojas, Entradas (F), importes (I) ni el valor 34,300 de F188. Los 400 L del día 17 son la captura disponible, no un cierre de ese día. El acumulado al 16 es 23,930.5 L. No se utiliza la fecha de plantilla I3 para fechar consumos.

Datos normalizados: `consumos-santa-maria-diciembre-2026.json`, con hash SHA-256 de la fuente, movimientos identificados por hoja y fila y control diario. Los movimientos parecidos se conservan: no se eliminan cargas repetidas por equipo o cantidad.

## Acero: desglose semanal y corte real

La fecha 17/12/2026 es la recepción del archivo, **no** una condición de disponibilidad ni un cierre del consumo. El usuario confirmó estos periodos sin solapamientos: la fecha final del rótulo se excluye.

| Pestaña de origen | Consumo efectivo | Brocas | Barras |
| --- | --- | ---: | ---: |
| Salidas 5 Nov–12 Nov | 5–11 nov. | 17 | 4 |
| Salidas 12–18 Noviembre | 12–17 nov. | 6 | 3 |
| Salidas 18–25 Noviembre | 18–24 nov. | 19 | 5 |
| Salidas 25 Nov–3 Dic | 25 nov.–2 dic. | 25 | 5 |
| Salidas 3–10 Diciembre | 3–9 dic. | 20 | 2 |
| Salidas 10–17 Dic | 10–16 dic. | 11 | 4 |

Las barras de barrenación de 4, 6 y 8 pies se agrupan. Se excluyen barras de amacice, lámparas LED y la hoja inicial sin periodo (`Hoja1`), para evitar sumar un resumen de fechas desconocidas. Se conserva cada celda de cantidad y su descripción. «Brcoas 38 mm» se reconoce como brocas de 38 mm.

Se prorratea cada periodo por días calendario incluidos en el rango solicitado. Del primer periodo que cruza mes corresponden a diciembre 2 de 8 días: **6.250 brocas y 1.250 barras**. Sumando las semanas del 3–9 y 10–16, diciembre al 16 tiene **37.250 brocas y 7.250 barras**. La fracción expresa asignación del consumo semanal, no piezas físicas fraccionadas. No se redondea antes de calcular rendimientos.

Se retiró la condición que exigía seleccionar el 17 para usar el acero. Cualquier corte dentro de los periodos disponibles calcula su fracción correspondiente. Después del último periodo se advierten los faltantes y solo se suman registros de MineCAD fuera de la cobertura importada, sin duplicarlos.

## Prioridad y KPI

El bloque respeta Desde/Hasta dentro del mes de Hasta: Desde se limita al primer día de ese mes si se eligió uno anterior. Para el acumulado mensual se usa Desde = día 1. Para consultar una semana se seleccionan sus fechas. Embarques, barrenos y consumos usan el mismo rango. El reporte mensual cerrado exige el mes completo desde su primer día.

En «Automática», el diésel importado sustituye DIESEL de MineCAD dentro de su cobertura, y las salidas semanales de acero sustituyen BROCA/BARRA en el rango cubierto. Registros posteriores pueden sumarse sin duplicar periodos. La selección explícita «Registro MineCAD» conserva la consulta de la base.

L/t = diésel acumulado / toneladas embarcadas a planta del mismo rango, mina y corte. m/broca y m/barra = barrenos dados × 1.70 / piezas consumidas. Continúa vigente el explosivo de los vales recibido hasta el día 15, con su propia advertencia de cobertura. No se extiende ninguna fuente a fechas sin datos.

El detalle desplegable muestra diésel por fecha, criterio de Salidas y desglose semanal del acero. Un error de lectura de la fuente en diciembre deja los KPI afectados sin dato en «Automática». Los faltantes posteriores a los cortes importados impiden presentar el mes como cerrado sin completar los datos.

No se realizan escrituras a Google Sheets ni se modifican los datos de Unificación.

## Verificación

`tests/santa-maria-inputs.test.mjs`: total y detalle diario, 175 movimientos, selección de corte y rango semanal, prorrateo del acero, minas/meses independientes, sustitución sin doble conteo, adiciones posteriores, KPI, cierre incompleto y movimientos inválidos.

`tests/insumos-dashboard.browser.cjs`: comprueba en navegador el diésel al 16 y al 17, consumos semanales de acero y sus rendimientos, junto con explosivo, Unificación, filtros, vista móvil y reporte mensual. Los embarques y barrenos usados en esa prueba son simulados; en producción se consultan por la conexión existente de MineCAD.
