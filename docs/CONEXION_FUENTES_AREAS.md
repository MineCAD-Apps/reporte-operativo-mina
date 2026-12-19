# Conexión de fuentes por área

La interfaz ya está preparada para consultar publicaciones independientes. Las URLs de `fuentes-config.mjs` quedan en `null` hasta disponer de las fuentes y sus permisos. En ese estado no se hacen solicitudes ni se presentan datos simulados.

## Archivos y comportamiento

- `areas-config.mjs`: nombres, indicadores y procesos previstos de cada área.
- `fuentes-config.mjs`: una URL para cada área y para los catálogos `equipos` y `costos`.
- `mantenimiento-conexion.mjs`: alternativa autenticada para `equipos` y `mantenimiento` mediante el servicio privado de Apps Script. Se utiliza cuando no hay una URL directa configurada para esas fuentes.
- `datos-area.mjs`: lectura, validación y última consulta válida en memoria de la sesión.
- `area.html?area=mantenimiento`: vista del área; sustituir el parámetro por cualquiera de las seis claves.
- `catalogos-compartidos.html?catalogo=equipos`: consulta y búsqueda del catálogo maestro.
- `catalogos-compartidos.html?catalogo=costos`: consulta y búsqueda de tarifas históricas.

La información privada no se persiste en localStorage. Las consultas usan `cache: no-store` y el service worker las envía directamente a red, sin incluirlas en su caché de archivos. La última respuesta válida se conserva solo en memoria durante esa página; recargarla no garantiza datos sin conexión.

## Contrato de publicación, versión 1

Ejemplo de estructura, no datos reales de la operación:

```json
{
  "schemaVersion": 1,
  "source": "mantenimiento",
  "version": "revision-del-publicador",
  "generatedAt": "2026-12-18T18:00:00Z",
  "dataThrough": "2026-12-18T17:00:00Z",
  "catalogVersions": {"equipos": "revision-equipos", "costos": "revision-costos"},
  "indicators": {"disponibilidad": null, "ordenesAbiertas": null},
  "records": []
}
```

`source` debe coincidir con la clave configurada. Los indicadores admiten números o `null`; no cadenas numéricas. Un valor desconocido se publica como `null`, sin sustituirlo por cero. Las fechas de publicación y corte deben expresar el instante y su zona horaria; el corte no puede ser posterior a la generación.

Las claves de indicadores disponibles aparecen en `areas-config.mjs`. El publicador debe calcularlas con una regla de negocio acordada; la interfaz solo muestra la versión publicada. La recuperación metalúrgica requiere definir previamente el metal y método del indicador antes de poblar `recuperacion`.

### Catálogo de equipos

`source: "equipos"`, `indicators: {}` y registros con:

| Campo | Regla |
|---|---|
| `equipoId` | Obligatorio y único; estable entre áreas |
| `codigo`, `nombre` | Texto obligatorio |
| `familia`, `mina`, `centroCostoId` | Referencias/descripciones de consulta |

### Catálogo de costos

`source: "costos"`, `indicators: {}` y registros con `costoId`, `concepto`, `unidad`, `moneda`, `importe`, `vigenteDesde` y `vigenteHasta`. El importe es numérico y no negativo; la fecha final puede ser nula. La combinación `costoId + vigenteDesde` identifica una tarifa de ese concepto. Los cambios de vigencia se publican conservando los registros anteriores.

Los costos mostrados son tarifas de consulta. No se ha reemplazado el motor de costos de Planeación ni se aplican automáticamente a planes existentes.

## Conexión pendiente

1. Crear o identificar los archivos de Google Sheets y sus responsables.
2. Definir las pestañas, permisos y reglas de cálculo del primer módulo.
3. Implementar el publicador que valida cambios y genera una versión completa por fuente.
4. Servir los JSON privados mediante un endpoint autenticado del mismo origen, o un proxy equivalente con permisos en servidor. Nunca colocar expedientes o costos privados en GitHub Pages público.
5. Configurar las URLs en `fuentes-config.mjs` y verificar con las cuentas autorizadas.

Para Mantenimiento ya están preparados los formularios, el servicio independiente de guardado y la publicación de JSON, con un índice privado de versiones. Requieren instalar el [paquete de Mantenimiento](../tools/mantenimiento/README.md) y configurar su implementación; aún no están conectados a Google. Las demás áreas conservan tarjetas de procesos «En preparación». El Dashboard Gerencia mantiene por ahora su conexión existente.
