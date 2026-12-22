# Tablero de Mantenimiento y ficha por equipo

## Interfaz

La página de Mantenimiento comienza con tres columnas: Mina Santa María, Mina Unificación y Taller Central. En celular se apilan en ese orden. Cada equipo tiene ícono según familia, nombre, estado con color y texto, y motivo de paro cuando corresponde.

Al seleccionar un equipo se abre una ventana con:

- Estado, motivo y mina de origen/ubicación actual.
- Último horómetro y fecha de lectura; cero es una lectura válida, ausencia no se sustituye por cero.
- Calendario mensual de disponibilidad y registros del mes.
- Servicios preventivos realizados, programados, por realizar o vencidos.

La fecha de programación y el horómetro objetivo son condiciones alternativas: vence la primera que se supere. El día del servicio o al alcanzar exactamente el horómetro figura «Por realizar». La evaluación por horas usa la última lectura registrada; no se proyectan horas de operación. No se define un umbral arbitrario de «próximo a vencer».

Un día con registros disponibles y fuera de servicio es mixto (ámbar). No cuenta como un día completo disponible ni como un día completo fuera de servicio. Los días sin registro quedan grises; no se extiende el último estado a fechas sin evidencia. Los conteos describen días registrados del mes, no una disponibilidad porcentual calculada por horas.

## Catálogo y ubicación

Se enlazan `equipos.records` y `mantenimiento.records` por `equipoId`. La identidad, nombre, familia y mina de origen provienen del catálogo maestro. `ubicacionActual` en Mantenimiento determina la columna, sin modificar la mina de origen. También se admite `ubicacionActual` en el maestro como dato de referencia si la ficha no lo publica.

Ubicaciones reconocidas: `Santa María`, `Unificación` (o `Unificación/Hallazgo`) y `Taller Central`. Un equipo fuera de servicio no se envía automáticamente a Taller Central: los servicios menores pueden permanecer en su mina. Una ubicación explícita no reconocida se muestra en «Pendientes de ubicación», sin asignarla arbitrariamente.

En el reporte mensual importado, el usuario confirmó que la columna `MINA` identifica la ubicación: `STA.` significa Santa María y `U.H` significa Unificación/Hallazgo. Se conserva el código original como `minaReportada` y se publica `ubicacionActual` en cada equipo que tiene un código reconocido. Por ello esos equipos no muestran «Ubicación física sin confirmar». Una indicación expresa de Taller Central en la ficha conserva prioridad. No se extiende la confirmación a equipos ausentes del reporte o a códigos desconocidos, ni se asignan fechas históricas de traslado a partir de esa columna.

El usuario confirmó directamente que el Stope Mate y la Termita están en Santa María. Ambos quedan con ubicación explícita y la confirmación se conserva al regenerar el reporte. Las listas por ubicación y las vistas de disponibilidad/horas priorizan generadores, compresores, Scoops, camiones y otros, sin subdivisiones adicionales por categoría. Dentro de cada tipo, el listado usa orden natural de nombre; las gráficas conservan la prioridad por días disponibles u horas trabajadas, respectivamente.

Si la fuente compartida de equipos está sin configurar, se muestra el catálogo local existente como referencia. Sus identificadores provisionales empiezan por `referencia:`; no son identificadores definitivos para migración ni se intenta enlazar automáticamente por nombre. En este modo la agrupación indica asignación del catálogo y se muestra «Ubicación física sin confirmar». El archivo no aporta estados, historial ni preventivos.

Si la fuente compartida ya está configurada pero falla, no se sustituye silenciosamente por el archivo local. Se informa la falta de datos o se conserva su última consulta válida de la sesión. Las fichas de mantenimiento sin coincidencia en el maestro se notifican para conciliación.

## Contrato de la ficha de mantenimiento

El contenedor sigue el contrato de `CONEXION_FUENTES_AREAS.md`, con `source: "mantenimiento"`. Cada registro corresponde a una única ficha de equipo. Ejemplo exclusivamente de estructura:

```json
{
  "equipoId": "identificador-del-catalogo-maestro",
  "ubicacionActual": "Taller Central",
  "estadoTecnico": "FUERA DE SERVICIO",
  "motivoNoOperacion": "Detalle registrado del paro",
  "horometro": null,
  "fechaHorometro": null,
  "historial": [
    {
      "fecha": "2026-12-18",
      "estadoTecnico": "FUERA DE SERVICIO",
      "motivoNoOperacion": "Detalle registrado del paro",
      "intervencion": "Descripción de la intervención",
      "ubicacionActual": "Taller Central",
      "horometro": null
    }
  ],
  "servicios": [
    {
      "nombre": "Nombre del servicio preventivo",
      "fechaProgramada": "2026-12-25",
      "horometroProgramado": null,
      "fechaRealizada": null,
      "horometroRealizado": null
    }
  ]
}
```

Fechas de registros y servicios: `AAAA-MM-DD`. Horómetros: números no negativos o `null`. Los campos de historial y servicios pueden faltar o ser listas vacías. Las fechas y lecturas inválidas rechazan la publicación y permiten conservar la última consulta válida.

Los estados reconocidos como no disponibles incluyen `FUERA DE SERVICIO`, `EN MANTENIMIENTO`, `MANTENIMIENTO`, `DESCOMPUESTO` y `NO DISPONIBLE`; `DISPONIBLE` es verde. Cualquier valor ausente o desconocido es gris. El motivo ausente se identifica como pendiente de registrar.

## Captura preparada

La ficha incluye formularios de estado/traslado, programación de preventivo y realización. El guardado requiere la conexión privada y un identificador definitivo del catálogo maestro. No guarda borradores como registros operativos ni simula éxito cuando falta la conexión. El servicio y los pasos de instalación se encuentran en [el paquete de Mantenimiento](../tools/mantenimiento/README.md).

## Pendiente de conexión

El tablero, las consultas y los formularios están implementados. El servicio independiente de Sheets y publicación JSON está preparado con pruebas locales, pero no se ha instalado ni desplegado. Las nuevas fuentes siguen sin configurar y no se han creado registros reales de estado, trasladado equipos ni programado servicios. Los datos de prueba se usan únicamente en pruebas interceptadas, no se distribuyen como información operativa.
