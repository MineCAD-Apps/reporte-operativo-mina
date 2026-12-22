# Reportes recibidos el 21 de diciembre de 2026

## Consumos de Unificación

Origen: `registro consumos por semana unificación 21-12-26.xlsx`. Se conservaron las cinco semanas anteriores y se incorporó la hoja `14-20 DIC`, sin duplicar sus vales individuales. El JSON conserva celdas de origen, ambas presentaciones 1×39 por separado en el respaldo y su suma para el cálculo existente.

La nueva semana reporta 4,450 L de diésel (B2), 2 barras de 6 ft (B9), 5 brocas (B10), 725 piezas 1×8 (C13), 67 piezas Emulex 1 1×39 (C14) y 58 piezas Emulex C 1×39 (C15). Agente explosivo: 33 en B16, inicialmente sin unidad. El usuario confirmó que son 33 sacos; con la presentación de 25 kg por saco, equivalen a 825 kg. La semana suma 956.75 kg de explosivo al incorporar también las presentaciones Emulex. Se conserva la anotación original y la confirmación por separado. Los rangos parciales continúan prorrateados por días calendario. Los kg y rendimientos no se completan con ceros ficticios.

## Disponibilidad de Mantenimiento

Origen: `disponibilidad mes de diciembre mtto mina.xlsx`, hoja `DISPONIBILIDAD DE MINAS`. Las filas 6–29 contienen 24 equipos con estados diarios del 1 al 20 de diciembre: 203 D, 217 FS y 60 R. Se publican 480 estados con referencias de celda y 34 fichas, incluyendo equipos sin calendario diario que conservan estado sin confirmar. Las notas de las filas 37–49 no tienen fecha y no sustituyen el último estado diario. Las únicas ubicaciones Taller Central se toman de observaciones explícitas; la asignación de mina no certifica la ubicación física.

La disponibilidad usa la regla del archivo, D / (D + FS); rehabilitación y baja permanecen separadas. No se convierten días D en horas trabajadas, ni se inventan tiempo muerto, preventivos u horómetros. El acumulado global por equipo-día es 203 / 420 = 48.3333 %, no el promedio de porcentajes defectuosos del archivo.

Se detectaron tres discrepancias con el calendario diario: Camión 25 de Unificación, fila 18, tiene 20 FS pero contadores 0/0; el C600, fila 20, tiene 20 D y 100 %, pero AO20 enlaza por error la fila 21 y muestra 80 %; el HP915, fila 21, tiene 20 D y 100 %, pero AL21/AM21 siguen en 3/12 y AO21 da 80 %. Se conservan los valores originales en la conciliación y se muestra el cálculo desde los días. Los Excel originales no se modifican.

`tools/import-mtto-diciembre-2026.py` prepara el JSON de consulta `data/mantenimiento-reporte-2026-12-20.json`. Los dos ST 12 se conservan por separado: 0.5 yd³ y 5 yd³. El reporte es de consulta y no modifica las hojas ni los permisos de Google. «Abrir captura compartida» conserva el acceso previo al servicio privado y sus formularios; la consulta inicial del reporte no exige Google. No se mezclan las revisiones de captura compartida con las del Excel importado.

La gráfica permite alternar disponibilidad mecánica del reporte y utilización horaria de la fuente operativa. Los periodos y las fuentes se identifican; la falta de datos de un mes no se interpreta como cero. Se mantiene la separación entre Santa María y Unificación y el divisor ajustable de pantalla.
