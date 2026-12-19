# Seguridad y medio ambiente

El área `area.html?area=seguridad-medio-ambiente` presenta el calendario de accidentes, los días sin accidentes por tipo A/B/C/D/T y los índices de frecuencia, gravedad y accidentabilidad.

Dashboard Gerencia conserva únicamente el calendario de accidentes y los conteos de días sin accidentes en su panel de seguridad. Ambos lugares usan `seguridad-view.mjs`, con la misma clasificación, colores y descripciones de los accidentes.

El área consulta la acción `seguridad` del mismo JSON publicado que utiliza Gerencia, mediante `DashboardSnapshotClient`. No requiere una segunda hoja ni copia editable de los datos. Los demás procesos del área continúan señalados como pendientes de desarrollo.

Cuando falla la actualización del área, se conserva la última consulta válida de la sesión y se indica que está sin actualizar. Los índices ausentes se muestran con un guion. Una primera consulta fallida no rellena el calendario como si no hubiera accidentes.

Verificación: `tests/seguridad-area.browser.cjs` comprueba el contenido de Gerencia y del área, la igualdad del calendario y los conteos, la conservación de datos ante una falla de publicación y el diseño a 390 y 320 píxeles. También se ejecuta la prueba de Operación mina para verificar que su visor, tabla y Gantt sigan funcionando.
