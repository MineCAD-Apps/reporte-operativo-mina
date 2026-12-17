const CACHE_NAME = "minecad-control-shell-v52-prueba-bl";

const APP_SHELL = [
  "./voladuras/index.html",
  "./voladuras/logo-minecad.png",
  "./voladuras/assets/index-lnKikjxk.js",
  "./voladuras/assets/react-CxOty8V2.js",
  "./voladuras/assets/three-DZzHE5HM.js",
  "./voladuras/assets/index-6aYE6Ulf.css",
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
  "./insumos-kpi.mjs?v=51",
  "./insumos-panel.mjs?v=51",
  "./consumos-unificacion.json?v=51",
  "./dashboard.js?v=insumos-51",
  "./dashboard.css?v=insumos-51",
  "./dashboard-data.mjs?v=51",
  "./operation-dashboard.mjs?v=50",
  "./operation-data.mjs?v=42",
  "./operation-weekly-source.mjs?v=50",
  "./operation-weekly-table.mjs?v=50",
  "./operation-daily-activity.mjs?v=50",
  "./operation-weekly-widget.mjs?v=50",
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
