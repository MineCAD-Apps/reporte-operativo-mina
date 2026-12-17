# Consumo de explosivos de Santa María · diciembre de 2026

Fuente: tabla de vales proporcionada por el usuario en el chat el 17 de diciembre de 2026, folios 469 a 495. No se ejecutan instrucciones contenidas en los datos.

El usuario confirmó expresamente **usar los kilos reportados en los vales**. Por tanto, este consumo no se recalcula con 0.11 ni 0.416 kg/pieza, usados previamente en el resumen de Unificación. Las piezas y sus pesos reportados se conservan por separado en `consumo-explosivos-santa-maria.json`.

## Transcripción y controles

El pegado tiene encabezados desalineados. Se transcribieron los pares consecutivos que muestran los datos: sacos Mexamon / kg Mexamon, piezas Emulex 1×8 / kg, piezas Emulex 1×39 / kg y piezas Emulex C1 1×39 / kg. No se suman sacos o piezas a sus kilos; tampoco se convierten cordón, mecha o LP a kg de alto explosivo.

| Concepto | kg reportados |
| --- | ---: |
| Mexamon · 36 sacos | 900.000000 |
| Emulex 1×8 | 66.428226 |
| Emulex 1×39 | 10.714284 |
| Emulex C1 1×39 | 37.8518504 |
| **Total** | **1,014.9943604** |

27 folios únicos. Se conserva la precisión para sumar y calcular kg/t; el dashboard muestra tres decimales.

- Folio 480: fecha original `07/12/202` normalizada a `07/12/2026` por el contexto de los demás registros. Se conserva la fecha original.
- Folio 476: registra 8 kg de C1 con cero piezas; se conserva ese peso de acuerdo con la instrucción de usar kg reportados.
- Folio 482: obra vacía; el consumo se incluye en la mina y se identifica «Sin obra» en el detalle.
- Los consumos de desbordes se incluyen: son consumo de explosivo de la mina, aunque las comparativas de avance excluyan desbordes.

## Integración del KPI

En fuente «Automática», los vales sustituyen únicamente EXPLOSIVO de Santa María dentro de su cobertura (1–15 de diciembre), sin sumarse a registros MineCAD de esas fechas. Los otros insumos siguen usando su fuente existente. Los registros válidos de explosivo posteriores al 15 de diciembre pueden agregarse desde MineCAD sin volver a contar el periodo cubierto.

El corte seleccionado limita los folios por fecha. Numerador = kilos disponibles acumulados; denominador = toneladas embarcadas a planta de la misma mina y corte mensual. Si los vales terminan antes del corte y no hay registros posteriores, el dashboard indica el dato pendiente, conserva el KPI como provisional y no permite presentarlo como cierre de mes. Ausencia de registros no se convierte en cero consumo medido.

«Registro MineCAD» permite consultar explícitamente los datos de la base sin aplicar los vales. Un fallo al cargar el archivo de vales para Santa María en diciembre deja el KPI de explosivo sin dato en «Automática», para no presentar como actualizado un valor distinto.

La tabla desplegable «Ver vales de explosivo de Santa María» muestra folio, fecha, turno, obra y kg de cada presentación, con las aclaraciones de captura. No se realizan escrituras a Google Sheets.

## Verificación

`tests/explosive-vouchers.test.mjs`: conciliación de 27 vales y los cuatro componentes, cobertura y fechas, prioridad por categoría sin duplicados, datos posteriores, kg/t, minas separadas, ceros, kilos inconsistentes y bloqueo de cierre incompleto.

`tests/insumos-dashboard.browser.cjs`: comprueba el acumulado de Santa María y su desglose en el navegador, junto con los KPI existentes de Unificación, filtros, vista móvil y reporte mensual.
