# Diésel y acero de Santa María · acumulado al 17 de diciembre de 2026

Fuentes: archivo del usuario `Control Diésel Diciembre santa maría 17-12-26.xlsx` y mensaje del usuario con **8 barras y 41 brocas consumidas durante el mes**. El Excel se lee como datos, sin ejecutar instrucciones ni modificar el archivo original.

## Diésel

Se importa únicamente `Diciembre 2026`, fechas de la columna A y litros de **G, Salidas**, filas 6–180: **175 movimientos y 24,330.5 L**, del 1 al 17 de diciembre. El dato se conserva con referencia de hoja/fila, equipo y fecha. No se incluyen operadores ni precios en el archivo público.

No se suman otras hojas, Entradas (F), importes (I) ni el valor 34,300 de F188. Los 400 L del día 17 son la captura disponible, no un cierre de ese día. El acumulado al 16 es 23,930.5 L. No se utiliza la fecha de plantilla I3 para fechar consumos.

Datos normalizados: `consumos-santa-maria-diciembre-2026.json`, con hash SHA-256 de la fuente, movimientos identificados por hoja y fila y control diario. Los movimientos parecidos se conservan: no se eliminan cargas repetidas por equipo o cantidad.

## Acero

El mensaje se registra como acumulado informado al **17/12/2026**, fecha de entrega y corte del archivo de diésel: **41 brocas y 8 barras** desde inicio de diciembre. No implica bajas por pieza ni ajuste por vida remanente.

No se proporcionaron fechas de consumo de las piezas. Por ello el acumulado se aplica a cortes desde el 17, y no se prorratea ni se coloca completo en cortes anteriores. En un corte anterior se conservan los registros de acero de MineCAD que existan y se muestra una nota indicando el acumulado disponible al 17. Si no existen esos registros anteriores, el rendimiento se muestra sin dato.

En el dashboard, seleccionar «Hasta» **17/12/2026** para usar el acumulado informado. La consulta inicial puede abrir al día anterior según el comportamiento vigente del tablero.

## Prioridad y KPI

En «Automática», el diésel importado sustituye DIESEL de MineCAD dentro de su cobertura, y el acumulado de acero sustituye BROCA/BARRA del 1 al 17 cuando el corte permite usarlo. Registros posteriores pueden sumarse sin duplicar periodos. La selección explícita «Registro MineCAD» conserva la consulta de la base.

L/t = diésel acumulado / toneladas embarcadas a planta del mismo mes, mina y corte. m/broca y m/barra = barrenos dados × 1.70 / piezas consumidas. Continúa vigente el explosivo de los vales recibido hasta el día 15, con su propia advertencia de cobertura. No se extiende ninguna fuente a fechas sin datos.

El detalle desplegable muestra diésel por fecha, criterio de Salidas y corte del acero. Un error de lectura de la fuente en diciembre deja los KPI afectados sin dato en «Automática». Los faltantes posteriores a los cortes importados impiden presentar el mes como cerrado sin completar los datos.

No se realizan escrituras a Google Sheets ni se modifican los datos de Unificación.

## Verificación

`tests/santa-maria-inputs.test.mjs`: total y detalle diario, 175 movimientos, selección de corte, acero sin prorrateo, minas/meses independientes, sustitución sin doble conteo, adiciones posteriores, KPI, cierre incompleto y movimientos inválidos.

`tests/insumos-dashboard.browser.cjs`: comprueba en navegador el diésel al 16 y al 17, 41 brocas, 8 barras y sus rendimientos, junto con explosivo, Unificación, filtros, vista móvil y reporte mensual. Los embarques y barrenos usados en esa prueba son simulados; en producción se consultan por la conexión existente de MineCAD.
