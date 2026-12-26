const CACHE_NAME = "minecad-control-shell-v91-mcd";

const APP_SHELL = [
  "./minecad-core.js",
  "./minecad-auth.js",
  "./minecad-vault.js",
  "./minecad-auth.css",
  "./platform-entry.mjs",
  "./platform-google-client.mjs",
  "./platform-entry.css",
  "./dashboard-snapshot-package.mjs",
  "./dashboard-snapshot-client.mjs",
  "./dashboard.js?v=mcd-91",
  "./data/mantenimiento-reporte-2026-12-20.json",
  "./mantenimiento-disponibilidad.mjs?v=84",
  "./mantenimiento.mjs?v=84",
  "./mantenimiento-tiempos.mjs?v=84",
  "./mantenimiento.css?v=84",
  "./areas.mjs?v=84",
  "./datos-area.mjs?v=84",
  "./fuentes-config.mjs?v=84",
  "./insumos-kpi.mjs?v=84",
  "./consumos-unificacion.json?v=85",
  "./data/inventario-unificacion-2026-12-22-v2.json",
  "./operation-inventory.mjs?v=90",
  "./operation-resources.mjs?v=90",
  "./operation-dashboard.mjs?v=90",
  "./gerencia-plans.mjs?v=79",
  "./data/gerencia-planes-r5.json",
  "./dashboard.js?v=inventario-90",
  "./gerencia.css?v=82",
  "./gerencia-view.mjs?v=82",
  "./gerencia-model.mjs?v=81",
  "./gerencia-chart.mjs?v=81",
  "./insumos-panel.mjs?v=85",
  "./vendor/chart.umd.min.js?v=4.6.3",
  "./navegacion.mjs?v=85",
  "./navegacion.mjs?v=75",
  "./navegacion.mjs?v=74",
  "./navegacion.css?v=74",
  "./modulo.mjs?v=77",
  "./areas-compactas.css?v=74",
  "./dashboard.js?v=navegacion-73",
  "./operation-dashboard.mjs?v=navegacion-73",
  "./navegacion-config.mjs?v=73",
  "./navegacion.mjs?v=73",
  "./navegacion.css?v=73",
  "./modulo.html",
  "./modulo.mjs?v=73",
  "./mapa-areas.html",
  "./inicio.mjs?v=73",
  "./inicio-iconos.mjs?v=73",
  "./inicio.mjs?v=71",
  "./inicio-iconos.mjs?v=71",
  "./inicio-iconos.css?v=71",
  "./areas.mjs?v=mantenimiento-70",
  "./mantenimiento.mjs?v=70",
  "./mantenimiento.css?v=70",
  "./mantenimiento-tiempos.mjs?v=70",
  "./mantenimiento-tiempos-model.mjs",
  "./iconos/planeacion-gantt.svg",
  "./data/inventario-unificacion-2026-12-16-v3.json",
  "./operation-inventory.mjs?v=sacos-67",
  "./operation-resources.mjs?v=sacos-67",
  "./operation-dashboard.mjs?v=sacos-67",
  "./dashboard.js?v=sacos-67",
  "./data/inventario-unificacion-2026-12-16-v2.json",
  "./operation-inventory.mjs?v=cajas-66",
  "./operation-resources.mjs?v=cajas-66",
  "./operation-dashboard.mjs?v=cajas-66",
  "./dashboard.js?v=cajas-66",
  "./operation-inventory.mjs",
  "./operation-resources.mjs?v=inventario-65",
  "./data/inventario-unificacion-2026-12-16.json",
  "./dashboard.js?v=inventario-65",
  "./operation-dashboard.mjs?v=inventario-65",
  "./operation-dashboard.css?v=inventario-65",
  "./operation-resources.mjs",
  "./operation-dashboard.mjs?v=recursos-64",
  "./operation-dashboard.css?v=recursos-64",
  "./dashboard.js?v=recursos-64",
  "./seguridad-area.mjs",
  "./seguridad-view.mjs",
  "./seguridad.css",
  "./dashboard.js?v=seguridad-63",
  "./areas.mjs?v=seguridad-63",
  "./iconos/operacion-mina.svg",
  "./dashboard.html?vista=operacion",
  "./dashboard.js?v=operacion-62",
  "./inicio.mjs",
  "./area.html",
  "./areas.mjs",
  "./areas-config.mjs",
  "./areas.css",
  "./datos-area.mjs",
  "./fuentes-config.mjs",
  "./fuentes-ui.mjs",
  "./catalogos-compartidos.html",
  "./catalogos-compartidos.mjs",
  "./catalogos-equipos-shared.mjs",
  "./mantenimiento.mjs",
  "./mantenimiento.css",
  "./mantenimiento-core.mjs",
  "./mantenimiento-form.mjs",
  "./mantenimiento-model.mjs",
  "./mantenimiento-client.mjs",
  "./mantenimiento-conexion.mjs",
  "./propuesta-iconos.html",
  "./iconos/almacen-compras.svg",
  "./iconos/equipo-camion.svg",
  "./iconos/equipo-compresor.svg",
  "./iconos/equipo-generador.svg",
  "./iconos/equipo-general.svg",
  "./iconos/equipo-scoop.svg",
  "./iconos/laboratorio.svg",
  "./iconos/mantenimiento.svg",
  "./iconos/personal.svg",
  "./iconos/planta.svg",
  "./iconos/seguridad-medio-ambiente.svg",
  "./voladuras/index.html",
  "./voladuras/logo-minecad.png",
  "./voladuras/vendor/three-vendor.js",
  "./voladuras/analisis-disparo-panel.css",
  "./voladuras/analisis-disparo-panel.js",
  "./voladuras/analisis-disparo-ui.js",
  "./voladuras/analisis-disparo.css",
  "./voladuras/analisis-disparo.js",
  "./voladuras/animacion-visual.js",
  "./voladuras/registro-3d.js",
  "./voladuras/registro-app.js",
  "./voladuras/registro-aspecto.js",
  "./voladuras/registro-calculo-formato.css",
  "./voladuras/registro-calculo-formato.js",
  "./voladuras/registro-calculo-teoria.css",
  "./voladuras/registro-calculo-teoria.js",
  "./voladuras/registro-controles.js",
  "./voladuras/registro-mina-core.js",
  "./voladuras/registro-mina-real.css",
  "./voladuras/registro-mina-real.js",
  "./voladuras/registro.css",
  "./voladuras/registro-mina-real.css?v=74",
  "./voladuras/registro-3d.js?v=74",
  "./voladuras/registro-mina-core.js?v=74",
  "./voladuras/registro-mina-real.js?v=74",
  "./voladuras/registro-app.js?v=74",
  "./",
  "./index.html",
  "./administracion-datos.html",
  "./captura.html",
  "./dashboard.html",
  "./gestion-proyectos.html",
  "./planeacion-programacion.html",
  "./reportes.html",
  "./modulos.css",
  "./planos.html",
  "./style.css",
  "./dashboard.css",
  "./reportes.css",
  "./app.js",
  "./catalogos-loader.js",
  "./dashboard.js",
  "./insumos-kpi.mjs?v=58",
  "./insumos-panel.mjs?v=58",
  "./santa-maria-inputs.mjs?v=57",
  "./consumos-santa-maria-diciembre-2026.json?v=57",
  "./explosive-vouchers.mjs?v=55",
  "./consumo-explosivos-santa-maria.json?v=55",
  "./consumos-unificacion.json?v=51",
  "./dashboard.js?v=snapshot-60",
  "./dashboard-snapshot-client.mjs",
  "./dashboard-snapshot-engine.mjs",
  "./dashboard-snapshot-runtime.mjs",
  "./dashboard.css?v=insumos-51",
  "./dashboard-data.mjs?v=51",
  "./operation-dashboard.mjs?v=54",
  "./operation-data.mjs?v=42",
  "./operation-weekly-source.mjs?v=54",
  "./operation-weekly-table.mjs?v=50",
  "./operation-daily-activity.mjs?v=50",
  "./operation-weekly-widget.mjs?v=54",
  "./operation-weekly-official.mjs?v=54",
  "./comparativas-semanales-oficiales.json?v=54",
  "./operation-dashboard.css?v=50",
  "./reportes.js",
  "./catalogos.json",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL))
  );

  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key.startsWith("minecad-control-shell-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  if (url.origin === self.location.origin && url.pathname.includes('/data/dashboard/')) {
    if (url.pathname.endsWith('/latest.json')) event.respondWith(fetch(request, {cache:'no-store'}));
    else event.respondWith(caches.open(CACHE_NAME).then(async cache => {const saved=await cache.match(request);if(saved)return saved;const response=await fetch(request);if(response.ok)await cache.put(request,response.clone());return response}));
    return;
  }

  /*
    No cachear consultas a Google Apps Script.
    El dashboard debe recibir siempre información operativa actualizada.
  */
  if (
    url.hostname === "script.google.com" ||
    url.hostname === "script.googleusercontent.com"
  ) {
    event.respondWith(fetch(request));
    return;
  }

  /*
    Chart.js y otros recursos externos:
    primero red; si falla, usar caché si existe.
  */
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  /*
    Archivos propios:
    primero red para recibir cambios recientes.
    Si no hay conexión, usar la última copia en caché.
  */
  event.respondWith(
    fetch(request)
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then(cached => {
          return cached || caches.match("./index.html");
        })
      )
  );
});
