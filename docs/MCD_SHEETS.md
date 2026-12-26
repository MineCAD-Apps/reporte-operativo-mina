# Datos de Google Sheets y acceso único MineCAD

## Primera etapa: copia del dashboard y entrada principal

El dashboard ya utiliza una copia de consulta producida por el servicio privado de Google. Se conserva el exportador, los filtros y el motor de cálculos; sólo cambia el formato de publicación. Sheets continúa siendo la fuente de captura.

Flujo: exportación autorizada de Sheets → validación de la copia → JSON comprimido y cifrado MCD1 → publicación → desbloqueo en el navegador. El catálogo `data/dashboard/latest.json` mantiene fecha, corte, tamaño y SHA256 del **archivo cifrado**, con `schemaVersion:2` y `snapshot-<sha256>.mcd`. No contiene la contraseña. No se actualiza la fecha de corte sólo por cifrar una copia anterior.

`publicador-mcd.html` ofrece un paso en el navegador del responsable. Acepta una exportación JSON nueva; si no se selecciona un archivo, usa exactamente la publicación actual. Autentica la credencial con el MCD validado de Unificación y utiliza esa misma clave no exportable para crear la copia del dashboard. Ninguna contraseña se transmite al publicador ni a GitHub. Se verifican las salidas antes de ofrecerlas para descargar.

Publicar juntos el paquete, `data/dashboard/latest.json` y el código de entrada. Retirar del árbol actual los `data/dashboard/snapshot-*.json` sustituidos. El historial Git y las descargas anteriores no se borran. No hay degradación silenciosa de MCD a JSON si se cancela el desbloqueo o falla la carga.

## Entrada y navegación

`index.html` pasa a ser la entrada única distribuida. Verifica criptográficamente el MCD referenciado por `data/dashboard/latest.json` antes de crear/cargar el marco de los módulos. La página principal conserva la sesión en memoria al navegar; los módulos del mismo origen solicitan operaciones de lectura a ella y no reciben la contraseña ni la clave. El visor Underground debe usar la misma versión del adaptador de sesión en `minecad-auth.js`.

Si se elige recordar, se reutiliza el almacén de credenciales no exportables del visor (`MineCAD.DeviceVault.v1`). Sin recordar, la credencial permanece en la memoria de la entrada principal y no se añade a sessionStorage/localStorage. Cerrar sesión olvida la credencial y bloquea las pestañas conectadas. El acceso con contraseña es compartido, no identifica usuarios individuales.

El núcleo de cifrado conserva MCD1 y sus parámetros. Se amplía únicamente `pack` para aceptar también el CryptoKey PBKDF2 no exportable que la derivación ya admitía al leer. No cambian el algoritmo, la derivación por archivo ni los formatos.

## Actualizaciones posteriores

Se conserva la publicación por versión: generar primero el archivo completo, comprobarlo y cambiar después el puntero en el mismo commit. El publicador de consola requiere una credencial privada en `MINECAD_MCD_PASSWORD`, la elimina del entorno antes de iniciar procesos Git y nunca la escribe en los argumentos ni en la salida. Una publicación cifrada no puede volver a JSON por omitir la credencial. Los fallos de validación, autenticación o fechas dejan intacta la versión anterior.

La exportación debe regenerarse cuando cambian Sheets. Esta etapa no instala disparadores ni convierte por sí sola una copia antigua en información en vivo. El servicio privado vigente está en el `Code.gs` de la raíz del workspace, no en el servicio legado `Code.gs` de este repositorio; no se reemplaza Apps Script durante esta migración.

## Rutas aún fuera de esta primera etapa

- Conexiones privadas de Reportes, Planeación, Mantenimiento, catálogos y captura: mantienen su autorización Google y los controles del servidor. El desbloqueo MCD no concede permiso para editar Sheets.
- Copias auxiliares públicas: `data/gerencia-planes-r5.json`, consumos, inventarios, comparativas, catálogos y otros archivos por área. Deben migrarse y retirarse individualmente antes de afirmar que toda la plataforma está protegida.
- Excel y líneas de diseño del repositorio Underground conservan el estado anterior a esta tarea.

La pantalla de inicio no sustituye el cifrado de esos archivos ni convierte GitHub Pages en un servidor con permisos por usuario. No se elimina la autenticación Google ni se cambia la compartición de las hojas.

## Verificación

- `node --test tests/mcd-dashboard.test.mjs`: equivalencia de consultas, credencial reutilizada, concurrencia, versión, fallos sin respaldo abierto, preparación sin JSON de datos y conservación de última publicación válida.
- `node tests/mcd-platform.browser.cjs`: entrada única, contraseña inválida, módulos aún sin cargar, navegación entre documentos con una sesión, recuerdo, cierre, publicador y archivos descargados.
- Las pruebas usan datos sintéticos y no escriben en Google Sheets.

## Corte migrado

La primera publicación protegida conserva la copia generada el 18 de diciembre de 2026, con partes hasta el 16 de diciembre para ambas minas. El cifrado no cambia ni actualiza esas fechas. La próxima extracción autorizada debe generar una publicación nueva para incorporar capturas posteriores.
