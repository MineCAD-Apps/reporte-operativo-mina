# Estado de la conexión de Mantenimiento

Actualizado el 18 de diciembre de 2026 (hora de Ciudad de México).

## Preparado

- API de Google Apps Script activada y confirmada en la configuración de la cuenta.
- [Proyecto independiente](https://script.google.com/home/projects/1VXq2igppKhYy02Q9lV-loxf3ZYM6pkGAJ-4QBQx0yzpwet4HlpNpU1zD/edit) creado con `Código.gs`, `MaintenanceCore.gs`, `EquiposIniciales.gs`, `HojasPreparadas.gs`, `Bridge.html` y `appsscript.json` guardados.
- [Mantenimiento](https://docs.google.com/spreadsheets/d/1wlpP9YbubXx9d2mPvPKBF3NpPJHHTOCMZVYhhii1AZE/edit) y [Catálogos compartidos](https://docs.google.com/spreadsheets/d/19mMJkbN3X9szYh6S_vcYIpHi0HqLj1OuSqMApDHozcc/edit) enlazados por sus identificadores, sin duplicar las bases.
- Catálogo inicial con 19 equipos verificados contra la hoja operativa. Sin estados, ubicaciones físicas, horómetros, precios ni servicios inventados.
- Entrada `instalarMantenimiento` visible en el editor, restringida a la cuenta propietaria preparada.
- Corregida la asignación lógica `||=` que el editor de Apps Script rechazó. El archivo generado y la fuente local usan asignaciones compatibles.
- Copias de código y guía actualizadas en la [carpeta privada de archivos](https://drive.google.com/drive/folders/1jOohDqfk4eAyuCPZKVR_WwZfxZbk3UxN).

## Instalación y autorización completadas

Tras la confirmación del propietario se completó la autorización de Google. `instalarMantenimiento` terminó correctamente el 18 de diciembre de 2026 a las 19:34, hora de Ciudad de México. Reutilizó las dos hojas preparadas.

Se verificaron los dos disparadores instalados: `mantCatalogEdited_` al editar el catálogo y `mantPublishPending_` cada cinco minutos. La [carpeta de publicaciones privadas](https://drive.google.com/drive/folders/1fNw2F0SBNR9bzeo8bfep2JpEYZXeAlXc) contiene los JSON de equipos (19 registros), mantenimiento (revisión r0, sin movimientos) y costos (sin tarifas). Se leyeron los tres archivos y se confirmó que solo tienen permiso del propietario. No se añadieron capturas ficticias a las bases reales.

La [aplicación web privada](https://script.google.com/macros/s/AKfycbzj2r68DayOGWIwAtbuS31Yzs-3_agIMgn7OQeN97YAkz-qPRBafdppBVakruUNSv5b/exec) está desplegada en versión 1, ejecuta como el usuario que accede y permite acceso «Solo yo». Respondió «Mantenimiento autorizado» con la cuenta propietaria.

## Sitio publicado y conexión verificada

`mantenimiento-conexion.mjs` contiene la URL real del despliegue. El cliente admite el marco HTML anidado de Apps Script y verifica su pertenencia al iframe de conexión, origen Google, nonce y ventana de respuesta. La caché publicada se actualizó a v61, conservando las mejoras recientes del dashboard y sus JSON.

El [sitio de MineCAD](https://minecad-apps.github.io/reporte-operativo-mina/) está publicado. Se integró desde `origin/main` vigente en un checkout separado y se publicaron únicamente archivos de esta tarea. GitHub Pages completó el despliegue. El menú circular contiene las nueve opciones; Dashboard Gerencia conserva el dashboard actual con vista ejecutiva. Planeación conserva su enlace vigente.

En [Mantenimiento](https://minecad-apps.github.io/reporte-operativo-mina/area.html?area=mantenimiento) se comprobó la lectura real de los 19 equipos (10 Santa María y 9 Unificación), la revisión r0, las tres ubicaciones, la ficha con historial y preventivos y el formulario habilitado para guardar. La consulta de costos respondió con su versión publicada y cero registros. No se realizó una escritura operativa ficticia para probar el botón: la confirmación integral de una captura requiere un estado o servicio real proporcionado por la operación.

## Verificación realizada

- 22 pruebas de lógica, validación de fuentes, comunicaciones, instalación restringida y servicio con implementaciones controladas de Sheets/Drive: aprobadas. Incluyen el marco anidado y el rechazo de ventanas ajenas.
- Pruebas locales de navegador del tablero: tres ubicaciones, iconos, estados, motivos, historial, calendario, preventivos, teclado y pantalla móvil: aprobadas.
- Pruebas locales de captura con respuestas simuladas: reintentos sin duplicación, horómetro cero, programación y realización, corrección de errores y conservación del estado al completar un servicio: aprobadas.

OAuth, instalación, apertura del despliegue y lectura desde el sitio público se verificaron en Google. Las pruebas locales no certifican cuotas ni la ejecución programada posterior. El guardado y sus reintentos se verificaron con implementaciones controladas; la primera captura operativa real queda pendiente de datos confirmados.
