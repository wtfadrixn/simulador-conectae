"use strict";
const VERSION = "1.3.0";
const CACHE = "conectae-simulador-v" + VERSION;
const PREFIX = "conectae-simulador-";
const ASSETS = [
  "./", "./index.html", "./style.css?v=" + VERSION, "./app.js?v=" + VERSION, "./manifest.webmanifest", "./logo.png?v=" + VERSION, "./icons/favicon-32.png",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("message", (e) => { if (e.data === "SKIP_WAITING") self.skipWaiting(); });

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    // HTML: rede primeiro, cópia local se offline.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req, {cache: "no-cache"});
        if (res.ok) cache.put("./index.html", res.clone());
        return res;
      } catch {
        return (await cache.match("./index.html")) || (await cache.match("./"));
      }
    })());
    return;
  }
  // Demais arquivos: cache da versão ativa; o ?v= na URL garante coerência com o HTML.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  })());
});
