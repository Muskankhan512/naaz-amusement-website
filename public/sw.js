// Minimal service worker solely to satisfy PWA installability.
// Intentionally does NO offline caching and stores NO page/API/admin data.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});
