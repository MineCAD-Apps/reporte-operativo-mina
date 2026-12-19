# Operación mina

Nueva entrada del menú circular, junto a Dashboard Gerencia. El menú distribuye automáticamente las diez opciones sin posiciones fijas.

La entrada abre `dashboard.html?vista=operacion`. Comparte el cálculo y la lectura de los JSON publicados del dashboard; no crea otra copia editable de la información. El título y la vista inicial corresponden a Operación mina. La ruta `dashboard.html` conserva Dashboard Gerencia con su vista ejecutiva y sin cargar el visor.

## Contenido conservado de la vista operativa

- Selector de Santa María y Unificación/Hallazgo.
- Visor limitado con controles de planta, longitudinal, isométrico y encuadre; enlace al visor completo.
- Tabla semanal con plan, real, cumplimiento y apego.
- Gráfica de cumplimiento de envíos a planta.
- Gantt y reproducción del plan, fecha de corte y controles de distribución.

El visor sigue usando la implementación existente de Underground y su protocolo de comunicación. La apertura desde el menú activa directamente el modo operativo; no requiere pasar por un selector dentro de Gerencia.

## Verificación

`tests/operacion-mina.browser.cjs` verifica el menú a 1440, 900, 390 y 320 píxeles, la entrada operativa, el parámetro de visor limitado, los paneles, el cambio de mina y Gerencia sin iframe. Usa los JSON reales ya presentes en el repositorio, Chart.js local y un marco de prueba para el protocolo del visor. No vuelve a certificar la geometría ni las interacciones internas del visor existente.

La entrada está publicada en el menú principal de MineCAD. Se verificaron también en el sitio el visor limitado de Santa María, la tabla semanal con plan/real/cumplimiento y el Gantt del plan vigente.
