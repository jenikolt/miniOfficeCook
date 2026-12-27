// Офлайн: всё приложение кладётся в кэш при установке. Версию и список файлов подставляет сборка.
const CACHE = 'moc-167542180a', FILES = ["./","app.css","app.js","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/icon.svg","licenses.txt","manifest.webmanifest","models/decor.glb","models/items.glb","models/kitchen.glb","models/people.glb","textures/brush.webp","textures/calendar.webp","textures/carpet.webp","textures/detail.webp","textures/fiber.webp","textures/lino.webp","textures/photo.webp","textures/poster.webp","textures/relief.webp","textures/stains.webp","textures/stains_h.webp","textures/stone.webp","textures/tile.webp","textures/view_city.webp","textures/wood.webp"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('moc-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') { e.respondWith(caches.open(CACHE).then(c => c.match('./')).then(r => r || fetch(e.request))); return; }
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
