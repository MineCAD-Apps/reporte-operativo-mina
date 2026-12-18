# Datos precargados del dashboard

El dashboard público consulta `data/dashboard/latest.json` y descarga la versión JSON indicada por ese manifiesto. No abre el puente autenticado de Google ni lee Sheets. Los filtros de ambas minas y los cálculos de operación se resuelven localmente con la misma lógica de lectura del backend.

La publicación de estos datos en GitHub Pages fue autorizada por el propietario el 18 de diciembre de 2026. Sólo se exportan las tablas y columnas que usa el dashboard. La bitácora de ingesta, procedencia de correos, proyectos, documentos y la base privada de escenarios no se publican. Las cabeceras de reportes sólo contienen fecha y mina. Los catálogos inactivos y las mediciones topográficas inactivas se excluyen.

## Después de actualizar la base

1. Terminar la carga de ambas minas, verificar su lectura posterior y resolver o identificar sus pendientes. No generar mientras una carga esté a medias.
2. Abrir con la sesión autorizada del propietario la URL vigente de Apps Script, añadiendo `?dashboardSnapshot=1`, y guardar la respuesta JSON. El exportador sigue siendo privado; el archivo sólo se vuelve público al publicarlo en este repositorio.
3. Con el repositorio limpio y actualizado, ejecutar:

```powershell
node tools/publish-dashboard-snapshot.mjs C:/ruta/snapshot-export.json .
```

El script valida el archivo y las consultas de ambas minas, impide retroceder el corte, genera el archivo inmutable, actualiza el manifiesto y sube ambos en un único commit. Después comprueba que Pages sirva la misma versión. Si la publicación falla, informar el bloqueo; no afirmar que el dashboard ya refleja una base nueva.

Para preparar y revisar los archivos sin publicar:

```powershell
node tools/prepare-dashboard-snapshot.mjs C:/ruta/snapshot-export.json .
```

Cada versión lleva el SHA-256 de su contenido en el nombre. El manifiesto se consulta sin caché y con una URL de comprobación distinta; los archivos inmutables se pueden reutilizar. Una descarga incompleta o con hash distinto no reemplaza la copia válida. La fecha de generación y el corte por mina se muestran en el tablero. No se regenera el JSON por cada usuario ni por un vencimiento arbitrario.

GitHub Pages necesita completar su despliegue: la actualización sólo se considera publicada después de verificar el manifiesto servido. Los archivos previos se conservan para las páginas ya abiertas y para una eventual reversión. El JSON contiene datos históricos del dashboard y continúa siendo válido mientras no cambie la base.

## Lógica de cálculo

`dashboard-snapshot-engine.mjs` se genera desde el bloque de consultas del `Code.gs` vigente, sin las funciones de escritura. Si cambia esa lógica:

```powershell
node tools/build-dashboard-engine.mjs C:/ruta/Code.gs
```

Ejecutar las pruebas de equivalencia y de navegador antes de publicar ese cambio. Los reportes y los escenarios privados siguen usando su conexión existente con Google; esta entrega cambia únicamente el dashboard ejecutivo y sus consultas operativas.
